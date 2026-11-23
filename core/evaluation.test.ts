import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { main } from "./evaluate-cli.ts";
import { renderEvaluationReport } from "./evaluate-report.ts";
import {
  checkReviewSystem,
  checkTestFoundation,
  classifyAsset,
  computeDifficulty,
  computeVerdict,
  projectScore,
  excludedCount,
  evaluateFindings,
  runEvaluation,
  scoreFindings,
  toJson,
} from "./evaluation.ts";
import type { EvalFinding } from "./evaluation.ts";
import { openRepo } from "./repo.ts";
import { runAdoptionEvaluation } from "./adoption.ts";
import { withLinkedRepo, withOutside, withRepo } from "./test-helpers.ts";
import type { Severity } from "./types.ts";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const FIXTURE = join(ROOT, "fixtures", "healthy-mini");

const f = (
  id: string,
  severity: Severity,
  file?: string,
  value?: string,
  title = id,
): EvalFinding => ({
  id,
  severity,
  title,
  meaning: "m",
  evidence: file ? [{ file, value }] : [{ note: "n" }],
});

describe("scoring", () => {
  test("deductions: death -40, sign -15, info 0, floored at 0", () => {
    assert.equal(
      scoreFindings([
        f("a", "death-cause-likely"),
        f("b", "sign"),
        f("c", "info"),
      ]),
      45,
    );
    assert.equal(
      scoreFindings([
        f("a", "death-cause-likely"),
        f("b", "death-cause-likely"),
        f("c", "death-cause-likely"),
      ]),
      0,
    );
    assert.equal(scoreFindings([f("a", "info")]), 100);
  });
  test("all no-material (or empty) yields null, never 0", () => {
    assert.equal(
      scoreFindings([f("a", "no-material"), f("b", "no-material")]),
      null,
    );
    assert.equal(scoreFindings([f("a", "no-material"), f("b", "sign")]), 85);
  });
  test("projection resolves death/sign, keeps null", () => {
    assert.equal(
      projectScore([
        f("a", "death-cause-likely"),
        f("b", "sign"),
        f("c", "info"),
      ]),
      100,
    );
    assert.equal(projectScore([f("a", "sign")]), 100);
    assert.equal(projectScore([f("a", "no-material")]), null);
  });
});

