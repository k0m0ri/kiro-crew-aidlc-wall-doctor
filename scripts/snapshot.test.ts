import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { runAdoptionEvaluation } from "../core/adoption.ts";
import { runDiagnosis } from "../core/run.ts";
import { readSnapshots } from "./generate-dashboard-data.ts";
import {
  ENGINE_PATHS,
  TARGET_PLACEHOLDER,
  checkFreshness,
  checkNewLayer,
  checkProvenanceKept,
  checkSnapshot,
  datasetFromSnapshot,
  findAbsolutePaths,
  findingDetails,
  measure,
  verifySnapshots,
} from "./snapshot.ts";
import type { GitQueries, Snapshot } from "./snapshot.ts";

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

test("scripts and tests are not engine paths", () => {
  for (const p of ENGINE_PATHS) {
    assert.ok(!p.startsWith("scripts/"));
    assert.ok(!p.endsWith(".test.ts"));
  }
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

  test("findings carry id, severity and evidence; no absolute path is stored", () => {
    for (const s of snaps)
      for (const f of s.findings) {
        assert.ok(f.id.length > 0);
        assert.ok(
          ["death-cause-likely", "sign", "info", "no-material"].includes(
            f.severity,
          ),
        );
      }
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
