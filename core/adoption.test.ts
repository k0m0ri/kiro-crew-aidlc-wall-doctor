import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  AIDLC_BASELINE_VERSION,
  BASELINE_LINE,
  evaluateAdoption,
  evaluationJson,
  runAdoptionEvaluation,
} from "./adoption.ts";
import type { AdoptionResult } from "./adoption.ts";
import { main } from "./evaluate-cli.ts";
import { renderEvaluationReport } from "./evaluate-report.ts";
import { runEvaluation, toJson } from "./evaluation.ts";
import {
  displayClass,
  extractRuleLines,
  isWritingCommand,
  sectionSpans,
} from "./inventory.ts";
import type { InventoryAsset } from "./inventory.ts";
import { runDiagnosis } from "./run.ts";
import { withRepo } from "./test-helpers.ts";
import type { Finding } from "./types.ts";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const FIXTURE = join(ROOT, "fixtures", "healthy-mini");
const NOW = new Date("2026-11-17T00:00:00Z");
const PKG = '{"type":"module","engines":{"node":">=22"}}';

const run = (files: Record<string, string>): AdoptionResult =>
  withRepo(files, (_r, dir) => runAdoptionEvaluation(dir, NOW).adoption);

const finding = (
  id: string,
  severity: Finding["severity"],
  title = id,
): Finding => ({
  axis: "harness",
  id,
  severity,
  title,
  meaning: "m",
  evidence: [],
});
const synthetic = (findings: Finding[]): AdoptionResult =>
  evaluateAdoption({
    findings,
    assets: [],
    noMaterial: false,
    aidlc: { present: false, versions: [], memoryFiles: [] },
    testFindings: [],
  });

const asset = (a: AdoptionResult, path: string, section?: string) =>
  a.inventory.find(
    (x) => x.path === path && (section === undefined || x.section === section),
  ) as InventoryAsset;

describe("healthy-mini (expected value fixed by the owner)", () => {
  const res = runAdoptionEvaluation(FIXTURE, NOW);
  const a = res.adoption;

  test("is 導入可能, marked provisional, with no stopping barrier", () => {
    assert.equal(a.verdict.key, "adoptable");
    assert.equal(a.verdict.label, "導入可能");
    assert.equal(a.verdict.provisional, true);
    assert.equal(a.counts.total, 0);
    assert.equal(a.counts.unconfirmedTarget, 0);
  });

  test("tool-side unconfirmed (hooks conflict, sensors) is a note only", () => {
    assert.equal(a.counts.unconfirmedTool, 2);
    assert.ok(a.unconfirmed.every((u) => u.scope === "tool"));
  });

  test("specs and agents are listed as lost, not as barriers", () => {
    const paths = a.lost.map((x) => x.path);
    assert.ok(paths.includes(".kiro/specs/memo-search"));
    assert.ok(paths.includes(".kiro/agents/dev.json"));
    assert.equal(a.barriers.length, 0);
  });

  test("legacy axis verdict keeps its old key and meaning", () => {
    assert.equal(res.verdict.key, "adopt");
  });

  test("new verdict keys never reuse the old ones", () => {
    for (const k of ["adopt", "partial", "not-yet"])
      assert.notEqual(a.verdict.key, k);
  });
});

describe("baseline display", () => {
  test("report always shows the baseline and 暫定（未実測）", () => {
    const md = withRepo({ "package.json": PKG, "a.ts": "x" }, (_r, dir) =>
      renderEvaluationReport(runAdoptionEvaluation(dir, NOW)),
    );
    assert.ok(
      md.includes(
        `基準: AI-DLC ${AIDLC_BASELINE_VERSION} / 導入先ハーネス: kiro`,
      ),
    );
    assert.ok(md.includes(BASELINE_LINE));
    assert.ok(md.includes("暫定（未実測）"));
    assert.ok(md.includes("## 失われるもの一覧"));
    assert.ok(!md.includes("投影"));
  });

  test("an aidlc/ with a different version is noted; the same version is not", () => {
    const old = run({
      "package.json": PKG,
      "aidlc/aidlc-version.ts": 'export const AIDLC_VERSION = "2.10.0";\n',
    });
    assert.equal(old.aidlc.present, true);
    assert.equal(old.aidlc.version, "2.10.0");
    assert.equal(old.aidlc.mismatch, true);
    assert.match(old.aidlc.note ?? "", /2\.10\.0.*2\.11\.4/);
    const same = run({
      "package.json": PKG,
      "aidlc/aidlc-version.ts": 'export const AIDLC_VERSION = "2.11.4";\n',
    });
    assert.equal(same.aidlc.mismatch, false);
    assert.equal(same.aidlc.note, undefined);
    const unknown = run({ "package.json": PKG, "aidlc/README.md": "x" });
    assert.match(unknown.aidlc.note ?? "", /特定できなかった/);
    assert.equal(run({ "package.json": PKG }).aidlc.present, false);
  });
});

