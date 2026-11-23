import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { runAdoptionEvaluation } from "../core/adoption.ts";
import { runDiagnosis } from "../core/run.ts";
import {
  OUTPUT,
  ROOT,
  readSnapshots,
  renderDashboardData,
} from "./generate-dashboard-data.ts";
import {
  WITHHELD_TARGET_COMMIT,
  datasetFromSnapshot,
  measure,
} from "./snapshot.ts";
import type { Snapshot } from "./snapshot.ts";

describe("dashboard-data.ts is generated from the snapshots", () => {
  test("re-running the generator in memory reproduces the committed file", async () => {
    const expected = await renderDashboardData(readSnapshots());
    assert.equal(
      readFileSync(OUTPUT, "utf8"),
      expected,
      "ui/src/data/dashboard-data.ts differs from the generator output; run `npm run generate:dashboard-data` (never edit it by hand)",
    );
  });

  test("the generated file is marked as generated", () => {
    assert.match(readFileSync(OUTPUT, "utf8"), /^\/\/ GENERATED — do not edit/);
  });

  test("a hand edit of a number or a snapshot change is detected", async () => {
    const committed = readFileSync(OUTPUT, "utf8");
    assert.notEqual(
      committed.replace("harness: 40,", "harness: 41,"),
      committed,
    );
    const snaps = readSnapshots();
    (snaps[0] as Snapshot).diagnosis.death += 1;
    assert.notEqual(await renderDashboardData(snaps), committed);
  });

  test("every snapshot carries provenance and the datasets keep their display names", () => {
    const snaps = readSnapshots();
    for (const s of snaps) {
      const p = s.provenance;
      assert.match(p.measuredOn, /^\d{4}-\d{2}-\d{2}$/);
      assert.match(p.engineCommit, /^[0-9a-f]{40}$/);
      // Third-party datasets ship a neutral label and no commit (Issue #21).
      const thirdParty = s.display.id.startsWith("third-party-dataset-");
      if (thirdParty) {
        assert.equal(p.targetCommit, WITHHELD_TARGET_COMMIT);
        assert.equal(p.repository, s.display.targetName);
      } else {
        assert.match(p.targetCommit, /^[0-9a-f]{40}$/);
        assert.ok(p.repository.includes("/"));
      }
      assert.equal(s.evaluation.axes.length, 5);
    }
    assert.deepEqual(
      snaps.map((s) => s.display.targetName),
      [
        "dead-memo-cli",
        "Third-party dataset A",
        "Third-party dataset B",
        "dead-link-cli",
        "healthy-mini",
      ],
    );
  });

  test("healthy-mini is a dataset and its committed verdict is Adoptable", () => {
    const datasets = readSnapshots().map(datasetFromSnapshot);
    assert.equal(datasets.length, 5);
    const d = datasets.find((x) => x.id === "healthy-mini");
    assert.ok(d, "healthy-mini dataset is missing");
    assert.equal(d.adoption.verdictKey, "adoptable");
    assert.equal(d.adoption.verdict, "導入可能");
    assert.equal(d.adoption.provisional, true);
    assert.equal(d.adoption.barriers.length, 0);
    assert.equal(d.adoption.counts.unconfirmedTarget, 0);
    assert.equal(d.adoption.baseline.version, "2.11.4");
    assert.equal(d.adoption.baseline.harness, "kiro");
    assert.equal(d.counts.death, 0);
    // the other four stay Conditional
    assert.deepEqual(
      datasets
        .filter((x) => x.id !== "healthy-mini")
        .map((x) => x.adoption.verdictKey),
      ["conditional", "conditional", "conditional", "conditional"],
    );
  });

  test("revival is verified only when build and test both end at exit 0, dead-memo-cli is NOT verified, dead-link-cli IS verified", () => {
    const datasets = readSnapshots().map(datasetFromSnapshot);
    for (const d of datasets) {
      if (!d.treatment) continue;
      const { build, test: t } = d.treatment.after;
      assert.equal(
        d.treatment.revival.verified,
        build.after === 0 && t.after === 0,
      );
    }
    assert.equal(datasets[0]?.treatment?.revival.verified, false);
    assert.equal(datasets[3]?.id, "dead-link-cli");
    assert.equal(datasets[3]?.treatment?.revival.verified, true);
  });
});

describe("snapshot transformation against the real engine (healthy-mini)", () => {
  test("engine output run through the snapshot transformation matches the fixture expectations", () => {
    const dir = join(ROOT, "fixtures", "healthy-mini");
    const now = new Date("2026-11-11T00:00:00Z");
    const snapshot: Snapshot = {
      provenance: {
        repository: "fixtures/healthy-mini",
        measuredOn: "2026-11-11",
        engineCommit: "0".repeat(40),
        targetCommit: "0".repeat(40),
        targetCommitDate: "2026-11-11",
        method: "test",
      },
      display: {
        id: "healthy-mini",
        tabLabel: "healthy-mini",
        targetName: "healthy-mini",
        status: "Fixture",
        meta: [],
      },
      ...measure(runDiagnosis(dir, now), runAdoptionEvaluation(dir, now)),
    };
    const d = datasetFromSnapshot(snapshot);
    assert.equal(d.counts.death, 0);
    assert.deepEqual(d.scores, {
      conventions: 100,
      requirements: 100,
      harness: 85,
      testFoundation: 70,
      review: 85,
    });
    assert.equal(d.verdict, "ready");
    // the transformation must not invent anything the engine did not report
    assert.equal(snapshot.evaluation.verdict, "導入推奨");
    assert.equal(typeof snapshot.evaluation.excluded, "number");
  });
});
