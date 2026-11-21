// Drift guard (Issue #74): every check id and treatment label the dashboard
// can show has a glossary entry, and the glossary has no copy of its own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DATASETS } from "./data/dashboard-data.ts";
import {
  CHECK_DEFINITIONS,
  CHECK_IDS,
  TREATMENT_KINDS,
} from "../../core/definitions.ts";
import {
  barrierKinds,
  checkTitle,
  datasetCheckIds,
  displayedCheckIds,
  displayedTreatments,
  glossaryAreas,
  otherTreatmentKinds,
  treatmentTitle,
} from "./glossary.ts";

test("every check id a dataset carries has a glossary entry", () => {
  for (const d of DATASETS) {
    const ids = datasetCheckIds(d);
    for (const id of displayedCheckIds(d)) assert.ok(ids.includes(id));
    assert.ok(ids.length > 0, d.id);
    const listed = new Set(
      glossaryAreas(d).flatMap((a) => a.checks.map((c) => c.id as string)),
    );
    for (const id of ids) {
      assert.ok(listed.has(id), `${d.id}: ${id} is not in the glossary`);
      assert.ok(checkTitle(id), `${d.id}: ${id} has no hover text`);
    }
  }
});

test("every barrier id a dataset shows is explained as a barrier kind", () => {
  const kinds = new Set(barrierKinds().map((b) => b.id as string));
  for (const d of DATASETS)
    for (const b of d.adoption.barriers)
      assert.ok(kinds.has(b.id), `${d.id}: barrier ${b.id}`);
});

test("construction-note ids are picked up (T1, T3, T4 in every dataset)", () => {
  for (const d of DATASETS) {
    const ids = displayedCheckIds(d);
    for (const id of ["T1", "T3", "T4"]) assert.ok(ids.includes(id), d.id);
  }
});

test("the glossary lists every defined check exactly once and marks what is shown", () => {
  for (const d of DATASETS) {
    const all = glossaryAreas(d).flatMap((a) => a.checks);
    assert.deepEqual(all.map((c) => c.id).sort(), [...CHECK_IDS].sort());
    const shown = new Set(displayedCheckIds(d));
    for (const c of all) assert.equal(c.shown, shown.has(c.id), c.id);
    // Evidence-only findings do not count as printed labels.
    assert.ok(
      all.some((c) => !c.shown),
      `${d.id}: every id marked shown`,
    );
  }
});

test("every treatment label a dataset shows resolves to a defined kind", () => {
  let n = 0;
  for (const d of DATASETS) {
    for (const t of displayedTreatments(d)) {
      assert.ok(t.def, `${d.id}: ${t.id} kind ${t.kind} has no definition`);
      assert.ok(treatmentTitle(t.id, t.kind));
      n++;
    }
  }
  assert.ok(n > 0, "no dataset carries treatment proposals");
});

test("live proposals are labelled too; together with the rest every kind is explained", () => {
  const d = DATASETS.find((x) => !x.treatment) ?? DATASETS[0];
  const live = TREATMENT_KINDS.map((kind, i) => ({ id: `t${i + 1}`, kind }));
  const shown = displayedTreatments(d, live);
  assert.ok(shown.every((t) => t.def));
  assert.deepEqual(otherTreatmentKinds(shown), []);
  // Without any proposal, every kind is still explained as "not proposed here".
  const bare = { ...d, treatment: undefined };
  assert.deepEqual(
    otherTreatmentKinds(displayedTreatments(bare)).map((t) => t.kind),
    TREATMENT_KINDS,
  );
});

test("an unknown kind is shown as undefined rather than invented", () => {
  const [t] = displayedTreatments(DATASETS[0], [
    { id: "t9", kind: "nope" },
  ]).filter((x) => x.kind === "nope");
  assert.equal(t?.def, undefined);
  assert.equal(treatmentTitle("t9", "nope"), undefined);
  assert.equal(checkTitle("Z9"), undefined);
});

test("the UI keeps no second copy of the engine texts", () => {
  for (const f of ["App.tsx", "glossary.ts", "view.ts"]) {
    const src = readFileSync(new URL(f, import.meta.url), "utf8");
    for (const id of CHECK_IDS) {
      const c = CHECK_DEFINITIONS[id];
      const branches = Object.values(
        (c as { branches?: Record<string, { when: string; meaning: string }> })
          .branches ?? {},
      ).flatMap((b) => [b.when, b.meaning]);
      for (const text of [c.summary, c.meaning, ...branches])
        assert.ok(!src.includes(text), `${f} restates ${id}`);
    }
  }
});
