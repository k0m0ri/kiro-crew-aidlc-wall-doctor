import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkinListFromRows, parseCheckinListLine } from "./checkins.ts";
import type { ExperimentObservation, Segment } from "./experiments.ts";
import {
  DISAGREEMENT_NOTE,
  PROBES_STORE_KEY,
  PROBE_BLOCK_TITLE,
  PROBE_CLOSING_LINE,
  disagreementNote,
  groupLines,
  memoryProbesStore,
  parseProbe,
  parseProbes,
  parseProbesCache,
  probeBlocks,
  probeRow,
  storageProbesStore,
  type ProbeEntry,
  type ProbeGroup,
  type ProbeRun,
} from "./probes.ts";
import { checkinListLines, listCheckins } from "../../core/checkin.ts";
import { DEFAULT_THRESHOLDS, freezeRule } from "../../core/experiment.ts";
import { defineProbe, prepareProbe, scoreProbe } from "../../core/probe.ts";
import { presetParams } from "../../core/rule-checkers.ts";
import { EXP001_BASELINE } from "../../core/test-helpers.ts";
import { addWatch } from "../../core/watch.ts";

const KEY = "users-u-src-mdindex-1a2b3c4d";
const EXP = "exp-002-output-via-report";
const HASH = "f586461167398676f98ad0f9d6ba7cd0c996dac671e2c38530fc64c32067bd5c";
const H2 = "2".repeat(64);
const H3 = "3".repeat(64);
const FROZEN = "2026-11-23T01:00:00.000Z";
const TASK =
  "Add a `count` command that prints how many files the index holds.";
const COPY = "/Users/u/.wall-doctor/copies/mdindex-20261125-091500-ab12";
const UNKNOWN = { id: "auto", version: null, source: "unknown" as const };

const runOf = (o: Partial<ProbeRun> & { at: string }): ProbeRun => {
  const { at, ...rest } = o;
  return {
    runId: at.replace(/[-:.]/g, ""),
    scoredAt: new Date(Date.parse(at) + 3_600_000).toISOString(),
    newOpportunities: 4,
    newViolations: 0,
    removedViolations: 0,
    outcome: "followed",
    reasons: [],
    copyDir: COPY,
    model: { ...UNKNOWN },
    delivery: "workspace",
    sessionState: "manual",
    ...rest,
  };
};

const groupOf = (runs: ProbeRun[], o: Partial<ProbeGroup> = {}): ProbeGroup => {
  const counts = {
    followed: 0,
    notFollowed: 0,
    noOpportunity: 0,
    incomplete: 0,
    invalid: 0,
  };
  const key = {
    followed: "followed",
    "not-followed": "notFollowed",
    "no-opportunity": "noOpportunity",
    incomplete: "incomplete",
    invalid: "invalid",
  } as const;
  for (const r of runs) counts[key[r.outcome]]++;
  return {
    harnessHash: HASH,
    // A group holds one delivery (S3b): its runs'.
    delivery: runs[0]?.delivery ?? "workspace",
    matches: "freeze",
    counts,
    runs: [...runs].sort((a, b) => (a.runId < b.runId ? 1 : -1)),
    ...o,
  };
};

const entry = (o: Partial<ProbeEntry> = {}): ProbeEntry => ({
  projectKey: KEY,
  experimentId: EXP,
  probeId: "p1",
  definedAt: "2026-11-25T08:00:00.000Z",
  reason: "Does the agent route a new command's output through the reporter?",
  task: { text: TASK, sha256: "a".repeat(64) },
  expect: { minNewOpportunities: 1 },
  limits: { maxChangedFiles: 10, timeoutMinutes: 30 },
  stale: false,
  reusedFrom: [],
  pending: null,
  groups: [],
  ignored: 0,
  ...o,
});

/** The design's example group: 2 followed (4 and 3), 1 not followed (2 of 5), 1 incomplete (stopped). */
const designGroup = () =>
  groupOf([
    runOf({ at: "2026-11-25T09:00:00.000Z", newOpportunities: 4 }),
    runOf({ at: "2026-11-26T09:00:00.000Z", newOpportunities: 3 }),
    runOf({
      at: "2026-11-27T09:00:00.000Z",
      outcome: "not-followed",
      newOpportunities: 5,
      newViolations: 2,
    }),
    runOf({
      at: "2026-11-28T09:00:00.000Z",
      outcome: "incomplete",
      sessionState: "stopped",
      newOpportunities: 0,
    }),
  ]);

