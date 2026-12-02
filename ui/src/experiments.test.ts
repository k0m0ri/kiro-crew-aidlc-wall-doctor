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
  checkinListFromRows,
  parseCheckinListLine,
} from "./checkins.ts";
import {
  EXPERIMENTS_STORE_KEY,
  confoundLines,
  experimentRow,
  liveObservationRows,
  memoryExperimentsStore,
  parseExperiment,
  parseExperiments,
  parseExperimentsCache,
  storageExperimentsStore,
  verdictLine,
  type ExperimentObservation,
  type Segment,
} from "./experiments.ts";
import {
  checkinListLines,
  listCheckins,
  recordCheckin,
} from "../../core/checkin.ts";
import { main as declareMain } from "../../core/declare-cli.ts";
import { DEFAULT_THRESHOLDS, freezeRule } from "../../core/experiment.ts";
import { presetParams } from "../../core/rule-checkers.ts";
import { EXP001_BASELINE, EXP001_POST } from "../../core/test-helpers.ts";
import { addWatch } from "../../core/watch.ts";

const KEY = "users-u-src-mdindex-1a2b3c4d";
const HASH = "f586461167398676f98ad0f9d6ba7cd0c996dac671e2c38530fc64c32067bd5c";
const H1 = "1".repeat(64);
const FROZEN = "2026-11-23T01:00:00.000Z";
const T1 = "2026-11-30T00:00:05.000Z";
const T2 = "2026-12-07T00:00:05.000Z";
const T3 = "2026-12-14T00:00:05.000Z";
const UNKNOWN = { id: "auto", version: null, source: "unknown" as const };

const segment1 = (o: Partial<Segment> = {}): Segment => ({
  index: 1,
  since: FROZEN,
  openedBy: { harnessChange: null, modelChanges: [] },
  harnessHash: HASH,
  model: { ...UNKNOWN },
  merged: [],
  closed: false,
  checkins: 3,
  lastAt: T2,
  post: { opportunities: 16, violations: 0 },
  checkerChangedAt: null,
  verdict: {
    value: "working",
    reasons: [],
    baselineRate: 1,
    postRate: 0,
    drop: 1,
  },
  ...o,
});

/** A working experiment as core lists it (exp-001's numbers, observed live, no harness change). */
const working = (): ExperimentObservation => ({
  projectKey: KEY,
  experimentId: "exp-001-output-via-report",
  frozenAt: FROZEN,
  rule: {
    file: "aidlc/spaces/default/memory/project.md",
    text: "All user-facing output must go through the shared reporter in src/report.ts.",
  },
  checker: { id: "pattern-count", version: 1, preset: "output-via-report" },
  harnessHash: HASH,
  model: { ...UNKNOWN },
  kiroVersion: null,
  thresholds: { minOpportunities: 5, minDrop: 0.3 },
  baseline: { opportunities: 9, violations: 9 },
  checkins: 3,
  lastAt: T2,
  superseded: null,
  ruleEditsVisible: false,
  segments: [segment1()],
  modelChanges: [],
  confounds: {
    harnessChanges: [],
    ruleFiles: [],
    ruleFilesOmitted: 0,
    ruleFilesIncomplete: false,
  },
  declarationsIgnored: 0,
});

const change = {
  at: T2,
  fromHash: HASH,
  toHash: H1,
};
const MARK = {
  reason: "Reformatted the hooks file; no rule text changed.",
  declaredAt: "2026-12-08T09:00:00.000Z",
};
const MODEL_CHANGE = {
  from: "2026-12-10T00:00:00.000Z",
  model: {
    id: "claude-sonnet-4.5",
    version: null,
    source: "declared" as const,
  },
  reason: "Switched the workspace model.",
  declaredAt: "2026-12-10T08:00:00.000Z",
};

