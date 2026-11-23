import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DATASETS, EXPERIMENTS } from "./data/dashboard-data.ts";
import type { LiveResult, TreatmentResult } from "./live-treatment.ts";
import {
  ADOPTION_VERDICT_VIEW,
  DIRECTION_TONE,
  EXPERIMENT_VERDICT_VIEW,
  NO_VALUE,
  REFERENCE_SOURCE,
  TRUST_KEYS,
  TRUST_VIEW,
  adoptionVerdictDirection,
  adoptionVerdictRows,
  barrierRows,
  classCounts,
  countDirection,
  deltaRows,
  evidenceFor,
  evidenceLocation,
  exitDirection,
  numericDelta,
  observationView,
  outOfScopeCount,
  scoreBarLabel,
  scoreDirection,
  verdictDirection,
  verdictDrivers,
  verdictSummary,
} from "./view.ts";
import {
  ADOPTION_RESULT_SCHEMA,
  ADOPTION_VERDICT_KEYS,
  BARRIER_KINDS,
  BARRIER_RESULT_SCHEMA,
  DISPLAY_CLASS_KEYS,
  EXPERIMENT_VERDICTS,
} from "./data/types.ts";
import type {
  BarrierCounts,
  ExperimentRecord,
  RecordedBarriers,
} from "./data/types.ts";
import {
  AIDLC_BASELINE_VERSION,
  BARRIER_KINDS as CORE_BARRIER_KINDS,
  TARGET_HARNESS,
} from "../../core/adoption.ts";
import {
  ADOPTION_RESULT_SCHEMA as CORE_ADOPTION_SCHEMA,
  BARRIER_RESULT_SCHEMA as CORE_BARRIER_SCHEMA,
} from "../../core/treat-cli.ts";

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
  const d = DATASETS.find((x) => x.id === "third-party-dataset-a")!;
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

// --- Issue #69: verdict hero, delta table, trust badges ---------------------

const byId = (id: string) => DATASETS.find((x) => x.id === id)!;

function liveResult(over: Partial<TreatmentResult> = {}): LiveResult {
  return {
    result: {
      target: "/t/dead-memo-cli",
      copyDir: "/tmp/copy",
      applied: ["fix-rename-miss"],
      notApplied: [],
      before: { build: 2, test: 1 },
      after: { build: 0, test: 0 },
      revivalVerified: true,
      generatedAt: "2026-11-21T10:00:00Z",
      ...over,
    },
    fromTool: true,
    decisionKey: "k1",
  };
}

test("each verdict has its own symbol and word, not only a tone", () => {
  const symbols = ADOPTION_VERDICT_KEYS.map(
    (k) => ADOPTION_VERDICT_VIEW[k].symbol,
  );
  assert.equal(new Set(symbols).size, ADOPTION_VERDICT_KEYS.length);
  assert.equal(ADOPTION_VERDICT_VIEW.adoptable.label, "Adoptable");
  assert.equal(ADOPTION_VERDICT_VIEW.conditional.label, "Conditional");
  assert.equal(ADOPTION_VERDICT_VIEW["not-feasible"].label, "Not yet");
});

test("trust badges: three kinds, each with its own word, symbol and border", () => {
  assert.deepEqual([...TRUST_KEYS], ["live", "recorded", "relayed"]);
  assert.equal(TRUST_VIEW.live.label, "Measured (live)");
  assert.equal(TRUST_VIEW.recorded.label, "Recorded");
  assert.equal(TRUST_VIEW.relayed.label, "Unverified (relayed)");
  const symbols = TRUST_KEYS.map((k) => TRUST_VIEW[k].symbol);
  assert.equal(new Set(symbols).size, 3);
  // Unverified stays dashed and neutral; the other two are solid.
  assert.equal(TRUST_VIEW.relayed.line, "dashed");
  assert.equal(TRUST_VIEW.relayed.tone, "gray");
  assert.equal(TRUST_VIEW.live.line, "solid");
  assert.equal(TRUST_VIEW.recorded.line, "solid");
  assert.notEqual(TRUST_VIEW.live.tone, TRUST_VIEW.relayed.tone);
});

