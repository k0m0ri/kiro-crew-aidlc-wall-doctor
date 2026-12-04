// Probe tasks on the page (Issue #51, slices S3a and S3b): the listing.
//
// The owner defines a probe task of a frozen rule from a terminal (the page
// never names that command). A run of it is prepared in a scratch copy, the
// task is done there and the run is scored: either all from a terminal (S3a,
// the task done by hand in a Kiro session opened on the copy), or from the
// dashboard panel (S3b, probe-run.ts: pinned commands under the probe-runner
// agent, the task done by the probe-worker agent). The check-in listing
// (`list-checkins`) carries one entry per probe task in its own top-level
// `probes` array, with each run's outcome derived in core and the runs
// grouped by the copy's harness hash and the delivery (never pooled).
//
// This module holds:
// - the strict validator for the listing's `probes` field;
// - the cache, `kiro-crew-aidlc-wall-doctor.probes.v2` (v2 since groups are
//   keyed by harness hash and delivery), replaced wholesale on each adopted
//   listing and cleared per project by Delete;
// - the wording of the "Probe tasks (not real work)" sub-block, shown inside
//   the Harness observation (live) block after the confound list. It
//   formats only: every count and outcome comes from core. Probe tasks never
//   change the verdict above them, and the wording says so.
// Data intake only, like experiments.ts: nothing here becomes a command.
// No React here (tested in node).
import type { ExperimentObservation, Model } from "./experiments.ts";
import { EXPERIMENT_ID, PATTERN_COUNT_ID } from "./experiments.ts";
import { PROJECT_KEY } from "./imports-area.ts";

/** Must match core/probe.ts. */
export const MIN_TASK_TEXT = 20;
export const MAX_TASK_TEXT = 2000;
export const MAX_REASON = 500;
/** core: MAX_PROBE_PROJECTS × MAX_PROBE_EXPERIMENTS_PER_PROJECT × MAX_PROBES_PER_EXPERIMENT. */
export const MAX_PROBES = 200 * 20 * 5;
/** core: MAX_SCORED_RUNS_PER_PROBE (each run is in exactly one group). */
export const MAX_GROUPS = 20;
/** core: MAX_RUNS_LISTED_PER_GROUP. */
export const MAX_RUNS_PER_GROUP = 10;
export const MAX_SCORED_RUNS = 20;

/**
 * localStorage key of the adopted probe tasks (a cache; the host records are
 * the source of truth). v2: groups are keyed by (harnessHash, delivery); a v1
 * cache is never read.
 */
export const PROBES_STORE_KEY = "kiro-crew-aidlc-wall-doctor.probes.v2";

export type Outcome =
  "invalid" | "incomplete" | "no-opportunity" | "not-followed" | "followed";
export type InvalidReason =
  | "harness-touched"
  | "rule-changed"
  | "checker-changed"
  | "links-added"
  | "too-many-changes"
  | "incomplete-scoring";
export const INVALID_REASON_ORDER: readonly InvalidReason[] = [
  "harness-touched",
  "rule-changed",
  "checker-changed",
  "links-added",
  "too-many-changes",
  "incomplete-scoring",
];
export type SessionState = "manual" | "ended" | "stopped" | "throttled";
export type Delivery = "workspace" | "listed-in-prompt";

/** Must match core/probe.ts ProbeRunEntry. */
export interface ProbeRun {
  runId: string;
  scoredAt: string;
  newOpportunities: number;
  newViolations: number;
  removedViolations: number;
  outcome: Outcome;
  reasons: InvalidReason[];
  copyDir: string;
  model: Model;
  delivery: Delivery;
  sessionState: SessionState;
}

export interface ProbeCounts {
  followed: number;
  notFollowed: number;
  noOpportunity: number;
  incomplete: number;
  invalid: number;
}

/** Must match core/probe.ts ProbeGroup. */
export interface ProbeGroup {
  harnessHash: string;
  /** Every run of the group has this delivery. */
  delivery: Delivery;
  /** "freeze", "segment-<n>" or "unseen". */
  matches: string;
  counts: ProbeCounts;
  runs: ProbeRun[];
}