describe("inventory", () => {
  test("specs carry document presence and progress per spec", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/specs/one/requirements.md": "# r\n",
      ".kiro/specs/one/design.md": "# d\n",
      ".kiro/specs/one/tasks.md": "- [x] a\n- [ ] b\n",
      ".kiro/specs/two/requirements.md": "# r\n",
    });
    const one = asset(a, ".kiro/specs/one").spec;
    assert.deepEqual(one, {
      requirements: true,
      design: true,
      tasks: true,
      progress: { done: 1, total: 2 },
      stage: "進行中",
    });
    const two = asset(a, ".kiro/specs/two");
    assert.equal(two.spec?.tasks, false);
    assert.equal(two.spec?.stage, "tasks なし");
    assert.equal(two.receptacle, "kb");
    assert.equal(two.readByAidlc, false);
  });

  test("Claude Code assets are inventoried: CLAUDE.md, agents, skills, commands, hooks", () => {
    const a = run({
      "package.json": PKG,
      "CLAUDE.md": "# Rules\nAlways run tests.\n",
      ".claude/agents/r.md": "x",
      ".claude/skills/s/SKILL.md": "x",
      ".claude/commands/c.md": "x",
      ".claude/settings.json": JSON.stringify({
        hooks: {
          PostToolUse: [
            { hooks: [{ type: "command", command: "npm run lint" }] },
          ],
        },
      }),
    });
    const kinds = a.inventory.map((x) => x.kind);
    for (const k of [
      "claude-md",
      "claude-agent",
      "claude-skill",
      "claude-command",
      "claude-hook",
    ])
      assert.ok(kinds.includes(k as never), k);
    assert.equal(asset(a, "CLAUDE.md").receptacle, "memory");
    assert.ok(a.lost.some((x) => x.path === ".claude/agents/r.md"));
    assert.equal(a.verdict.key, "adoptable");
  });

  test("Codex assets are shown as detected but out of scope, never tallied", () => {
    const res = withRepo(
      { "package.json": PKG, "AGENTS.md": "# a\nAlways x.\n" },
      (_r, dir) => runAdoptionEvaluation(dir, NOW),
    );
    const x = asset(res.adoption, "AGENTS.md");
    assert.equal(x.outOfScope, true);
    assert.equal(res.adoption.verdict.key, "adoptable");
    assert.ok(res.adoption.lost.every((l) => l.path !== "AGENTS.md"));
    assert.ok(renderEvaluationReport(res).includes("検出したが対象外"));
  });

  test("steering is split by section; rule sections go to memory, others to KB", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/steering/rules.md":
        "# Rules\n\n## Style\nTabs are forbidden.\nDo not use var.\n\n## About\nThis is a memo app.\n",
    });
    const style = asset(a, ".kiro/steering/rules.md", "Style");
    assert.equal(style.receptacle, "memory");
    assert.equal(style.state, "fixable-human");
    assert.ok((style.ruleLines ?? 0) >= 2);
    assert.equal(displayClass(style.receptacle, style.state), "memory");
    const about = asset(a, ".kiro/steering/rules.md", "About");
    assert.equal(about.receptacle, "kb");
    assert.equal(about.state, "ready");
    // "# Rules" is line 1, "## Style" spans 3-5, "## About" spans 7-8.
    assert.deepEqual(style.lines, [3, 5]);
    assert.deepEqual(about.lines, [7, 8]);
    // memory-bound rules are lost on adoption, but they are not a barrier.
    assert.ok(a.lost.some((l) => l.section === "Style"));
    assert.equal(a.barriers.length, 0);
    assert.equal(a.verdict.key, "adoptable");
  });

  test("rule extraction is a rule-wording detector, and says it can miss", () => {
    const lines = extractRuleLines(
      "# H\nUse tabs.\nNever commit secrets.\n必ず lint を通すこと\n```\nmust not count\n```\n",
    );
    assert.deepEqual(lines, ["Never commit secrets.", "必ず lint を通すこと"]);
  });
});

describe("classification model: receptacle x state -> six display classes", () => {
  test("derivation", () => {
    assert.equal(displayClass("as-is", "ready"), "as-is");
    assert.equal(displayClass("as-is", "fixable-auto"), "convert");
    assert.equal(displayClass("plugin", "fixable-auto"), "convert");
    assert.equal(displayClass("plugin", "fixable-human"), "manual");
    assert.equal(displayClass("as-is", "unconfirmed"), "manual");
    assert.equal(displayClass("memory", "fixable-human"), "memory");
    // A rule that must be re-expressed is memory even if a fix looks mechanical.
    assert.equal(displayClass("memory", "fixable-auto"), "memory");
    assert.equal(displayClass("kb", "ready"), "kb");
    assert.equal(displayClass("none", "ready"), "discard");
  });

  test("a broken agent is 破棄候補 and not a barrier; a healthy one is 手作業", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/agents/bad.json": "{oops",
      ".kiro/agents/ok.json": "{}",
    });
    const bad = asset(a, ".kiro/agents/bad.json");
    assert.equal(displayClass(bad.receptacle, bad.state), "discard");
    const ok = asset(a, ".kiro/agents/ok.json");
    assert.equal(displayClass(ok.receptacle, ok.state), "manual");
    assert.equal(a.barriers.length, 0);
    assert.equal(a.verdict.key, "adoptable");
  });
});