test("verdict drivers are the barriers, then the target-specific unknowns", () => {
  for (const d of DATASETS) {
    const a = d.adoption;
    const drivers = verdictDrivers(a);
    const targetUnknowns = a.unconfirmed.filter((u) => u.scope === "target");
    assert.equal(drivers.length, a.barriers.length + targetUnknowns.length);
    assert.deepEqual(
      drivers.filter((x) => x.kind === "barrier").map((x) => x.title),
      a.barriers.map((b) => b.title),
    );
    assert.equal(
      drivers.filter((x) => x.kind === "unconfirmed").length,
      a.counts.unconfirmedTarget,
    );
    assert.equal(new Set(drivers.map((x) => x.key)).size, drivers.length);
  }
  // dead-memo-cli: 4 barriers + 1 target unknown; the 2 tool-side notes are not used.
  const memo = verdictDrivers(byId("dead-memo-cli").adoption);
  assert.deepEqual(
    memo.map((x) => x.kind),
    ["barrier", "barrier", "barrier", "barrier", "unconfirmed"],
  );
});

test("sticky bar summary uses the engine counts", () => {
  assert.equal(
    verdictSummary(byId("dead-memo-cli").adoption),
    "4 barriers (3 auto, 1 human) · 1 target-specific unconfirmed",
  );
  assert.equal(
    verdictSummary(byId("third-party-dataset-b").adoption),
    "1 barrier (0 auto, 1 human)",
  );
});

test("numeric delta is signed and empty for non-numbers", () => {
  assert.equal(numericDelta(2, 0), "−2");
  assert.equal(numericDelta(0, 70), "+70");
  assert.equal(numericDelta(1, 1), "±0");
  assert.equal(numericDelta(null, 85), "");
  assert.equal(numericDelta("too early", "ready"), "");
});

test("delta rows: record rows show the snapshot's date and target commit, labelled as the snapshot's", () => {
  const d = byId("dead-memo-cli");
  const rows = deltaRows(d);
  const build = rows.find((r) => r.key === "record-build")!;
  assert.deepEqual(
    [build.before, build.after, build.delta, build.direction, build.source],
    ["2", "0", "−2", "improved", "recorded"],
  );
  const testRow = rows.find((r) => r.key === "record-test")!;
  assert.deepEqual([testRow.delta, testRow.direction], ["±0", "unchanged"]);
  const snap = `snapshot ${d.measurement.generatedAt} · target ${d.measurement.targetCommit}`;
  for (const r of rows.filter((x) => x.group === "record")) {
    assert.equal(r.provenance, snap, r.key);
    // The treatment record has no date of its own: never "recorded <date>".
    assert.doesNotMatch(r.provenance, /recorded/);
  }
  // Only re-measured axes are listed (dead-memo-cli: conventions).
  assert.deepEqual(
    rows.filter((r) => r.key.startsWith("legacy-")).map((r) => r.key),
    ["legacy-death", "legacy-verdict", "legacy-conventions"],
  );
  // No treatment record: no rows.
  assert.deepEqual(deltaRows(byId("third-party-dataset-a")), []);
});

test("the dashboard reads the same barrier schema and taxonomy the treat CLI prints", () => {
  assert.equal(BARRIER_RESULT_SCHEMA, CORE_BARRIER_SCHEMA);
  assert.deepEqual([...BARRIER_KINDS], [...CORE_BARRIER_KINDS]);
});

