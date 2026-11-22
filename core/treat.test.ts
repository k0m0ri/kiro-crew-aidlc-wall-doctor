import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "node:test";
import { checkC2 } from "./checks/conventions.ts";
import { openRepo } from "./repo.ts";
import { runEvaluation } from "./evaluation.ts";
import { runDiagnosis } from "./run.ts";
import { makeRepo, withRepo } from "./test-helpers.ts";
import {
  applyTreatments,
  collectExports,
  nearMatches,
  copyRepo,
  planTechSections,
  planTreatments,
  PRESERVED_RULES_HEADING,
  renderTechMd,
  replaceIdentifier,
  TECH_MD,
} from "./treat.ts";
import {
  AIDLC_BASELINE_VERSION,
  BARRIER_KINDS,
  TARGET_HARNESS,
  countBarriers,
  runAdoptionEvaluation,
} from "./adoption.ts";
import {
  ADOPTION_RESULT_SCHEMA,
  BARRIER_RESULT_SCHEMA,
  DIAGNOSIS_MARKER,
  DIAGNOSIS_SCHEMA,
  main,
  measureAdoptionVerdict,
  measureBarriers,
  RESULT_MARKER,
  renderTreatmentReport,
} from "./treat-cli.ts";
import type { StepResult, TreatmentResultJson } from "./treat-cli.ts";

const PKG = JSON.stringify({
  name: "dead-fixture",
  type: "module",
  engines: { node: ">=22.0.0" },
  scripts: { test: "vitest run" },
  devDependencies: { typescript: "5.9.2", vitest: "3.2.4" },
});

const STALE_TECH = [
  "# Tech",
  "- Runtime: Node 16",
  "- We use CommonJS modules",
  "- Tests run with Jest",
  "",
].join("\n");

const MEMO_TS =
  "export function readMemo(id: string): string {\n  return id;\n}\n";
const MAIN_TS =
  'import { readMemo } from "./memo.ts";\n\nexport const a = readMemo("x");\nexport const b = loadMemo("y");\n';
const TSC_OUT =
  "src/main.ts(4,18): error TS2304: Cannot find name 'loadMemo'.\n";

const FILES: Record<string, string> = {
  "package.json": PKG,
  "package-lock.json": "{}",
  "tsconfig.json": JSON.stringify({
    compilerOptions: {
      target: "ES2022",
      module: "NodeNext",
      moduleResolution: "NodeNext",
      allowImportingTsExtensions: true,
      noEmit: true,
      strict: true,
    },
    include: ["src"],
  }),
  "src/memo.ts": MEMO_TS,
  "src/main.ts": MAIN_TS,
  [TECH_MD]: STALE_TECH,
};

const failing = { buildCheck: () => ({ exitCode: 2, output: TSC_OUT }) };

function hashDir(dir: string): string {
  const h = createHash("sha256");
  for (const f of openRepo(dir).walk("")) {
    h.update(f);
    h.update(readFileSync(join(dir, f)));
  }
  return h.digest("hex");
}

function withFixture(
  files: Record<string, string>,
  fn: (dir: string, tmp: string) => void,
): void {
  const { dir, cleanup } = makeRepo(files);
  const tmp = mkdtempSync(join(tmpdir(), "wall-doctor-treat-"));
  try {
    fn(dir, tmp);
  } finally {
    cleanup();
    rmSync(tmp, { recursive: true, force: true });
  }
}

describe("planTreatments", () => {
  test("proposes fix-rename-miss and rewrite-steering-tech with right targets", () => {
    withFixture(FILES, (dir) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      assert.deepEqual(
        plan.proposals.map((p) => [p.id, p.kind, p.targetFiles]),
        [
          ["t1", "fix-rename-miss", ["src/main.ts"]],
          ["t2", "rewrite-steering-tech", [TECH_MD]],
        ],
      );
      for (const p of plan.proposals) {
        assert.ok(p.description && p.sourceFindingIds.length > 0 && p.diff);
      }
      assert.match(plan.proposals[0]!.description, /loadMemo.*readMemo/);
    });
  });

  test("rename applied result replaces the stale identifier with the export", () => {
    withFixture(FILES, (dir, tmp) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      const copy = join(tmp, "copy");
      applyTreatments(plan, ["t1"], dir, copy);
      const out = readFileSync(join(copy, "src/main.ts"), "utf8");
      assert.ok(!out.includes("loadMemo"));
      assert.ok(out.includes('export const b = readMemo("y");'));
      // not approved: steering untouched
      assert.equal(readFileSync(join(copy, TECH_MD), "utf8"), STALE_TECH);
      // source never modified
      assert.equal(readFileSync(join(dir, "src/main.ts"), "utf8"), MAIN_TS);
    });
  });

  test("real tsc build check finds the stale identifier in a scratch copy", () => {
    withFixture(FILES, (dir) => {
      const plan = planTreatments(runDiagnosis(dir));
      const t = plan.proposals.find((p) => p.kind === "fix-rename-miss");
      assert.ok(t, "rename proposal from real tsc output");
      assert.deepEqual(t.edits, [
        {
          file: "src/main.ts",
          op: "replace-identifier",
          from: "loadMemo",
          to: "readMemo",
        },
      ]);
    });
  });

  test("ambiguous or absent rename target proposes nothing (manual)", () => {
    const ambiguous = {
      ...FILES,
      "src/memo.ts": `${MEMO_TS}export function loadMemos(): void {}\nexport function loadMemoX(): void {}\n`,
    };
    withFixture(ambiguous, (dir) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      assert.ok(!plan.proposals.some((p) => p.kind === "fix-rename-miss"));
      assert.match(plan.manual[0]!.reason, /ambiguous/);
    });
    withFixture(
      { ...FILES, "src/memo.ts": "export const zzz = 1;\n" },
      (dir) => {
        const plan = planTreatments(runDiagnosis(dir), failing);
        assert.ok(!plan.proposals.some((p) => p.kind === "fix-rename-miss"));
        assert.match(
          plan.manual[0]!.reason,
          /no unused import or exported symbol/,
        );
      },
    );
  });

  test("unused import in the failing file wins over tsc's suggestion-like symbol", () => {
    const files = {
      ...FILES,
      "src/memo.ts":
        "export function formatMemoLine(m: string): string {\n  return m;\n}\n",
      "src/other.ts":
        "export function formatMemos(m: string[]): string {\n  return m.join();\n}\n",
      "src/main.ts":
        'import { formatMemoLine } from "./memo.ts";\n\nexport const a = formatMemo("x");\n',
    };
    const out =
      "src/main.ts(3,18): error TS2552: Cannot find name 'formatMemo'. Did you mean 'formatMemos'?\n";
    withFixture(files, (dir) => {
      const plan = planTreatments(runDiagnosis(dir), {
        buildCheck: () => ({ exitCode: 2, output: out }),
      });
      const t = plan.proposals.find((p) => p.kind === "fix-rename-miss");
      assert.ok(t, "rename proposal");
      assert.deepEqual(t.edits, [
        {
          file: "src/main.ts",
          op: "replace-identifier",
          from: "formatMemo",
          to: "formatMemoLine",
        },
      ]);
    });
  });

  test("proposals carry sequential ids plus a stable key; --approve accepts both", () => {
    withFixture(FILES, (dir, tmp) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      assert.deepEqual(
        plan.proposals.map((p) => p.id),
        ["t1", "t2"],
      );
      assert.ok(plan.proposals.every((p) => p.key && p.key !== p.id));
      const r = applyTreatments(
        plan,
        [plan.proposals[0]!.key],
        dir,
        join(tmp, "c"),
      );
      assert.deepEqual(
        r.applied.map((p) => p.id),
        ["t1"],
      );
    });
  });

  test("steering rewrite contains only measured facts, not the stale ones", () => {
    withFixture(FILES, (dir, tmp) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      const copy = join(tmp, "copy");
      applyTreatments(plan, ["t2"], dir, copy);
      const md = readFileSync(join(copy, TECH_MD), "utf8");
      assert.match(md, />=22\.0\.0/);
      assert.match(md, /ESM/);
      assert.match(md, /vitest/);
      assert.match(md, /TypeScript `5\.9\.2`/);
      assert.match(md, /npm \(package-lock\.json present\)/);
      assert.doesNotMatch(md, /Node 16|CommonJS|Jest/i);
    });
  });

  test("unmeasurable facts are omitted, not guessed", () => {
    const files = {
      "package.json": JSON.stringify({ name: "x", type: "module" }),
      [TECH_MD]: "- Node 16\n- Jest\n- ESM is not used; CommonJS only\n",
    };
    withFixture(files, (dir) => {
      const md = (
        planTreatments(runDiagnosis(dir), failing).proposals.find(
          (p) => p.kind === "rewrite-steering-tech",
        )?.edits[0] as { content: string } | undefined
      )?.content;
      if (md === undefined) return; // no C2 death cause: nothing proposed is also fine
      assert.doesNotMatch(
        md,
        /Node\.js|TypeScript|Test framework|Package manager/,
      );
    });
  });

  test("no proposals for a healthy repo", () => {
    withFixture(
      {
        ...FILES,
        [TECH_MD]: "- ESM\n- vitest\n- Node 22\n",
        "src/main.ts": MEMO_TS,
      },
      (dir) => {
        const plan = planTreatments(runDiagnosis(dir), {
          buildCheck: () => ({ exitCode: 0, output: "" }),
        });
        assert.deepEqual(plan.proposals, []);
      },
    );
  });
});