describe("barriers and verdict", () => {
  test("C2 contradiction in a fact-only tech.md section is an automatic barrier", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/steering/tech.md": "# Tech\n\n## Runtime\nNode 14 を使う。\n",
    });
    assert.equal(a.verdict.key, "conditional");
    const b = a.barriers.filter((x) => x.id === "C2");
    assert.equal(b.length, 1);
    assert.equal(b[0]?.remediation, "auto");
    assert.equal(a.counts.auto, 1);
    assert.equal(a.counts.human, 0);
    assert.match(
      a.c2Statement ?? "",
      /検査した3項目（Node版・モジュール方式・テストFW）に矛盾あり/,
    );
  });

  test("C2 in a section that also carries rules stays a human decision", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/steering/tech.md":
        "# Tech\n\n## Runtime\nNode 14 を使う。\nJest は使わない。必ず守ること。\n",
    });
    const b = a.barriers.find((x) => x.id === "C2");
    assert.equal(b?.remediation, "human");
  });

  test("C2 with no contradiction says only that the 3 probes found none", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/steering/tech.md": "# Tech\n\n## Runtime\nNode 22 を使う。\n",
    });
    assert.match(a.c2Statement ?? "", /3項目.*に矛盾なし/);
    // The wording stays within the 3 probes and disclaims the rest.
    assert.match(a.c2Statement ?? "", /判定していない/);
    assert.ok(!/規則全体/.test(a.c2Statement ?? ""));
    assert.equal(a.verdict.key, "adoptable");
  });

  test("two human-judgement C2 barriers in one steering file is まだ無理", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/steering/tech.md":
        "# Tech\n\n## Runtime\nNode 14 を使う。\nCommonJS (require) を使う。必ず守ること。\n",
    });
    assert.equal(a.verdict.key, "not-feasible");
    assert.equal(a.verdict.label, "まだ無理");
    const c2Human = a.barriers.filter(
      (b) => b.id === "C2" && b.remediation === "human",
    );
    assert.equal(c2Human.length, 2);
    // The reason's count is the same number the barrier list shows.
    assert.match(
      a.verdict.reasons.join("\n"),
      /tech\.md（人判断の C2 障壁 2 件）/,
    );
    assert.equal(a.counts.total, 2);
    assert.equal(a.counts.human, 2);
  });

  test("two C2 contradictions that are all auto-fixable stay 条件付き可能", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/steering/tech.md":
        "# Tech\n\n## Runtime\nNode 14 を使う。\nCommonJS (require) を使う。\n",
    });
    assert.equal(a.verdict.key, "conditional");
    assert.equal(a.counts.total, 2);
    assert.equal(a.counts.auto, 2);
    assert.equal(a.counts.human, 0);
  });

  test("C2 contradictions in a rule-less section stay auto even when the same section also has a C3 (human) hit", () => {
    // Regression (PR #56): the section state is fixable-human because of the
    // C3 path reference, but the C2 barriers themselves have no rule lines to
    // lose, so they are auto. Verdict is 条件付き可能, not まだ無理.
    const a = run({
      "package.json": PKG,
      ".kiro/steering/tech.md":
        "# Tech\n\n- Runtime: Node 14\n- Module system: CommonJS (`require`)\n- Shared helpers live in `src/utils/`; put new helpers there.\n",
    });
    const sec = asset(a, ".kiro/steering/tech.md");
    assert.equal(sec.ruleLines, 0);
    assert.equal(sec.state, "fixable-human");
    assert.ok(sec.findings.includes("C2") && sec.findings.includes("C3"));
    const c2 = a.barriers.filter((b) => b.id === "C2");
    assert.ok(c2.length >= 2);
    assert.ok(c2.every((b) => b.remediation === "auto"));
    assert.equal(a.barriers.find((b) => b.id === "C3")?.remediation, "human");
    assert.equal(a.verdict.key, "conditional");
    assert.equal(a.counts.auto, c2.length);
    assert.equal(a.counts.human, 1);
  });

  test("a C2 barrier is never human while its section has no rule lines (tech.md)", () => {
    const { adoption: a, diag } = withRepo(
      {
        "package.json": PKG,
        ".kiro/steering/tech.md":
          "# Tech\n\n- Runtime: Node 14\n- See `nope/missing.ts`\n",
      },
      (_r, dir) => ({
        adoption: runAdoptionEvaluation(dir, NOW).adoption,
        diag: runDiagnosis(dir, NOW),
      }),
    );
    const c2 = a.barriers.filter((x) => x.id === "C2");
    assert.ok(c2.length >= 1, "the contradiction must produce a C2 barrier");
    assert.ok(c2.every((b) => b.remediation === "auto"));
    // Look the section up by the line the C2 finding points at.
    const hits = diag.findings.filter(
      (f) => f.id === "C2" && f.severity === "death-cause-likely",
    );
    assert.equal(hits.length, c2.length);
    for (const f of hits) {
      const e = f.evidence[0];
      const sec = a.inventory.find(
        (x) =>
          x.path === e?.file &&
          x.lines !== undefined &&
          e?.line !== undefined &&
          e.line >= x.lines[0] &&
          e.line <= x.lines[1],
      );
      assert.ok(sec, "a section contains the C2 line");
      assert.equal(sec.ruleLines, 0);
    }
  });

  test("C2 in a tech.md section that also has an R3 marker stays human", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/steering/tech.md":
        "# Tech\n\n- Runtime: Node 14\n- TBD: choose the database\n",
    });
    const sec = asset(a, ".kiro/steering/tech.md");
    assert.equal(sec.ruleLines, 0);
    assert.ok(sec.findings.includes("R3") && sec.findings.includes("C2"));
    const c2 = a.barriers.filter((b) => b.id === "C2");
    assert.ok(c2.length >= 1);
    assert.ok(c2.every((b) => b.remediation === "human"));
  });

  test("a rule-less C2 in a steering file other than tech.md stays human (auto is tech.md only)", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/steering/stack.md":
        "# Stack\n\n- Runtime: Node 14\n- Module system: CommonJS (`require`)\n",
    });
    const sec = asset(a, ".kiro/steering/stack.md");
    assert.equal(sec.ruleLines, 0);
    const c2 = a.barriers.filter((b) => b.id === "C2");
    assert.ok(c2.length >= 1);
    assert.ok(c2.every((b) => b.remediation === "human"));
  });

  test("the same C2 claim written twice is folded into one barrier", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/steering/tech.md":
        "# Tech\n\n## Runtime\nNode 14 を使う。必ず守ること。\n\n## Again\nNode 14 を使う。必ず守ること。\n",
    });
    // Same file, same probe, same claim text: one stable key.
    assert.equal(a.barriers.filter((b) => b.id === "C2").length, 1);
    assert.equal(a.verdict.key, "conditional");
  });

  test("one C2 contradiction in each of two files is not まだ無理", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/steering/a.md": "# A\n\n## R\nNode 14 を使う。\n",
      ".kiro/steering/b.md": "# B\n\n## R\nCommonJS (require) を使う。\n",
    });
    assert.equal(a.verdict.key, "conditional");
    assert.equal(a.counts.total, 2);
  });

  test("C3 (missing referenced path) is a human barrier; the count does not decide", () => {
    const files: Record<string, string> = { "package.json": PKG };
    for (let i = 0; i < 8; i++)
      files[`.kiro/steering/s${i}.md`] =
        `# S${i}\n\nSee \`src/missing${i}.ts\`.\n`;
    const a = run(files);
    assert.equal(a.barriers.filter((b) => b.id === "C3").length, 8);
    assert.ok(a.barriers.every((b) => b.remediation === "human"));
    // Eight barriers are still conditional: counts are display only.
    assert.equal(a.verdict.key, "conditional");
    const one = run({
      "package.json": PKG,
      ".kiro/steering/s.md": "# S\n\nSee `src/missing.ts`.\n",
    });
    assert.equal(one.verdict.key, "conditional");
  });

  test("absence is not a barrier: no steering, no specs, thin steering", () => {
    const none = run({ "package.json": PKG, "src/a.ts": "export {};\n" });
    assert.equal(none.verdict.key, "adoptable");
    assert.equal(none.barriers.length, 0);
    assert.ok(none.auxiliary.some((x) => x.id === "C1"));
    const thin = run({ "package.json": PKG, ".kiro/steering/p.md": "# p\n" });
    assert.equal(thin.verdict.key, "adoptable");
  });

  test("zero migration assets still gets a verdict when code and tests exist", () => {
    const a = run({
      "package.json": '{"type":"module","scripts":{"test":"node --test"}}',
      "src/a.ts": "export const a = 1;\n",
      "tests/a.test.ts": "export {};\n",
    });
    assert.equal(a.inventory.length, 0);
    assert.equal(a.verdict.key, "adoptable");
  });

  test("failing or missing build/test never blocks; it is a Construction note", () => {
    const a = run({ "package.json": "{}", "src/a.ts": "export {};\n" });
    assert.equal(a.verdict.key, "adoptable");
    assert.ok(a.construction.notes.some((n) => /T1/.test(n)));
    assert.ok(a.construction.notes[0]?.includes("未実行"));
  });

  test("R3: TBD in steering is a barrier; TBD in specs is lost (low) only", () => {
    const steering = run({
      "package.json": PKG,
      ".kiro/steering/p.md": "# P\n\n## Rule\nTBD: decide the style.\n",
    });
    assert.ok(steering.barriers.some((b) => b.id === "R3"));
    const spec = run({
      "package.json": PKG,
      ".kiro/specs/a/requirements.md": "# r\nTBD\n",
    });
    assert.equal(spec.barriers.length, 0);
    assert.equal(spec.verdict.key, "adoptable");
    assert.equal(
      spec.lost.find((l) => l.path === ".kiro/specs/a")?.weight,
      "低",
    );
  });

  test("R4 unfinished tasks are lost / 注意, never a barrier", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/specs/a/tasks.md": "- [x] a\n- [ ] b\n",
    });
    assert.equal(a.barriers.length, 0);
    assert.equal(
      a.lost.find((l) => l.path === ".kiro/specs/a")?.weight,
      "注意",
    );
  });

  test("H4 death-cause (missing relative MCP command) is a human barrier", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/settings/mcp.json": JSON.stringify({
        mcpServers: { x: { command: "./bin/missing-server" } },
      }),
    });
    const h4 = a.barriers.find((b) => b.id === "H4");
    assert.equal(h4?.remediation, "human");
    assert.equal(a.verdict.key, "conditional");
    assert.equal(a.counts.unconfirmedTarget, 0);
  });

  test("H4 sign (absolute path / PATH command) is target-specific unconfirmed, not a barrier", () => {
    for (const command of ["/opt/bin/server", "my-mcp-server"]) {
      const a = run({
        "package.json": PKG,
        ".kiro/settings/mcp.json": JSON.stringify({
          mcpServers: { x: { command } },
        }),
      });
      assert.equal(a.barriers.length, 0, command);
      assert.equal(a.counts.unconfirmedTarget, 1, command);
      assert.equal(a.verdict.key, "conditional", command);
      assert.equal(
        asset(a, ".kiro/settings/mcp.json").confidence.level,
        "target-unconfirmed",
      );
    }
  });

  test("an unparseable settings file is not an MCP barrier; it is unconfirmed", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/settings/other.json": "{oops",
    });
    assert.equal(a.barriers.filter((b) => b.id === "H4").length, 0);
    assert.equal(a.counts.unconfirmedTarget, 1);
    assert.match(
      a.unconfirmed.map((u) => u.message).join("\n"),
      /parse できない/,
    );
  });

  test("H1 / H3 / H5 / C4 / H2 findings are not barriers", () => {
    const a = synthetic([
      finding("H1", "death-cause-likely"),
      finding("H3", "sign"),
      finding("H5", "sign"),
      finding("C4", "sign"),
      finding("C1", "death-cause-likely"),
      finding("R1", "death-cause-likely"),
      finding("H2", "sign", "allowedTools に web_*"),
    ]);
    assert.equal(a.barriers.length, 0);
    assert.equal(a.verdict.key, "adoptable");
    assert.equal(a.kiroFollow.length, 1);
    assert.ok(a.auxiliary.length >= 5);
  });

  test("A2 death-cause (multi-dimension divergence) is a barrier; A1/A3/A4 are not", () => {
    const a = synthetic([
      finding("A2", "death-cause-likely", "ユニット間のスタック乖離 2 次元"),
      finding("A1", "sign"),
      finding("A3", "sign"),
      finding("A4", "death-cause-likely"),
    ]);
    assert.equal(a.barriers.length, 1);
    assert.equal(a.barriers[0]?.id, "A2");
    assert.equal(a.verdict.key, "conditional");
  });

  test("A2 sign (one-dimension divergence) is auxiliary only", () => {
    const a = synthetic([
      finding("A2", "sign", "ユニット間のスタック乖離 1 次元"),
    ]);
    assert.equal(a.barriers.length, 0);
    assert.equal(a.verdict.key, "adoptable");
    assert.ok(a.auxiliary.some((x) => x.id === "A2"));
  });

  test("H5 deny present is listed as a tool-side conflict candidate", () => {
    const a = synthetic([
      {
        ...finding("H5", "info", "denyルールが定義されている"),
        evidence: [
          { file: ".kiro/agents/a.json", value: "toolsSettings.deny" },
        ],
      },
    ]);
    assert.equal(a.counts.unconfirmedTool, 1);
    assert.equal(a.verdict.key, "adoptable");
  });
});