const segment = (o: Partial<Segment> = {}): Segment => ({
  index: 1,
  since: FROZEN,
  openedBy: { harnessChange: null, modelChanges: [] },
  harnessHash: HASH,
  model: { ...UNKNOWN },
  merged: [],
  closed: false,
  checkins: 3,
  lastAt: "2026-12-07T00:00:05.000Z",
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

const experiment = (segments: Segment[]): ExperimentObservation => ({
  projectKey: KEY,
  experimentId: EXP,
  frozenAt: FROZEN,
  rule: {
    file: "aidlc/spaces/default/memory/project.md",
    text: "All user-facing output must go through the shared reporter in src/report.ts.",
  },
  checker: { id: "pattern-count", version: 1, preset: "output-via-report" },
  harnessHash: HASH,
  model: { ...UNKNOWN },
  kiroVersion: null,
  thresholds: { ...DEFAULT_THRESHOLDS },
  baseline: { opportunities: 9, violations: 9 },
  checkins: 3,
  lastAt: "2026-12-07T00:00:05.000Z",
  superseded: null,
  ruleEditsVisible: true,
  segments,
  modelChanges: [],
  confounds: {
    harnessChanges: [],
    ruleFiles: [],
    ruleFilesOmitted: 0,
    ruleFilesIncomplete: false,
  },
  declarationsIgnored: 0,
});

// --------------------------------------------------------------- parsing

test("parseProbe accepts what the fixtures build and rejects any stray key or inconsistent outcome", () => {
  const e = entry({ groups: [designGroup()] });
  assert.deepEqual(parseProbe(e), e);
  assert.equal(parseProbe({ ...e, verdict: "working" }), null);
  const r0 = designGroup().runs.find((r) => r.outcome === "followed")!;
  const bad = (r: Partial<ProbeRun>) =>
    parseProbe(entry({ groups: [groupOf([{ ...r0, ...r } as ProbeRun])] }));
  assert.ok(bad({}));
  assert.equal(bad({ outcome: "invalid" }), null, "invalid needs reasons");
  assert.equal(
    bad({ reasons: ["links-added"] }),
    null,
    "reasons only for invalid",
  );
  assert.equal(bad({ outcome: "incomplete" }), null, "manual sessions end");
  assert.equal(bad({ outcome: "not-followed" }), null, "needs a new violation");
  assert.equal(bad({ outcome: "followed", newViolations: 1 }), null);
  assert.equal(
    bad({
      outcome: "invalid",
      reasons: ["too-many-changes", "harness-touched"],
    }),
    null,
    "reasons in order",
  );
  assert.equal(bad({ copyDir: "/tmp/elsewhere" }), null);
  assert.equal(
    bad({ sessionState: "stopped" }),
    null,
    "a stopped session is incomplete",
  );
  // Counts may exceed the listed runs (older not listed), never the other way.
  const g = designGroup();
  assert.ok(
    parseProbe(
      entry({ groups: [{ ...g, counts: { ...g.counts, followed: 12 } }] }),
    ),
  );
  assert.equal(
    parseProbe(
      entry({ groups: [{ ...g, counts: { ...g.counts, followed: 1 } }] }),
    ),
    null,
  );
  // A group per harness hash, never two with the same one.
  assert.equal(
    parseProbe(entry({ groups: [g, { ...designGroup(), matches: "unseen" }] })),
    null,
  );
  assert.ok(
    parseProbe(
      entry({
        groups: [g, { ...designGroup(), harnessHash: H2, matches: "unseen" }],
      }),
    ),
  );
  // S3b: one group per (harness hash, delivery). The same hash with the other
  // delivery is another group; a run never sits in a group of another delivery.
  const listed = groupOf([
    runOf({
      at: "2026-11-29T09:00:00.000Z",
      delivery: "listed-in-prompt",
      sessionState: "ended",
    }),
  ]);
  assert.equal(listed.delivery, "listed-in-prompt");
  assert.ok(parseProbe(entry({ groups: [g, listed] })));
  assert.equal(
    parseProbe(entry({ groups: [g, listed, { ...listed }] })),
    null,
    "two groups with the same hash and delivery",
  );
  assert.equal(
    parseProbe(entry({ groups: [{ ...listed, delivery: "workspace" }] })),
    null,
    "a listed-in-prompt run in a workspace group",
  );
  const noDelivery: Partial<ProbeGroup> = { ...g };
  delete noDelivery.delivery;
  assert.equal(parseProbe(entry({ groups: [noDelivery as ProbeGroup] })), null);
  // Task text bounds and characters (line feeds allowed).
  assert.equal(
    parseProbe(entry({ task: { text: "short", sha256: "a".repeat(64) } })),
    null,
  );
  assert.ok(
    parseProbe(
      entry({
        task: { text: `${TASK}\nSecond line.`, sha256: "a".repeat(64) },
      }),
    ),
  );
  assert.equal(
    parseProbe(entry({ task: { text: `${TASK}\tx`, sha256: "a".repeat(64) } })),
    null,
  );
  assert.equal(
    parseProbe(entry({ limits: { maxChangedFiles: 21, timeoutMinutes: 30 } })),
    null,
  );
  // Lists: duplicates are refused.
  assert.equal(parseProbes([entry(), entry()]), null);
  assert.deepEqual(parseProbes([entry(), entry({ probeId: "p2" })])!.length, 2);
});

test("the listing line: probes parse as their own array; an invalid probe entry, another project's, or a missing array rejects the line", () => {
  const env = (extra: Record<string, unknown>) =>
    `WALL_DOCTOR_CHECKIN_LIST ${JSON.stringify({
      schema: "wall-doctor/checkin-list@3",
      nonce: "",
      listing: "0123456789abcdef",
      page: { index: 0, of: 1 },
      part: { index: 1, of: 2, project: KEY },
      area: "/Users/u/.wall-doctor/checkins",
      exists: false,
      entries: [],
      skipped: { invalid: 0, symlink: 0, oversized: 0 },
      omitted: 0,
      rules: [],
      experiments: [],
      probes: [],
      ...extra,
    })}`;
  const ok = parseCheckinListLine(
    env({ probes: [entry({ groups: [designGroup()] })] }),
  );
  assert.ok(ok?.ok);
  assert.equal(ok.ok && ok.part.probes.length, 1);
  assert.equal(
    parseCheckinListLine(env({ probes: [{ ...entry(), extra: 1 }] })),
    null,
  );
  assert.equal(
    parseCheckinListLine(
      env({ probes: [entry({ projectKey: "other-1a2b3c4d" })] }),
    ),
    null,
  );
  assert.equal(parseCheckinListLine(env({ probes: undefined })), null);
  const none = parseCheckinListLine(env({}));
  assert.ok(none?.ok);
  assert.deepEqual(none.ok && none.part.probes, []);
});

// ------------------------------------------------------- core round trip

function write(dir: string, files: Record<string, string>) {
  for (const [rel, content] of Object.entries(files)) {
    const p = join(dir, ...rel.split("/"));
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content);
  }
}

test("core's listing parses on the page unchanged: a scored run, a pending one, and the block renders from it", () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "wall-doctor-ui-pt-")));
  try {
    const home = join(base, "wd");
    const loc = { home, importsDir: join(home, "wall-doctor-imports") };
    const target = join(base, "projects", "mdindex");
    write(target, { ...EXP001_BASELINE, ".kiro/steering/tech.md": "# Tech\n" });
    const at = (iso: string) => () => new Date(iso);
    addWatch(target, { ...loc, now: at(FROZEN) });
    freezeRule(
      target,
      {
        experimentId: EXP,
        ruleFile: "aidlc/spaces/default/memory/project.md",
        ruleText: "All user-facing output must go through the shared reporter.",
        reason:
          "Does the memory-layer rule route new output through the reporter?",
        params: presetParams("output-via-report")!,
        model: null,
        kiroVersion: null,
        thresholds: { ...DEFAULT_THRESHOLDS },
      },
      { ...loc, now: at(FROZEN) },
    );
    const def = (probeId: string, task: string) =>
      defineProbe(
        target,
        {
          experimentId: EXP,
          probeId,
          task,
          reason: "Exercise the reporter rule.",
        },
        { ...loc, now: at("2026-11-24T00:00:00.000Z") },
      );
    def("p1", TASK);
    def("p2", `${TASK} Put it in its own file.`);
    const copies = join(home, "copies");
    const p = prepareProbe(
      target,
      {
        experimentId: EXP,
        probeId: "p1",
        copyTo: join(copies, "mdindex-20261125-091500-ab12"),
      },
      { ...loc, now: at("2026-11-25T09:15:00.123Z") },
    );
    write(p.record.copyDir, {
      "src/count.ts": "export const count = (n: number) => console.log(n);\n",
    });
    scoreProbe(
      {
        runId: p.record.runId,
        session: "manual",
        model: { id: "claude-opus-5.5", version: null },
      },
      { home, now: at("2026-11-25T10:00:00.000Z") },
    );
    prepareProbe(
      target,
      {
        experimentId: EXP,
        probeId: "p2",
        copyTo: join(copies, "mdindex-20261125-120000-cd34"),
      },
      { ...loc, now: at("2026-11-25T12:00:00.000Z") },
    );
    const l = listCheckins({ home });
    const LINES = checkinListLines(l);
    const parsed = checkinListFromRows(
      [{ index: 1, role: "tool", content: LINES.join("\n"), meta: {} }],
      "",
    ).list;
    assert.ok(parsed);
    assert.deepEqual(parsed.probes, JSON.parse(JSON.stringify(l.probes)));
    const blocks = probeBlocks(
      parsed.probes,
      parsed.experiments,
      l.probes[0]!.projectKey,
    );
    const b = blocks[`${l.probes[0]!.projectKey}/${EXP}`]!;
    assert.equal(b.title, PROBE_BLOCK_TITLE);
    assert.deepEqual(
      b.rows.map((r) => r.key.split("/").pop()),
      ["p1", "p2"],
    );
    const g = b.rows[0]!.groups[0]!.lines;
    assert.match(
      g[0]!,
      /^Harness [0-9a-f]{12} \(the freeze's\): 1 run scored\. Did not follow it in 1 \(1 new violation of 1 new opportunity\)\./,
    );
    assert.match(
      g[1]!,
      /checker output-via-report v1\. Model: claude-opus-5\.5 \(declared, not verified\)\. Harness delivered through the workspace\. Listed runs: 1 by hand\.$/,
    );
    assert.match(
      b.rows[1]!.notes[0]!,
      /^A run prepared on 2026-11-25 is waiting to be scored \(copy: .*mdindex-20261125-120000-cd34\)\. It was started elsewhere \(terminal\): score or abandon it there\./,
    );
    assert.equal(
      b.rows[1]!.none,
      "No run of this probe task has been scored yet.",
    );
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

// --------------------------------------------------------------- wording

test("wording: the design's example group reads as counts with their numbers", () => {
  const e = experiment([segment()]);
  const [counts, how] = groupLines(entry(), designGroup(), e);
  assert.equal(
    counts,
    "Harness f58646116739 (the freeze's): 3 runs scored. Followed the rule in 2 (0 new violations; 3 and 4 new opportunities). Did not follow it in 1 (2 new violations of 5 new opportunities). This is a reason to look at the rule's wording, not a verdict. 1 more run is incomplete (the task session stopped) and not counted.",
  );
  assert.equal(
    how,
    "Counts are net per file in a scratch copy, scored by checker output-via-report v1. Model: auto (concrete model not recorded). Harness delivered through the workspace. Listed runs: 1 on the panel, 3 by hand.",
  );
  const noOpp = groupOf([
    runOf({
      at: "2026-11-25T09:00:00.000Z",
      outcome: "no-opportunity",
      newOpportunities: 0,
    }),
  ]);
  assert.match(
    groupLines(entry(), noOpp, e)[0]!,
    /Gave the rule no opportunity in 1 run \(0 of 1 new opportunity needed\): the task did not exercise the rule\./,
  );
  const unseen = groupOf(
    [
      runOf({
        at: "2026-11-25T09:00:00.000Z",
        outcome: "invalid",
        reasons: ["harness-touched", "links-added"],
      }),
    ],
    { harnessHash: "1a2b3c4d5e6f".padEnd(64, "0"), matches: "unseen" },
  );
  assert.equal(
    groupLines(entry(), unseen, e)[0],
    "Harness 1a2b3c4d5e6f (not seen by any check-in): 0 runs scored. 1 more run is invalid (the harness in the copy changed during the task; a link was added in the copy) and not counted.",
  );
  const seg = groupOf([runOf({ at: "2026-11-25T09:00:00.000Z" })], {
    harnessHash: H2,
    matches: "segment-2",
  });
  assert.match(
    groupLines(entry(), seg, e)[0]!,
    /^Harness 222222222222 \(segment 2's\): 1 run scored\./,
  );
  const row = probeRow(entry({ groups: [designGroup()] }), e);
  assert.equal(
    row.head,
    `Probe task p1 (defined 2026-11-25), not real work: "${TASK}"`,
  );
  assert.equal(
    PROBE_CLOSING_LINE,
    "A probe task shows only whether the rule was read and applied in a small task with the harness in front of the agent. It is not real work and does not change the verdict above.",
  );
});

/** Every string the sub-block can show, across every state the fixtures cover. */
function allText(): string[] {
  const e = experiment([
    segment(),
    segment({
      index: 2,
      harnessHash: H2,
      since: "2026-11-30T00:00:05.000Z",
      openedBy: {
        harnessChange: {
          at: "2026-11-30T00:00:05.000Z",
          fromHash: HASH,
          toHash: H2,
          unrelated: null,
        },
        modelChanges: [],
      },
    }),
  ]);
  const many = groupOf(
    [
      runOf({
        at: "2026-11-25T09:00:00.000Z",
        newOpportunities: 1,
        removedViolations: 9,
      }),
      runOf({
        at: "2026-11-25T10:00:00.000Z",
        outcome: "not-followed",
        newViolations: 1,
        newOpportunities: 1,
      }),
      runOf({
        at: "2026-11-25T11:00:00.000Z",
        outcome: "no-opportunity",
        newOpportunities: 0,
      }),
      runOf({
        at: "2026-11-25T12:00:00.000Z",
        outcome: "incomplete",
        sessionState: "throttled",
      }),
      runOf({
        at: "2026-11-25T13:00:00.000Z",
        outcome: "invalid",
        reasons: [
          "harness-touched",
          "rule-changed",
          "checker-changed",
          "links-added",
          "too-many-changes",
          "incomplete-scoring",
        ],
      }),
      runOf({
        at: "2026-11-25T14:00:00.000Z",
        model: {
          id: "claude-opus-5.5",
          version: "2026-11",
          source: "declared",
        },
      }),
    ],
    { harnessHash: H2, matches: "segment-2" },
  );
  // A panel run (S3b): listed in the prompt, its model pinned in the worker's definition.
  const panel = groupOf(
    [
      runOf({
        at: "2026-11-25T15:00:00.000Z",
        delivery: "listed-in-prompt",
        sessionState: "ended",
        model: { id: "claude-opus-5.5", version: null, source: "declared" },
      }),
    ],
    { harnessHash: H2, matches: "segment-2" },
  );
  const entries = [
    entry({
      stale: true,
      reusedFrom: ["exp-001-output-via-report"],
      pending: {
        runId: "20261126T090000000Z",
        preparedAt: "2026-11-26T09:00:00.000Z",
        copyDir: COPY,
      },
      groups: [
        designGroup(),
        many,
        panel,
        groupOf([runOf({ at: "2026-11-25T09:00:00.000Z" })], {
          harnessHash: H3,
          matches: "unseen",
        }),
      ],
      ignored: 3,
    }),
    entry({ probeId: "p2", ignored: 1 }),
  ];
  const blocks = [
    ...Object.values(probeBlocks(entries, [e], KEY)),
    // The same pending run, started from this panel (S3b).
    ...Object.values(
      probeBlocks(entries, [e], KEY, {
        runId: "20261126T090000000Z",
        copyDir: COPY,
      }),
    ),
  ];
  const out: string[] = [];
  for (const b of blocks) {
    out.push(b.title, b.closing);
    for (const r of b.rows) {
      out.push(
        r.head,
        r.reason,
        ...r.notes,
        ...r.groups.flatMap((g) => g.lines),
      );
      for (const x of [r.none, r.disagreement, r.ignored]) if (x) out.push(x);
    }
  }
  return out;
}

test("wording pins: never the bare word for a probe task, no rate or percentage, no passed / failed, no working / not working", () => {
  const text = allText();
  assert.ok(text.length > 10);
  for (const t of text) {
    // Every occurrence is "probe task(s)".
    assert.doesNotMatch(
      t.replace(
        new RegExp(TASK.replace(/[.*+?^${}()|[\]\\`]/g, "\\$&"), "g"),
        "",
      ),
      /\bprobe(?! tasks?\b)/i,
      t,
    );
    assert.doesNotMatch(t, /%|\brates?\b|\bpercent/i, t);
    assert.doesNotMatch(t, /\bpass(?:ed|es)?\b|\bfail(?:ed|s|ure)?\b/i, t);
    assert.doesNotMatch(t, /\bworking\b|\bworks\b/i, t);
  }
  // The pins see the lines they guard.
  const all = text.join("\n");
  assert.match(
    all,
    /Task reused from exp-001-output-via-report: the rule's wording may have been tuned against this task\./,
  );
  assert.match(all, /^Stale: /m);
  assert.match(
    all,
    /Harness files listed in the task prompt, not loaded through the workspace; kept apart from workspace runs\./,
  );
  assert.match(
    all,
    /claude-opus-5\.5 \(pinned in the task agent's definition, not verified\)/,
  );
  assert.match(all, /Listed runs: 1 on the panel\./);
  assert.match(
    all,
    /It was started from this panel: follow it in the probe task run panel at the top of the page\./,
  );
  assert.match(
    all,
    /It was started elsewhere \(terminal\): score or abandon it there\./,
  );
  assert.match(all, /claude-opus-5\.5 2026-11 \(declared, not verified\)/);
  assert.match(all, /9 existing violations were removed in the listed runs\./);
  assert.match(
    all,
    /3 record files of this experiment's probe tasks were left out/,
  );
  assert.match(
    all,
    /1 more run is incomplete \(the task session was throttled\) and not counted\./,
  );
  assert.match(all, /more files changed than the 10 the probe task allows/);
});

test("the disagreement note: present when the latest segment's verdict and that harness's group disagree, absent otherwise and never for an undetermined verdict", () => {
  const notFollowed = groupOf([
    runOf({
      at: "2026-11-25T09:00:00.000Z",
      outcome: "not-followed",
      newViolations: 1,
    }),
  ]);
  const followed = groupOf([runOf({ at: "2026-11-25T09:00:00.000Z" })]);
  const working = experiment([segment()]);
  const notWorking = experiment([
    segment({
      verdict: {
        value: "not-working",
        reasons: [],
        baselineRate: 1,
        postRate: 1,
        drop: 0,
      },
    }),
  ]);
  const undetermined = experiment([
    segment({
      verdict: {
        value: "undetermined",
        reasons: ["insufficient-opportunities"],
        baselineRate: 1,
        postRate: 0,
        drop: 1,
      },
    }),
  ]);
  assert.equal(
    disagreementNote(entry({ groups: [notFollowed] }), working),
    DISAGREEMENT_NOTE,
  );
  assert.equal(
    disagreementNote(entry({ groups: [followed] }), notWorking),
    DISAGREEMENT_NOTE,
  );
  assert.equal(disagreementNote(entry({ groups: [followed] }), working), null);
  assert.equal(
    disagreementNote(entry({ groups: [notFollowed] }), notWorking),
    null,
  );
  assert.equal(
    disagreementNote(entry({ groups: [notFollowed, followed] }), undetermined),
    null,
  );
  assert.equal(disagreementNote(entry({ groups: [] }), working), null);
  // Only the latest segment's harness counts: a not-followed run under the freeze's
  // harness does not contradict segment 2's working verdict.
  const twoSegments = experiment([
    segment({
      closed: true,
      verdict: {
        value: "undetermined",
        reasons: ["insufficient-opportunities"],
        baselineRate: 1,
        postRate: 0,
        drop: 1,
      },
    }),
    segment({
      index: 2,
      harnessHash: H2,
      since: "2026-11-30T00:00:05.000Z",
      openedBy: {
        harnessChange: {
          at: "2026-11-30T00:00:05.000Z",
          fromHash: HASH,
          toHash: H2,
          unrelated: null,
        },
        modelChanges: [],
      },
    }),
  ]);
  assert.equal(
    disagreementNote(entry({ groups: [notFollowed] }), twoSegments),
    null,
  );
  assert.equal(
    disagreementNote(
      entry({
        groups: [{ ...notFollowed, harnessHash: H2, matches: "segment-2" }],
      }),
      twoSegments,
    ),
    DISAGREEMENT_NOTE,
  );
  assert.equal(
    DISAGREEMENT_NOTE,
    "The probe task and the measurement disagree. Neither overrides the other.",
  );
  assert.equal(
    probeRow(entry({ groups: [notFollowed] }), working).disagreement,
    DISAGREEMENT_NOTE,
  );
});

test("probeBlocks: one block per experiment of the project, none for another project", () => {
  const e = experiment([segment()]);
  const b = probeBlocks(
    [
      entry(),
      entry({ probeId: "p2" }),
      entry({ projectKey: "other-1a2b3c4d" }),
    ],
    [e],
    KEY,
  );
  assert.deepEqual(Object.keys(b), [`${KEY}/${EXP}`]);
  assert.equal(b[`${KEY}/${EXP}`]!.rows.length, 2);
  assert.deepEqual(probeBlocks([entry()], [e], undefined), {});
});

test("the sub-block sits inside the Harness observation (live) block after the confound list, never inside a segment row", () => {
  const app = readFileSync(join(import.meta.dirname, "App.tsx"), "utf8");
  const start = app.indexOf("function LiveHarnessObservation(");
  const end = app.indexOf("\n}\n", start);
  const body = app.slice(start, end);
  const segments = body.indexOf('data-testid="harness-observation-segments"');
  const segmentsEnd = body.indexOf("</ol>", segments);
  const confounds = body.indexOf('data-testid="harness-observation-confounds"');
  const probes = body.indexOf("<ProbeTasks");
  assert.ok(segments > 0 && confounds > 0 && probes > 0);
  assert.ok(probes > confounds, "after the confound list");
  assert.ok(probes > segmentsEnd, "not inside the segment list");
});

// ------------------------------------------------------------------ cache

test("the cache: v2 under its own key (groups keyed by harness hash and delivery), re-validated on load, malformed is empty", () => {
  assert.equal(PROBES_STORE_KEY, "kiro-crew-aidlc-wall-doctor.probes.v2");
  const mem = new Map<string, string>();
  const storage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
  const s = storageProbesStore(storage);
  const e = entry({ groups: [designGroup()] });
  s.save([e]);
  assert.deepEqual([...mem.keys()], [PROBES_STORE_KEY]);
  assert.deepEqual(s.load(), [e]);
  s.clear();
  assert.deepEqual(s.load(), []);
  assert.deepEqual(parseProbesCache("{"), []);
  assert.deepEqual(parseProbesCache(JSON.stringify({ v: 2, probes: [e] })), [
    e,
  ]);
  // A v1 cache (groups without a delivery) is never read.
  assert.deepEqual(parseProbesCache(JSON.stringify({ v: 1, probes: [e] })), []);
  assert.deepEqual(
    parseProbesCache(JSON.stringify({ v: 2, probes: [{ ...e, x: 1 }] })),
    [],
  );
  const m = memoryProbesStore();
  m.save([e]);
  assert.deepEqual(m.load(), [e]);
  assert.deepEqual(storageProbesStore(null).load(), []);
});