describe("helpers", () => {
  test("collectExports / nearMatches", () => {
    const { repo, cleanup } = makeRepo({
      "a.ts": "export function foo() {}\nexport { x as bar, baz };\n",
    });
    try {
      const ex = collectExports(repo);
      assert.deepEqual([...ex].sort(), ["bar", "baz", "foo"]);
      assert.deepEqual(nearMatches("fooo", ex), ["foo"]);
      assert.deepEqual(nearMatches("totally", ex), []);
    } finally {
      cleanup();
    }
  });
});

describe("safety", () => {
  test("without approval the copy is byte-identical to the source", () => {
    withFixture(FILES, (dir, tmp) => {
      const before = hashDir(dir);
      const plan = planTreatments(runDiagnosis(dir), failing);
      assert.ok(plan.proposals.length > 0);
      const copy = join(tmp, "copy");
      const r = applyTreatments(plan, [], dir, copy);
      assert.equal(r.applied.length, 0);
      assert.equal(hashDir(copy), before);
      assert.equal(hashDir(dir), before);
    });
  });

  test("copy excludes node_modules and .git; target never modified after apply", () => {
    withFixture(
      {
        ...FILES,
        "node_modules/x/i.js": "1",
        ".git/HEAD": "ref: refs/heads/m\n",
      },
      (dir, tmp) => {
        const before = hashDir(dir);
        const plan = planTreatments(runDiagnosis(dir), failing);
        const copy = join(tmp, "copy");
        applyTreatments(plan, ["t1", "t2"], dir, copy);
        assert.ok(!existsSync(join(copy, "node_modules")));
        assert.ok(!existsSync(join(copy, ".git")));
        assert.equal(hashDir(dir), before);
      },
    );
  });

  test("rejects unknown ids and copy dirs inside the target", () => {
    withFixture(FILES, (dir, tmp) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      assert.throws(
        () => applyTreatments(plan, ["t9"], dir, join(tmp, "c")),
        /unknown/,
      );
      assert.throws(
        () => applyTreatments(plan, [], dir, join(dir, "c")),
        /outside/,
      );
    });
  });
});

