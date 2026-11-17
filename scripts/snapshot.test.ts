import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { runAdoptionEvaluation } from "../core/adoption.ts";
import { runDiagnosis } from "../core/run.ts";
import { makeRepo } from "../core/test-helpers.ts";
import type { EvalFinding } from "../core/evaluation.ts";
import { readSnapshots } from "./generate-dashboard-data.ts";
import {
  ENGINE_PATHS,
  TARGET_PLACEHOLDER,
  checkFreshness,
  checkNewLayer,
  checkProvenanceKept,
  checkSnapshot,
  datasetFromSnapshot,
  adoptionData,
  findAbsolutePaths,
  findingDetails,
  measure,
  verifySnapshots,
} from "./snapshot.ts";
import type { GitQueries, Snapshot } from "./snapshot.ts";
import type { FindingDetail } from "../ui/src/data/types.ts";

const A = "a".repeat(40);
const B = "b".repeat(40);

function git(over: Partial<GitQueries>): GitQueries {
  return {
    commitExists: () => true,
    lastEngineCommit: () => A,
    isAncestor: () => true,
    ...over,
  };
}

describe("checkFreshness", () => {
  test("fresh when the last engine commit is the measured one or its ancestor", () => {
    assert.deepEqual(checkFreshness("x", A, git({})), []);
    assert.deepEqual(checkFreshness("x", B, git({})), []);
  });

  test("stale when the engine changed after the measured commit", () => {
    const p = checkFreshness("x", B, git({ isAncestor: () => false }));
    assert.equal(p.length, 1);
    assert.match(p[0] as string, /stale/);
  });

  test("unknown commit explains how to fix the clone", () => {
    const p = checkFreshness("x", B, git({ commitExists: () => false }));
    assert.match(p[0] as string, /fetch-depth: 0/);
  });
});

test("tests and the other scripts are not engine paths; snapshot.ts and treat.ts are", () => {
  for (const p of ENGINE_PATHS) {
    assert.ok(!p.endsWith(".test.ts"));
    if (p.startsWith("scripts/")) assert.equal(p, "scripts/snapshot.ts");
  }
  assert.ok(ENGINE_PATHS.includes("scripts/snapshot.ts"));
  assert.ok(ENGINE_PATHS.includes("core/treat.ts"));
  assert.ok(ENGINE_PATHS.includes("core/adoption.ts"));
  assert.ok(ENGINE_PATHS.includes("core/inventory.ts"));
});

describe("findAbsolutePaths", () => {
  test("finds POSIX and Windows absolute paths", () => {
    assert.deepEqual(findAbsolutePaths('{"t": "/home/u/repo"}'), [
      "/home/u/repo",
    ]);
    assert.equal(findAbsolutePaths("at C:\\Users\\u\\x").length, 1);
  });

  test("ignores relative paths and URLs", () => {
    assert.deepEqual(
      findAbsolutePaths(
        '"core/checks/a.ts" https://github.com/x/y ".kiro/specs"',
      ),
      [],
    );
  });
});

describe("snapshots", () => {
  const snaps = readSnapshots();

  test("measure() stores the placeholder, not the measured path", () => {
    const dir = process.cwd();
    const now = new Date("2026-01-01T00:00:00Z");
    const m = measure(runDiagnosis(dir, now), runAdoptionEvaluation(dir, now));
    assert.equal(m.evaluation.target, TARGET_PLACEHOLDER);
  });

  test("checkSnapshot flags an absolute target and a missing RECORDED caveat", () => {
    const s = structuredClone(snaps[0] as Snapshot);
    s.evaluation.target = "/home/u/x";
    s.provenance.caveats = [];
    s.treatment ??= {} as NonNullable<Snapshot["treatment"]>;
    const p = checkSnapshot("x", s);
    assert.ok(p.some((x) => x.includes("evaluation.target")));
    assert.ok(p.some((x) => x.includes("RECORDED")));
  });

  test("checkSnapshot flags a malformed provenance", () => {
    const s = structuredClone(snaps[0] as Snapshot);
    s.provenance.engineCommit = "abc";
    s.provenance.measuredOn = "yesterday";
    assert.equal(
      checkSnapshot("x", s).filter((x) => x.includes("provenance")).length,
      2,
    );
  });

  test("datasetFromSnapshot exposes short measurement provenance", () => {
    const s = snaps[0] as Snapshot;
    assert.deepEqual(datasetFromSnapshot(s).measurement, {
      generatedAt: s.provenance.measuredOn,
      engineCommit: s.provenance.engineCommit.slice(0, 7),
      targetCommit: s.provenance.targetCommit.slice(0, 7),
    });
  });

  test("verifySnapshots reports an unknown engine commit", async () => {
    const p = await verifySnapshots({
      root: process.cwd(),
      git: git({ commitExists: () => false }),
    });
    assert.ok(p.some((x) => x.includes("not in this clone")));
  });
});