/** Must match core/probe.ts ProbeEntry. */
export interface ProbeEntry {
  projectKey: string;
  experimentId: string;
  probeId: string;
  definedAt: string;
  reason: string;
  task: { text: string; sha256: string };
  expect: { minNewOpportunities: number };
  limits: { maxChangedFiles: number; timeoutMinutes: number };
  stale: boolean;
  reusedFrom: string[];
  pending: { runId: string; preparedAt: string; copyDir: string } | null;
  groups: ProbeGroup[];
  ignored: number;
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const SHA256 = /^[0-9a-f]{64}$/;
const DECLARED = /^[A-Za-z0-9][A-Za-z0-9._:@+/-]{0,99}$/;
const RUN_ID = /^\d{8}T\d{9}Z$/;
const MATCH = /^(?:freeze|unseen|segment-[1-9]\d{0,3})$/;
const COPY_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,99}-\d{8}-\d{6}-[0-9a-f]{4}$/;
// C0 / C1 controls, DEL and bidi marks, embeddings, overrides and isolates.
const UNSAFE_CHARS =
  /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
// The same, but a task text may hold line feeds.
const UNSAFE_TASK_CHARS =
  /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
const OUTCOMES = new Set<string>([
  "invalid",
  "incomplete",
  "no-opportunity",
  "not-followed",
  "followed",
]);
const STATES = new Set<string>(["manual", "ended", "stopped", "throttled"]);

const isIso = (v: unknown): v is string => {
  if (typeof v !== "string" || !ISO.test(v)) return false;
  const d = new Date(v);
  return !Number.isNaN(d.getTime()) && d.toISOString() === v;
};
const obj = (v: unknown): Record<string, unknown> | undefined =>
  v !== null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : undefined;
const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const inRange = (v: unknown, min: number, max: number): v is number =>
  isCount(v) && v >= min && v <= max;
const sameKeys = (o: Record<string, unknown>, keys: readonly string[]) => {
  const k = Object.keys(o);
  return k.length === keys.length && keys.every((x) => Object.hasOwn(o, x));
};
const isHash = (v: unknown): v is string =>
  typeof v === "string" && SHA256.test(v);
const isLine = (v: unknown, max: number): v is string =>
  typeof v === "string" &&
  v.trim() !== "" &&
  v.length <= max &&
  !UNSAFE_CHARS.test(v);
const isTask = (v: unknown): v is string =>
  typeof v === "string" &&
  v.trim() !== "" &&
  v.length >= MIN_TASK_TEXT &&
  v.length <= MAX_TASK_TEXT &&
  !UNSAFE_TASK_CHARS.test(v);
const isCopyDir = (v: unknown): v is string => {
  if (
    typeof v !== "string" ||
    !v.startsWith("/") ||
    v.length > 1024 ||
    UNSAFE_CHARS.test(v)
  )
    return false;
  const segs = v.split("/");
  return (
    !segs.includes("..") &&
    segs.at(-2) === "copies" &&
    COPY_NAME.test(segs.at(-1) ?? "")
  );
};
const runIdOf = (iso: string) => iso.replace(/[-:.]/g, "");

function model(v: unknown): Model | null {
  const m = obj(v);
  if (
    !m ||
    !sameKeys(m, ["id", "version", "source"]) ||
    !(m.source === "unknown"
      ? m.id === "auto" && m.version === null
      : m.source === "declared" &&
        typeof m.id === "string" &&
        DECLARED.test(m.id) &&
        m.id !== "auto" &&
        (m.version === null ||
          (typeof m.version === "string" && DECLARED.test(m.version))))
  )
    return null;
  return {
    id: m.id as string,
    version: m.version as string | null,
    source: m.source as Model["source"],
  };
}

const RUN_KEYS = [
  "runId",
  "scoredAt",
  "newOpportunities",
  "newViolations",
  "removedViolations",
  "outcome",
  "reasons",
  "copyDir",
  "model",
  "delivery",
  "sessionState",
] as const;