describe("per-check-id deduction caps", () => {
  const many = (n: number, id: string, sev: Severity) =>
    Array.from({ length: n }, () => f(id, sev));
  test("20 specs each with only an R2 sign: requirements axis = 85", () => {
    const res = evaluateFindings(
      many(20, "R2", "sign").map((x) => ({ ...x, axis: "requirements" })),
      { tests: [], review: [] },
      [],
    );
    const req = res.axes.find((a) => a.key === "requirements");
    assert.equal(req?.score, 85);
    assert.equal(req?.projected, 100);
    assert.equal(req?.excluded, 19);
    assert.match(
      renderEvaluationReport({
        ...res,
        target: "t",
        repoName: "t",
        timestamp: "x",
        targetState: "s",
      }),
      /スコア算入外の重複指摘: 19件（同一チェックIDの繰り返し）/,
    );
  });
  test("three same-id death findings stop at -80", () => {
    assert.equal(scoreFindings(many(3, "R2", "death-cause-likely")), 20);
    assert.equal(scoreFindings(many(2, "R2", "death-cause-likely")), 20);
    assert.equal(excludedCount(many(3, "R2", "death-cause-likely")), 1);
    assert.equal(projectScore(many(3, "R2", "death-cause-likely")), 100);
  });
  test("different check ids still add up; info is never capped or counted", () => {
    assert.equal(
      scoreFindings([
        ...many(3, "R2", "death-cause-likely"),
        ...many(4, "R4", "sign"),
        ...many(5, "R9", "info"),
      ]),
      5,
    );
    assert.equal(
      excludedCount([...many(5, "R9", "info"), f("x", "no-material")]),
      0,
    );
  });
  test("no excluded line in the report when nothing is capped", () => {
    const res = evaluateFindings([], { tests: [], review: [] }, []);
    const md = renderEvaluationReport({
      ...res,
      target: "t",
      repoName: "t",
      timestamp: "x",
      targetState: "s",
    });
    assert.doesNotMatch(md, /スコア算入外の重複指摘/);
    assert.ok(md.includes("繰り返し回数は測らない"));
  });
  test("dead-memo-equivalent axis scores are unchanged: 0/0/25/85/85, まだ早い", () => {
    const sevs = (ids: string[], sev: Severity) => ids.map((i) => f(i, sev));
    const conventions = [
      ...sevs(["C2", "C2"], "death-cause-likely"),
      ...sevs(["C1", "C3"], "sign"),
    ];
    const requirements = [
      ...sevs(["R2", "R5"], "death-cause-likely"),
      ...sevs(["R3", "R4"], "sign"),
    ];
    const harness = sevs(["H1", "H2", "H3", "H4", "H5"], "sign");
    const scores = {
      conventions: scoreFindings(conventions),
      requirements: scoreFindings(requirements),
      harness: scoreFindings(harness),
      tests: 85,
      review: 85,
    };
    assert.deepEqual(scores, {
      conventions: 0,
      requirements: 0,
      harness: 25,
      tests: 85,
      review: 85,
    });
    assert.equal(computeVerdict(scores).label, "まだ早い");
  });
  test("healthy-mini stays 導入推奨 with unchanged axis scores", () => {
    const res = runEvaluation(FIXTURE, new Date("2026-11-10T00:00:00Z"));
    assert.equal(res.verdict.label, "導入推奨");
    assert.equal(res.verdict.key, "adopt");
    assert.deepEqual(
      res.axes.map((a) => a.score),
      [100, 100, 85, 70, 85],
    );
  });
});

describe("verdict", () => {
  const all = (v: number) => ({
    conventions: v,
    requirements: v,
    harness: v,
    tests: v,
    review: v,
  });
  test("adopt when every scored axis >= 70; null axes excluded", () => {
    assert.equal(computeVerdict(all(70)).key, "adopt");
    const v = computeVerdict({ ...all(90), review: null });
    assert.equal(v.key, "adopt");
    assert.ok(
      v.reasons.some(
        (r) => r.includes("判定材料なし") && r.includes("レビュー体制"),
      ),
    );
  });
  test("not-yet via conventions/tests < 40", () => {
    const v = computeVerdict({ ...all(100), tests: 39 });
    assert.equal(v.key, "not-yet");
    assert.equal(v.influential, "tests");
    assert.equal(
      computeVerdict({ ...all(100), conventions: 20 }).key,
      "not-yet",
    );
    assert.equal(computeVerdict({ ...all(100), tests: 40 }).key, "partial");
  });
  test("not-yet via three axes < 70", () => {
    const v = computeVerdict({
      ...all(100),
      requirements: 55,
      harness: 60,
      review: 69,
    });
    assert.equal(v.key, "not-yet");
    assert.match(v.reasons[0] as string, /3 つ以上/);
  });
  test("cannot-judge only when no axis is scored", () => {
    const none = {
      conventions: null,
      requirements: null,
      harness: null,
      tests: null,
      review: null,
    };
    assert.equal(computeVerdict(none).key, "cannot-judge");
    assert.equal(computeVerdict({}).label, "判定不能");
    assert.equal(computeVerdict({ ...none, review: 50 }).key, "partial");
  });
  test("partial otherwise (two axes < 70, none < 40)", () => {
    assert.equal(
      computeVerdict({ ...all(100), requirements: 55, harness: 60 }).key,
      "partial",
    );
    // a null axis does not count toward the 3-axes rule
    assert.equal(
      computeVerdict({
        ...all(100),
        requirements: 55,
        harness: 60,
        review: null,
      }).key,
      "partial",
    );
  });
});