describe("unconfirmed: tool-side vs target-specific", () => {
  test("an unreadable hook is target-specific and blocks 導入可能", () => {
    const a = run({ "package.json": PKG, ".kiro/hooks/x.json": "{oops" });
    assert.equal(a.counts.unconfirmedTarget, 1);
    assert.equal(a.verdict.key, "conditional");
    assert.equal(
      asset(a, ".kiro/hooks/x.json").confidence.level,
      "target-unconfirmed",
    );
    assert.equal(asset(a, ".kiro/hooks/x.json").state, "unconfirmed");
  });

  test("no package.json: C2 cannot be checked -> tool-side, not target-specific", () => {
    const a = run({
      "src/a.ts": "export {};\n",
      ".kiro/steering/t.md": "# T\n\n## Runtime\nNode 22.\n",
    });
    assert.equal(a.counts.unconfirmedTarget, 0);
    assert.equal(a.counts.unconfirmedTool, 1);
    assert.match(
      a.unconfirmed.map((u) => u.message).join("\n"),
      /package\.json が無く/,
    );
    assert.equal(a.verdict.key, "adoptable");
  });

  test("package.json exists but is unreadable: C2 blind spot is target-specific", () => {
    const a = run({
      "package.json": "{oops",
      ".kiro/steering/t.md": "# T\n\n## Runtime\nNode 22.\n",
    });
    assert.equal(a.counts.unconfirmedTarget, 1);
    assert.match(a.unconfirmed.map((u) => u.message).join("\n"), /読めない/);
    assert.equal(a.verdict.key, "conditional");
  });

  test("steering without any .md and no package.json raises nothing", () => {
    const a = run({
      "src/a.ts": "export {};\n",
      ".kiro/steering/notes.txt": "x",
    });
    assert.equal(a.counts.unconfirmedTarget, 0);
    assert.equal(a.counts.unconfirmedTool, 0);
    assert.equal(a.verdict.key, "adoptable");
  });

  const hookFile = (
    ...hooks: { name: string; trigger: string; command: string }[]
  ): string =>
    JSON.stringify({
      version: "v1",
      hooks: hooks.map((h) => ({
        name: h.name,
        trigger: h.trigger,
        action: { type: "command", command: h.command },
      })),
    });

  test("conflict candidate = ANOTHER writing hook on the same trigger", () => {
    const two = run({
      "package.json": PKG,
      ".kiro/hooks/h.json": hookFile(
        { name: "fmt", trigger: "PostFileSave", command: "prettier --write ." },
        { name: "fix", trigger: "PostFileSave", command: "eslint . --fix" },
        { name: "other", trigger: "Stop", command: "rm -rf tmp" },
      ),
    });
    const f = (n: string) =>
      asset(two, ".kiro/hooks/h.json", n).conflictCandidate;
    assert.equal(f("fmt"), true);
    assert.equal(f("fix"), true);
    assert.equal(f("other"), false);
    assert.equal(two.verdict.key, "adoptable");
  });

  test("a lone writing hook does not conflict with itself", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/hooks/h.json": hookFile({
        name: "fmt",
        trigger: "PostFileSave",
        command: "prettier --write .",
      }),
    });
    assert.equal(
      asset(a, ".kiro/hooks/h.json", "fmt").conflictCandidate,
      false,
    );
    assert.ok(a.counts.unconfirmedTool >= 1);
  });

  test("a quality gate next to a writer on the same trigger is flagged; the writer is not", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/hooks/a.json": hookFile({
        name: "fmt",
        trigger: "PostFileSave",
        command: "prettier --write .",
      }),
      ".kiro/hooks/b.json": hookFile({
        name: "gate",
        trigger: "PostFileSave",
        command: "npm test",
      }),
    });
    assert.equal(
      asset(a, ".kiro/hooks/a.json", "fmt").conflictCandidate,
      false,
    );
    assert.equal(
      asset(a, ".kiro/hooks/b.json", "gate").conflictCandidate,
      true,
    );
  });

  test("read-only gates and stream redirects are not writing commands", () => {
    for (const c of [
      "npm run format:check",
      "prettier --check .",
      "npm test 2>&1",
      "npm run lint > /dev/null 2>&1",
      "npm test &> /dev/null",
      "eslint . --max-warnings 0",
    ])
      assert.equal(isWritingCommand(c), false, c);
    for (const c of [
      "npm run format",
      "prettier --write .",
      "eslint . --fix",
      "npm run lint:fix",
      "npm test > out.txt",
      "git add -A",
    ])
      assert.equal(isWritingCommand(c), true, c);
  });

  test("H3 sign (the hook may not fire) is not 'そのまま載る'", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/hooks/legacy.json": hookFile({
        name: "old",
        trigger: "fileEdited",
        command: "npm test",
      }),
    });
    const h = asset(a, ".kiro/hooks/legacy.json", "old");
    assert.ok(h.findings.includes("H3"));
    assert.equal(h.state, "fixable-human");
    assert.equal(displayClass(h.receptacle, h.state), "manual");
    // Not a barrier either: H3 is Kiro-side health.
    assert.equal(a.barriers.length, 0);
  });

  test("a prompt-type hook is a memory candidate and lost until migrated", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/hooks/p.json": JSON.stringify({
        version: "v1",
        hooks: [
          {
            name: "inject",
            trigger: "UserPromptSubmit",
            action: { type: "prompt", prompt: "Always write tests." },
          },
        ],
      }),
    });
    const h = asset(a, ".kiro/hooks/p.json", "inject");
    assert.equal(h.receptacle, "memory");
    assert.ok(a.lost.some((l) => l.path === ".kiro/hooks/p.json"));
    assert.equal(a.barriers.length, 0);
  });
});