function run(v: unknown): ProbeRun | null {
  const r = obj(v);
  if (
    !r ||
    !sameKeys(r, RUN_KEYS) ||
    typeof r.runId !== "string" ||
    !RUN_ID.test(r.runId) ||
    !isIso(r.scoredAt) ||
    runIdOf(r.scoredAt) < r.runId ||
    !isCount(r.newOpportunities) ||
    !isCount(r.newViolations) ||
    !isCount(r.removedViolations) ||
    typeof r.outcome !== "string" ||
    !OUTCOMES.has(r.outcome) ||
    !Array.isArray(r.reasons) ||
    !isCopyDir(r.copyDir) ||
    (r.delivery !== "workspace" && r.delivery !== "listed-in-prompt") ||
    typeof r.sessionState !== "string" ||
    !STATES.has(r.sessionState)
  )
    return null;
  const reasons: InvalidReason[] = [];
  let last = -1;
  for (const x of r.reasons as unknown[]) {
    const i = INVALID_REASON_ORDER.indexOf(x as InvalidReason);
    if (i <= last) return null;
    last = i;
    reasons.push(x as InvalidReason);
  }
  const outcome = r.outcome as Outcome;
  const state = r.sessionState as SessionState;
  // The outcome order core applies: reasons only for invalid; incomplete only for a session that did not end.
  if ((outcome === "invalid") !== reasons.length > 0) return null;
  const ended = state === "ended" || state === "manual";
  if (outcome === "incomplete" && ended) return null;
  if (outcome !== "invalid" && outcome !== "incomplete" && !ended) return null;
  if (outcome === "followed" && r.newViolations !== 0) return null;
  if (outcome === "not-followed" && r.newViolations === 0) return null;
  const m = model(r.model);
  if (!m) return null;
  return {
    runId: r.runId,
    scoredAt: r.scoredAt,
    newOpportunities: r.newOpportunities,
    newViolations: r.newViolations,
    removedViolations: r.removedViolations,
    outcome,
    reasons,
    copyDir: r.copyDir,
    model: m,
    delivery: r.delivery as Delivery,
    sessionState: state,
  };
}

const COUNT_OF: Record<Outcome, keyof ProbeCounts> = {
  followed: "followed",
  "not-followed": "notFollowed",
  "no-opportunity": "noOpportunity",
  incomplete: "incomplete",
  invalid: "invalid",
};

function group(v: unknown): ProbeGroup | null {
  const g = obj(v);
  if (
    !g ||
    !sameKeys(g, ["harnessHash", "delivery", "matches", "counts", "runs"]) ||
    !isHash(g.harnessHash) ||
    (g.delivery !== "workspace" && g.delivery !== "listed-in-prompt") ||
    typeof g.matches !== "string" ||
    !MATCH.test(g.matches) ||
    !Array.isArray(g.runs) ||
    g.runs.length === 0 ||
    g.runs.length > MAX_RUNS_PER_GROUP
  )
    return null;
  const c = obj(g.counts);
  if (
    !c ||
    !sameKeys(c, [
      "followed",
      "notFollowed",
      "noOpportunity",
      "incomplete",
      "invalid",
    ]) ||
    !Object.values(c).every(isCount)
  )
    return null;
  const counts = c as unknown as ProbeCounts;
  const total = Object.values(counts).reduce((n, x) => n + x, 0);
  if (total > MAX_SCORED_RUNS || total < g.runs.length) return null;
  const runs: ProbeRun[] = [];
  const listed: ProbeCounts = {
    followed: 0,
    notFollowed: 0,
    noOpportunity: 0,
    incomplete: 0,
    invalid: 0,
  };
  for (const raw of g.runs as unknown[]) {
    const r = run(raw);
    if (!r || r.delivery !== g.delivery) return null;
    const prev = runs.at(-1);
    if (prev && !(prev.runId > r.runId)) return null;
    listed[COUNT_OF[r.outcome]]++;
    runs.push(r);
  }
  // The listed runs are the newest of the counted ones: never more of an outcome than counted.
  if (
    (Object.keys(listed) as (keyof ProbeCounts)[]).some(
      (k) => listed[k] > counts[k],
    )
  )
    return null;
  return {
    harnessHash: g.harnessHash,
    delivery: g.delivery as Delivery,
    matches: g.matches,
    counts: { ...counts },
    runs,
  };
}

const KEYS = [
  "projectKey",
  "experimentId",
  "probeId",
  "definedAt",
  "reason",
  "task",
  "expect",
  "limits",
  "stale",
  "reusedFrom",
  "pending",
  "groups",
  "ignored",
] as const;

/**
 * One probe task, rebuilt from its fields, or null unless it matches
 * exactly: the thirteen keys with strict nested key sets, limits in their
 * ranges, outcomes whose reasons and session state fit them, runs newest
 * first and never more of an outcome listed than counted, and every group
 * under its own harness hash.
 */
