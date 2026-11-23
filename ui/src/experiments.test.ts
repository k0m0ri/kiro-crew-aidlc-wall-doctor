import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  CHECKIN_LIST_MARKER,
  CHECKIN_LIST_SCHEMA,
  parseCheckinListLine,
} from "./checkins.ts";
import {
  EXPERIMENTS_STORE_KEY,
  experimentRow,
  liveObservationRows,
  memoryExperimentsStore,
  parseExperiment,
  parseExperiments,
  parseExperimentsCache,
  storageExperimentsStore,
  verdictLine,
  type ExperimentObservation,
} from "./experiments.ts";
import {
  checkinListLine,
  listCheckins,
  recordCheckin,
} from "../../core/checkin.ts";
import { DEFAULT_THRESHOLDS, freezeRule } from "../../core/experiment.ts";
import { presetParams } from "../../core/rule-checkers.ts";
import { EXP001_BASELINE, EXP001_POST } from "../../core/test-helpers.ts";
import { addWatch } from "../../core/watch.ts";

const KEY = "users-u-src-mdindex-1a2b3c4d";
const HASH = "f586461167398676f98ad0f9d6ba7cd0c996dac671e2c38530fc64c32067bd5c";

/** A working experiment as core lists it (exp-001's numbers, observed live). */
const working = (): ExperimentObservation => ({
  projectKey: KEY,
  experimentId: "exp-001-output-via-report",
  frozenAt: "2026-11-23T01:00:00.000Z",
  rule: {
    file: "aidlc/spaces/default/memory/project.md",
    text: "All user-facing output must go through the shared reporter in src/report.ts.",
  },
  checker: { id: "pattern-count", version: 1, preset: "output-via-report" },
  harnessHash: HASH,
  model: { id: "auto", version: null, source: "unknown" },
  kiroVersion: null,
  thresholds: { minOpportunities: 5, minDrop: 0.3 },
  baseline: { opportunities: 9, violations: 9 },
  post: { opportunities: 16, violations: 0 },
  checkins: 3,
  lastAt: "2026-12-07T00:00:05.000Z",
  harnessChangedAt: null,
  checkerChangedAt: null,
  verdict: {
    value: "working",
    reasons: [],
    baselineRate: 1,
    postRate: 0,
    drop: 1,
  },
});

const envelope = (extra: Record<string, unknown>) =>
  `${CHECKIN_LIST_MARKER} ${JSON.stringify({
    schema: CHECKIN_LIST_SCHEMA,
    nonce: "n1",
    area: "/Users/u/.wall-doctor/checkins",
    exists: true,
    entries: [],
    skipped: { invalid: 0, symlink: 0, oversized: 0 },
    omitted: 0,
    rules: [],
    ...extra,
  })}`;

const listOf = (line: string) => {
  const p = parseCheckinListLine(line);
  return p && p.ok ? p.list : null;
};

// --- Parsing -----------------------------------------------------------------

test("listing parser: the experiments key is accepted strictly; an older envelope without it has none", () => {
  assert.deepEqual(listOf(envelope({}))!.experiments, []);
  assert.deepEqual(listOf(envelope({ experiments: [] }))!.experiments, []);
  assert.deepEqual(
    listOf(envelope({ experiments: [working()] }))!.experiments,
    [working()],
  );
  // Listed even before the inbox exists: experiments live outside it.
  assert.equal(
    listOf(envelope({ exists: false, experiments: [working()] }))!.experiments
      .length,
    1,
  );
});