/** Two segments: a harness change at T2 split them; a model change opened a third. */
const segmented = (): ExperimentObservation => ({
  ...working(),
  experimentId: "exp-002-steering",
  ruleEditsVisible: true,
  rule: { file: ".kiro/steering/tech.md", text: "Use report.*" },
  checkins: 3,
  lastAt: T3,
  segments: [
    segment1({ closed: true, checkins: 1, lastAt: T1 }),
    {
      ...segment1(),
      index: 2,
      since: T2,
      openedBy: {
        harnessChange: { ...change, unrelated: null },
        modelChanges: [],
      },
      harnessHash: H1,
      closed: true,
      checkins: 1,
      lastAt: T2,
      post: { opportunities: 3, violations: 0 },
      verdict: {
        value: "undetermined",
        reasons: ["insufficient-opportunities"],
        baselineRate: 1,
        postRate: 0,
        drop: 1,
      },
    },
    {
      ...segment1(),
      index: 3,
      since: MODEL_CHANGE.from,
      openedBy: { harnessChange: null, modelChanges: [MODEL_CHANGE] },
      harnessHash: H1,
      model: { ...MODEL_CHANGE.model },
      checkins: 1,
      lastAt: T3,
      post: { opportunities: 6, violations: 6 },
      verdict: {
        value: "not-working",
        reasons: [],
        baselineRate: 1,
        postRate: 1,
        drop: 0,
      },
    },
  ],
  modelChanges: [MODEL_CHANGE],
  confounds: {
    harnessChanges: [{ ...change, unrelated: null }],
    ruleFiles: [{ path: "CLAUDE.md", change: "changed", seenAt: T2 }],
    ruleFilesOmitted: 0,
    ruleFilesIncomplete: false,
  },
});

const envelope = (extra: Record<string, unknown>) =>
  `${CHECKIN_LIST_MARKER} ${JSON.stringify({
    schema: CHECKIN_LIST_SCHEMA,
    nonce: "n1",
    listing: "0123456789abcdef",
    page: { index: 0, of: 1 },
    part: { index: 1, of: 2, project: KEY },
    area: "/Users/u/.wall-doctor/checkins",
    exists: true,
    entries: [],
    skipped: { invalid: 0, symlink: 0, oversized: 0 },
    omitted: 0,
    rules: [],
    experiments: [],
    probes: [],
    ...extra,
  })}`;

const listOf = (line: string) => {
  const p = parseCheckinListLine(line);
  return p && p.ok ? p.part : null;
};

// --- Parsing -----------------------------------------------------------------

test("listing parser: the experiments key is accepted strictly; a part without it is rejected", () => {
  assert.equal(listOf(envelope({ experiments: undefined })), null);
  assert.deepEqual(listOf(envelope({}))!.experiments, []);
  assert.deepEqual(listOf(envelope({ experiments: [] }))!.experiments, []);
  for (const e of [working(), segmented()])
    assert.deepEqual(listOf(envelope({ experiments: [e] }))!.experiments, [e]);
  // Listed even before the inbox exists: experiments live outside it.
  assert.equal(
    listOf(envelope({ exists: false, experiments: [working()] }))!.experiments
      .length,
    1,
  );
});

type Raw = Record<string, unknown>;
const seg = (e: Raw, i: number) => (e.segments as Raw[])[i]!;
const vd = (s: Raw) => s.verdict as Raw;