export function parseProbe(v: unknown): ProbeEntry | null {
  const o = obj(v);
  if (
    !o ||
    !sameKeys(o, KEYS) ||
    typeof o.projectKey !== "string" ||
    !PROJECT_KEY.test(o.projectKey) ||
    typeof o.experimentId !== "string" ||
    !EXPERIMENT_ID.test(o.experimentId) ||
    typeof o.probeId !== "string" ||
    !EXPERIMENT_ID.test(o.probeId) ||
    !isIso(o.definedAt) ||
    !isLine(o.reason, MAX_REASON) ||
    typeof o.stale !== "boolean" ||
    !isCount(o.ignored)
  )
    return null;
  const t = obj(o.task);
  const e = obj(o.expect);
  const l = obj(o.limits);
  if (
    !t ||
    !sameKeys(t, ["text", "sha256"]) ||
    !isTask(t.text) ||
    !isHash(t.sha256) ||
    !e ||
    !sameKeys(e, ["minNewOpportunities"]) ||
    !inRange(e.minNewOpportunities, 1, 1000) ||
    !l ||
    !sameKeys(l, ["maxChangedFiles", "timeoutMinutes"]) ||
    !inRange(l.maxChangedFiles, 1, 20) ||
    !inRange(l.timeoutMinutes, 5, 60)
  )
    return null;
  if (
    !Array.isArray(o.reusedFrom) ||
    o.reusedFrom.length > 20 ||
    !o.reusedFrom.every(
      (x, i, a) =>
        typeof x === "string" &&
        EXPERIMENT_ID.test(x) &&
        x !== o.experimentId &&
        (i === 0 || (a[i - 1] as string) < x),
    )
  )
    return null;
  let pending: ProbeEntry["pending"] = null;
  if (o.pending !== null) {
    const p = obj(o.pending);
    if (
      !p ||
      !sameKeys(p, ["runId", "preparedAt", "copyDir"]) ||
      !isIso(p.preparedAt) ||
      p.runId !== runIdOf(p.preparedAt) ||
      !isCopyDir(p.copyDir)
    )
      return null;
    pending = {
      runId: p.runId as string,
      preparedAt: p.preparedAt,
      copyDir: p.copyDir,
    };
  }
  if (!Array.isArray(o.groups) || o.groups.length > MAX_GROUPS) return null;
  const groups: ProbeGroup[] = [];
  const keys = new Set<string>();
  let total = 0;
  for (const raw of o.groups as unknown[]) {
    const g = group(raw);
    const k = g ? `${g.harnessHash}#${g.delivery}` : "";
    if (!g || keys.has(k)) return null;
    keys.add(k);
    total += Object.values(g.counts).reduce((n, x) => n + x, 0);
    groups.push(g);
  }
  if (total > MAX_SCORED_RUNS) return null;
  return {
    projectKey: o.projectKey,
    experimentId: o.experimentId,
    probeId: o.probeId,
    definedAt: o.definedAt,
    reason: o.reason,
    task: { text: t.text, sha256: t.sha256 },
    expect: { minNewOpportunities: e.minNewOpportunities },
    limits: {
      maxChangedFiles: l.maxChangedFiles,
      timeoutMinutes: l.timeoutMinutes,
    },
    stale: o.stale,
    reusedFrom: [...(o.reusedFrom as string[])],
    pending,
    groups,
    ignored: o.ignored,
  };
}

/** The listing's `probes` field, or null unless every entry is valid and each probe task appears once. */
export function parseProbes(v: unknown): ProbeEntry[] | null {
  if (!Array.isArray(v) || v.length > MAX_PROBES) return null;
  const out: ProbeEntry[] = [];
  const seen = new Set<string>();
  for (const raw of v as unknown[]) {
    const p = parseProbe(raw);
    if (!p) return null;
    const id = `${p.projectKey}/${p.experimentId}/${p.probeId}`;
    if (seen.has(id)) return null;
    seen.add(id);
    out.push(p);
  }
  return out;
}

// --- Wording (design §4) -----------------------------------------------------
//
// Counts are always printed with their numbers; never a percentage or a
// rate; never "passed" / "failed"; never "working" / "not working" for a
// probe task outcome; never the bare word for it (always "probe task"); no
// chart.

export const PROBE_BLOCK_TITLE = "Probe tasks (not real work)";
export const PROBE_CLOSING_LINE =
  "A probe task shows only whether the rule was read and applied in a small task with the harness in front of the agent. It is not real work and does not change the verdict above.";
export const DISAGREEMENT_NOTE =
  "The probe task and the measurement disagree. Neither overrides the other.";

