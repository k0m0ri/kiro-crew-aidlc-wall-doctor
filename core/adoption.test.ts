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
  runAdoptionEvaluation,
} from "./adoption.ts";
import type { AdoptionResult } from "./adoption.ts";
import { main } from "./evaluate-cli.ts";
import { renderEvaluationReport } from "./evaluate-report.ts";
import { displayClass, extractRuleLines } from "./inventory.ts";
import type { InventoryAsset } from "./inventory.ts";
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
    aidlc: { present: false, memoryFiles: [] },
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
    assert.ok(about.lines && about.lines[0] < about.lines[1] + 1);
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

  test("two C2 contradictions in one steering file is まだ無理", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/steering/tech.md":
        "# Tech\n\n## Runtime\nNode 14 を使う。\nCommonJS (require) を使う。\n",
    });
    assert.equal(a.verdict.key, "not-feasible");
    assert.equal(a.verdict.label, "まだ無理");
    assert.match(a.verdict.reasons.join("\n"), /tech\.md（2 件）/);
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

  test("H4 (missing MCP command) is a conditional human barrier", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/settings/mcp.json": JSON.stringify({
        mcpServers: { x: { command: "./bin/missing-server" } },
      }),
    });
    const h4 = a.barriers.find((b) => b.id === "H4");
    assert.equal(h4?.conditional, true);
    assert.equal(h4?.remediation, "human");
    assert.equal(a.verdict.key, "conditional");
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

  test("A2 (stack divergence) is a conditional barrier; A1/A3/A4 are not", () => {
    const a = synthetic([
      finding("A2", "sign", "ユニット間のスタック乖離"),
      finding("A1", "sign"),
      finding("A3", "sign"),
      finding("A4", "death-cause-likely"),
    ]);
    assert.equal(a.barriers.length, 1);
    assert.equal(a.barriers[0]?.id, "A2");
    assert.equal(a.barriers[0]?.conditional, true);
    assert.equal(a.verdict.key, "conditional");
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

  test("steering without package.json: C2 cannot be judged -> target-specific", () => {
    const a = run({
      "src/a.ts": "export {};\n",
      ".kiro/steering/t.md": "# T\n\n## Runtime\nNode 22.\n",
    });
    assert.equal(a.counts.unconfirmedTarget, 1);
    assert.equal(a.verdict.key, "conditional");
  });

  test("a writing hook on the same trigger is a conflict candidate, not a verdict input", () => {
    const a = run({
      "package.json": PKG,
      ".kiro/hooks/h.json": JSON.stringify({
        version: "v1",
        hooks: [
          {
            name: "fmt",
            trigger: "PostFileSave",
            action: { type: "command", command: "prettier --write ." },
          },
        ],
      }),
    });
    assert.equal(asset(a, ".kiro/hooks/h.json", "fmt").conflictCandidate, true);
    assert.equal(a.verdict.key, "adoptable");
    assert.ok(a.counts.unconfirmedTool >= 1);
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