describe("migration classification", () => {
  const st = ".kiro/steering/tech.md";
  test("keep: no findings, or info only", () => {
    assert.equal(classifyAsset(st, []).classification, "keep");
    assert.equal(
      classifyAsset(st, [f("C3", "info", st)]).classification,
      "keep",
    );
  });
  test("auto: agent with only H2 v2-style info", () => {
    const a = ".kiro/agents/dev.json";
    const h2 = f("H2", "info", a, 'top-level key "allowedTools"');
    const r = classifyAsset(a, [h2]);
    assert.equal(r.classification, "auto");
    assert.deepEqual(r.evidence, ["H2"]);
  });
  test("auto excluded by web_* / useLegacyMcpJson (manual)", () => {
    const a = ".kiro/agents/dev.json";
    const v2 = f("H2", "info", a, 'top-level key "allowedTools"');
    assert.equal(
      classifyAsset(a, [v2, f("H2", "sign", a, 'allowedTools: "web_search"')])
        .classification,
      "manual",
    );
    assert.equal(
      classifyAsset(a, [v2, f("H2", "sign", a, "useLegacyMcpJson: true")])
        .classification,
      "manual",
    );
  });
  test("manual: sign/death such as C3, H3 trigger, H4 command", () => {
    assert.equal(
      classifyAsset(st, [f("C3", "sign", st, "docs/x.md")]).classification,
      "manual",
    );
    assert.equal(
      classifyAsset(".kiro/hooks/h.json", [
        f("H3", "sign", ".kiro/hooks/h.json", "trigger"),
      ]).classification,
      "manual",
    );
    assert.equal(
      classifyAsset(".kiro/settings/mcp.json", [
        f("H4", "death-cause-likely", ".kiro/settings/mcp.json"),
      ]).classification,
      "manual",
    );
  });
  test("C1 (collection-level) alone does not drive classification", () => {
    assert.equal(
      classifyAsset(st, [f("C1", "sign", st)]).classification,
      "keep",
    );
  });
  test("C1 listing present steering files: product keep, tech discard", () => {
    const product = ".kiro/steering/product.md";
    const c1: EvalFinding = {
      ...f("C1", "sign", product),
      evidence: [
        { file: product, value: "present" },
        { file: st, value: "present" },
      ],
    };
    const c2 = (n: string) => f("C2", "death-cause-likely", st, n);
    const all = [c1, c2("a"), c2("b"), c2("c")];
    assert.equal(classifyAsset(product, all).classification, "keep");
    assert.equal(classifyAsset(st, all).classification, "discard");
  });
  test("discard: steering with two C2 contradictions, but one is manual", () => {
    const c2 = (n: string) => f("C2", "death-cause-likely", st, n);
    assert.equal(
      classifyAsset(st, [c2("a"), c2("b")]).classification,
      "discard",
    );
    assert.equal(classifyAsset(st, [c2("a")]).classification, "manual");
    // C2 contradictions in a non-steering asset do not trigger discard
    assert.equal(
      classifyAsset(".kiro/agents/x.json", [
        f("C2", "death-cause-likely", ".kiro/agents/x.json"),
        f("C2", "death-cause-likely", ".kiro/agents/x.json"),
      ]).classification,
      "manual",
    );
  });
  test("discard: unparseable asset (H1)", () => {
    const a = ".kiro/agents/bad.json";
    const r = classifyAsset(a, [
      f(
        "H1",
        "death-cause-likely",
        a,
        "Unexpected token",
        `${a} がJSONとしてparseできない`,
      ),
    ]);
    assert.equal(r.classification, "discard");
    assert.deepEqual(r.evidence, ["H1"]);
  });
});

describe("difficulty", () => {
  test("thresholds", () => {
    assert.equal(computeDifficulty(0, 0).level, "低");
    assert.equal(computeDifficulty(1, 0).level, "中");
    assert.equal(computeDifficulty(2, 1).level, "中");
    assert.equal(computeDifficulty(3, 1).level, "高");
    assert.equal(computeDifficulty(0, 5).level, "高");
    assert.match(
      computeDifficulty(2, 1).rationale,
      /手作業が要る 2 件 \+ 破棄すべき 1 件 = 3 件/,
    );
  });
});