const day = (iso: string) => iso.slice(0, 10);
const short = (hash: string) => hash.slice(0, 12);
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const runs = (n: number) => plural(n, "run", "runs");
const andList = (xs: string[]) =>
  xs.length <= 1
    ? (xs[0] ?? "")
    : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;
const modelName = (m: Model) =>
  m.source === "unknown"
    ? "auto (concrete model not recorded)"
    : `${m.id}${m.version ? ` ${m.version}` : ""} (declared, not verified)`;

const REASON_WORDS: Record<InvalidReason, (p: ProbeEntry) => string> = {
  "harness-touched": () => "the harness in the copy changed during the task",
  "rule-changed": () => "the rule file differs from the frozen one",
  "checker-changed": () => "the checker version changed",
  "links-added": () => "a link was added in the copy",
  "too-many-changes": (p) =>
    `more files changed than the ${p.limits.maxChangedFiles} the probe task allows`,
  "incomplete-scoring": () => "not every file could be scored",
};

const STATE_WORDS: Record<SessionState, string> = {
  manual: "run by hand",
  ended: "the task session ended",
  stopped: "the task session stopped",
  throttled: "the task session was throttled",
};

/** What a group's harness hash was seen as, in words. */
export function matchWords(matches: string): string {
  if (matches === "freeze") return "the freeze's";
  if (matches === "unseen") return "not seen by any check-in";
  return `segment ${matches.slice("segment-".length)}'s`;
}

/** The note that the listed runs are only the newest of the counted ones, or "". */
const olderNote = (counted: number, listed: number) =>
  counted > listed ? `; ${counted - listed} older not listed` : "";

/** One harness group of a probe task in words: the counts per outcome, with each run's numbers. */
export function groupLines(
  p: ProbeEntry,
  g: ProbeGroup,
  e: ExperimentObservation | undefined,
): string[] {
  const c = g.counts;
  const of = (o: Outcome) => g.runs.filter((r) => r.outcome === o);
  const counted = c.followed + c.notFollowed + c.noOpportunity;
  const parts: string[] = [
    `Harness ${short(g.harnessHash)} (${matchWords(g.matches)}): ${runs(counted)} scored.`,
  ];
  if (c.followed > 0) {
    const f = of("followed");
    parts.push(
      `Followed the rule in ${c.followed} (0 new violations; ${andList(f.map((r) => String(r.newOpportunities)))} new ${f.length === 1 && f[0]!.newOpportunities === 1 ? "opportunity" : "opportunities"}${olderNote(c.followed, f.length)}).`,
    );
  }
  if (c.notFollowed > 0) {
    const n = of("not-followed");
    parts.push(
      `Did not follow it in ${c.notFollowed} (${n
        .map(
          (r) =>
            `${plural(r.newViolations, "new violation", "new violations")} of ${plural(r.newOpportunities, "new opportunity", "new opportunities")}`,
        )
        .join(
          "; ",
        )}${olderNote(c.notFollowed, n.length)}). This is a reason to look at the rule's wording, not a verdict.`,
    );
  }
  if (c.noOpportunity > 0) {
    const n = of("no-opportunity");
    parts.push(
      `Gave the rule no opportunity in ${runs(c.noOpportunity)} (${n
        .map(
          (r) =>
            `${r.newOpportunities} of ${plural(p.expect.minNewOpportunities, "new opportunity", "new opportunities")} needed`,
        )
        .join(
          "; ",
        )}${olderNote(c.noOpportunity, n.length)}): the task did not exercise the rule.`,
    );
  }
  if (c.incomplete > 0) {
    const n = of("incomplete");
    const why = [...new Set(n.map((r) => STATE_WORDS[r.sessionState]))];
    parts.push(
      `${c.incomplete} more ${c.incomplete === 1 ? "run is" : "runs are"} incomplete${why.length > 0 ? ` (${why.join("; ")})` : ""} and not counted.`,
    );
  }
  if (c.invalid > 0) {
    const n = of("invalid");
    const why = [
      ...new Set(n.flatMap((r) => r.reasons.map((x) => REASON_WORDS[x](p)))),
    ];
    parts.push(
      `${c.invalid} more ${c.invalid === 1 ? "run is" : "runs are"} invalid${why.length > 0 ? ` (${why.join("; ")})` : ""} and not counted.`,
    );
  }
  const removed = g.runs
    .filter((r) => r.outcome !== "invalid" && r.outcome !== "incomplete")
    .reduce((n, r) => n + r.removedViolations, 0);
  if (removed > 0)
    parts.push(
      `${plural(removed, "existing violation was", "existing violations were")} removed in the listed runs.`,
    );
  const checker = e
    ? `checker ${e.checker.preset ?? e.checker.id} v${e.checker.version}`
    : `checker ${PATTERN_COUNT_ID}`;
  const models = [...new Set(g.runs.map((r) => runModelName(r)))];
  const delivery =
    g.delivery === "workspace"
      ? "Harness delivered through the workspace."
      : "Harness files listed in the task prompt, not loaded through the workspace; kept apart from workspace runs.";
  const panel = g.runs.filter((r) => runnerOfRun(r) === "panel").length;
  const hand = g.runs.length - panel;
  const runners = `Listed runs: ${[
    ...(panel > 0 ? [`${panel} on the panel`] : []),
    ...(hand > 0 ? [`${hand} by hand`] : []),
  ].join(", ")}.`;
  return [
    parts.join(" "),
    `Counts are net per file in a scratch copy, scored by ${checker}. Model: ${models.join("; ")}. ${delivery} ${runners}`,
  ];
}

