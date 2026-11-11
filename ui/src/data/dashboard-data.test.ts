import { test } from "node:test";
import assert from "node:assert/strict";
import { AXIS_KEYS, AXIS_LABELS, DATASETS } from "./dashboard-data.ts";

test("there are exactly the two expected dataset groups", () => {
  assert.deepEqual(
    DATASETS.map((d) => d.id),
    ["dead-memo-cli", "kiro-mobile-bridge", "saga-bus-navigator"],
  );
  assert.equal(new Set(DATASETS.map((d) => d.id)).size, DATASETS.length);
});

test("every dataset has all axis keys and labels", () => {
  for (const d of DATASETS) {
    assert.deepEqual(Object.keys(d.scores).sort(), [...AXIS_KEYS].sort());
  }
  assert.deepEqual(Object.keys(AXIS_LABELS).sort(), [...AXIS_KEYS].sort());
});

test("scores are null or integers within 0-100", () => {
  for (const d of DATASETS) {
    const all = [
      ...Object.values(d.scores),
      ...Object.values(d.treatment?.after.scores ?? {}),
    ];
    for (const s of all) {
      if (s === null) continue;
      assert.ok(Number.isInteger(s) && s >= 0 && s <= 100, `${d.id}: ${s}`);
    }
  }
});

test("counts are non-negative integers", () => {
  for (const d of DATASETS) {
    for (const n of Object.values(d.counts)) {
      assert.ok(Number.isInteger(n) && n >= 0, d.id);
    }
  }
});

test("After keys are a subset of Before keys and values are not null", () => {
  for (const d of DATASETS) {
    if (!d.treatment) continue;
    for (const [k, v] of Object.entries(d.treatment.after.scores)) {
      assert.ok(k in d.scores, `${d.id}: unknown After key ${k}`);
      assert.notEqual(v, null);
    }
    assert.ok(d.treatment.after.deathCount <= d.counts.death);
  }
});

test("dead-memo-cli matches verified measurements", () => {
  const d = DATASETS[0];
  assert.deepEqual(d.counts, { death: 5, sign: 9, info: 4 });
  assert.equal(d.scores.harness, 40);
  assert.equal(d.verdict, "まだ早い");
  const t = d.treatment!;
  assert.deepEqual(
    t.proposals.map((p) => p.id),
    ["t1", "t2"],
  );
  assert.equal(t.after.scores.conventions, 70);
  assert.equal(t.after.deathCount, 2);
  assert.equal(t.after.verdict, "部分導入");
  assert.deepEqual(t.after.build, { before: 2, after: 0 });
  assert.deepEqual(t.after.test, { before: 1, after: 1 });
});

test("revival is verified only if build and test both end at exit 0", () => {
  for (const d of DATASETS) {
    if (!d.treatment) continue;
    const { build, test: tst } = d.treatment.after;
    assert.equal(
      d.treatment.revival.verified,
      build.after === 0 && tst.after === 0,
    );
  }
  assert.equal(DATASETS[0].treatment!.revival.verified, false);
});

test("real repositories match verified values and carry the B note", () => {
  const [, a, b] = DATASETS;
  assert.deepEqual(a.counts, { death: 0, sign: 3, info: 7 });
  assert.equal(a.migrationDifficulty, "高");
  assert.equal(a.scores.testFoundation, 45);
  assert.deepEqual(b.counts, { death: 0, sign: 32, info: 59 });
  assert.equal(b.migrationDifficulty, "中");
  assert.equal(b.scores.requirements, 70);
  assert.equal(b.verdict, "導入推奨");
  assert.equal(b.scores.harness, null);
  assert.ok(b.notes?.some((n) => n.includes("per-check-id deduction caps")));
});