describe("test foundation / review probes", () => {
  const ids = (x: EvalFinding[]) => x.map((y) => `${y.id}:${y.severity}`);
  test("no test script and no files: single death finding", () => {
    withRepo({ "package.json": '{"scripts":{"build":"x"}}' }, (r) => {
      assert.deepEqual(ids(checkTestFoundation(r)), [
        "T1:death-cause-likely",
        "T3:sign",
        "T4:info",
      ]);
    });
  });
  test("script without test files is a sign; CI and build clear signs", () => {
    withRepo(
      {
        "package.json": '{"scripts":{"test":"x","build":"y"}}',
        ".github/workflows/ci.yml": "on: push",
      },
      (r) => {
        assert.deepEqual(ids(checkTestFoundation(r)), [
          "T2:sign",
          "T3:info",
          "T4:info",
        ]);
      },
    );
    withRepo(
      {
        "package.json": '{"scripts":{"test":"x","build":"y"}}',
        "a.test.ts": "",
        ".github/workflows/ci.yaml": "",
      },
      (r) => {
        assert.equal(scoreFindings(checkTestFoundation(r)), 100);
      },
    );
  });
  test("no package.json: no material, unless test files exist", () => {
    withRepo({ "README.md": "x" }, (r) =>
      assert.equal(scoreFindings(checkTestFoundation(r)), null),
    );
    withRepo({ "tests/a.py": "" }, (r) =>
      assert.deepEqual(ids(checkTestFoundation(r)), ["T2:info"]),
    );
  });
  test("review: none / one / two kinds, and no-material without steering", () => {
    withRepo({ ".kiro/steering/a.md": "hello" }, (r) =>
      assert.deepEqual(ids(checkReviewSystem(r)), ["V1:sign"]),
    );
    withRepo({ ".kiro/steering/a.md": "PRのレビューを行う" }, (r) =>
      assert.deepEqual(ids(checkReviewSystem(r)), ["V1:sign"]),
    );
    withRepo(
      { ".kiro/steering/a.md": "approval needed", CODEOWNERS: "* @x" },
      (r) => assert.deepEqual(ids(checkReviewSystem(r)), ["V1:info"]),
    );
    withRepo(
      {
        ".github/pull_request_template.md": "x",
        "docs/reviews/1.md": "x",
        ".kiro/steering/a.md": "x",
      },
      (r) => assert.deepEqual(ids(checkReviewSystem(r)), ["V1:info"]),
    );
    withRepo({ "README.md": "x" }, (r) =>
      assert.equal(scoreFindings(checkReviewSystem(r)), null),
    );
  });
  test("review keyword respects word boundaries ('preview' is not 'review')", () => {
    const steeringKinds = (text: string): number => {
      let n = 0;
      withRepo({ ".kiro/steering/a.md": text, CODEOWNERS: "* @x" }, (r) => {
        const f = checkReviewSystem(r)[0];
        n =
          f?.evidence.filter((e) => e.note?.startsWith("steering")).length ?? 0;
      });
      return n;
    };
    // preview-only (and similar substrings) must not fire the steering signal
    for (const t of ["preview the page", "Previews and PREVIEW", "disapproval"])
      assert.equal(steeringKinds(t), 0, t);
    withRepo(
      { ".kiro/steering/a.md": "preview only", CODEOWNERS: "* @x" },
      (r) => assert.deepEqual(ids(checkReviewSystem(r)), ["V1:sign"]),
    );
    // genuine review/approval wording still fires
    for (const t of [
      "do a code review",
      "Review.",
      "(review)",
      "reviews and reviewers",
      "peer-reviewed",
      "reviewing PRs",
      "Approval needed",
      "approvals",
      "preview then review",
      "PRのレビューを行う",
      "承認が必要",
      "プレビューのレビュー",
    ])
      assert.equal(steeringKinds(t), 1, t);
    withRepo(
      { ".kiro/steering/a.md": "code review", CODEOWNERS: "* @x" },
      (r) => assert.deepEqual(ids(checkReviewSystem(r)), ["V1:info"]),
    );
  });
});

