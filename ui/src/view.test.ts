import { test } from "node:test";
import assert from "node:assert/strict";
import { DATASETS } from "./data/dashboard-data.ts";
import {
  ADOPTION_VERDICT_VIEW,
  DIRECTION_TONE,
  classCounts,
  countDirection,
  evidenceFor,
  exitDirection,
  scoreBarLabel,
  scoreDirection,
  verdictDirection,
} from "./view.ts";
import { ADOPTION_VERDICT_KEYS, DISPLAY_CLASS_KEYS } from "./data/types.ts";

test("verdict view covers all four keys with distinct tones", () => {
  assert.deepEqual(
    Object.keys(ADOPTION_VERDICT_VIEW).sort(),
    [...ADOPTION_VERDICT_KEYS].sort(),
  );
  const tones = ADOPTION_VERDICT_KEYS.map((k) => ADOPTION_VERDICT_VIEW[k].tone);
  assert.equal(new Set(tones).size, 4);
});

test("only an improvement is green", () => {
  assert.equal(DIRECTION_TONE.improved, "green");
  for (const k of ["worse", "changed", "unchanged"] as const)
    assert.notEqual(DIRECTION_TONE[k], "green");
  assert.equal(DIRECTION_TONE.worse, "red");
});

test("exit code direction: 0 is success", () => {
  assert.equal(exitDirection(1, 0), "improved");
  assert.equal(exitDirection(0, 1), "worse");
  assert.equal(exitDirection(1, 1), "unchanged");
  assert.equal(exitDirection(1, 2), "changed");
  // dead-memo-cli: build 2 -> 0 improved, test 1 -> 1 unchanged (never green)
  assert.equal(exitDirection(2, 0), "improved");
});

test("score direction: higher is better, null has no direction", () => {
  assert.equal(scoreDirection(0, 70), "improved");
  assert.equal(scoreDirection(70, 30), "worse");
  assert.equal(scoreDirection(null, 85), "changed");
  assert.equal(scoreDirection(85, null), "changed");
  assert.equal(scoreDirection(null, null), "unchanged");
  assert.equal(scoreDirection(0, undefined), "changed");
});

test("count and legacy verdict direction", () => {
  assert.equal(countDirection(5, 2), "improved");
  assert.equal(countDirection(2, 5), "worse");
  assert.equal(verdictDirection("too early", "partial adoption"), "improved");
  assert.equal(verdictDirection("ready", "too early"), "worse");
  assert.equal(verdictDirection("cannot judge", "ready"), "changed");
});

test("score bar aria-label includes the axis name", () => {
  assert.equal(scoreBarLabel("Harness", 40), "Harness: 40 out of 100");
  assert.equal(
    scoreBarLabel("Harness", null),
    "Harness: no material (excluded)",
  );
});

test("every barrier in the data has finding evidence", () => {
  for (const d of DATASETS)
    for (const b of d.adoption.barriers)
      assert.ok(evidenceFor(b, d.findings).length > 0, `${d.id} ${b.key}`);
});

test("C3 barriers only show evidence from their own file", () => {
  const d = DATASETS.find((x) => x.id === "kiro-mobile-bridge")!;
  for (const b of d.adoption.barriers)
    for (const e of evidenceFor(b, d.findings)) assert.equal(e.file, b.asset);
});

test("class counts cover six classes and match the engine totals", () => {
  for (const d of DATASETS) {
    const c = classCounts(d.adoption.inventory);
    assert.deepEqual(Object.keys(c), [...DISPLAY_CLASS_KEYS]);
    const inScope = d.adoption.inventory.filter((x) => !x.outOfScope).length;
    assert.equal(
      Object.values(c).reduce((s, n) => s + n, 0),
      inScope,
    );
  }
});