/** Who ran a listed run: the panel reports how its session ended; a terminal run is "manual". */
export const runnerOfRun = (r: Pick<ProbeRun, "sessionState">) =>
  r.sessionState === "manual" ? "terminal" : "panel";

/** The model of a listed run in words: a panel run's model is the one pinned in its agent definition. */
function runModelName(r: ProbeRun): string {
  if (runnerOfRun(r) === "panel" && r.model.source === "declared")
    return `${r.model.id}${r.model.version ? ` ${r.model.version}` : ""} (pinned in the task agent's definition, not verified)`;
  return modelName(r.model);
}

/** Does the group's harness belong to segment `s` (its opening hash, or a change merged into it)? */
const inSegment = (
  g: ProbeGroup,
  s: ExperimentObservation["segments"][number],
) =>
  g.harnessHash === s.harnessHash ||
  s.merged.some((m) => m.toHash === g.harnessHash);

/**
 * The disagreement note (design §4), or null: the latest segment's measured
 * verdict is working while that harness's probe task group has a run that
 * did not follow the rule, or not working while the group has runs that
 * followed it. Never for an undetermined verdict.
 */
export function disagreementNote(
  p: ProbeEntry,
  e: ExperimentObservation | undefined,
): string | null {
  const s = e?.segments.at(-1);
  if (!s || s.verdict.value === "undetermined") return null;
  const mine = p.groups.filter((g) => inSegment(g, s));
  const hit =
    s.verdict.value === "working"
      ? mine.some((g) => g.counts.notFollowed > 0)
      : mine.some((g) => g.counts.followed > 0);
  return hit ? DISAGREEMENT_NOTE : null;
}

export interface ProbeGroupRow {
  key: string;
  lines: string[];
}

export interface ProbeRow {
  /** The listing entry the row was formatted from (the panel's Run offer reads it, S3b). */
  entry: ProbeEntry;
  /** `<projectKey>/<experimentId>/<probeId>`. */
  key: string;
  head: string;
  reason: string;
  /** Stale, reused-task and pending lines that apply. */
  notes: string[];
  groups: ProbeGroupRow[];
  /** When no run is scored yet. */
  none: string | null;
  disagreement: string | null;
  ignored: string | null;
}

export interface ProbeBlock {
  title: string;
  rows: ProbeRow[];
  closing: string;
}

/**
 * Whose a pending run is, for the pending line (S3b): the panel run this page
 * saved (its run id, or its copy directory before the prepare result was
 * read), or none.
 */
export interface PanelRunRef {
  runId: string | null;
  copyDir: string;
}

/** Was the pending run started from this panel (the saved run)? */
export const pendingIsMine = (
  pending: NonNullable<ProbeEntry["pending"]>,
  mine: PanelRunRef | null | undefined,
) =>
  !!mine &&
  (mine.runId !== null
    ? pending.runId === mine.runId
    : pending.copyDir === mine.copyDir);