describe("判定不能", () => {
  test("no diagnostic material is 判定不能 with no barriers", () => {
    const cases: Record<string, string>[] = [
      {},
      { "README.md": "x", LICENSE: "MIT" },
    ];
    for (const files of cases) {
      const a = run(files);
      assert.equal(a.verdict.key, "undeterminable");
      assert.equal(a.barriers.length, 0);
      assert.equal(a.inventory.length, 0);
    }
  });

  test("report explains it and shows no 死因濃厚", () => {
    const md = withRepo({ "README.md": "x" }, (_r, dir) =>
      renderEvaluationReport(runAdoptionEvaluation(dir, NOW)),
    );
    assert.ok(md.includes("判定不能"));
    assert.ok(md.includes("死因としては数えていない"));
    assert.ok(!md.includes("[死因濃厚]"));
  });
});

describe("report and CLI", () => {
  test("report has barrier, lost, unconfirmed, inventory and auxiliary-axes sections", () => {
    const md = withRepo(
      {
        "package.json": PKG,
        ".kiro/steering/tech.md": "# Tech\n\n## Runtime\nNode 14 を使う。\n",
        ".kiro/specs/a/tasks.md": "- [ ] x\n",
        "AGENTS.md": "# a\n",
      },
      (_r, dir) => renderEvaluationReport(runAdoptionEvaluation(dir, NOW)),
    );
    for (const h of [
      "## 導入適性の判定",
      "## 導入前に直すべきこと",
      "## 障壁（導入を止めるもの）",
      "## 失われるもの一覧",
      "## 未確認",
      "## Construction 準備度（注記）",
      "## 資産の棚卸し",
      "## 軸別の評価（補助表示）",
    ])
      assert.ok(md.includes(h), h);
    assert.ok(md.includes("条件付き可能"));
    assert.ok(
      md.includes(
        "検査した3項目（Node版・モジュール方式・テストFW）に矛盾あり",
      ),
    );
  });

  test("CLI prints the baseline and the new verdict; JSON carries adoption", () => {
    const tmp = mkdtempSync(join(tmpdir(), "wd-adopt-"));
    try {
      const out: string[] = [];
      const code = main([FIXTURE, "--json", join(tmp, "r.json")], {
        out: (s) => out.push(s),
        err: () => {},
        now: () => NOW,
      });
      assert.equal(code, 0);
      const text = out.join("\n");
      assert.ok(text.includes(BASELINE_LINE));
      assert.ok(text.includes("導入可能（暫定・未実測）"));
      const j = JSON.parse(readFileSync(join(tmp, "r.json"), "utf8")) as {
        verdictKey: string;
        adoption: {
          verdictKey: string;
          provisional: boolean;
          baseline: { version: string; harness: string };
          counts: { total: number };
        };
      };
      assert.equal(j.adoption.verdictKey, "adoptable");
      assert.equal(j.adoption.provisional, true);
      assert.deepEqual(j.adoption.baseline, {
        version: "2.11.4",
        harness: "kiro",
      });
      assert.equal(j.adoption.counts.total, 0);
      assert.equal(j.verdictKey, "adopt");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});

describe("review fixes: what counts as an asset", () => {
  test("files under .kiro/hooks that are not hooks are confirmed 'other' files", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/hooks/README.md": "# hooks\n",
      ".kiro/hooks/.gitkeep": "",
      ".kiro/hooks/notes/x.txt": "x",
    });
    for (const p of [
      ".kiro/hooks/README.md",
      ".kiro/hooks/.gitkeep",
      ".kiro/hooks/notes/x.txt",
    ]) {
      const x = asset(a, p);
      assert.equal(x.kind, "other", p);
      assert.equal(x.confidence.level, "confirmed", p);
      assert.equal(x.state, "ready", p);
      assert.match(x.detail.join(""), /hook 以外のファイル/);
    }
    assert.equal(a.counts.unconfirmedTarget, 0);
    assert.equal(a.verdict.key, "adoptable");
  });

  test("legacy .hook files are hooks like H3 treats them", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/hooks/old.hook": JSON.stringify({
        name: "old",
        when: { type: "fileEdited" },
        then: { type: "runCommand", command: "npm test" },
      }),
    });
    assert.equal(asset(a, ".kiro/hooks/old.hook", "old").kind, "hook");
  });

  test("a hook that cannot be read is still target-specific unconfirmed", () => {
    const a = run({ "package.json": PKG, ".kiro/hooks/bad.json": "{oops" });
    assert.equal(a.counts.unconfirmedTarget, 1);
  });

  test("agents: *.json at any depth and front-matter *.md are agent definitions; other Markdown is not (Issue #152)", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/agents/dev.json": "{}",
      ".kiro/agents/prompts/dev.md": "# prompt\n",
      ".kiro/agents/README.md": "x",
    });
    assert.equal(asset(a, ".kiro/agents/dev.json").kind, "agent");
    for (const p of [".kiro/agents/prompts/dev.md", ".kiro/agents/README.md"]) {
      const x = asset(a, p);
      assert.equal(x.kind, "other", p);
      assert.equal(x.lostOnAdoption, false, p);
    }
    assert.deepEqual(
      a.lost.map((l) => l.path),
      [".kiro/agents/dev.json"],
    );
  });

  test("Claude hooks that cannot be interpreted are not unconfirmed (kiro target)", () => {
    const a = run({
      "package.json": PKG,
      ".claude/settings.json": JSON.stringify({
        hooks: {
          UserPromptSubmit: [
            { hooks: [{ type: "prompt", prompt: "be nice" }] },
          ],
          Stop: [],
        },
      }),
    });
    const hooks = a.inventory.filter((x) => x.kind === "claude-hook");
    assert.equal(hooks.length, 2);
    for (const h of hooks) {
      assert.equal(h.confidence.level, "confirmed");
      assert.notEqual(h.state, "unconfirmed");
    }
    assert.equal(a.counts.unconfirmedTarget, 0);
    assert.equal(a.verdict.key, "adoptable");
  });

  test("an unparseable .claude/settings.json is not unconfirmed either", () => {
    const a = run({ "package.json": PKG, ".claude/settings.json": "{oops" });
    assert.equal(a.counts.unconfirmedTarget, 0);
    assert.equal(a.verdict.key, "adoptable");
  });

  test("a .claude/settings.json without hooks is not counted as 破棄", () => {
    const a = run({
      "package.json": PKG,
      ".claude/settings.json": JSON.stringify({
        permissions: { allow: ["Bash(npm test)"] },
      }),
    });
    const x = asset(a, ".claude/settings.json");
    assert.notEqual(displayClass(x.receptacle, x.state), "discard");
    assert.equal(x.lostOnAdoption, false);
  });
});