describe("adoption layer and findings detail in the snapshots", () => {
  const snaps = readSnapshots();

  test("every committed snapshot passes the new-layer checks", () => {
    for (const s of snaps) {
      assert.deepEqual(checkNewLayer("x", s), []);
      assert.deepEqual(checkProvenanceKept("x", s), []);
    }
  });

  test("duplicates are marked and add up to the legacy excluded count", () => {
    for (const s of snaps) {
      const dup = s.findings.filter((f) => f.scoring === "duplicate").length;
      assert.equal(dup, s.evaluation.excluded);
    }
    const saga = snaps.find((s) => s.display.id === "saga-bus-navigator");
    assert.ok((saga?.findings ?? []).some((f) => f.scoring === "duplicate"));
  });

  test("findings carry id, severity and evidence content; no absolute path is stored", () => {
    for (const s of snaps) {
      for (const f of s.findings) {
        assert.ok(f.id.length > 0);
        assert.ok(f.title.length > 0);
        assert.ok(
          ["death-cause-likely", "sign", "info", "no-material"].includes(
            f.severity,
          ),
        );
        for (const e of f.evidence) {
          assert.ok(Object.keys(e).length > 0, `${f.id}: empty evidence`);
          if (e.file !== undefined) {
            assert.ok(!e.file.startsWith("/"), e.file);
            assert.ok(!e.file.includes(".."), e.file);
          }
          if (e.line !== undefined) assert.ok(Number.isInteger(e.line));
        }
      }
      // every death-cause / sign finding points at something
      for (const f of s.findings)
        if (f.severity === "death-cause-likely" && f.axis !== "architecture")
          assert.ok(f.evidence.length > 0, `${f.id} has no evidence`);
    }
    const memo = snaps.find((s) => s.display.id === "dead-memo-cli");
    const c2 = memo?.findings.find((f) => f.id === "C2");
    assert.equal(c2?.severity, "death-cause-likely");
    assert.equal(c2?.evidence[0]?.file, ".kiro/steering/tech.md");
    assert.equal(typeof c2?.evidence[0]?.line, "number");
    assert.equal(c2?.evidence[1]?.file, "package.json");
    assert.deepEqual(findAbsolutePaths(JSON.stringify(snaps)), []);
  });

  test("the dataset passes the new layer through unchanged", () => {
    for (const s of snaps) {
      const d = datasetFromSnapshot(s);
      assert.equal(d.adoption.verdictKey, s.adoption.verdictKey);
      assert.deepEqual(d.adoption.barriers, s.adoption.barriers);
      assert.deepEqual(d.adoption.inventory, s.adoption.inventory);
      assert.deepEqual(d.findings, s.findings);
      assert.equal(d.verdictPremise, "legacy-axis-score");
    }
  });

  test("checkNewLayer flags an old verdict key, a lost finding mark and a count mismatch", () => {
    const s = structuredClone(snaps[0] as Snapshot);
    (s.adoption as { verdictKey: string }).verdictKey = "adopt";
    s.adoption.counts.total += 1;
    for (const f of s.findings) f.scoring = "scored";
    s.diagnosis.death += 1;
    const p = checkNewLayer("x", s);
    assert.ok(p.some((x) => x.includes("not a new key")));
    assert.ok(p.some((x) => x.includes("counts.total")));
    assert.ok(p.some((x) => x.includes("marked duplicate")));
    assert.ok(p.some((x) => x.includes("diagnosis counts")));
  });

  test("checkNewLayer flags missing blocks", () => {
    const s = structuredClone(snaps[0] as Snapshot) as Partial<Snapshot>;
    delete s.adoption;
    delete s.findings;
    const p = checkNewLayer("x", s as Snapshot);
    assert.equal(p.length, 2);
  });

  test("findingDetails marks architecture findings as unscored", () => {
    const dir = process.cwd();
    const now = new Date("2026-01-01T00:00:00Z");
    const diag = runDiagnosis(dir, now);
    const f = findingDetails(diag, runAdoptionEvaluation(dir, now));
    for (const x of f.filter((y) => y.axis === "architecture"))
      assert.equal(x.scoring, "unscored-axis");
  });
});