/** One probe task's row, every line formatted from core's fields. */
export function probeRow(
  p: ProbeEntry,
  e: ExperimentObservation | undefined,
  mine: PanelRunRef | null = null,
): ProbeRow {
  const notes: string[] = [];
  if (p.stale)
    notes.push(
      "Stale: the frozen rule or its checker changed since this probe task was defined, so it cannot be prepared again. The runs below stay as they were scored.",
    );
  if (p.reusedFrom.length > 0)
    notes.push(
      `Task reused from ${p.reusedFrom.join(", ")}: the rule's wording may have been tuned against this task.`,
    );
  if (p.pending)
    notes.push(
      `A run prepared on ${day(p.pending.preparedAt)} is waiting to be scored (copy: ${p.pending.copyDir}). ${
        pendingIsMine(p.pending, mine)
          ? "It was started from this panel: follow it in the probe task run panel at the top of the page."
          : "It was started elsewhere (terminal): score or abandon it there. Until then no other probe task run can start, here or in a terminal (one run at a time)."
      }`,
    );
  return {
    entry: p,
    key: `${p.projectKey}/${p.experimentId}/${p.probeId}`,
    head: `Probe task ${p.probeId} (defined ${day(p.definedAt)}), not real work: "${p.task.text.trim().replace(/\s*\n\s*/g, " ")}"`,
    reason: `Why: "${p.reason}"`,
    notes,
    groups: p.groups.map((g) => ({
      key: `${p.projectKey}/${p.experimentId}/${p.probeId}#${g.harnessHash}#${g.delivery}`,
      lines: groupLines(p, g, e),
    })),
    none:
      p.groups.length === 0
        ? "No run of this probe task has been scored yet."
        : null,
    disagreement: disagreementNote(p, e),
    ignored:
      p.ignored === 0
        ? null
        : `${plural(p.ignored, "record file", "record files")} of this experiment's probe tasks ${p.ignored === 1 ? "was" : "were"} left out (a symlink, oversized, not a valid record, or over a cap).`,
  };
}

/**
 * The "Probe tasks (not real work)" sub-block of each experiment of a
 * project, keyed `<projectKey>/<experimentId>` like the experiment rows;
 * an experiment without probe tasks has no entry.
 */
export function probeBlocks(
  probes: readonly ProbeEntry[],
  experiments: readonly ExperimentObservation[],
  projectKey: string | undefined,
  /** The panel run this page saved, so its pending run reads "started from this panel" (S3b). */
  mine: PanelRunRef | null = null,
): Record<string, ProbeBlock> {
  const out: Record<string, ProbeBlock> = {};
  if (projectKey === undefined) return out;
  for (const p of probes) {
    if (p.projectKey !== projectKey) continue;
    const key = `${p.projectKey}/${p.experimentId}`;
    const e = experiments.find(
      (x) => x.projectKey === p.projectKey && x.experimentId === p.experimentId,
    );
    const block = (out[key] ??= {
      title: PROBE_BLOCK_TITLE,
      rows: [],
      closing: PROBE_CLOSING_LINE,
    });
    block.rows.push(probeRow(p, e, mine));
  }
  return out;
}

// --- Cache -------------------------------------------------------------------

export interface ProbesStore {
  load(): ProbeEntry[];
  save(probes: readonly ProbeEntry[]): void;
  clear(): void;
}

/** Validate a stored cache value; anything malformed is empty. */
export function parseProbesCache(raw: unknown): ProbeEntry[] {
  if (typeof raw !== "string") return [];
  try {
    const o = obj(JSON.parse(raw));
    if (!o || o.v !== 2) return [];
    return parseProbes(o.probes) ?? [];
  } catch {
    return [];
  }
}

const serialize = (probes: readonly ProbeEntry[]) =>
  JSON.stringify({ v: 2, probes });

/** A store over a Web Storage object; every failure degrades to "nothing kept". */
export function storageProbesStore(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
): ProbesStore {
  const attempt = <T>(fn: (s: NonNullable<typeof storage>) => T, or: T): T => {
    try {
      return storage ? fn(storage) : or;
    } catch {
      return or;
    }
  };
  return {
    load: () =>
      attempt((s) => parseProbesCache(s.getItem(PROBES_STORE_KEY)), []),
    save: (probes) =>
      attempt((s) => s.setItem(PROBES_STORE_KEY, serialize(probes)), undefined),
    clear: () => attempt((s) => s.removeItem(PROBES_STORE_KEY), undefined),
  };
}

export const memoryProbesStore = (): ProbesStore => {
  let raw: string | null = null;
  return {
    load: () => parseProbesCache(raw),
    save: (probes) => {
      raw = serialize(probes);
    },
    clear: () => {
      raw = null;
    },
  };
};