describe("review fixes: rule and marker detection", () => {
  test("require / require( are not 'required'", () => {
    assert.deepEqual(
      extractRuleLines("# H\nCommonJS (require) を使う。\n"),
      [],
    );
    assert.deepEqual(extractRuleLines("# H\nconst x = require('x');\n"), []);
    assert.deepEqual(extractRuleLines("# H\nA license header is required.\n"), [
      "A license header is required.",
    ]);
  });

  test("the dead-repo case (Node 14 + CommonJS, no rule wording) is now 条件付き可能 with 2 auto barriers", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/steering/tech.md":
        "Node 14 を使う。\nCommonJS (require) を使う。\n",
      ".kiro/agents/bad.json": "{oops",
    });
    assert.equal(a.verdict.key, "conditional");
    assert.deepEqual(
      [a.counts.total, a.counts.auto, a.counts.human],
      [2, 2, 0],
    );
  });

  test("R3: a line that is itself a rule about TBD is not an unresolved marker", () => {
    const rule = run({
      "package.json": PKG,
      ".kiro/steering/p.md": "# P\n\n## Spec\nTBD を残さないこと。\n",
    });
    assert.equal(rule.barriers.filter((b) => b.id === "R3").length, 0);
    assert.equal(rule.verdict.key, "adoptable");
    const mixed = run({
      "package.json": PKG,
      ".kiro/steering/p.md":
        "# P\n\n## Spec\nTBD を残さないこと。\nTBD: decide the style.\n",
    });
    const b = mixed.barriers.filter((x) => x.id === "R3");
    assert.equal(b.length, 1);
    assert.match(b[0]?.title ?? "", /1 行/);
  });
});