describe("end to end", () => {
  test("a dead repo is まだ早い with discard + plan ordering", () => {
    withRepo(
      {
        "package.json": '{"type":"module","engines":{"node":">=22"}}',
        ".kiro/steering/tech.md":
          "Node 14 を使う。\nCommonJS (require) を使う。\n",
        ".kiro/agents/bad.json": "{oops",
      },
      (_r, dir) => {
        const res = runEvaluation(dir, new Date("2026-01-01T00:00:00Z"));
        assert.equal(res.verdict.key, "not-yet");
        assert.ok(
          res.migration.plan.some(
            (p) => p.owner === "人" && /基盤を先に直す/.test(p.step),
          ),
        );
        assert.equal(res.migration.plan.at(-1)?.owner, "自動");
        assert.equal(
          res.migration.assets.find((a) => a.path === ".kiro/agents/bad.json")
            ?.classification,
          "discard",
        );
        const md = renderEvaluationReport(res);
        for (const h of [
          "## 導入適性の判定",
          "## 軸別の評価",
          "## 導入前に直すべきこと",
          "## 移行診断",
          "### 移行計画",
        ])
          assert.ok(md.includes(h), h);
        assert.ok(!md.includes("投影"), "Markdown must not show projections");
        assert.match(md, /何も変更/);
        const j = toJson(res) as {
          axes: unknown[];
          verdict: string;
          migration: { plan: unknown[] };
        };
        assert.equal(j.axes.length, 5);
        assert.equal(j.verdict, "まだ早い");
        const jx = j as unknown as {
          excluded: number;
          axes: { excluded: number; projected: unknown }[];
        };
        assert.equal(
          jx.excluded,
          jx.axes.reduce((n, a) => n + a.excluded, 0),
        );
        assert.ok(jx.axes.every((a) => "projected" in a));
      },
    );
  });
});

describe("end to end: links out of the target (Issue #122)", () => {
  const TOKEN = "OUTSIDE_SKILL_e81c";
  const at = new Date("2026-01-01T00:00:00Z");

  test("outside directory links are absent from the inventory and passed through as the note", () => {
    const files = {
      "package.json": '{"type":"module","engines":{"node":">=22"}}',
      ".kiro/steering/product.md": "# Product\nA CLI.\n",
    };
    const outsideFiles = {
      [`skills/${TOKEN}-skill/SKILL.md`]: "# s\n",
      [`rules/${TOKEN}.md`]: `# ${TOKEN}\n`,
    };
    /** The legacy JSON without its absolute target path. */
    const legacy = (dir: string): string =>
      JSON.stringify({
        ...(toJson(runEvaluation(dir, at)) as object),
        target: "",
      });
    withOutside(outsideFiles, (out) => {
      const clean = withRepo(files, (_r, dir) => ({
        evaluation: legacy(dir),
        adoption: runAdoptionEvaluation(dir, at),
      }));
      assert.equal("outsideLinks" in clean.adoption, false);
      withLinkedRepo(
        files,
        {
          ".claude/skills": join(out, "skills"),
          ".kiro/steering/shared": join(out, "rules"),
        },
        (_r, dir) => {
          const note = {
            paths: [".claude/skills", ".kiro/steering/shared"],
            omitted: 0,
          };
          const ev = runEvaluation(dir, at);
          assert.deepEqual(ev.outsideLinks, note);
          assert.equal(legacy(dir), clean.evaluation);
          const ad = runAdoptionEvaluation(dir, at);
          assert.deepEqual(ad.outsideLinks, note);
          assert.ok(
            ad.adoption.inventory.every(
              (a) => !a.path.startsWith(".claude/skills/"),
            ),
          );
          assert.doesNotMatch(JSON.stringify(ad), new RegExp(TOKEN));
          assert.ok(!JSON.stringify(ad).includes(out));
          assert.equal(
            JSON.stringify(ad.adoption),
            JSON.stringify(clean.adoption.adoption),
          );
        },
      );
    });
  });
});