const counts = (byKind: Partial<BarrierCounts["byKind"]>, auto: number) => {
  const full = { C2: 0, C3: 0, R3: 0, H4: 0, A2: 0, ...byKind };
  const total = Object.values(full).reduce((a, b) => a + b, 0);
  return { total, auto, human: total - auto, byKind: full };
};
const recorded = (
  before: BarrierCounts,
  after: BarrierCounts,
): RecordedBarriers => ({
  schema: BARRIER_RESULT_SCHEMA,
  baseline: { version: AIDLC_BASELINE_VERSION, harness: TARGET_HARNESS },
  provisional: true,
  before,
  after,
  measured: {
    at: "2026-11-22T02:23:48.976Z",
    engineCommit: "a".repeat(40),
    targetCommit: "b".repeat(40),
    applied: ["t1", "t2"],
  },
});

test("barrier rows: a removed kind is improved, an untouched kind is shown unchanged", () => {
  // C2 removed by t2; C3 not addressed by any treatment.
  const rows = barrierRows(
    recorded(counts({ C2: 3, C3: 1 }, 3), counts({ C3: 1 }, 0)),
  );
  assert.deepEqual(
    rows.map((r) => [r.key, r.before, r.after, r.delta, r.direction]),
    [
      ["barriers-total", "4", "1", "−3", "improved"],
      ["barriers-C2", "3", "0", "−3", "improved"],
      ["barriers-C3", "1", "1", "±0", "unchanged"],
    ],
  );
  for (const r of rows) {
    assert.equal(r.group, "barriers");
    assert.equal(r.source, "recorded");
    assert.match(r.provenance, /static probes, provisional/);
    assert.match(r.provenance, /baseline AI-DLC 2\.11\.4, harness kiro/);
    assert.match(r.provenance, /treat run 2026-11-22T02:23:48\.976Z/);
    assert.match(r.provenance, /engine aaaaaaa · target bbbbbbb/);
  }
  assert.match(rows[0]!.metric, /provisional/);
  // Nothing removed: every row is unchanged, never green.
  const same = barrierRows(
    recorded(counts({ C3: 1 }, 0), counts({ C3: 1 }, 0)),
  );
  assert.ok(same.every((r) => r.direction === "unchanged" && r.delta === "±0"));
  assert.deepEqual(barrierRows(undefined), []);
});

test("delta rows: recorded barrier rows come from the snapshot's treatment run", () => {
  for (const id of ["dead-memo-cli", "dead-link-cli"]) {
    const d = byId(id);
    const b = d.treatment?.barriers;
    assert.ok(b, `${id} has a recorded barrier delta`);
    const rows = deltaRows(d).filter((r) => r.group === "barriers");
    assert.deepEqual(rows, barrierRows(b));
    // Before is the untreated target: it agrees with the adoption block.
    assert.equal(rows[0]!.before, String(d.adoption.counts.total));
  }
  // No treatment record: no barrier rows, and live data never carries any.
  assert.deepEqual(deltaRows(byId("third-party-dataset-a")), []);
});

test("the dashboard reads the same adoption-verdict schema the treat CLI prints", () => {
  assert.equal(ADOPTION_RESULT_SCHEMA, CORE_ADOPTION_SCHEMA);
  assert.equal(ADOPTION_RESULT_SCHEMA, "wall-doctor/treatment-adoption@1");
});

test("adoption verdict direction follows the display order; undeterminable has none", () => {
  assert.equal(
    adoptionVerdictDirection("conditional", "adoptable"),
    "improved",
  );
  assert.equal(
    adoptionVerdictDirection("conditional", "conditional"),
    "unchanged",
  );
  assert.equal(adoptionVerdictDirection("adoptable", "conditional"), "worse");
  assert.equal(
    adoptionVerdictDirection("not-feasible", "conditional"),
    "improved",
  );
  assert.equal(
    adoptionVerdictDirection("undeterminable", "adoptable"),
    "changed",
  );
  assert.deepEqual(adoptionVerdictRows(undefined), []);
});

