import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { runEvaluation } from "../core/evaluation.ts";
import { runDiagnosis } from "../core/run.ts";
import { readSnapshots } from "./generate-dashboard-data.ts";
import {
  ENGINE_PATHS,
  TARGET_PLACEHOLDER,
  checkFreshness,
  checkSnapshot,
  datasetFromSnapshot,
  findAbsolutePaths,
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
    const m = measure(runDiagnosis(dir, now), runEvaluation(dir, now));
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