describe("CLI", () => {
  const io = () => {
    const o: string[] = [];
    const e: string[] = [];
    return {
      o,
      e,
      io: { out: (s: string) => o.push(s), err: (s: string) => e.push(s) },
    };
  };

  test("dry-run prints proposals, exits 0, creates no copy", () => {
    withFixture(FILES, (dir, tmp) => {
      const c = io();
      const copy = join(tmp, "copy");
      const code = main([dir, "--copy-to", copy], c.io, { plan: failing });
      assert.equal(code, 0);
      assert.match(c.o.join("\n"), /t1 \[fix-rename-miss\]/);
      assert.match(c.o.join("\n"), /Dry-run/);
      assert.doesNotMatch(c.o.join("\n"), new RegExp(RESULT_MARKER));
      assert.ok(!existsSync(copy));
    });
  });

  test("dry-run prints one machine-readable diagnosis line before the proposals", () => {
    withFixture(FILES, (dir, tmp) => {
      const c = io();
      const code = main([dir, "--copy-to", join(tmp, "copy")], c.io, {
        plan: failing,
      });
      assert.equal(code, 0);
      const at = c.o.findIndex((l) => l.startsWith(`${DIAGNOSIS_MARKER} `));
      assert.equal(
        c.o.filter((l) => l.startsWith(`${DIAGNOSIS_MARKER} `)).length,
        1,
      );
      const proposals = c.o.findIndex((l) => /t1 \[fix-rename-miss\]/.test(l));
      assert.ok(at >= 0 && at < proposals, "diagnosis comes first");
      const line = c.o[at]!;
      assert.ok(!line.includes("\n"));
      const j = JSON.parse(line.slice(DIAGNOSIS_MARKER.length + 1));
      const expected = runAdoptionEvaluation(dir).adoption;
      assert.equal(j.schema, DIAGNOSIS_SCHEMA);
      assert.equal(j.schema, "wall-doctor/diagnosis-result@1");
      assert.equal(j.target, dir);
      assert.equal(j.verdictKey, expected.verdict.key);
      assert.equal(j.provisional, true);
      assert.equal(j.evaluation, "static");
      assert.deepEqual(j.baseline, { version: "2.11.4", harness: "kiro" });
      assert.deepEqual(j.counts, expected.counts);
      const byKind: Record<string, number> = {};
      for (const b of expected.barriers) byKind[b.id] = (byKind[b.id] ?? 0) + 1;
      assert.deepEqual(j.barriersByKind, byKind);
      assert.equal(j.barriers.length, expected.counts.total);
    });
  });

  test("a failing adoption evaluation skips the diagnosis line, warns, and does not abort the run", () => {
    const boom = () => {
      throw new Error("boom");
    };
    withFixture(FILES, (dir, tmp) => {
      const dry = io();
      assert.equal(
        main([dir, "--copy-to", join(tmp, "dry")], dry.io, {
          plan: failing,
          adoption: boom,
        }),
        0,
      );
      assert.ok(!dry.o.some((l) => l.includes(DIAGNOSIS_MARKER)));
      assert.match(
        dry.e.join("\n"),
        /warning: WALL_DOCTOR_DIAGNOSIS line skipped.*boom/,
      );
      assert.match(dry.o.join("\n"), /t1 \[fix-rename-miss\]/);

      // an approved treatment still applies and reports its measured result
      const c = io();
      const copy = join(tmp, "copy");
      const code = main([dir, "--copy-to", copy, "--approve", "t1"], c.io, {
        plan: failing,
        adoption: boom,
        run: () => ({ exitCode: 0, output: "" }),
      });
      assert.equal(code, 0, c.e.join("\n"));
      assert.ok(existsSync(copy));
      assert.equal(
        c.o.filter((l) => l.startsWith(`${RESULT_MARKER} `)).length,
        1,
      );
      assert.match(c.e.join("\n"), /line skipped/);
    });
  });

  test("the adoption evaluation behind the diagnosis line leaves the target unmodified", () => {
    withFixture(FILES, (dir, tmp) => {
      const before = hashDir(dir);
      runAdoptionEvaluation(dir);
      assert.equal(hashDir(dir), before);
      const c = io();
      main([dir, "--copy-to", join(tmp, "copy")], c.io, { plan: failing });
      assert.ok(c.o.some((l) => l.startsWith(`${DIAGNOSIS_MARKER} `)));
      assert.equal(hashDir(dir), before);
    });
  });

  test("--approve prints one machine-readable result line with measured exit codes", () => {
    withFixture(FILES, (dir, tmp) => {
      const c = io();
      const copy = join(tmp, "copy");
      const code = main([dir, "--copy-to", copy, "--approve", "t1"], c.io, {
        plan: failing,
        // pristine scratch copy: build fails (2); treated copy: build passes, test fails (1)
        run: (cwd, cmd, args) => ({
          exitCode:
            args[0] === "run" && args[1] === "build"
              ? cwd === copy
                ? 0
                : 2
              : cmd === "npm" && args[0] === "test"
                ? 1
                : 0,
          output: "",
        }),
      });
      assert.equal(code, 0, c.e.join("\n"));
      const lines = c.o.filter((l) => l.startsWith(`${RESULT_MARKER} `));
      assert.equal(lines.length, 1);
      const r = JSON.parse(lines[0]!.slice(RESULT_MARKER.length + 1));
      assert.equal(r.schema, "wall-doctor/treatment-result@1");
      assert.equal(r.copyDir, copy);
      assert.deepEqual(r.applied, ["t1"]);
      assert.deepEqual(r.notApplied, ["t2"]);
      assert.deepEqual(r.before, { build: 2, test: 1 });
      assert.deepEqual(r.after, { build: 0, test: 1 });
      assert.equal(r.revivalVerified, false);
      assert.equal(r.barriers.schema, "wall-doctor/treatment-barriers@1");
      assert.deepEqual(Object.keys(r.barriers.before.byKind), [
        ...BARRIER_KINDS,
      ]);
    });
  });

  /** Runs an approved treatment with all spawned steps passing; returns the parsed result line. */
  const approvedRun = (
    dir: string,
    copy: string,
    approve: string,
  ): TreatmentResultJson & {
    barriers: NonNullable<TreatmentResultJson["barriers"]>;
  } => {
    const c = io();
    const code = main([dir, "--copy-to", copy, "--approve", approve], c.io, {
      plan: failing,
      run: () => ({ exitCode: 0, output: "" }),
    });
    assert.equal(code, 0, c.e.join("\n"));
    const line = c.o.find((l) => l.startsWith(`${RESULT_MARKER} `));
    assert.ok(line);
    const r: TreatmentResultJson = JSON.parse(
      line.slice(RESULT_MARKER.length + 1),
    );
    assert.ok(r.barriers, "barriers block present");
    return { ...r, barriers: r.barriers };
  };
  const zeroKinds = { C2: 0, C3: 0, R3: 0, H4: 0, A2: 0 };

  test("barriers are re-measured on the treated copy: t2 removes the C2 barriers", () => {
    withFixture(FILES, (dir, tmp) => {
      const before = hashDir(dir);
      const r = approvedRun(dir, join(tmp, "copy"), "t1,t2");
      assert.equal(r.barriers.schema, BARRIER_RESULT_SCHEMA);
      assert.deepEqual(r.barriers.baseline, {
        version: AIDLC_BASELINE_VERSION,
        harness: TARGET_HARNESS,
      });
      assert.equal(r.barriers.provisional, true);
      // stale tech.md: probes a/b/c contradict the measured facts (auto)
      assert.deepEqual(r.barriers.before, {
        total: 3,
        auto: 3,
        human: 0,
        byKind: { ...zeroKinds, C2: 3 },
      });
      assert.deepEqual(r.barriers.after, {
        total: 0,
        auto: 0,
        human: 0,
        byKind: zeroKinds,
      });
      assert.equal(hashDir(dir), before, "target never modified");
    });
  });

  test("a barrier the treatments do not address stays counted after treatment", () => {
    // C3 (human): a steering file outside tech.md points to a missing path.
    const files = {
      ...FILES,
      ".kiro/steering/structure.md":
        "# Structure\n- Entry point: `src/cli.ts`\n",
    };
    withFixture(files, (dir, tmp) => {
      const both = approvedRun(dir, join(tmp, "both"), "t1,t2");
      assert.equal(both.barriers.before.byKind.C2, 3);
      assert.equal(both.barriers.after.byKind.C2, 0);
      assert.equal(both.barriers.before.byKind.C3, 1);
      assert.equal(both.barriers.after.byKind.C3, 1);
      assert.equal(both.barriers.after.total, 1);
      assert.equal(both.barriers.after.human, 1);
      // t1 (rename fix) does not touch steering: every count is unchanged.
      const t1 = approvedRun(dir, join(tmp, "t1"), "t1");
      assert.deepEqual(t1.barriers.after, t1.barriers.before);
      assert.equal(t1.barriers.after.byKind.C2, 3);
    });
  });

  test("a failing barrier measurement degrades to a warning: result line and report still written", () => {
    withFixture(FILES, (dir, tmp) => {
      const c = io();
      const copy = join(tmp, "copy");
      const out = join(tmp, "r", "report.md");
      const code = main(
        [dir, "--copy-to", copy, "--approve", "t1", "--out", out],
        c.io,
        {
          plan: failing,
          run: (cwd, cmd, args) => ({
            exitCode:
              args[0] === "run" && args[1] === "build" && cwd !== copy ? 2 : 0,
            output: "",
          }),
          barriers: () => {
            throw new Error("probe exploded");
          },
        },
      );
      assert.equal(code, 0, c.e.join("\n"));
      assert.match(
        c.e.join("\n"),
        /^warning: barrier measurement skipped; the result line has no barriers block \(probe exploded\)$/m,
      );
      const lines = c.o.filter((l) => l.startsWith(`${RESULT_MARKER} `));
      assert.equal(lines.length, 1);
      const r = JSON.parse(lines[0]!.slice(RESULT_MARKER.length + 1));
      assert.equal(r.schema, "wall-doctor/treatment-result@1");
      assert.ok(!("barriers" in r), "barriers block omitted");
      assert.deepEqual(r.before, { build: 2, test: 0 });
      assert.deepEqual(r.after, { build: 0, test: 0 });
      assert.equal(r.revivalVerified, true);
      assert.doesNotMatch(c.o.join("\n"), /barriers \(static, provisional\)/);
      const report = readFileSync(out, "utf8");
      assert.match(report, /Revival verified/);
      assert.equal(
        (report.match(/Adoption barriers: not measured/g) ?? []).length,
        2,
      );
      assert.doesNotMatch(report, /total=/);
    });
  });

  test("the adoption verdict is re-evaluated on the treated copy with the evaluate path", () => {
    withFixture(FILES, (dir, tmp) => {
      const before = hashDir(dir);
      const now = new Date("2026-11-22T00:00:00Z");
      const copy = join(tmp, "copy");
      const out = join(tmp, "r", "report.md");
      const c = io();
      const code = main(
        [dir, "--copy-to", copy, "--approve", "t1,t2", "--out", out],
        { ...c.io, now: () => now },
        { plan: failing, run: () => ({ exitCode: 0, output: "" }) },
      );
      assert.equal(code, 0, c.e.join("\n"));
      const line = c.o.find((l) => l.startsWith(`${RESULT_MARKER} `));
      assert.ok(line);
      const r: TreatmentResultJson = JSON.parse(
        line.slice(RESULT_MARKER.length + 1),
      );
      assert.ok(r.adoption, "adoption block present");
      assert.equal(r.adoption.schema, ADOPTION_RESULT_SCHEMA);
      assert.equal(r.adoption.schema, "wall-doctor/treatment-adoption@1");
      assert.equal(r.adoption.provisional, true);
      assert.deepEqual(r.adoption.baseline, {
        version: AIDLC_BASELINE_VERSION,
        harness: TARGET_HARNESS,
      });
      // Same values as `npm run evaluate` on each copy: the verdict logic is not repeated.
      const pristine = runAdoptionEvaluation(dir, now).adoption;
      assert.equal(r.adoption.before.verdictKey, pristine.verdict.key);
      assert.equal(r.adoption.before.verdict, pristine.verdict.label);
      assert.deepEqual(r.adoption.before.reasons, pristine.verdict.reasons);
      assert.deepEqual(r.adoption.before.counts, pristine.counts);
      assert.deepEqual(r.adoption.after, measureAdoptionVerdict(copy, now));
      // Consistent with the barrier block of the same run.
      assert.equal(r.adoption.before.counts.total, r.barriers?.before.total);
      assert.equal(r.adoption.after.counts.total, r.barriers?.after.total);
      assert.match(
        c.o.join("\n"),
        new RegExp(
          `adoption verdict \\(static, provisional\\): before ${r.adoption.before.verdictKey} -> after ${r.adoption.after.verdictKey}`,
        ),
      );
      const report = readFileSync(out, "utf8");
      const verdictLines = report
        .split("\n")
        .filter((l) => l.startsWith("- Adoption verdict"));
      assert.equal(verdictLines.length, 2);
      assert.match(
        verdictLines[1]!,
        new RegExp(
          `${r.adoption.after.verdict} \\(${r.adoption.after.verdictKey}\\)`,
        ),
      );
      for (const reason of r.adoption.after.reasons)
        assert.ok(report.includes(`  - ${reason}`));
      assert.equal(hashDir(dir), before, "target never modified");
    });
  });

  test("a failing adoption re-evaluation degrades to a warning; barriers and build/test are kept", () => {
    withFixture(FILES, (dir, tmp) => {
      const c = io();
      const out = join(tmp, "r", "report.md");
      const code = main(
        [dir, "--copy-to", join(tmp, "copy"), "--approve", "t1", "--out", out],
        c.io,
        {
          plan: failing,
          run: () => ({ exitCode: 0, output: "" }),
          adoptionVerdict: () => {
            throw new Error("evaluation exploded");
          },
        },
      );
      assert.equal(code, 0, c.e.join("\n"));
      assert.match(
        c.e.join("\n"),
        /^warning: adoption re-evaluation skipped; the result line has no adoption block \(evaluation exploded\)$/m,
      );
      const line = c.o.find((l) => l.startsWith(`${RESULT_MARKER} `));
      assert.ok(line);
      const r = JSON.parse(line.slice(RESULT_MARKER.length + 1));
      assert.ok(!("adoption" in r), "adoption block omitted");
      assert.ok(r.barriers, "barriers block kept");
      assert.deepEqual(r.after, { build: 0, test: 0 });
      const report = readFileSync(out, "utf8");
      assert.equal(
        (report.match(/Adoption verdict: not measured/g) ?? []).length,
        2,
      );
    });
  });

  test("--approve applies only listed ids and writes a Before/Applied/After report", () => {
    withFixture(FILES, (dir, tmp) => {
      const c = io();
      const copy = join(tmp, "copy");
      const out = join(tmp, "r", "report.md");
      const calls: string[] = [];
      const code = main(
        [dir, "--copy-to", copy, "--approve", "t1", "--out", out],
        c.io,
        {
          plan: failing,
          run: (cwd, cmd, args) => {
            calls.push(
              `${cmd} ${args.join(" ")}`.replace(/\/\S*core\//, "core/"),
            );
            return { exitCode: 0, output: "ok" };
          },
        },
      );
      assert.equal(code, 0, c.e.join("\n"));
      assert.ok(
        readFileSync(join(copy, "src/main.ts"), "utf8").includes(
          'readMemo("y")',
        ),
      );
      assert.equal(readFileSync(join(copy, TECH_MD), "utf8"), STALE_TECH);
      const report = readFileSync(out, "utf8");
      assert.deepEqual(
        [...report.matchAll(/^## (.+)$/gm)].map((m) => m[1]),
        ["Before", "Applied treatments", "After"],
      );
      assert.match(report, /### t1 \(fix-rename-miss\)/);
      assert.doesNotMatch(report, /### t2/);
      // after-order: install, build, test, diagnose, evaluate (after the pristine run)
      assert.match(
        calls.slice(3).join("|"),
        /^npm install.*\|npm run build\|npm test\|.*diagnose\.ts.*\|.*evaluate\.ts/,
      );
    });
  });

  test("unknown id exits 2; target inside --copy-to rules enforced", () => {
    withFixture(FILES, (dir, tmp) => {
      const c = io();
      assert.equal(
        main([dir, "--copy-to", join(tmp, "c"), "--approve", "zz"], c.io, {
          plan: failing,
        }),
        2,
      );
      assert.equal(main([dir, "--copy-to", join(dir, "c")], c.io), 2);
      assert.equal(main([dir], c.io), 2);
    });
  });
});

describe("renderTreatmentReport", () => {
  test("labels After as measured and reflects exit codes", () => {
    withFixture(FILES, (dir) => {
      const d = runDiagnosis(dir);
      const e = { verdict: { label: "v" }, axes: [] } as never;
      const step = (name: string, exitCode: number): StepResult => ({
        name,
        command: name,
        exitCode,
        output: "o",
      });
      const md = renderTreatmentReport({
        target: dir,
        copyDir: "/c",
        generatedAt: "t",
        diagnosis: d,
        evaluation: e,
        beforeBarriers: countBarriers([
          { key: "C2:a", id: "C2", title: "t", remediation: "auto" },
        ]),
        afterBarriers: countBarriers([]),
        beforeSteps: [step("build", 1), step("test", 1)],
        applied: [],
        notApplied: [],
        manual: [],
        afterSteps: [step("build", 0), step("test", 1)],
        afterDiagnosis: d,
        afterEvaluation: e,
      });
      assert.match(md, /nothing here is a projection/);
      assert.match(md, /Revival NOT verified/);
      const lines = md.split("\n").filter((l) => l.includes("barriers"));
      assert.equal(lines.length, 2);
      assert.match(
        lines[0]!,
        /provisional; baseline AI-DLC 2\.11\.4, harness kiro/,
      );
      assert.match(lines[0]!, /total=1 \(auto=1, human=0; C2=1, C3=0/);
      assert.match(lines[1]!, /total=0 /);
    });
  });
});

describe("countBarriers", () => {
  test("counts every kind (0 when absent) and rejects ids outside the taxonomy", () => {
    const c = countBarriers([
      { key: "C2:x", id: "C2", title: "", remediation: "auto" },
      { key: "C3:y", id: "C3", title: "", remediation: "human" },
      { key: "A2", id: "A2", title: "", remediation: "human" },
    ]);
    assert.deepEqual(c, {
      total: 3,
      auto: 1,
      human: 2,
      byKind: { C2: 1, C3: 1, R3: 0, H4: 0, A2: 1 },
    });
    assert.throws(
      () =>
        countBarriers([{ key: "Z", id: "Z9", title: "", remediation: "auto" }]),
      /outside BARRIER_KINDS/,
    );
  });
});

describe("planTreatments default build check", () => {
  test("installs deps in the scratch copy so types:[node] does not mask TS2552", () => {
    // Offline-safe stand-in for @types/node: a local package named @types/node,
    // referenced by an absolute file: dependency (npm symlinks it into node_modules).
    const stubDir = mkdtempSync(join(tmpdir(), "wall-doctor-types-node-"));
    try {
      writeFileSync(
        join(stubDir, "package.json"),
        JSON.stringify({ name: "@types/node", version: "0.0.0" }),
      );
      writeFileSync(join(stubDir, "index.d.ts"), "export {};\n");
      const base: Record<string, string> = { ...FILES };
      delete base["package-lock.json"];
      const files: Record<string, string> = {
        ...base,
        "package.json": JSON.stringify({
          name: "types-node-fixture",
          type: "module",
          engines: { node: ">=22.0.0" },
          scripts: { test: "vitest run" },
          devDependencies: {
            "@types/node": `file:${stubDir.replace(/\\/g, "/")}`,
          },
        }),
        "tsconfig.json": JSON.stringify({
          compilerOptions: {
            target: "ES2022",
            module: "NodeNext",
            moduleResolution: "NodeNext",
            allowImportingTsExtensions: true,
            noEmit: true,
            strict: true,
            types: ["node"],
          },
          include: ["src"],
        }),
        "src/main.ts":
          'import { readMemo } from "./memo.ts";\n\nexport const b = loadMemo("y");\n',
      };
      withFixture(files, (dir) => {
        const plan = planTreatments(runDiagnosis(dir));
        const t = plan.proposals.find((p) => p.kind === "fix-rename-miss");
        assert.ok(t, JSON.stringify(plan));
        assert.equal(t.key, "fix-rename-miss:loadMemo->readMemo");
        assert.equal(existsSync(join(dir, "node_modules")), false);
      });
    } finally {
      rmSync(stubDir, { recursive: true, force: true });
    }
  });
});

describe("replaceIdentifier ignores strings and comments", () => {
  test("only code references are renamed", () => {
    const src = [
      "// loadMemo in a line comment",
      "/* loadMemo in a",
      "   block comment */",
      'const a = loadMemo("x");',
      "const s1 = 'loadMemo';",
      'const s2 = "say loadMemo \\" loadMemo";',
      "const t = `loadMemo ${loadMemo(1)} loadMemo ${`n ${loadMemo}`} end`;",
      "const o = { k: loadMemo }; // trailing loadMemo",
      "const re = /'/; const b = loadMemo;",
      "",
    ].join("\n");
    const out = replaceIdentifier(src, "loadMemo", "readMemo");
    assert.equal(
      out,
      [
        "// loadMemo in a line comment",
        "/* loadMemo in a",
        "   block comment */",
        'const a = readMemo("x");',
        "const s1 = 'loadMemo';",
        'const s2 = "say loadMemo \\" loadMemo";',
        "const t = `loadMemo ${readMemo(1)} loadMemo ${`n ${readMemo}`} end`;",
        "const o = { k: readMemo }; // trailing loadMemo",
        "const re = /'/; const b = readMemo;",
        "",
      ].join("\n"),
    );
  });

  test("applied treatment leaves strings and comments untouched", () => {
    const main =
      MAIN_TS + '// loadMemo is gone\nexport const msg = "loadMemo failed";\n';
    withFixture({ ...FILES, "src/main.ts": main }, (dir, tmp) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      const copy = join(tmp, "copy");
      applyTreatments(plan, ["t1"], dir, copy);
      const out = readFileSync(join(copy, "src/main.ts"), "utf8");
      assert.ok(out.includes('export const b = readMemo("y");'));
      assert.ok(out.includes("// loadMemo is gone"));
      assert.ok(out.includes('"loadMemo failed"'));
    });
  });
});

describe("copy does not carry symlinks", () => {
  test("links pointing outside the copy are excluded, so the original cannot be written through the copy", () => {
    withFixture(FILES, (dir, tmp) => {
      const outside = join(tmp, "outside");
      mkdirSync(outside);
      writeFileSync(join(outside, "secret.txt"), "orig", "utf8");
      symlinkSync(outside, join(dir, "linkdir"));
      symlinkSync(join(outside, "secret.txt"), join(dir, "linkfile"));
      symlinkSync("src/memo.ts", join(dir, "rel-link.ts"));
      const copy = join(tmp, "copy");
      copyRepo(dir, copy);
      for (const l of ["linkdir", "linkfile", "rel-link.ts"])
        assert.throws(() => lstatSync(join(copy, l)), /ENOENT/);
      // what a build/test in the copy would try: write through the link
      assert.throws(() => writeFileSync(join(copy, "linkdir", "pwn.txt"), "x"));
      writeFileSync(join(copy, "linkfile"), "x"); // a plain new file in the copy, not a write-through
      assert.equal(existsSync(join(outside, "pwn.txt")), false);
      assert.equal(readFileSync(join(outside, "secret.txt"), "utf8"), "orig");
      // regular files are still copied
      assert.equal(readFileSync(join(copy, "src/memo.ts"), "utf8"), MEMO_TS);
    });
  });
});

describe("rewrite-steering-tech keeps human sections", () => {
  const TEAM = [
    "## Team conventions",
    "",
    "- Review every PR with two approvers.",
    "- Commit messages follow Conventional Commits.",
  ].join("\n");
  const MIXED = [
    "# Tech",
    "",
    "## Runtime",
    "- Runtime: Node 16",
    "",
    "## Modules",
    "- We use CommonJS modules",
    "",
    "## Testing",
    "- Tests run with Jest",
    "",
    TEAM,
    "",
    "## Release flow",
    "```",
    "## not a heading",
    "```",
    "Tag from main.",
    "",
  ].join("\n");

  test("keeps claim-free sections verbatim, replaces claim sections, C2 death cause disappears", () => {
    withFixture({ ...FILES, [TECH_MD]: MIXED }, (dir, tmp) => {
      assert.ok(
        checkC2(openRepo(dir)).some((f) => f.severity === "death-cause-likely"),
      );
      const plan = planTreatments(runDiagnosis(dir), failing);
      const t = plan.proposals.find((p) => p.kind === "rewrite-steering-tech")!;
      assert.deepEqual(
        t.steeringSections!.kept.map((s) => s.heading),
        ["## Team conventions", "## Release flow"],
      );
      assert.deepEqual(
        t.steeringSections!.replaced.map((s) => s.heading),
        ["# Tech", "## Runtime", "## Modules", "## Testing"],
      );
      const copy = join(tmp, "copy");
      applyTreatments(plan, [t.id], dir, copy);
      const md = readFileSync(join(copy, TECH_MD), "utf8");
      assert.ok(md.includes(TEAM));
      assert.ok(
        md.includes(
          "## Release flow\n```\n## not a heading\n```\nTag from main.",
        ),
      );
      assert.match(md, /ESM/);
      assert.doesNotMatch(md, /Node 16|CommonJS|Jest/i);
      assert.equal(md.match(/^# /gm)?.length, 1);
      // probe: the rewritten file no longer trips C2
      const after = checkC2(openRepo(copy));
      assert.ok(after.every((f) => f.severity !== "death-cause-likely"));
      // report lists kept / replaced
      const report = renderTreatmentReport({
        target: dir,
        copyDir: copy,
        generatedAt: "now",
        diagnosis: runDiagnosis(dir),
        evaluation: runEvaluation(dir),
        beforeBarriers: measureBarriers(dir),
        afterBarriers: measureBarriers(copy),
        beforeSteps: [],
        applied: [t],
        notApplied: [],
        manual: [],
        afterSteps: [],
        afterDiagnosis: runDiagnosis(copy),
        afterEvaluation: runEvaluation(copy),
      });
      assert.match(report, /Kept sections[^\n]*\n {2}- ## Team conventions/);
      assert.match(report, /Replaced sections[^\n]*\n {2}- # Tech/);
    });
  });

  test("a stale claim hidden in any section is never kept", () => {
    const sneaky = [
      "# Tech",
      "## Notes",
      "Remember: we still target Node 16 and use jest.",
      "## Style",
      "Prefer small functions.",
      "",
    ].join("\n");
    withFixture({ ...FILES, [TECH_MD]: sneaky }, (dir, tmp) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      const copy = join(tmp, "copy");
      applyTreatments(plan, ["t2"], dir, copy);
      const md = readFileSync(join(copy, TECH_MD), "utf8");
      assert.ok(md.includes("## Style\nPrefer small functions."));
      assert.doesNotMatch(md, /Node 16|jest/i);
    });
  });
});

describe("rewrite-steering-tech preserves rules of replaced sections", () => {
  const RULED = [
    "# Tech",
    "",
    "## Testing",
    "- Tests run with Jest",
    "- Jest は禁止",
    "- Never mock the database.",
    "Ask Dana before touching the fixtures.",
    "",
    "## Runtime",
    "- Runtime: Node 16",
    "",
  ].join("\n");

  test("rule lines survive verbatim after Measured facts; other lines are reported as deleted", () => {
    withFixture({ ...FILES, [TECH_MD]: RULED }, (dir, tmp) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      const t = plan.proposals.find((p) => p.kind === "rewrite-steering-tech")!;
      assert.deepEqual(t.steeringSections!.preserved, [
        {
          heading: "## Testing",
          rules: ["- Jest は禁止", "- Never mock the database."],
        },
      ]);
      assert.deepEqual(t.steeringSections!.dropped, [
        {
          heading: "## Testing",
          lines: ["Ask Dana before touching the fixtures."],
        },
      ]);
      assert.match(t.description, /preserves 2 rule line/);
      assert.match(t.description, /deletes 1 other line/);
      assert.match(
        t.diff,
        /# Preserved rules[^\n]*\n#   \[## Testing\] - Jest は禁止/,
      );
      assert.match(
        t.diff,
        /# Deleted lines[^\n]*\n#   \[## Testing\] Ask Dana before touching the fixtures\./,
      );
      const copy = join(tmp, "copy");
      applyTreatments(plan, [t.id], dir, copy);
      const md = readFileSync(join(copy, TECH_MD), "utf8");
      assert.ok(
        md.indexOf("## Measured facts") < md.indexOf(PRESERVED_RULES_HEADING),
      );
      assert.ok(
        md.includes(
          "### From `## Testing`\n\n- Jest は禁止\n- Never mock the database.\n",
        ),
      );
      assert.doesNotMatch(md, /Tests run with Jest|Node 16|Ask Dana/);
      const after = checkC2(openRepo(copy));
      assert.ok(after.every((f) => f.severity !== "death-cause-likely"));
    });
  });

  test("sections without rules are replaced as before and the report lists preserved and deleted lines", () => {
    const plain = ["# Tech", "## Runtime", "- Runtime: Node 16", ""].join("\n");
    withFixture({ ...FILES, [TECH_MD]: plain }, (dir) => {
      const t = planTreatments(runDiagnosis(dir), failing).proposals.find(
        (p) => p.kind === "rewrite-steering-tech",
      )!;
      assert.deepEqual(t.steeringSections!.preserved, []);
      assert.deepEqual(t.steeringSections!.dropped, []);
      assert.equal(t.diff.includes("# Preserved rules"), false);
      const md = (t.edits[0] as { content: string }).content;
      assert.equal(md.includes(PRESERVED_RULES_HEADING), false);
    });
    withFixture({ ...FILES, [TECH_MD]: RULED }, (dir, tmp) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      const t = plan.proposals.find((p) => p.kind === "rewrite-steering-tech")!;
      const copy = join(tmp, "copy");
      applyTreatments(plan, [t.id], dir, copy);
      const report = renderTreatmentReport({
        target: dir,
        copyDir: copy,
        generatedAt: "now",
        diagnosis: runDiagnosis(dir),
        evaluation: runEvaluation(dir),
        beforeBarriers: measureBarriers(dir),
        afterBarriers: measureBarriers(copy),
        beforeSteps: [],
        applied: [t],
        notApplied: [],
        manual: [],
        afterSteps: [],
        afterDiagnosis: runDiagnosis(copy),
        afterEvaluation: runEvaluation(copy),
      });
      assert.match(
        report,
        /Preserved rule lines[^\n]*\n {2}- \[## Testing\] - Jest は禁止/,
      );
      assert.match(
        report,
        /Deleted lines[^\n]*\n {2}- \[## Testing\] Ask Dana/,
      );
    });
  });

  const STALE_RULES = [
    "# Tech",
    "",
    "## Conventions",
    "- You must use Node 16",
    "- Always use CommonJS",
    "- Always write tests with Jest",
    "- Never mock the database.",
    "",
  ].join("\n");

  test("rule-shaped stale fact claims are superseded, not preserved, and leave no C2 death cause", () => {
    withFixture({ ...FILES, [TECH_MD]: STALE_RULES }, (dir, tmp) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      const t = plan.proposals.find((p) => p.kind === "rewrite-steering-tech")!;
      assert.deepEqual(t.steeringSections!.preserved, [
        { heading: "## Conventions", rules: ["- Never mock the database."] },
      ]);
      assert.deepEqual(t.steeringSections!.superseded, [
        {
          heading: "## Conventions",
          lines: [
            "- You must use Node 16",
            "- Always use CommonJS",
            "- Always write tests with Jest",
          ],
        },
      ]);
      assert.match(t.description, /supersedes 3 line/);
      assert.match(
        t.diff,
        /# Superseded lines[^\n]*\n#   \[## Conventions\] - You must use Node 16/,
      );
      const copy = join(tmp, "copy");
      applyTreatments(plan, [t.id], dir, copy);
      const md = readFileSync(join(copy, TECH_MD), "utf8");
      assert.doesNotMatch(md, /Node 16|CommonJS|Jest/);
      assert.ok(
        checkC2(openRepo(copy)).every(
          (f) => f.severity !== "death-cause-likely",
        ),
      );
    });
  });

  test("every line of a replaced section lands in exactly one list, verbatim", () => {
    const md = [
      "## Testing",
      "- Jest is banned",
      "  - Indented Never mock Node",
      "  # indented heading-like note",
      "Ask Dana.",
      "```",
      "# inside fence with node",
      "```",
      "",
    ].join("\n");
    {
      const s = planTechSections(md);
      const all = [
        ...s.preserved.flatMap((p) => p.rules),
        ...s.superseded.flatMap((p) => p.lines),
        ...s.dropped.flatMap((p) => p.lines),
      ];
      assert.deepEqual(
        all.sort(),
        [
          "  # indented heading-like note",
          "  - Indented Never mock Node",
          "# inside fence with node",
          "- Jest is banned",
          "Ask Dana.",
        ].sort(),
      );
      assert.ok(
        s.superseded.flatMap((p) => p.lines).includes("- Jest is banned"),
      );
    }
  });

  test("applying the rewrite twice does not duplicate or nest the preserved block", () => {
    const facts = ["Node.js: `>=22` (package.json engines.node)"];
    const extra = "\n## Style\nPrefer small functions.\n";
    const apply = (md: string): string => {
      const p = planTechSections(md);
      return renderTechMd(
        facts,
        p.kept.map((k) => k.text),
        p.preserved,
      );
    };
    const first = apply(RULED + extra);
    const second = apply(first);
    assert.equal(second, first);
    assert.equal(apply(second), first);
    assert.equal(second.split(PRESERVED_RULES_HEADING).length - 1, 1);
    assert.equal(second.split("# Tech Rules").length - 1, 1);
    assert.equal(second.split("### From").length - 1, 1);
    assert.equal(second.split("- Jest は禁止").length - 1, 1);
    assert.equal(second.split("## Style").length - 1, 1);
    const p = planTechSections(first);
    assert.deepEqual(p.preserved, [
      {
        heading: "## Testing",
        rules: ["- Jest は禁止", "- Never mock the database."],
      },
    ]);
  });

  test("lines with negation-bearing stale claims are superseded; a prohibition stays preserved", () => {
    const md = [
      "# Tech",
      "",
      "## Conventions",
      "- Never upgrade past Node 18",
      "- You must use Node 16, not Node 22",
      "- Always use Jest; never skip tests",
      "- Jest は禁止",
      "",
    ].join("\n");
    withFixture({ ...FILES, [TECH_MD]: md }, (dir, tmp) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      const t = plan.proposals.find((p) => p.kind === "rewrite-steering-tech")!;
      assert.deepEqual(t.steeringSections!.superseded, [
        {
          heading: "## Conventions",
          lines: [
            "- Never upgrade past Node 18",
            "- You must use Node 16, not Node 22",
            "- Always use Jest; never skip tests",
          ],
        },
      ]);
      assert.deepEqual(t.steeringSections!.preserved, [
        { heading: "## Conventions", rules: ["- Jest は禁止"] },
      ]);
      const copy = join(tmp, "copy");
      applyTreatments(plan, [t.id], dir, copy);
      const out = readFileSync(join(copy, TECH_MD), "utf8");
      assert.ok(out.includes("- Jest は禁止"));
      assert.doesNotMatch(out, /Node 18|Node 16|Always use Jest/);
      assert.ok(
        checkC2(openRepo(copy)).every(
          (f) => f.severity !== "death-cause-likely",
        ),
      );
    });
  });

  test("fence kinds are tracked separately, as in splitTechSections", () => {
    const md = [
      "## Testing",
      "~~~",
      "```",
      "- Never mock Node",
      "~~~",
      "- Never mock the node db",
      "",
    ].join("\n");
    const s = planTechSections(md);
    // inside the ~~~ fence a ``` line does not close it
    assert.deepEqual(s.preserved, [
      { heading: "## Testing", rules: ["- Never mock the node db"] },
    ]);
    assert.deepEqual(s.superseded, [
      { heading: "## Testing", lines: ["- Never mock Node"] },
    ]);
  });

  test("applying twice via planTreatments/applyTreatments is idempotent and human additions to generated sections are not lost", () => {
    withFixture({ ...FILES, [TECH_MD]: RULED }, (dir, tmp) => {
      const plan1 = planTreatments(runDiagnosis(dir), failing);
      const t1 = plan1.proposals.find(
        (p) => p.kind === "rewrite-steering-tech",
      )!;
      const copy1 = join(tmp, "c1");
      applyTreatments(plan1, [t1.id], dir, copy1);
      const first = readFileSync(join(copy1, TECH_MD), "utf8");
      // via the treatment: make the file stale again so C2 triggers, keep the generated block
      const withStale = first + "\n## Old\n- Runtime: Node 16\n";
      writeFileSync(join(dir, TECH_MD), withStale);
      const plan2 = planTreatments(runDiagnosis(dir), failing);
      const t2 = plan2.proposals.find(
        (p) => p.kind === "rewrite-steering-tech",
      )!;
      const copy2 = join(tmp, "c2");
      applyTreatments(plan2, [t2.id], dir, copy2);
      assert.equal(readFileSync(join(copy2, TECH_MD), "utf8"), first);
    });
  });

  test("rule lines a human added under the preserved block or Measured facts are not silently deleted", () => {
    withFixture({ ...FILES, [TECH_MD]: RULED }, (dir, tmp) => {
      const plan1 = planTreatments(runDiagnosis(dir), failing);
      const t1 = plan1.proposals.find(
        (p) => p.kind === "rewrite-steering-tech",
      )!;
      const copy1 = join(tmp, "c1");
      applyTreatments(plan1, [t1.id], dir, copy1);
      let md = readFileSync(join(copy1, TECH_MD), "utf8");
      md = md.replace(
        "## Rules preserved from replaced sections\n",
        "## Rules preserved from replaced sections\n\n- Always review migrations.\nNote from Bob.\n",
      );
      md = md.replace(
        "## Measured facts\n",
        "## Measured facts\n\n- Never commit .env files.\n",
      );
      md += "- Never force-push main.\n";
      writeFileSync(join(dir, TECH_MD), md + "\n## Old\n- Runtime: Node 16\n");
      const plan2 = planTreatments(runDiagnosis(dir), failing);
      const t2 = plan2.proposals.find(
        (p) => p.kind === "rewrite-steering-tech",
      )!;
      const sec = t2.steeringSections!;
      const rules = sec.preserved.flatMap((p) => p.rules);
      const gone = [
        ...sec.superseded.flatMap((p) => p.lines),
        ...sec.dropped.flatMap((p) => p.lines),
      ];
      for (const l of [
        "- Always review migrations.",
        "- Never commit .env files.",
        "- Never force-push main.",
      ])
        assert.ok(rules.includes(l), l);
      assert.ok(gone.includes("Note from Bob."));
      const content = (t2.edits[0] as { content: string }).content;
      assert.ok(content.includes("- Never commit .env files."));
      assert.equal(content.split("- Jest は禁止").length - 1, 1);
    });
  });
});

describe("rule lines are judged against every measured fact (round 4)", () => {
  const sup = (md: string, repo: Parameters<typeof planTechSections>[1]) =>
    planTechSections(md, repo).superseded.flatMap((x) => x.lines);
  const kept = (md: string, repo: Parameters<typeof planTechSections>[1]) =>
    planTechSections(md, repo).preserved.flatMap((x) => x.rules);

  test("Node16 / Nodejs18 rule lines are superseded and no death cause remains", () => {
    const md = [
      "# Tech",
      "",
      "## Conventions",
      "- Always use Node16",
      "- Always use Nodejs18",
      "- Never mock the database.",
      "",
    ].join("\n");
    withFixture({ ...FILES, [TECH_MD]: md }, (dir, tmp) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      const t = plan.proposals.find((p) => p.kind === "rewrite-steering-tech")!;
      assert.deepEqual(
        t.steeringSections!.superseded.flatMap((x) => x.lines),
        ["- Always use Node16", "- Always use Nodejs18"],
      );
      assert.deepEqual(
        t.steeringSections!.preserved.flatMap((x) => x.rules),
        ["- Never mock the database."],
      );
      const copy = join(tmp, "copy");
      applyTreatments(plan, [t.id], dir, copy);
      const out = readFileSync(join(copy, TECH_MD), "utf8");
      assert.doesNotMatch(out, /Node16|Nodejs18/);
      assert.ok(
        checkC2(openRepo(copy)).every(
          (f) => f.severity !== "death-cause-likely",
        ),
      );
    });
  });

  test("package manager, TypeScript version and test framework claims are superseded", () => {
    const md = [
      "# Tech",
      "",
      "## Conventions",
      "- Always use yarn",
      "- You must use TypeScript 4",
      "- Always write tests with Jest",
      "- Always use npm",
      "- You must use TypeScript 5",
      "",
    ].join("\n");
    withRepo(
      {
        "package.json": JSON.stringify({
          type: "module",
          engines: { node: ">=22" },
          scripts: { test: "node --test" },
          devDependencies: { typescript: "5.9.2" },
        }),
        "package-lock.json": "{}",
      },
      (repo) => {
        assert.deepEqual(sup(md, repo), [
          "- Always use yarn",
          "- You must use TypeScript 4",
          "- Always write tests with Jest",
        ]);
        assert.deepEqual(kept(md, repo), [
          "- Always use npm",
          "- You must use TypeScript 5",
        ]);
      },
    );
  });

  test("node test runner and Ava claims follow the measured framework", () => {
    const md = [
      "# Tech",
      "",
      "## Testing",
      "- Always use node:test",
      "- Always use Ava",
      "",
    ].join("\n");
    const pkg = (extra: object) =>
      JSON.stringify({ type: "module", engines: { node: ">=22" }, ...extra });
    withRepo(
      { "package.json": pkg({ scripts: { test: "node --test" } }) },
      (repo) => {
        assert.deepEqual(sup(md, repo), ["- Always use Ava"]);
        assert.deepEqual(kept(md, repo), ["- Always use node:test"]);
      },
    );
    withRepo(
      { "package.json": pkg({ devDependencies: { ava: "6.0.0" } }) },
      (repo) => {
        assert.deepEqual(sup(md, repo), ["- Always use node:test"]);
        assert.deepEqual(kept(md, repo), ["- Always use Ava"]);
      },
    );
  });
});

describe("headings, TS codes and lowercase module names (round 5)", () => {
  test("a contradicting heading is not written back as a label (also on re-apply)", () => {
    const md = [
      "# Tech",
      "",
      "## Testing (Jest)",
      "- Never mock the database.",
      "",
    ].join("\n");
    withFixture({ ...FILES, [TECH_MD]: md }, (dir, tmp) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      const t = plan.proposals.find((p) => p.kind === "rewrite-steering-tech")!;
      assert.ok(
        t.steeringSections!.superseded.some((x) =>
          x.lines.includes("## Testing (Jest)"),
        ),
      );
      const copy = join(tmp, "copy");
      applyTreatments(plan, [t.id], dir, copy);
      const out = readFileSync(join(copy, TECH_MD), "utf8");
      assert.doesNotMatch(out, /Jest/);
      assert.match(out, /- Never mock the database\./);
      const noDeath = (d: string) =>
        checkC2(openRepo(d)).every((f) => f.severity !== "death-cause-likely");
      assert.ok(noDeath(copy));
    });
  });

  test("a carried-over From label is judged against the current facts", () => {
    // Output of an earlier run when Jest was the reality; the repo is now Vitest.
    const md = [
      "# Tech Rules",
      "",
      "> Generated by AI-DLC Wall Doctor from facts measured in this repository.",
      "> Facts that could not be measured are omitted.",
      "",
      "## Rules preserved from replaced sections",
      "",
      "> Rule lines copied verbatim from the sections replaced above.",
      "> Only lines the rule-line extractor recognized are preserved.",
      "",
      "### From `## Testing (Jest)`",
      "",
      "- Never mock the database.",
      "",
    ].join("\n");
    withFixture({ ...FILES, [TECH_MD]: md }, (dir, tmp) => {
      const plan = planTreatments(runDiagnosis(dir), failing);
      const t = plan.proposals.find((p) => p.kind === "rewrite-steering-tech");
      assert.ok(t, "a rewrite-steering-tech proposal is expected");
      const sec = t.steeringSections!;
      assert.ok(
        sec.superseded.some((x) => x.lines.includes("## Testing (Jest)")),
      );
      assert.ok(sec.preserved.every((x) => !/Jest/.test(x.heading)));
      const copy = join(tmp, "copy");
      applyTreatments(plan, [t.id], dir, copy);
      const out = readFileSync(join(copy, TECH_MD), "utf8");
      assert.doesNotMatch(out, /Jest/);
      assert.match(out, /- Never mock the database\./);
      assert.ok(
        checkC2(openRepo(copy)).every(
          (f) => f.severity !== "death-cause-likely",
        ),
      );
    });
  });

  test("a heading that does not contradict stays the label", () => {
    withRepo({ "package.json": JSON.stringify({ type: "module" }) }, (repo) => {
      const p = planTechSections(
        ["# T", "", "## Conventions (ESM)", "- Never mock the database."].join(
          "\n",
        ),
        repo,
      );
      assert.equal(p.preserved[0]!.heading, "## Conventions (ESM)");
    });
  });

  test("TS2322 is not a TypeScript 23 claim; the section stays kept", () => {
    const md = [
      "# Tech",
      "",
      "## Errors",
      "- See TS2322 in the build log",
      "",
    ].join("\n");
    withRepo(
      {
        "package.json": JSON.stringify({
          type: "module",
          devDependencies: { typescript: "5.9.2" },
        }),
      },
      (repo) => {
        const p = planTechSections(md, repo);
        assert.ok(p.kept.some((k) => k.heading === "## Errors"));
        assert.ok(!p.replaced.some((k) => k.heading === "## Errors"));
      },
    );
  });

  test("lowercase commonjs is not read as a module claim (same as C2 probe (b))", () => {
    withRepo({ "package.json": JSON.stringify({ type: "module" }) }, (repo) => {
      const p = planTechSections(
        ["# T", "", "## Style", "- Always use commonjs"].join("\n"),
        repo,
      );
      assert.deepEqual(
        p.superseded.flatMap((x) => x.lines),
        [],
      );
    });
  });
});