test("delta rows: the recorded post-treatment adoption verdict of both treated datasets", () => {
  const expected = {
    "dead-link-cli": [
      "Conditional (条件付き可能)",
      "Adoptable (導入可能)",
      "improved",
    ],
    "dead-memo-cli": [
      "Conditional (条件付き可能)",
      "Conditional (条件付き可能)",
      "unchanged",
    ],
  } as const;
  for (const [id, [before, after, direction]] of Object.entries(expected)) {
    const d = byId(id);
    const a = d.treatment?.adoption;
    assert.ok(a, `${id} has a recorded post-treatment adoption verdict`);
    assert.equal(a.schema, ADOPTION_RESULT_SCHEMA);
    assert.equal(a.provisional, true);
    const rows = deltaRows(d).filter((r) => r.group === "adoption");
    assert.deepEqual(rows, adoptionVerdictRows(a));
    assert.equal(rows.length, 1);
    const r = rows[0]!;
    assert.deepEqual(
      [r.before, r.after, r.direction, r.source],
      [before, after, direction, "recorded"],
    );
    // Before is the untreated target: it agrees with the adoption block.
    assert.equal(a.before.verdictKey, d.adoption.verdictKey);
    // The evaluation's reasons are carried verbatim, also when unchanged.
    assert.deepEqual(r.reasons, {
      before: a.before.reasons,
      after: a.after.reasons,
    });
    assert.ok(r.reasons!.after.length > 0);
    // Same treat run as the barrier rows.
    assert.deepEqual(a.measured, d.treatment?.barriers?.measured);
    assert.match(r.provenance, /static evaluation, provisional/);
    assert.match(r.provenance, /baseline AI-DLC 2\.11\.4, harness kiro/);
    // Shown in the table next to the barrier and build/test rows.
    const groups = deltaRows(d).map((x) => x.group);
    assert.ok(groups.includes("record") && groups.includes("barriers"));
  }
  // dead-memo-cli stays conditional on its target-specific unconfirmed item.
  const memo = byId("dead-memo-cli").treatment!.adoption!.after;
  assert.equal(memo.counts.total, 0);
  assert.equal(memo.counts.unconfirmedTarget, 1);
  // No treatment record: no verdict row.
  assert.equal(byId("third-party-dataset-a").treatment, undefined);
});

test("App.tsx renders the verdict reasons under the adoption verdict row", () => {
  const src = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  assert.match(src, /r\.reasons\s*\?/);
  assert.match(src, /<VerdictReasons row=\{r\} reasons=\{r\.reasons\} \/>/);
  assert.match(src, /Verdict unchanged by the treatment: /);
});

test("delta rows: legacy rows are Reference, not Recorded, and name both sides", () => {
  const d = byId("dead-link-cli");
  const legacy = deltaRows(d).filter((r) => r.group === "legacy");
  assert.ok(legacy.length > 0);
  const snap = `snapshot ${d.measurement.generatedAt} · target ${d.measurement.targetCommit}`;
  for (const r of legacy) {
    assert.equal(r.source, "reference", r.key);
    assert.equal(
      r.provenance,
      `current diagnosis → treatment record · ${snap}`,
      r.key,
    );
  }
  // "reference" is not one of the three trust badges.
  assert.ok(!(TRUST_KEYS as readonly string[]).includes("reference"));
  assert.equal(REFERENCE_SOURCE.label, "Reference");
});

test("delta rows: unverified (relayed) rows show no numbers and no direction", () => {
  const d = byId("dead-memo-cli");
  const relayed = deltaRows(d, undefined, liveResult()).filter(
    (r) => r.group === "relayed",
  );
  assert.equal(relayed.length, 2);
  for (const r of relayed) {
    assert.equal(r.source, "relayed");
    assert.deepEqual(
      [r.before, r.after, r.delta],
      [NO_VALUE, NO_VALUE, NO_VALUE],
    );
    assert.equal(r.direction, undefined);
    assert.doesNotMatch(`${r.before}${r.after}${r.delta}`, /\d/);
  }
});