describe("duplicate marking (per-check-id deduction caps)", () => {
  const f = (
    id: string,
    severity: EvalFinding["severity"],
    file: string,
  ): EvalFinding => ({
    id,
    severity,
    title: `${id} ${file}`,
    meaning: "m",
    evidence: [{ file, line: 1 }],
  });
  const marks = (
    axis: string,
    findings: EvalFinding[],
  ): FindingDetail["scoring"][] =>
    findingDetails({ findings: [] }, { axes: [{ key: axis, findings }] }).map(
      (x) => x.scoring,
    );

  test("three signs of one check: scored, duplicate, duplicate (cap 15)", () => {
    assert.deepEqual(
      marks("conventions", [
        f("C3", "sign", "a"),
        f("C3", "sign", "b"),
        f("C3", "sign", "c"),
      ]),
      ["scored", "duplicate", "duplicate"],
    );
  });

  test("three death-causes of one check: scored, scored, duplicate (cap 80)", () => {
    assert.deepEqual(
      marks("requirements", [
        f("R3", "death-cause-likely", "a"),
        f("R3", "death-cause-likely", "b"),
        f("R3", "death-cause-likely", "c"),
      ]),
      ["scored", "scored", "duplicate"],
    );
  });

  test("different ids, other severities and info are never duplicates; the cap is per axis", () => {
    assert.deepEqual(
      marks("conventions", [
        f("C3", "sign", "a"),
        f("C2", "sign", "a"),
        f("C1", "info", "a"),
        f("C1", "info", "b"),
        f("C4", "no-material", "a"),
      ]),
      ["scored", "scored", "scored", "scored", "scored"],
    );
    const two = findingDetails(
      { findings: [] },
      {
        axes: [
          { key: "conventions", findings: [f("X", "sign", "a")] },
          { key: "harness", findings: [f("X", "sign", "a")] },
        ],
      },
    );
    assert.deepEqual(
      two.map((x) => x.scoring),
      ["scored", "scored"],
    );
  });

  test("the duplicate marks equal the engine's excluded count on every axis of a real run", () => {
    const dir = process.cwd();
    const now = new Date("2026-01-01T00:00:00Z");
    const ev = runAdoptionEvaluation(dir, now);
    const d = findingDetails(runDiagnosis(dir, now), ev);
    for (const a of ev.axes)
      assert.equal(
        d.filter((x) => x.axis === a.key && x.scoring === "duplicate").length,
        a.excluded,
      );
  });
});

describe("snapshot of a target without diagnostic material (README only)", () => {
  test("severity has one source: findings and diagnosis counts agree and the new-layer checks pass", () => {
    const { dir, cleanup } = makeRepo({ "README.md": "# hello\n" });
    try {
      const now = new Date("2026-11-17T00:00:00Z");
      const m = measure(
        runDiagnosis(dir, now),
        runAdoptionEvaluation(dir, now),
      );
      const s: Snapshot = {
        provenance: {
          repository: "x/readme-only",
          measuredOn: "2026-11-17",
          engineCommit: A,
          targetCommit: B,
          targetCommitDate: "2026-11-17",
          method: "test",
        },
        display: {
          id: "readme-only",
          tabLabel: "r",
          targetName: "readme-only",
          status: "s",
          meta: [],
        },
        ...m,
      };
      assert.deepEqual(checkNewLayer("readme-only", s), []);
      assert.deepEqual(checkSnapshot("readme-only", s), []);
      assert.equal(s.adoption.verdictKey, "undeterminable");
      // diagnosis keeps its own severity; the evaluation demotion is recorded, not mixed in
      const demoted = s.findings.filter(
        (x) => x.evaluatedSeverity === "no-material",
      );
      assert.ok(demoted.length > 0);
      assert.ok(demoted.every((x) => x.severity !== "no-material"));
      assert.equal(s.evaluation.excluded, 0);
    } finally {
      cleanup();
    }
  });
});

describe("checkNewLayer robustness and cross-checks", () => {
  const base = (): Snapshot => structuredClone(readSnapshots()[0] as Snapshot);

  test("counts.auto / counts.human are matched against the barrier list", () => {
    const s = base();
    s.adoption.counts.auto += 1;
    s.adoption.counts.human -= 1;
    assert.ok(
      checkNewLayer("x", s).some((p) => p.includes("counts auto/human")),
    );
  });

  test("a partial or malformed adoption block is reported, never a TypeError", () => {
    for (const mutate of [
      (a: Record<string, unknown>) => delete a["barriers"],
      (a: Record<string, unknown>) => delete a["counts"],
      (a: Record<string, unknown>) => (a["unconfirmed"] = "nope"),
      (a: Record<string, unknown>) => (a["inventory"] = null),
      (a: Record<string, unknown>) => delete a["construction"],
      (a: Record<string, unknown>) => delete a["aidlc"],
    ]) {
      const s = base();
      mutate(s.adoption as unknown as Record<string, unknown>);
      let p: string[] = [];
      assert.doesNotThrow(() => (p = checkNewLayer("x", s)));
      assert.ok(p.length > 0);
    }
    const s = base();
    (s as unknown as Record<string, unknown>)["adoption"] = {};
    assert.doesNotThrow(() => checkNewLayer("x", s));
    (s as unknown as Record<string, unknown>)["findings"] = {};
    assert.ok(
      checkNewLayer("x", s).some((p) => p.includes("findings is not a list")),
    );
  });
});

test("adoptionData passes the AI-DLC version note, the decision rule and the construction notes to the dashboard", () => {
  for (const s of readSnapshots()) {
    const a = adoptionData(s.adoption);
    assert.deepEqual(a.aidlc, s.adoption.aidlc);
    assert.deepEqual(a.construction, s.adoption.construction);
    assert.equal(a.decisionRule, s.adoption.decisionRule);
    assert.ok(a.construction.notes.length > 0);
  }
});