describe("review fixes: section ranges respect code fences", () => {
  test("a '#' line inside a fence is not a heading and does not shift later ranges", () => {
    const md = [
      "# Top", // 1
      "", // 2
      "## A", // 3
      "```sh", // 4
      "## not a heading", // 5
      "```", // 6
      "text", // 7
      "", // 8
      "## B", // 9
      "text", // 10
    ].join("\n");
    const spans = sectionSpans(md).map((s) => [s.heading, s.start, s.end]);
    assert.deepEqual(spans, [
      ["# Top", 1, 1],
      ["## A", 3, 7],
      ["## B", 9, 10],
    ]);
  });

  test("a finding after a fenced '#' line lands in the right section", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/steering/tech.md":
        "# Tech\n\n## Setup\n```sh\n## Node 99\n```\n\n## Runtime\nNode 14 を使う。\n",
    });
    const hit = a.inventory.filter(
      (x) => x.path === ".kiro/steering/tech.md" && x.findings.includes("C2"),
    );
    assert.deepEqual(
      hit.map((x) => x.section),
      ["Runtime"],
    );
  });
});

describe("review fixes: output and plumbing", () => {
  const files = {
    "package.json": PKG,
    ".kiro/specs/one/requirements.md": "# r\n",
    ".kiro/specs/one/design.md": "# d\n",
    ".kiro/specs/one/tasks.md": "- [x] a\n- [ ] b\n",
    ".kiro/hooks/h.json": JSON.stringify({
      version: "v1",
      hooks: [
        {
          name: "fmt",
          trigger: "PostFileSave",
          action: { type: "command", command: "prettier --write ." },
        },
        {
          name: "fix",
          trigger: "PostFileSave",
          action: { type: "command", command: "eslint . --fix" },
        },
      ],
    }),
    ".kiro/steering/p.md": "# P\n\n## Rules\nNever commit secrets.\n",
    "AGENTS.md": "# a\n",
  };

  test("the report prints spec documents and progress", () => {
    const md = withRepo(files, (_r, dir) =>
      renderEvaluationReport(runAdoptionEvaluation(dir, NOW)),
    );
    assert.ok(md.includes("### spec の文書と進行度"));
    assert.match(
      md,
      /\.kiro\/specs\/one \| あり \| あり \| あり \| 進行中（1\/2）/,
    );
    assert.match(md, /Rules\] L3-4/);
  });

  test("the JSON carries spec info, detail, lines, conflictCandidate and auxiliary", () => {
    const j = withRepo(
      files,
      (_r, dir) =>
        evaluationJson(runAdoptionEvaluation(dir, NOW)) as {
          adoption: {
            auxiliary: unknown[];
            decisionRule: string;
            inventory: {
              path: string;
              section: string | null;
              spec: unknown;
              detail: string[];
              lines: number[] | null;
              conflictCandidate: boolean | null;
              confidenceDetail: { tool: string[]; target: string[] };
            }[];
          };
        },
    );
    const inv = j.adoption.inventory;
    const spec = inv.find((x) => x.path === ".kiro/specs/one");
    assert.deepEqual(spec?.spec, {
      requirements: true,
      design: true,
      tasks: true,
      progress: { done: 1, total: 2 },
      stage: "進行中",
    });
    const rules = inv.find((x) => x.section === "Rules");
    assert.deepEqual(rules?.lines, [3, 4]);
    assert.ok((rules?.detail.length ?? 0) > 0);
    const fmt = inv.find((x) => x.section === "fmt");
    assert.equal(fmt?.conflictCandidate, true);
    assert.ok(fmt?.confidenceDetail.tool.length);
    assert.ok(Array.isArray(j.adoption.auxiliary));
    assert.match(j.adoption.decisionRule, /閾値は使わない/);
  });

  test("the decision wording says what actually decides the verdict", () => {
    const md = withRepo(files, (_r, dir) =>
      renderEvaluationReport(runAdoptionEvaluation(dir, NOW)),
    );
    assert.ok(!md.includes("件数は表示のみで、判定には使っていない"));
    assert.match(md, /0 件かどうか/);
    assert.match(md, /同一 steering に 2 件以上/);
  });

  test("CLI asset count matches its breakdown; out-of-scope Codex is counted apart", () => {
    const out: string[] = [];
    withRepo(files, (_r, dir) =>
      main([dir], {
        out: (s) => out.push(s),
        err: () => {},
        now: () => NOW,
      }),
    );
    const line = out
      .join("\n")
      .split("\n")
      .find((l) => l.includes("資産:"));
    assert.ok(line);
    const total = Number(/資産: (\d+) 件/.exec(line)?.[1]);
    const sum = [...line.matchAll(/=(\d+)/g)].reduce(
      (n, m) => n + Number(m[1]),
      0,
    );
    assert.equal(total, sum);
    assert.match(line, /別に対象外の検出 1 件/);
  });

  test("the legacy part of the JSON says it is the old premise", () => {
    const j = withRepo(
      files,
      (_r, dir) =>
        evaluationJson(runAdoptionEvaluation(dir, NOW)) as Record<
          string,
          unknown
        >,
    );
    assert.equal(j.verdictPremise, "legacy-axis-score");
    assert.match(String(j.verdictPremiseNote), /旧前提/);
    assert.ok("adoption" in j);
    assert.ok(
      ["adopt", "partial", "not-yet", "cannot-judge"].includes(
        String(j.verdictKey),
      ),
    );
  });

  test("one diagnosis feeds both layers and the legacy result is identical to runEvaluation", () => {
    // toJson reads only the legacy fields, so the extra `adoption` is ignored.
    assert.deepEqual(
      toJson(runAdoptionEvaluation(FIXTURE, NOW)),
      toJson(runEvaluation(FIXTURE, NOW)),
    );
    withRepo(
      {
        "package.json": PKG,
        ".kiro/steering/tech.md": "Node 14 を使う。\n",
        ".kiro/agents/bad.json": "{oops",
      },
      (_r, dir) =>
        assert.deepEqual(
          toJson(runAdoptionEvaluation(dir, NOW)),
          toJson(runEvaluation(dir, NOW)),
        ),
    );
  });

  test("the version file of aidlc/ is chosen deterministically (shallowest first)", () => {
    const files = {
      "package.json": PKG,
      "aidlc/z/deep/aidlc-version.ts":
        'export const AIDLC_VERSION = "2.9.0";\n',
      "aidlc/aidlc-version.ts": 'export const AIDLC_VERSION = "2.11.4";\n',
      "aidlc/VERSION": "2.10.0\n",
    };
    const a = run(files);
    assert.equal(a.aidlc.version, "2.11.4");
    assert.equal(a.aidlc.source, "aidlc/aidlc-version.ts");
    assert.deepEqual([...a.aidlc.versions].sort(), [
      "2.10.0",
      "2.11.4",
      "2.9.0",
    ]);
    assert.equal(a.aidlc.mismatch, true);
    assert.match(a.aidlc.note ?? "", /複数の版候補/);
    // Same input, same answer.
    assert.deepEqual(run(files).aidlc, a.aidlc);
  });
});