test("delta rows: a live measurement replaces the relayed claim and claims no target commit", () => {
  const d = byId("dead-memo-cli");
  const rows = deltaRows(
    d,
    liveResult(),
    liveResult({ after: { build: 9, test: 9 } }),
  );
  assert.equal(rows.filter((r) => r.group === "relayed").length, 0);
  const live = rows.filter((r) => r.group === "live");
  assert.deepEqual(
    live.map((r) => [
      r.metric,
      r.before,
      r.after,
      r.delta,
      r.direction,
      r.source,
    ]),
    [
      ["Build exit code", "2", "0", "−2", "improved", "live"],
      ["Test exit code", "1", "0", "−1", "improved", "live"],
    ],
  );
  for (const r of live) {
    assert.ok(!r.provenance.includes(d.measurement.targetCommit));
    assert.ok(r.provenance.includes("2026-11-21T10:00:00Z"));
  }
});

test("delta rows: a live measurement without a treatment record gives only live rows", () => {
  const d = byId("third-party-dataset-a");
  assert.equal(d.treatment, undefined);
  const rows = deltaRows(d, liveResult());
  assert.deepEqual(
    rows.map((r) => [r.key, r.group, r.source]),
    [
      ["live-build", "live", "live"],
      ["live-test", "live", "live"],
    ],
  );
});

test("mini verdict bar is not a live region", () => {
  const src = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  const bar = src.slice(src.indexOf("function MiniVerdictBar"));
  const body = bar.slice(0, bar.indexOf("\nfunction "));
  assert.doesNotMatch(body, /role="status"|aria-live/);
});

test("App.tsx uses theme tokens only: no color literals, no round charts", () => {
  const src = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(src, /\b(rgba?|hsla?|oklch|lab|lch)\(/);
  assert.doesNotMatch(src, /conic-gradient|<circle|<ellipse/);
  // The hero is built from the SDK parts.
  assert.match(
    src,
    /import \{[^}]*\bPageHeader\b[^}]*\bStatCard\b[^}]*\} from "@kirocrew\/app-sdk\/ui"/,
  );
});

// --- Harness observation (Issue #100) ---------------------------------------

const recordedExperiment = (): ExperimentRecord =>
  JSON.parse(
    readFileSync(
      new URL("./data/experiments/harness-observation.json", import.meta.url),
      "utf8",
    ),
  ) as ExperimentRecord;

test("the generated EXPERIMENTS are the committed record, unchanged", () => {
  assert.deepEqual(EXPERIMENTS, [recordedExperiment()]);
});

test("experiment verdict view covers the three values with distinct tones", () => {
  assert.deepEqual(
    Object.keys(EXPERIMENT_VERDICT_VIEW).sort(),
    [...EXPERIMENT_VERDICTS].sort(),
  );
  const tones = EXPERIMENT_VERDICTS.map((k) => EXPERIMENT_VERDICT_VIEW[k].tone);
  assert.equal(new Set(tones).size, 3);
  assert.equal(EXPERIMENT_VERDICT_VIEW.working.tone, "green");
});