test("listing parser: one invalid experiment rejects the whole line", () => {
  const bad: [string, () => ExperimentObservation, (e: Raw) => void][] = [
    ["an unknown key", working, (e) => (e.extra = 1)],
    ["a missing key", working, (e) => delete e.confounds],
    ["S1's verdict key", working, (e) => (e.verdict = vd(seg(e, 0)))],
    ["no segment", working, (e) => (e.segments = [])],
    [
      "violations above opportunities",
      working,
      (e) => (seg(e, 0).post = { opportunities: 1, violations: 2 }),
    ],
    ["an unknown verdict", working, (e) => (vd(seg(e, 0)).value = "maybe")],
    [
      "working with a reason",
      working,
      (e) => (vd(seg(e, 0)).reasons = ["ceiling"]),
    ],
    [
      "S1's harness-changed reason",
      working,
      (e) => {
        vd(seg(e, 0)).value = "undetermined";
        vd(seg(e, 0)).reasons = ["harness-changed"];
      },
    ],
    [
      "undetermined without a reason",
      working,
      (e) => (vd(seg(e, 0)).value = "undetermined"),
    ],
    [
      "reasons out of order",
      working,
      (e) => {
        vd(seg(e, 0)).value = "undetermined";
        vd(seg(e, 0)).reasons = ["ceiling", "insufficient-opportunities"];
      },
    ],
    [
      "checker-changed without its date",
      working,
      (e) => {
        vd(seg(e, 0)).value = "undetermined";
        vd(seg(e, 0)).reasons = ["checker-changed"];
      },
    ],
    [
      "segment 1 not starting at the freeze",
      working,
      (e) => (seg(e, 0).since = T1),
    ],
    [
      "segment 1 with another hash",
      working,
      (e) => (seg(e, 0).harnessHash = H1),
    ],
    [
      "the last segment closed while observing",
      working,
      (e) => (seg(e, 0).closed = true),
    ],
    [
      "a segment opened by nothing",
      segmented,
      (e) => (seg(e, 1).openedBy = { harnessChange: null, modelChanges: [] }),
    ],
    ["segments out of order", segmented, (e) => (seg(e, 1).index = 3)],
    [
      "an opener declared unrelated",
      segmented,
      (e) =>
        ((seg(e, 1).openedBy as Raw).harnessChange = {
          ...change,
          unrelated: MARK,
        }),
    ],
    [
      "a merged change without a mark",
      working,
      (e) => (seg(e, 0).merged = [{ ...change, unrelated: null }]),
    ],
    [
      "a mark with a bidi override in its reason",
      working,
      (e) =>
        (seg(e, 0).merged = [
          { ...change, unrelated: { ...MARK, reason: "a\u202eb" } },
        ]),
    ],
    ["more segment check-ins than check-ins", working, (e) => (e.checkins = 2)],
    [
      "superseded without visible rule edits",
      working,
      (e) => {
        e.superseded = { at: T3, change: "changed" };
        seg(e, 0).closed = true;
      },
    ],
    [
      "a segment check-in at or after the supersede",
      segmented,
      (e) => (e.superseded = { at: T3, change: "changed" }),
    ],
    [
      "a superseded change kind that is not one",
      segmented,
      (e) =>
        (e.superseded = { at: "2026-12-30T00:00:00.000Z", change: "added" }),
    ],
    [
      "a rule-file event outside the rule-file set",
      segmented,
      (e) =>
        ((e.confounds as Raw).ruleFiles = [
          { path: "src/a.ts", change: "changed", seenAt: T2 },
        ]),
    ],
    [
      "a harness change with the same hash on both sides",
      segmented,
      (e) =>
        ((e.confounds as Raw).harnessChanges = [
          { at: T2, fromHash: H1, toHash: H1, unrelated: null },
        ]),
    ],
    [
      "a model change before the freeze",
      segmented,
      (e) =>
        (e.modelChanges = [
          { ...MODEL_CHANGE, from: "2026-11-01T00:00:00.000Z" },
        ]),
    ],
    [
      "a model unknown but named",
      working,
      (e) => (e.model = { id: "gpt", version: null, source: "unknown" }),
    ],
    [
      "a rule text with a bidi override",
      working,
      (e) => ((e.rule as Raw).text = "a\u202eb"),
    ],
    [
      "a path outside the repo",
      working,
      (e) => ((e.rule as Raw).file = "../x.md"),
    ],
    ["another checker", working, (e) => ((e.checker as Raw).id = "eval")],
    ["a zero threshold", working, (e) => ((e.thresholds as Raw).minDrop = 0)],
  ];
  for (const [what, make, mutate] of bad) {
    const e = JSON.parse(JSON.stringify(make())) as Raw;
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
  // Another project's experiment in this project's part.
  assert.equal(
    parseCheckinListLine(
      envelope({
        experiments: [{ ...working(), projectKey: "other-1a2b3c4d" }],
      }),
    ),
    null,
  );
});

// --- The block ---------------------------------------------------------------

test("live block: one row per experiment; one segment without a change reads as S1 did, with the confound line", () => {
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
    superseded: null,
    ruleEdits:
      "The rule file aidlc/spaces/default/memory/project.md is outside the rule files the check-ins record (steering, root CLAUDE.md / AGENTS.md), and its observations were recorded before they carried per-file harness hashes, so an edit to it cannot be seen: any harness change below may be one.",
    segments: [
      {
        key: `${KEY}/exp-001-output-via-report#1`,
        head: "Segment 1 · harness f58646116739 · 2026-11-23 to 2026-12-07, 3 check-ins · open",
        opened: null,
        merged: [],
        post: "Since freeze, in the scope files changed or added: 0 violations of 16 opportunities (violation rate 0.00).",
        verdict:
          "Segment 1: Working on this evidence: 16 opportunities, 1 project.",
        model:
          "Model: auto (concrete model not recorded). Kiro version not recorded.",
      },
    ],
    modelChanges: [],
    confounds: [],
    confoundsNote: null,
    ignored: null,
  });
});