function snapshot(dir: string): string {
  const repo = openRepo(dir);
  const h = createHash("sha256");
  for (const p of repo.walk("")) {
    h.update(p);
    h.update(readFileSync(join(dir, p)));
  }
  return h.digest("hex");
}

describe("CLI", () => {
  const run = (argv: string[]) => {
    const out: string[] = [];
    const err: string[] = [];
    const code = main(argv, {
      out: (s) => out.push(s),
      err: (s) => err.push(s),
      now: () => new Date("2026-11-10T00:00:00Z"),
    });
    return { code, out: out.join("\n"), err: err.join("\n") };
  };
  test("smoke: healthy-mini is never まだ早い and fixture is untouched", () => {
    const tmp = mkdtempSync(join(tmpdir(), "wd-eval-"));
    try {
      const before = snapshot(FIXTURE);
      const r = run([
        FIXTURE,
        "--out",
        join(tmp, "r.md"),
        "--json",
        join(tmp, "r.json"),
      ]);
      assert.equal(r.code, 0, r.err);
      assert.equal(snapshot(FIXTURE), before);
      const j = JSON.parse(readFileSync(join(tmp, "r.json"), "utf8")) as {
        verdict: string;
        verdictReasons: string[];
        target: string;
        timestamp: string;
      };
      assert.ok(["導入推奨", "部分導入"].includes(j.verdict), j.verdict);
      assert.ok(j.verdictReasons.length > 0);
      assert.match(readFileSync(join(tmp, "r.md"), "utf8"), /report-only/);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
  test("rejects --out / --json inside the target and writes nothing", () => {
    const a = run([FIXTURE, "--out", join(FIXTURE, "x.md")]);
    const b = run([FIXTURE, "--json", join(FIXTURE, "x.json")]);
    assert.equal(a.code, 2);
    assert.equal(b.code, 2);
    assert.ok(
      !existsSync(join(FIXTURE, "x.md")) &&
        !existsSync(join(FIXTURE, "x.json")),
    );
  });
  test("usage and IO errors are non-zero; plain run exits 0", () => {
    assert.equal(run([]).code, 2);
    assert.equal(run(["--bogus"]).code, 2);
    assert.equal(run(["/nonexistent/path/zzz"]).code, 1);
    assert.equal(run([FIXTURE]).code, 0);
  });
});

test("CLI summary does not print projected scores (nor does the Markdown report)", async () => {
  const { main } = await import("./evaluate-cli.ts");
  const out: string[] = [];
  withRepo({ "README.md": "x" }, (_r, dir) => {
    assert.equal(main([dir], { out: (s) => out.push(s), err: () => {} }), 0);
  });
  assert.ok(!out.join("\n").includes("投影"));
});

describe("entry gate: no diagnostic material (Issue #36)", () => {
  const NOW = new Date("2026-01-01T00:00:00Z");
  const allNull = (files: Record<string, string>): void => {
    withRepo(files, (_r, dir) => {
      const res = runEvaluation(dir, NOW);
      assert.equal(res.verdict.key, "cannot-judge");
      for (const a of res.axes) {
        assert.equal(a.score, null, a.key);
        assert.equal(a.projected, null, a.key);
      }
    });
  };

  test("a completely empty directory is cannot-judge with every axis null", () => {
    allNull({});
  });

  test("only README / LICENSE / .gitignore is cannot-judge", () => {
    allNull({ README: "x", LICENSE: "MIT", ".gitignore": "dist\n" });
    allNull({ "README.md": "x", "docs/LICENSE.md": "MIT" });
  });

  test("a few real files without .kiro is scored normally", () => {
    withRepo(
      { "package.json": "{}", "src/index.ts": "export {};\n" },
      (_r, dir) => {
        const res = runEvaluation(dir, NOW);
        assert.notEqual(res.verdict.key, "cannot-judge");
        assert.equal(res.axes.find((a) => a.key === "conventions")?.score, 60);
        assert.equal(res.axes.find((a) => a.key === "requirements")?.score, 60);
      },
    );
  });

  test("a repo with only a steering file is scored normally", () => {
    withRepo({ ".kiro/steering/product.md": "# p\n" }, (_r, dir) => {
      const res = runEvaluation(dir, NOW);
      assert.notEqual(res.verdict.key, "cannot-judge");
      assert.ok(res.axes.some((a) => typeof a.score === "number"));
    });
  });

  test("a repo with only a spec is scored normally", () => {
    withRepo(
      { ".kiro/specs/a/requirements.md": "# r\n", "src/a.ts": "export {};\n" },
      (_r, dir) => {
        assert.notEqual(runEvaluation(dir, NOW).verdict.key, "cannot-judge");
      },
    );
  });

  test("healthy-mini fixture is unchanged (adopt)", () => {
    const res = runEvaluation(FIXTURE, NOW);
    assert.equal(res.verdict.key, "adopt");
    assert.deepEqual(
      res.axes.map((a) => [a.key, a.score, a.projected]),
      [
        ["conventions", 100, 100],
        ["requirements", 100, 100],
        ["harness", 85, 100],
        ["tests", 70, 100],
        ["review", 85, 100],
      ],
    );
  });
});

describe("cannot-judge rendering and empty .kiro boundary (Issue #36)", () => {
  const NOW = new Date("2026-01-01T00:00:00Z");
  const noDeathCause = (res: ReturnType<typeof runEvaluation>): void => {
    const md = renderEvaluationReport(res);
    assert.ok(!md.includes("[死因濃厚]"), md);
    assert.ok(!md.includes("弱い軸の基盤を直す"), md);
    assert.ok(md.includes("判定不能"));
    assert.ok(md.includes("死因としては数えていない"));
    for (const a of res.axes)
      for (const f of a.findings) assert.equal(f.severity, "no-material");
    assert.ok(res.migration.plan.some((p) => p.step.includes("判定不能")));
  };

  test("empty directory report has no 死因濃厚 and explains cannot-judge", () => {
    withRepo({}, (_r, dir) => noDeathCause(runEvaluation(dir, NOW)));
  });

  test("README-only report has no 死因濃厚 and explains cannot-judge", () => {
    withRepo({ "README.md": "x" }, (_r, dir) =>
      noDeathCause(runEvaluation(dir, NOW)),
    );
  });

  test("scored repos still render 死因濃厚 (rendering change is scoped)", () => {
    withRepo(
      { "package.json": "{}", "src/i.ts": "export {};\n" },
      (_r, dir) => {
        const md = renderEvaluationReport(runEvaluation(dir, NOW));
        assert.ok(md.includes("C1 [死因濃厚]"));
      },
    );
  });

  test("an empty .kiro/ directory alone is cannot-judge", () => {
    withRepo({ "README.md": "x" }, (_r, dir) => {
      mkdirSync(join(dir, ".kiro/steering"), { recursive: true });
      mkdirSync(join(dir, ".kiro/specs"), { recursive: true });
      const res = runEvaluation(dir, NOW);
      assert.equal(res.verdict.key, "cannot-judge");
      assert.ok(res.axes.every((a) => a.score === null));
      noDeathCause(res);
    });
  });

  test("a file under .kiro/ (steering/product.md) is scored normally", () => {
    withRepo({ ".kiro/steering/product.md": "# p\n" }, (_r, dir) => {
      const res = runEvaluation(dir, NOW);
      assert.notEqual(res.verdict.key, "cannot-judge");
      assert.ok(res.axes.some((a) => typeof a.score === "number"));
    });
  });
});