test("listing parser: one invalid experiment rejects the whole line", () => {
  const bad: [string, (e: Record<string, unknown>) => void][] = [
    ["an unknown key", (e) => (e.extra = 1)],
    ["a missing key", (e) => delete e.checkerChangedAt],
    [
      "violations above opportunities",
      (e) => (e.post = { opportunities: 1, violations: 2 }),
    ],
    [
      "an unknown verdict",
      (e) => ((e.verdict as Record<string, unknown>).value = "maybe"),
    ],
    [
      "working with a reason",
      (e) => ((e.verdict as Record<string, unknown>).reasons = ["ceiling"]),
    ],
    [
      "an unknown reason",
      (e) => {
        (e.verdict as Record<string, unknown>).value = "undetermined";
        (e.verdict as Record<string, unknown>).reasons = ["vibes"];
      },
    ],
    [
      "undetermined without a reason",
      (e) => ((e.verdict as Record<string, unknown>).value = "undetermined"),
    ],
    [
      "reasons out of order",
      (e) => {
        (e.verdict as Record<string, unknown>).value = "undetermined";
        (e.verdict as Record<string, unknown>).reasons = [
          "ceiling",
          "insufficient-opportunities",
        ];
      },
    ],
    [
      "small-effect with another reason",
      (e) => {
        (e.verdict as Record<string, unknown>).value = "undetermined";
        (e.verdict as Record<string, unknown>).reasons = [
          "ceiling",
          "small-effect",
        ];
      },
    ],
    [
      "harness-changed without its date",
      (e) => {
        (e.verdict as Record<string, unknown>).value = "undetermined";
        (e.verdict as Record<string, unknown>).reasons = ["harness-changed"];
      },
    ],
    [
      "a change date after the latest check-in",
      (e) => (e.harnessChangedAt = "2027-01-01T00:00:00.000Z"),
    ],
    ["check-ins without a date", (e) => (e.lastAt = null)],
    [
      "a model unknown but named",
      (e) => (e.model = { id: "gpt", version: null, source: "unknown" }),
    ],
    [
      "a rule text with a bidi override",
      (e) => ((e.rule as Record<string, unknown>).text = "a\u202eb"),
    ],
    [
      "a path outside the repo",
      (e) => ((e.rule as Record<string, unknown>).file = "../x.md"),
    ],
    [
      "another checker",
      (e) => ((e.checker as Record<string, unknown>).id = "eval"),
    ],
    [
      "a zero threshold",
      (e) => ((e.thresholds as Record<string, unknown>).minDrop = 0),
    ],
  ];
  for (const [what, mutate] of bad) {
    const e = JSON.parse(JSON.stringify(working())) as Record<string, unknown>;
    mutate(e);
    assert.equal(parseExperiment(e), null, what);
    assert.equal(
      parseCheckinListLine(envelope({ experiments: [e] })),
      null,
      what,
    );
  }
  // A duplicate experiment, and a non-array.
  assert.equal(parseExperiments([working(), working()]), null);
  assert.equal(parseCheckinListLine(envelope({ experiments: {} })), null);
});

// --- The block ---------------------------------------------------------------

test("live block: one row per experiment, with counts, the evidence kind and the model line in words", () => {
  const rows = liveObservationRows([working()], KEY)!;
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0], {
    key: `${KEY}/exp-001-output-via-report`,
    rule: 'Rule (aidlc/spaces/default/memory/project.md): "All user-facing output must go through the shared reporter in src/report.ts."',
    frozen:
      "Frozen 2026-11-23 · harness f58646116739 · 3 check-ins since freeze (latest 2026-12-07)",
    evidence: "Measured (pattern count, checker output-via-report v1).",
    baseline:
      "Baseline at freeze: 9 violations of 9 opportunities (violation rate 1.00).",
    post: "Since freeze, in the scope files changed or added: 0 violations of 16 opportunities (violation rate 0.00).",
    verdict: "Working on this evidence: 16 opportunities, 1 project.",
    model:
      "Model: auto (concrete model not recorded). Kiro version not recorded.",
  });
});

test("live block: absent when the listing has no experiment for the project", () => {
  assert.equal(liveObservationRows([], KEY), null);
  assert.equal(
    liveObservationRows([working()], "other-project-0a1b2c3d"),
    null,
  );
  assert.equal(liveObservationRows([working()], undefined), null);
});

test("live block: every verdict and reason in words, counts always printed", () => {
  const e = working();
  const und = (
    reasons: ExperimentObservation["verdict"]["reasons"],
    o: Partial<ExperimentObservation> = {},
  ): ExperimentObservation => ({
    ...e,
    ...o,
    verdict: {
      ...e.verdict,
      ...(o.verdict ?? {}),
      value: "undetermined",
      reasons,
    },
  });
  assert.equal(
    verdictLine(
      und(["insufficient-opportunities"], {
        post: { opportunities: 3, violations: 0 },
        verdict: { ...e.verdict, postRate: 0 },
      }),
    ),
    "Undetermined: 3 of 5 opportunities needed.",
  );
  assert.equal(
    verdictLine(
      und(["harness-changed"], {
        harnessChangedAt: "2026-12-07T00:00:05.000Z",
      }),
    ),
    "Undetermined: the harness changed (first seen in the 2026-12-07 check-in).",
  );
  assert.equal(
    verdictLine(
      und(["checker-changed"], {
        checkerChangedAt: "2026-11-30T00:00:05.000Z",
      }),
    ),
    "Undetermined: the checker changed (first seen in the 2026-11-30 check-in).",
  );
  assert.equal(
    verdictLine(
      und(["ceiling"], {
        baseline: { opportunities: 10, violations: 2 },
        verdict: { ...e.verdict, baselineRate: 0.2 },
      }),
    ),
    "Undetermined: the baseline had 2 violations of 10 opportunities (violation rate 0.20), below the 0.3 drop the threshold asks for, so no drop that large is possible (ceiling).",
  );
  assert.equal(
    verdictLine(
      und(["ceiling"], {
        baseline: { opportunities: 0, violations: 0 },
        verdict: { ...e.verdict, baselineRate: null, drop: null },
      }),
    ),
    "Undetermined: the baseline had no opportunities, so no drop can be measured (ceiling).",
  );
  assert.equal(
    verdictLine(und(["incomplete-observation"])),
    "Undetermined: the latest check-in could not measure every scope file.",
  );
  assert.equal(
    verdictLine(
      und(["small-effect"], { verdict: { ...e.verdict, drop: 0.2 } }),
    ),
    "Undetermined: the violation rate dropped by 0.20, less than the 0.3 threshold (small effect).",
  );
  assert.equal(
    verdictLine({
      ...e,
      verdict: { ...e.verdict, value: "not-working", drop: 0 },
    }),
    "Not working on this evidence: 16 opportunities, 1 project. Review the rule; this alone is not a reason to delete it.",
  );
  // Two reasons, joined.
  assert.equal(
    verdictLine(
      und(["insufficient-opportunities", "harness-changed"], {
        post: { opportunities: 0, violations: 0 },
        harnessChangedAt: "2026-12-07T00:00:05.000Z",
      }),
    ),
    "Undetermined: 0 of 5 opportunities needed; the harness changed (first seen in the 2026-12-07 check-in).",
  );
  // No rate without opportunities; the counts are still printed.
  assert.equal(
    experimentRow({
      ...e,
      checkins: 0,
      lastAt: null,
      post: { opportunities: 0, violations: 0 },
      verdict: { ...e.verdict, postRate: null },
    }).post,
    "Since freeze, in the scope files changed or added: 0 violations of 0 opportunities.",
  );
  // A declared model.
  assert.equal(
    experimentRow({
      ...e,
      model: {
        id: "claude-sonnet-4.5",
        version: "20250929",
        source: "declared",
      },
      kiroVersion: "0.9.2",
    }).model,
    "Model: claude-sonnet-4.5 20250929 (declared at freeze, not verified). Kiro 0.9.2 (declared).",
  );
});