test("live block: segments in order with short hash, window, counts and their own verdicts; model changes and confounds listed", () => {
  const r = experimentRow(segmented());
  assert.equal(r.ruleEdits, null);
  assert.deepEqual(
    r.segments.map((s) => s.head),
    [
      "Segment 1 · harness f58646116739 · 2026-11-23 to 2026-11-30, 1 check-in · closed",
      "Segment 2 · harness 111111111111 · 2026-12-07 to 2026-12-07, 1 check-in · closed",
      "Segment 3 · harness 111111111111 · 2026-12-10 to 2026-12-14, 1 check-in · open",
    ],
  );
  assert.deepEqual(
    r.segments.map((s) => s.opened),
    [
      null,
      "Opened by the harness change first seen in the 2026-12-07 check-in (f58646116739 → 111111111111).",
      "Opened by the declared model change from 2026-12-10 (claude-sonnet-4.5).",
    ],
  );
  assert.equal(
    r.segments[1]!.post,
    "In this segment, in the scope files changed or added since it opened: 0 violations of 3 opportunities (violation rate 0.00).",
  );
  assert.deepEqual(
    r.segments.map((s) => s.verdict),
    [
      "Segment 1: Working on this evidence: 16 opportunities, 1 project.",
      "Segment 2: Undetermined: 3 of 5 opportunities needed.",
      "Segment 3: Not working on this evidence: 6 opportunities, 1 project. Review the rule; this alone is not a reason to delete it.",
    ],
  );
  assert.deepEqual(
    r.segments.map((s) => s.model),
    [
      "Model: auto (concrete model not recorded). Kiro version not recorded.",
      "Model: auto (concrete model not recorded). Kiro version not recorded.",
      "Model: claude-sonnet-4.5 (declared from 2026-12-10, not verified). Kiro version not recorded.",
    ],
  );
  assert.deepEqual(r.modelChanges, [
    'Declared model change from 2026-12-10 (declared on 2026-12-10, not verified): claude-sonnet-4.5. Reason: "Switched the workspace model."',
  ]);
  assert.deepEqual(r.confounds, [
    "2026-12-07 check-in: the harness changed (f58646116739 → 111111111111); a new segment opened.",
    "2026-12-07 check-in: rule file CLAUDE.md changed.",
  ]);
});