test("observation view shows the committed record as recorded", () => {
  const e = recordedExperiment();
  const v = observationView(EXPERIMENTS[0] as ExperimentRecord);
  assert.equal(v.experimentId, "exp-001-output-via-report");
  assert.deepEqual(v.rule, e.rule);
  assert.equal(v.rule.checkerId, "output-via-report");
  assert.equal(
    v.rule.placedIn,
    "AI-DLC memory layer (aidlc/spaces/default/memory/project.md)",
  );
  assert.equal(v.frozenAt, "2026-11-22T08:54:20Z");
  assert.equal(v.harnessHash, e.context.harnessHash);
  assert.equal(v.harnessHashShort, "f58646116739");
  assert.deepEqual(
    v.rows.map((r) => [
      r.label,
      r.opportunities,
      r.violations,
      r.complianceRate,
      r.measuredRetrospectively,
    ]),
    [
      ["Baseline", "9", "9", "0", "yes"],
      ["Post-change", "16", "0", "1", "no"],
    ],
  );
  assert.deepEqual(
    v.rows.map((r) => r.perFile.map((f) => f.path)),
    [
      ["src/cli.ts", "src/indexer.ts", "src/parser.ts", "src/searcher.ts"],
      ["src/cli.ts", "src/stats.ts"],
    ],
  );
  assert.deepEqual(v.rows[1]?.perFile[0], {
    path: "src/cli.ts",
    opportunities: "16",
    violations: "0",
  });
  assert.equal(v.verdict.value, "working");
  assert.equal(v.verdict.label, "Working");
  // The reason (with its caveat) and the honesty note are shown in full.
  assert.equal(v.verdict.reason, e.verdict.reason);
  assert.match(v.verdict.reason, /Caveat: the drop is not new-code-only\./);
  assert.equal(v.honestyNote, e.honestyNote);
  assert.match(v.honestyNote, /measured retrospectively/);
  assert.match(v.provenance, /exp-001-output-via-report/);
  assert.match(v.provenance, /AI-DLC 2\.11\.4, harness kiro/);
});

test("observation view never recomputes the verdict or rounds a number", () => {
  const e = recordedExperiment();
  // Numbers that would contradict the verdict: the recorded value still wins.
  e.postChange.violations = 16;
  e.postChange.complianceRate = 0.123456789;
  const v = observationView(e);
  assert.equal(v.verdict.value, "working");
  assert.equal(v.verdict.label, "Working");
  assert.equal(v.rows[1]?.complianceRate, "0.123456789");
  assert.equal(v.rows[1]?.violations, "16");
});

test("App.tsx mounts the Harness observation section and renders every recorded part", () => {
  const src = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  const body = (name: string): string => {
    const at = src.slice(src.indexOf(`function ${name}`));
    return at.slice(0, at.indexOf("\nfunction "));
  };
  const app = body("WallDoctor");
  assert.match(
    app,
    /<HarnessObservationSection experiments=\{EXPERIMENTS\} \/>/,
  );
  // Mounted once, outside the per-dataset block: the record is not a dataset.
  assert.ok(app.indexOf("<HarnessObservationSection") > app.indexOf("</div>"));
  const section = body("HarnessObservationSection");
  assert.match(section, /title="Harness observation \(recorded experiment\)"/);
  const future = section.replace(/\s+/g, " ");
  for (const w of [
    "Future work",
    "repeated observation",
    "probe tasks",
    "sampled agent evaluation",
  ])
    assert.ok(future.includes(w), `future-work line lacks "${w}"`);
  const rec = body("ObservationRecord");
  for (const field of [
    "v.rule.text",
    "v.rule.placedIn",
    "v.rule.checkerId",
    "v.frozenAt",
    "v.harnessHashShort",
    "r.opportunities",
    "r.violations",
    "r.complianceRate",
    "r.measuredRetrospectively",
    "f.path",
    "f.opportunities",
    "f.violations",
    "v.verdict.label",
    "v.verdict.reason",
    "v.honestyNote",
    "v.provenance",
  ])
    assert.ok(
      rec.includes(`{${field}}`),
      `ObservationRecord does not render ${field}`,
    );
  assert.match(rec, /<TrustBadge trust="recorded" \/>/);
  assert.match(
    rec.replace(/\s+/g, " "),
    /Small-n demonstration of the mechanism: one rule, one toy project/,
  );
  // The record reaches the markup only through observationView (formatting only).
  assert.deepEqual(
    [...new Set(rec.match(/\be\.\w+/g) ?? [])],
    [],
    "ObservationRecord must not read the record directly",
  );
});
