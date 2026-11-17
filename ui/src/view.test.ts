import { test } from "node:test";
import assert from "node:assert/strict";
import { DATASETS } from "./data/dashboard-data.ts";
import {
  ADOPTION_VERDICT_VIEW,
  DIRECTION_TONE,
  classCounts,
  countDirection,
  evidenceFor,
  evidenceLocation,
  exitDirection,
  outOfScopeCount,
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
  assert.equal(exitDirection(1, 2), "worse");
  assert.equal(exitDirection(2, 1), "improved");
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

test("exit directions of the current treatment records are unchanged by the lower-is-better rule", () => {
  const got = DATASETS.filter((d) => d.treatment).map((d) => [
    d.id,
    exitDirection(
      d.treatment!.after.build.before,
      d.treatment!.after.build.after,
    ),
    exitDirection(
      d.treatment!.after.test.before,
      d.treatment!.after.test.after,
    ),
  ]);
  assert.deepEqual(got, [
    ["dead-memo-cli", "improved", "unchanged"],
    ["dead-link-cli", "improved", "improved"],
  ]);
});

test("evidence location shows line and lines", () => {
  assert.equal(evidenceLocation({ file: "a.md", line: 3 }), "a.md:3");
  assert.equal(
    evidenceLocation({ file: "a.md", lines: [15, 19] }),
    "a.md:15-19",
  );
  assert.equal(
    evidenceLocation({ file: "a.md", lines: [3, 8, 21] }),
    "a.md:3,8,21",
  );
  assert.equal(evidenceLocation({ file: "a.md" }), "a.md");
});

test("out-of-scope assets are excluded from class counts but counted separately", () => {
  const base = DATASETS[0].adoption.inventory[0];
  const inv = [
    base,
    { ...base, outOfScope: true },
    { ...base, outOfScope: true },
  ];
  assert.equal(outOfScopeCount(inv), 2);
  assert.equal(
    Object.values(classCounts(inv)).reduce((s, n) => s + n, 0),
    1,
  );
  assert.equal(outOfScopeCount(DATASETS[0].adoption.inventory), 0);
});