test("live block: a change declared unrelated shows its mark and reason on the merged segment and in the confounds", () => {
  const e = working();
  const marked = { ...change, unrelated: MARK };
  e.segments = [segment1({ merged: [marked] })];
  e.confounds.harnessChanges = [marked];
  const r = experimentRow(e);
  assert.equal(r.segments.length, 1);
  assert.deepEqual(r.segments[0]!.merged, [
    'Declared unrelated by the owner on 2026-12-08: the harness change first seen in the 2026-12-07 check-in (f58646116739 → 111111111111) stays in this segment. Reason: "Reformatted the hooks file; no rule text changed."',
  ]);
  assert.deepEqual(confoundLines(e), [
    '2026-12-07 check-in: the harness changed (f58646116739 → 111111111111); declared unrelated, no split. Reason: "Reformatted the hooks file; no rule text changed."',
  ]);
});

test("live block: the superseded state, incomplete confounds and ignored declarations in words", () => {
  const e = segmented();
  e.superseded = { at: "2026-12-20T00:00:05.000Z", change: "changed" };
  e.segments[2]!.closed = true;
  e.confounds.ruleFilesIncomplete = true;
  e.confounds.ruleFilesOmitted = 2;
  e.declarationsIgnored = 1;
  assert.ok(parseExperiment(JSON.parse(JSON.stringify(e))));
  const r = experimentRow(e);
  assert.equal(
    r.superseded,
    "Superseded: the rule file .kiro/steering/tech.md was changed (first seen in the 2026-12-20 check-in). Verdicts stop at the last check-in before it; a new freeze is needed to observe the edited rule.",
  );
  assert.match(r.segments[2]!.head, /· closed$/);
  assert.equal(
    r.confoundsNote,
    "2 older rule-file events are not listed. Not every rule-file change can be shown (a check-in without a rules manifest, an incomplete manifest, or a longer history than was read).",
  );
  assert.equal(
    r.ignored,
    "1 declaration does not apply (no matching harness change in the window, outside the window, or not a valid record).",
  );
  e.superseded = { at: "2026-12-20T00:00:05.000Z", change: "removed" };
  assert.match(experimentRow(e).superseded!, /was removed/);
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
    reasons: Segment["verdict"]["reasons"],
    o: Partial<Segment> = {},
  ): Segment => {
    const s = segment1(o);
    return {
      ...s,
      verdict: { ...s.verdict, value: "undetermined", reasons },
    };
  };
  assert.equal(
    verdictLine(
      e,
      und(["insufficient-opportunities"], {
        post: { opportunities: 3, violations: 0 },
      }),
    ),
    "Undetermined: 3 of 5 opportunities needed.",
  );
  assert.equal(
    verdictLine(e, und(["checker-changed"], { checkerChangedAt: T1 })),
    "Undetermined: the checker changed (first seen in the 2026-11-30 check-in).",
  );
  const ceiling = und(["ceiling"]);
  ceiling.verdict.baselineRate = 0.2;
  assert.equal(
    verdictLine(
      { ...e, baseline: { opportunities: 10, violations: 2 } },
      ceiling,
    ),
    "Undetermined: the baseline had 2 violations of 10 opportunities (violation rate 0.20), below the 0.3 drop the threshold asks for, so no drop that large is possible (ceiling).",
  );
  assert.equal(
    verdictLine(
      { ...e, baseline: { opportunities: 0, violations: 0 } },
      und(["ceiling"]),
    ),
    "Undetermined: the baseline had no opportunities, so no drop can be measured (ceiling).",
  );
  assert.equal(
    verdictLine(e, und(["incomplete-observation"])),
    "Undetermined: the segment's latest check-in could not measure every scope file.",
  );
  const small = und(["small-effect"]);
  small.verdict.drop = 0.2;
  assert.equal(
    verdictLine(e, small),
    "Undetermined: the violation rate dropped by 0.20, less than the 0.3 threshold (small effect).",
  );
  // Two reasons, joined.
  assert.equal(
    verdictLine(
      e,
      und(["insufficient-opportunities", "checker-changed"], {
        post: { opportunities: 0, violations: 0 },
        checkerChangedAt: T1,
      }),
    ),
    "Undetermined: 0 of 5 opportunities needed; the checker changed (first seen in the 2026-11-30 check-in).",
  );
  // No rate without opportunities; the counts are still printed.
  const empty = segment1({
    checkins: 0,
    lastAt: null,
    post: { opportunities: 0, violations: 0 },
  });
  empty.verdict = { ...empty.verdict, postRate: null };
  const row = experimentRow({
    ...e,
    checkins: 0,
    lastAt: null,
    segments: [empty],
  });
  assert.equal(
    row.segments[0]!.post,
    "Since freeze, in the scope files changed or added: 0 violations of 0 opportunities.",
  );
  assert.match(row.segments[0]!.head, /from 2026-11-23, no check-ins yet/);
  // A model declared at freeze.
  const declared = experimentRow({
    ...e,
    kiroVersion: "0.9.2",
    segments: [
      segment1({
        model: {
          id: "claude-sonnet-4.5",
          version: "20250929",
          source: "declared",
        },
      }),
    ],
  });
  assert.equal(
    declared.segments[0]!.model,
    "Model: claude-sonnet-4.5 20250929 (declared at freeze, not verified). Kiro 0.9.2 (declared).",
  );
});