// --- Cache -------------------------------------------------------------------

test("experiments cache: saved, re-validated on load, malformed values are empty", () => {
  const m = memoryExperimentsStore();
  m.save([working()]);
  assert.deepEqual(m.load(), [working()]);
  assert.deepEqual(parseExperimentsCache("nope"), []);
  assert.deepEqual(
    parseExperimentsCache(JSON.stringify({ v: 2, experiments: [] })),
    [],
  );
  const tampered = { ...working(), post: { opportunities: 1, violations: 9 } };
  assert.deepEqual(
    parseExperimentsCache(JSON.stringify({ v: 1, experiments: [tampered] })),
    [],
  );
  const kv = new Map<string, string>();
  const s = storageExperimentsStore({
    getItem: (k) => kv.get(k) ?? null,
    setItem: (k, v) => void kv.set(k, v),
    removeItem: (k) => void kv.delete(k),
  });
  s.save([working()]);
  assert.ok(kv.has(EXPERIMENTS_STORE_KEY));
  assert.deepEqual(s.load(), [working()]);
  s.clear();
  assert.deepEqual(s.load(), []);
  assert.deepEqual(storageExperimentsStore(null).load(), []);
});

// --- Core to page ------------------------------------------------------------

test("core's real listing line, after a freeze and a check-in, parses on the page and renders the block", () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "wall-doctor-ui-exp-")));
  try {
    const home = join(base, "wd");
    const loc = { home, importsDir: join(home, "wall-doctor-imports") };
    const target = join(base, "mdindex");
    const write = (files: Record<string, string>) => {
      for (const [rel, text] of Object.entries(files)) {
        mkdirSync(dirname(join(target, rel)), { recursive: true });
        writeFileSync(join(target, rel), text);
      }
    };
    write(EXP001_BASELINE);
    const at = (iso: string) => () => new Date(iso);
    addWatch(target, { ...loc, now: at("2026-11-23T00:00:00.000Z") });
    freezeRule(
      target,
      {
        experimentId: "exp-live",
        ruleFile: "aidlc/spaces/default/memory/project.md",
        ruleText: "Output through report.*",
        reason: "page round trip",
        params: presetParams("output-via-report")!,
        model: null,
        kiroVersion: null,
        thresholds: { ...DEFAULT_THRESHOLDS },
      },
      { ...loc, now: at("2026-11-23T01:00:00.000Z") },
    );
    write(EXP001_POST);
    recordCheckin(target, { ...loc, now: at("2026-11-30T00:00:05.123Z") });
    const line = checkinListLine(listCheckins({ home }), "n2");
    const p = parseCheckinListLine(line);
    assert.ok(p && p.ok);
    assert.equal(p.list.experiments.length, 1);
    const key = p.list.experiments[0]!.projectKey;
    const rows = liveObservationRows(p.list.experiments, key)!;
    assert.equal(
      rows[0]!.verdict,
      "Working on this evidence: 16 opportunities, 1 project.",
    );
    assert.equal(
      rows[0]!.model,
      "Model: auto (concrete model not recorded). Kiro version not recorded.",
    );
    assert.match(
      rows[0]!.frozen,
      /1 check-in since freeze \(latest 2026-11-30\)/,
    );
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