// --- Cache -------------------------------------------------------------------

test("experiments cache: saved, re-validated on load, malformed values and S1's v1 shape are empty", () => {
  const m = memoryExperimentsStore();
  m.save([working(), segmented()]);
  assert.deepEqual(m.load(), [working(), segmented()]);
  assert.deepEqual(parseExperimentsCache("nope"), []);
  assert.deepEqual(
    parseExperimentsCache(JSON.stringify({ v: 1, experiments: [] })),
    [],
  );
  const tampered = working();
  tampered.segments[0]!.post = { opportunities: 1, violations: 9 };
  assert.deepEqual(
    parseExperimentsCache(JSON.stringify({ v: 2, experiments: [tampered] })),
    [],
  );
  assert.equal(
    EXPERIMENTS_STORE_KEY,
    "kiro-crew-aidlc-wall-doctor.experiments.v2",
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

test("core's real listing line, after a freeze, check-ins, a harness change and a declared-unrelated mark, parses on the page and renders the block", () => {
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
    write({ ...EXP001_BASELINE, ".kiro/steering/tech.md": "# Tech\n" });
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
    write({ ".kiro/steering/tech.md": "# Tech v2\n" });
    recordCheckin(target, { ...loc, now: at("2026-12-07T00:00:05.123Z") });
    const parsed = () => {
      const LINES = checkinListLines(listCheckins({ home }), "n2");
      const list = checkinListFromRows(
        [{ index: 1, role: "tool", content: LINES.join("\n"), meta: {} }],
        "n2",
      ).list;
      assert.ok(list);
      assert.equal(list.experiments.length, 1);
      return liveObservationRows(
        list.experiments,
        list.experiments[0]!.projectKey,
      )![0]!;
    };
    let row = parsed();
    assert.equal(row.segments.length, 2);
    assert.equal(
      row.segments[0]!.verdict,
      "Segment 1: Working on this evidence: 16 opportunities, 1 project.",
    );
    assert.equal(
      row.segments[1]!.verdict,
      "Segment 2: Undetermined: 0 of 5 opportunities needed.",
    );
    assert.deepEqual(row.confounds.slice(1), [
      "2026-12-07 check-in: rule file .kiro/steering/tech.md changed.",
    ]);
    assert.match(row.frozen, /2 check-ins since freeze \(latest 2026-12-07\)/);
    // The owner declares the steering edit unrelated from a terminal.
    const code = declareMain(
      [
        "unrelated",
        target,
        "--id",
        "exp-live",
        "--at",
        "2026-12-07",
        "--reason",
        "Tech steering typo fix.",
      ],
      { out: () => {}, err: () => {}, now: at("2026-12-08T00:00:00.000Z") },
      loc,
    );
    assert.equal(code, 0);
    row = parsed();
    assert.equal(row.segments.length, 1);
    assert.match(
      row.segments[0]!.merged[0]!,
      /Reason: "Tech steering typo fix\."$/,
    );
    assert.match(row.confounds[0]!, /declared unrelated, no split/);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});
