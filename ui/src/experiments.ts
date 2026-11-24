// Live harness observation on the page (Issue #51, slices S1 and S2).
//
// The owner freezes a rule of a watched live checkout from a terminal, with
// core's freeze CLI (the page never pins, emits or approves it). Each
// weekly Bot check-in then also writes an observation of it, and the
// check-in listing (`list-checkins`) carries one entry per experiment, split
// by core into harness-change segments, each with its own verdict judged
// from the thresholds pre-registered at freeze (never pooled), plus the
// superseded state, the owner's declarations (also terminal-only) and the
// confound candidates.
//
// This module holds:
// - the strict validator for the listing's `experiments` field;
// - the cache, `kiro-crew-aidlc-wall-doctor.experiments.v2`, replaced
//   wholesale on each adopted listing (core saw every experiment);
// - the wording of the "Harness observation (live)" block. It formats only:
//   every count, rate, segment and verdict comes from core.
// Data intake only, like checkins.ts: nothing here becomes a command.
// No React here (tested in node).
import { PROJECT_KEY } from "./imports-area.ts";
import { isRulePath, isRuleSetPath } from "./rules-manifest.ts";

/** Must match core/experiment.ts and core/rule-checkers.ts. */
export const PATTERN_COUNT_ID = "pattern-count";
export const MAX_RULE_TEXT = 500;
export const MAX_REASON = 500;
export const EXPERIMENT_ID = /^[a-z0-9][a-z0-9._-]{0,63}$/;
/** core: MAX_EXPERIMENT_PROJECTS × MAX_EXPERIMENTS_PER_PROJECT. */
export const MAX_EXPERIMENTS = 200 * 20;
/** core: MAX_OBSERVATIONS_PER_EXPERIMENT (each observation opens at most one segment) plus MAX_DECLARATIONS_PER_EXPERIMENT. */
export const MAX_SEGMENTS = 520 + 100 + 1;
/** core: MAX_RULES_EVENTS. */
export const MAX_RULE_FILE_EVENTS = 20;

/** localStorage key of the adopted experiments (a cache; the host records are the source of truth). */
export const EXPERIMENTS_STORE_KEY =
  "kiro-crew-aidlc-wall-doctor.experiments.v2";

export type VerdictValue = "working" | "not-working" | "undetermined";
export type VerdictReason =
  | "insufficient-opportunities"
  | "checker-changed"
  | "ceiling"
  | "incomplete-observation"
  | "small-effect";

/** The design's order; core lists reasons in it. */
export const REASON_ORDER: readonly VerdictReason[] = [
  "insufficient-opportunities",
  "checker-changed",
  "ceiling",
  "incomplete-observation",
  "small-effect",
];

export interface Counts {
  opportunities: number;
  violations: number;
}

export interface Model {
  id: string;
  version: string | null;
  source: "declared" | "unknown";
}

export interface Verdict {
  value: VerdictValue;
  reasons: VerdictReason[];
  baselineRate: number | null;
  postRate: number | null;
  drop: number | null;
}

/** Must match core/experiment.ts HarnessChange. */
export interface HarnessChange {
  at: string;
  fromHash: string;
  toHash: string;
  unrelated: { reason: string; declaredAt: string } | null;
}

/** Must match core/experiment.ts ModelChange. */
export interface ModelChange {
  from: string;
  model: Model;
  reason: string;
  declaredAt: string;
}

/** Must match core/experiment.ts Segment. */
export interface Segment {
  index: number;
  since: string;
  openedBy: {
    harnessChange: HarnessChange | null;
    modelChanges: ModelChange[];
  };
  harnessHash: string;
  model: Model;
  merged: HarnessChange[];
  closed: boolean;
  checkins: number;
  lastAt: string | null;
  post: Counts;
  checkerChangedAt: string | null;
  verdict: Verdict;
}

export interface RuleFileEvent {
  path: string;
  change: "added" | "removed" | "changed";
  seenAt: string;
}

/** Must match core/experiment.ts ExperimentObservation. */
export interface ExperimentObservation {
  projectKey: string;
  experimentId: string;
  frozenAt: string;
  rule: { file: string; text: string };
  checker: {
    id: typeof PATTERN_COUNT_ID;
    version: number;
    preset: string | null;
  };
  harnessHash: string;
  model: Model;
  kiroVersion: string | null;
  thresholds: { minOpportunities: number; minDrop: number };
  baseline: Counts;
  checkins: number;
  lastAt: string | null;
  superseded: { at: string; change: "changed" | "removed" } | null;
  ruleEditsVisible: boolean;
  segments: Segment[];
  modelChanges: ModelChange[];
  confounds: {
    harnessChanges: HarnessChange[];
    ruleFiles: RuleFileEvent[];
    ruleFilesOmitted: number;
    ruleFilesIncomplete: boolean;
  };
  declarationsIgnored: number;
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const SHA256 = /^[0-9a-f]{64}$/;
const DECLARED = /^[A-Za-z0-9][A-Za-z0-9._:@+/-]{0,99}$/;
const PRESET = /^[a-z0-9][a-z0-9-]{0,63}$/;
// C0 / C1 controls, DEL and bidi marks, embeddings, overrides and isolates.
const UNSAFE_CHARS =
  /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
const CHANGES = new Set(["added", "removed", "changed"]);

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
const sameKeys = (o: Record<string, unknown>, keys: readonly string[]) => {
  const k = Object.keys(o);
  return k.length === keys.length && keys.every((x) => Object.hasOwn(o, x));
};
const isRate = (v: unknown, min: number): v is number | null =>
  v === null ||
  (typeof v === "number" && Number.isFinite(v) && v >= min && v <= 1);
const isDeclared = (v: unknown): v is string =>
  typeof v === "string" && DECLARED.test(v);
const isText = (v: unknown, max: number): v is string =>
  typeof v === "string" &&
  v.trim() !== "" &&
  v.length <= max &&
  !UNSAFE_CHARS.test(v);
const isHash = (v: unknown): v is string =>
  typeof v === "string" && SHA256.test(v);

function counts(v: unknown): Counts | null {
  const c = obj(v);
  if (
    !c ||
    !sameKeys(c, ["opportunities", "violations"]) ||
    !isCount(c.opportunities) ||
    !isCount(c.violations) ||
    c.violations > c.opportunities
  )
    return null;
  return { opportunities: c.opportunities, violations: c.violations };
}

function model(v: unknown): Model | null {
  const m = obj(v);
  if (
    !m ||
    !sameKeys(m, ["id", "version", "source"]) ||
    !(m.source === "unknown"
      ? m.id === "auto" && m.version === null
      : m.source === "declared" &&
        isDeclared(m.id) &&
        m.id !== "auto" &&
        (m.version === null || isDeclared(m.version)))
  )
    return null;
  return {
    id: m.id as string,
    version: m.version as string | null,
    source: m.source as "declared" | "unknown",
  };
}

function verdict(v: unknown): Verdict | null {
  const vd = obj(v);
  if (
    !vd ||
    !sameKeys(vd, ["value", "reasons", "baselineRate", "postRate", "drop"]) ||
    (vd.value !== "working" &&
      vd.value !== "not-working" &&
      vd.value !== "undetermined") ||
    !Array.isArray(vd.reasons) ||
    !isRate(vd.baselineRate, 0) ||
    !isRate(vd.postRate, 0) ||
    !isRate(vd.drop, -1)
  )
    return null;
  const reasons: VerdictReason[] = [];
  let last = -1;
  for (const r of vd.reasons as unknown[]) {
    const i = REASON_ORDER.indexOf(r as VerdictReason);
    if (i <= last) return null;
    last = i;
    reasons.push(r as VerdictReason);
  }
  const value = vd.value as VerdictValue;
  if (
    (value === "undetermined") !== reasons.length > 0 ||
    (reasons.includes("small-effect") && reasons.length !== 1)
  )
    return null;
  return {
    value,
    reasons,
    baselineRate: vd.baselineRate as number | null,
    postRate: vd.postRate as number | null,
    drop: vd.drop as number | null,
  };
}

function harnessChange(v: unknown): HarnessChange | null {
  const c = obj(v);
  if (
    !c ||
    !sameKeys(c, ["at", "fromHash", "toHash", "unrelated"]) ||
    !isIso(c.at) ||
    !isHash(c.fromHash) ||
    !isHash(c.toHash) ||
    c.fromHash === c.toHash
  )
    return null;
  let unrelated: HarnessChange["unrelated"] = null;
  if (c.unrelated !== null) {
    const u = obj(c.unrelated);
    if (
      !u ||
      !sameKeys(u, ["reason", "declaredAt"]) ||
      !isText(u.reason, MAX_REASON) ||
      !isIso(u.declaredAt)
    )
      return null;
    unrelated = { reason: u.reason, declaredAt: u.declaredAt };
  }
  return { at: c.at, fromHash: c.fromHash, toHash: c.toHash, unrelated };
}

function modelChange(v: unknown): ModelChange | null {
  const c = obj(v);
  if (
    !c ||
    !sameKeys(c, ["from", "model", "reason", "declaredAt"]) ||
    !isIso(c.from) ||
    !isText(c.reason, MAX_REASON) ||
    !isIso(c.declaredAt)
  )
    return null;
  const m = model(c.model);
  if (!m) return null;
  return { from: c.from, model: m, reason: c.reason, declaredAt: c.declaredAt };
}

/** A strictly valid array of `parse`d items, or null. */
function list<T>(v: unknown, max: number, parse: (x: unknown) => T | null) {
  if (!Array.isArray(v) || v.length > max) return null;
  const out: T[] = [];
  for (const raw of v as unknown[]) {
    const x = parse(raw);
    if (x === null) return null;
    out.push(x);
  }
  return out;
}

const SEGMENT_KEYS = [
  "index",
  "since",
  "openedBy",
  "harnessHash",
  "model",
  "merged",
  "closed",
  "checkins",
  "lastAt",
  "post",
  "checkerChangedAt",
  "verdict",
] as const;

function segment(v: unknown): Segment | null {
  const s = obj(v);
  if (
    !s ||
    !sameKeys(s, SEGMENT_KEYS) ||
    !isCount(s.index) ||
    s.index < 1 ||
    !isIso(s.since) ||
    !isHash(s.harnessHash) ||
    typeof s.closed !== "boolean" ||
    !isCount(s.checkins) ||
    !(s.lastAt === null || isIso(s.lastAt)) ||
    (s.checkins === 0) !== (s.lastAt === null) ||
    (s.lastAt !== null && s.lastAt < s.since)
  )
    return null;
  const lastAt = s.lastAt as string | null;
  const since = s.since;
  if (!(
    s.checkerChangedAt === null ||
    (isIso(s.checkerChangedAt) &&
      lastAt !== null &&
      s.checkerChangedAt <= lastAt)
  ))
    return null;
  const o = obj(s.openedBy);
  if (!o || !sameKeys(o, ["harnessChange", "modelChanges"])) return null;
  const opener =
    o.harnessChange === null ? null : harnessChange(o.harnessChange);
  if (o.harnessChange !== null && (!opener || opener.unrelated !== null))
    return null;
  const openers = list(o.modelChanges, 100, modelChange);
  const merged = list(s.merged, 520, harnessChange);
  const m = model(s.model);
  const post = counts(s.post);
  const vd = verdict(s.verdict);
  if (
    !openers ||
    !merged ||
    merged.some((c) => c.unrelated === null || c.at < since) ||
    !m ||
    !post ||
    !vd ||
    vd.reasons.includes("checker-changed") !== (s.checkerChangedAt !== null)
  )
    return null;
  return {
    index: s.index,
    since,
    openedBy: { harnessChange: opener, modelChanges: openers },
    harnessHash: s.harnessHash,
    model: m,
    merged,
    closed: s.closed,
    checkins: s.checkins,
    lastAt,
    post,
    checkerChangedAt: s.checkerChangedAt as string | null,
    verdict: vd,
  };
}

function ruleFileEvent(v: unknown): RuleFileEvent | null {
  const e = obj(v);
  if (
    !e ||
    !sameKeys(e, ["path", "change", "seenAt"]) ||
    !isRulePath(e.path) ||
    !isRuleSetPath(e.path) ||
    typeof e.change !== "string" ||
    !CHANGES.has(e.change) ||
    !isIso(e.seenAt)
  )
    return null;
  return {
    path: e.path,
    change: e.change as RuleFileEvent["change"],
    seenAt: e.seenAt,
  };
}

const KEYS = [
  "projectKey",
  "experimentId",
  "frozenAt",
  "rule",
  "checker",
  "harnessHash",
  "model",
  "kiroVersion",
  "thresholds",
  "baseline",
  "checkins",
  "lastAt",
  "superseded",
  "ruleEditsVisible",
  "segments",
  "modelChanges",
  "confounds",
  "declarationsIgnored",
] as const;

const sorted = (xs: readonly string[]) =>
  xs.every((x, i) => i === 0 || xs[i - 1]! <= x);

/**
 * One experiment, rebuilt from its fields, or null unless it matches exactly:
 * the eighteen keys with strict nested key sets, counts with violations never
 * above opportunities, and the segment invariants core guarantees: numbered
 * 1..n in order of `since`, segment 1 opened by nothing and every later one
 * by a harness change or a declared model change, every segment but the
 * last closed (the last one too when superseded), merged changes declared
 * unrelated and openers not, no more segment check-ins than check-ins, and
 * verdicts whose reasons fit their value. Dates never before the freeze.
 */
export function parseExperiment(v: unknown): ExperimentObservation | null {
  const o = obj(v);
  if (
    !o ||
    !sameKeys(o, KEYS) ||
    typeof o.projectKey !== "string" ||
    !PROJECT_KEY.test(o.projectKey) ||
    typeof o.experimentId !== "string" ||
    !EXPERIMENT_ID.test(o.experimentId) ||
    !isIso(o.frozenAt) ||
    !isHash(o.harnessHash) ||
    !(o.kiroVersion === null || isDeclared(o.kiroVersion)) ||
    !isCount(o.checkins) ||
    !(o.lastAt === null || isIso(o.lastAt)) ||
    (o.checkins === 0) !== (o.lastAt === null) ||
    (o.lastAt !== null && o.lastAt < o.frozenAt) ||
    typeof o.ruleEditsVisible !== "boolean" ||
    !isCount(o.declarationsIgnored)
  )
    return null;
  const frozenAt = o.frozenAt;

  const rule = obj(o.rule);
  if (
    !rule ||
    !sameKeys(rule, ["file", "text"]) ||
    !isRulePath(rule.file) ||
    !isText(rule.text, MAX_RULE_TEXT)
  )
    return null;
  const c = obj(o.checker);
  if (
    !c ||
    !sameKeys(c, ["id", "version", "preset"]) ||
    c.id !== PATTERN_COUNT_ID ||
    !isCount(c.version) ||
    c.version < 1 ||
    !(
      c.preset === null ||
      (typeof c.preset === "string" && PRESET.test(c.preset))
    )
  )
    return null;
  const m = model(o.model);
  const t = obj(o.thresholds);
  if (
    !m ||
    !t ||
    !sameKeys(t, ["minOpportunities", "minDrop"]) ||
    !isCount(t.minOpportunities) ||
    t.minOpportunities < 1 ||
    typeof t.minDrop !== "number" ||
    !Number.isFinite(t.minDrop) ||
    t.minDrop <= 0 ||
    t.minDrop > 1
  )
    return null;
  const baseline = counts(o.baseline);
  if (!baseline) return null;

  let superseded: ExperimentObservation["superseded"] = null;
  if (o.superseded !== null) {
    const s = obj(o.superseded);
    if (
      !s ||
      !sameKeys(s, ["at", "change"]) ||
      !isIso(s.at) ||
      s.at <= frozenAt ||
      (s.change !== "changed" && s.change !== "removed") ||
      !o.ruleEditsVisible
    )
      return null;
    superseded = { at: s.at, change: s.change };
  }

  const segments = list(o.segments, MAX_SEGMENTS, segment);
  const modelChanges = list(o.modelChanges, 100, modelChange);
  if (!segments || segments.length === 0 || !modelChanges) return null;
  let inSegments = 0;
  for (const [i, s] of segments.entries()) {
    const first = i === 0;
    const last = i === segments.length - 1;
    if (
      s.index !== i + 1 ||
      (first
        ? s.since !== frozenAt ||
          s.openedBy.harnessChange !== null ||
          s.openedBy.modelChanges.length > 0 ||
          s.harnessHash !== o.harnessHash
        : s.since < segments[i - 1]!.since ||
          (s.openedBy.harnessChange === null &&
            s.openedBy.modelChanges.length === 0)) ||
      s.closed !== (!last || superseded !== null) ||
      (superseded !== null && s.lastAt !== null && s.lastAt >= superseded.at)
    )
      return null;
    inSegments += s.checkins;
  }
  if (inSegments > o.checkins) return null;
  if (
    !sorted(modelChanges.map((x) => x.from)) ||
    modelChanges.some((x) => x.from < frozenAt)
  )
    return null;

  const cf = obj(o.confounds);
  if (
    !cf ||
    !sameKeys(cf, [
      "harnessChanges",
      "ruleFiles",
      "ruleFilesOmitted",
      "ruleFilesIncomplete",
    ]) ||
    !isCount(cf.ruleFilesOmitted) ||
    typeof cf.ruleFilesIncomplete !== "boolean"
  )
    return null;
  const harnessChanges = list(cf.harnessChanges, 520, harnessChange);
  const ruleFiles = list(cf.ruleFiles, MAX_RULE_FILE_EVENTS, ruleFileEvent);
  if (
    !harnessChanges ||
    !ruleFiles ||
    !sorted(harnessChanges.map((x) => x.at)) ||
    !sorted(ruleFiles.map((x) => x.seenAt)) ||
    harnessChanges.some((x) => x.at < frozenAt) ||
    ruleFiles.some((x) => x.seenAt <= frozenAt)
  )
    return null;

  return {
    projectKey: o.projectKey,
    experimentId: o.experimentId,
    frozenAt,
    rule: { file: rule.file, text: rule.text },
    checker: {
      id: PATTERN_COUNT_ID,
      version: c.version,
      preset: c.preset as string | null,
    },
    harnessHash: o.harnessHash,
    model: m,
    kiroVersion: o.kiroVersion as string | null,
    thresholds: { minOpportunities: t.minOpportunities, minDrop: t.minDrop },
    baseline,
    checkins: o.checkins,
    lastAt: o.lastAt as string | null,
    superseded,
    ruleEditsVisible: o.ruleEditsVisible,
    segments,
    modelChanges,
    confounds: {
      harnessChanges,
      ruleFiles,
      ruleFilesOmitted: cf.ruleFilesOmitted,
      ruleFilesIncomplete: cf.ruleFilesIncomplete,
    },
    declarationsIgnored: o.declarationsIgnored,
  };
}

/** The listing's `experiments` field, or null unless every entry is valid and each experiment appears once. */
export function parseExperiments(v: unknown): ExperimentObservation[] | null {
  if (!Array.isArray(v) || v.length > MAX_EXPERIMENTS) return null;
  const out: ExperimentObservation[] = [];
  const seen = new Set<string>();
  for (const raw of v as unknown[]) {
    const e = parseExperiment(raw);
    if (!e) return null;
    const id = `${e.projectKey}/${e.experimentId}`;
    if (seen.has(id)) return null;
    seen.add(id);
    out.push(e);
  }
  return out;
}

/** A project's experiments from the adopted listing (empty when it has none). */
export function experimentsOf(
  experiments: readonly ExperimentObservation[],
  projectKey: string | undefined,
): ExperimentObservation[] {
  return projectKey === undefined
    ? []
    : experiments.filter((e) => e.projectKey === projectKey);
}

// --- Wording (design §5) -----------------------------------------------------

const day = (iso: string) => iso.slice(0, 10);
const short = (hash: string) => hash.slice(0, 12);
const rate = (r: number) => r.toFixed(2);
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const ofCounts = (c: Counts, r: number | null) =>
  `${plural(c.violations, "violation", "violations")} of ${plural(c.opportunities, "opportunity", "opportunities")}${r === null ? "" : ` (violation rate ${rate(r)})`}`;
const modelName = (m: Model) =>
  m.source === "unknown"
    ? "auto (concrete model not recorded)"
    : `${m.id}${m.version ? ` ${m.version}` : ""}`;

/** One reason of a segment's verdict in words, with the counts or the date it rests on. */
export function reasonWords(
  e: ExperimentObservation,
  s: Segment,
  r: VerdictReason,
): string {
  const t = e.thresholds;
  switch (r) {
    case "insufficient-opportunities":
      return `${s.post.opportunities} of ${t.minOpportunities} opportunities needed`;
    case "checker-changed":
      return `the checker changed (first seen in the ${day(s.checkerChangedAt ?? "")} check-in)`;
    case "ceiling":
      return e.baseline.opportunities === 0
        ? "the baseline had no opportunities, so no drop can be measured (ceiling)"
        : `the baseline had ${ofCounts(e.baseline, s.verdict.baselineRate)}, below the ${t.minDrop} drop the threshold asks for, so no drop that large is possible (ceiling)`;
    case "incomplete-observation":
      return "the segment's latest check-in could not measure every scope file";
    case "small-effect":
      return `the violation rate dropped by ${rate(s.verdict.drop ?? 0)}, less than the ${t.minDrop} threshold (small effect)`;
  }
}

/** A segment's verdict in words, always with n and the project. */
export function verdictLine(e: ExperimentObservation, s: Segment): string {
  const n = plural(s.post.opportunities, "opportunity", "opportunities");
  switch (s.verdict.value) {
    case "working":
      return `Working on this evidence: ${n}, 1 project.`;
    case "not-working":
      return `Not working on this evidence: ${n}, 1 project. Review the rule; this alone is not a reason to delete it.`;
    case "undetermined": {
      const words = s.verdict.reasons
        .map((r) => reasonWords(e, s, r))
        .join("; ");
      return `Undetermined: ${words}.`;
    }
  }
}

/** "Model: …" for a segment, naming where the model came from. */
export function modelLine(
  e: ExperimentObservation,
  s: Segment,
  declaredFrom: string | null,
): string {
  const m =
    s.model.source === "unknown"
      ? "Model: auto (concrete model not recorded)"
      : `Model: ${modelName(s.model)} (declared ${declaredFrom === null ? "at freeze" : `from ${day(declaredFrom)}`}, not verified)`;
  const kiro =
    e.kiroVersion === null
      ? "Kiro version not recorded"
      : `Kiro ${e.kiroVersion} (declared)`;
  return `${m}. ${kiro}.`;
}

const changeWords = (c: HarnessChange) =>
  `the harness change first seen in the ${day(c.at)} check-in (${short(c.fromHash)} → ${short(c.toHash)})`;

/** A merged change: the owner's mark and its reason, shown with the segment. */
export function mergedLine(c: HarnessChange): string {
  return `Declared unrelated by the owner on ${day(c.unrelated!.declaredAt)}: ${changeWords(c)} stays in this segment. Reason: "${c.unrelated!.reason}"`;
}

export interface SegmentRow {
  /** `<experiment key>#<index>`. */
  key: string;
  head: string;
  opened: string | null;
  merged: string[];
  post: string;
  verdict: string;
  model: string;
}

export interface ExperimentRow {
  /** `<projectKey>/<experimentId>`. */
  key: string;
  rule: string;
  frozen: string;
  evidence: string;
  baseline: string;
  /** The superseded state, or null while observing. */
  superseded: string | null;
  /** Why an edit to the rule file cannot be seen, or null when it can. */
  ruleEdits: string | null;
  segments: SegmentRow[];
  modelChanges: string[];
  confounds: string[];
  /** What the confound list cannot show, or null. */
  confoundsNote: string | null;
  /** Declarations that do not apply, or null. */
  ignored: string | null;
}

function segmentRow(
  e: ExperimentObservation,
  s: Segment,
  declaredFrom: string | null,
): SegmentRow {
  const window =
    s.lastAt === null
      ? `from ${day(s.since)}, no check-ins yet`
      : `${day(s.since)} to ${day(s.lastAt)}, ${plural(s.checkins, "check-in", "check-ins")}`;
  const opened: string[] = [];
  const h = s.openedBy.harnessChange;
  if (h) opened.push(`Opened by ${changeWords(h)}.`);
  for (const m of s.openedBy.modelChanges)
    opened.push(
      `Opened by the declared model change from ${day(m.from)} (${modelName(m.model)}).`,
    );
  return {
    key: `${e.projectKey}/${e.experimentId}#${s.index}`,
    head: `Segment ${s.index} · harness ${short(s.harnessHash)} · ${window} · ${s.closed ? "closed" : "open"}`,
    opened: opened.length === 0 ? null : opened.join(" "),
    merged: s.merged.map(mergedLine),
    post:
      s.index === 1
        ? `Since freeze, in the scope files changed or added: ${ofCounts(s.post, s.verdict.postRate)}.`
        : `In this segment, in the scope files changed or added since it opened: ${ofCounts(s.post, s.verdict.postRate)}.`,
    verdict: `Segment ${s.index}: ${verdictLine(e, s)}`,
    model: modelLine(e, s, declaredFrom),
  };
}

/** The confound candidates in date order: harness hash changes first, then rule-file events, per check-in. */
export function confoundLines(e: ExperimentObservation): string[] {
  const items: [string, number, string][] = [
    ...e.confounds.harnessChanges.map(
      (c) =>
        [
          c.at,
          0,
          `${day(c.at)} check-in: the harness changed (${short(c.fromHash)} → ${short(c.toHash)}); ${c.unrelated ? `declared unrelated, no split. Reason: "${c.unrelated.reason}"` : "a new segment opened."}`,
        ] as [string, number, string],
    ),
    ...e.confounds.ruleFiles.map(
      (r) =>
        [
          r.seenAt,
          1,
          `${day(r.seenAt)} check-in: rule file ${r.path} ${r.change}.`,
        ] as [string, number, string],
    ),
  ];
  items.sort((a, b) => (a[0] !== b[0] ? (a[0] < b[0] ? -1 : 1) : a[1] - b[1]));
  return items.map((x) => x[2]);
}

/** One block row, every line formatted from core's fields. */
export function experimentRow(e: ExperimentObservation): ExperimentRow {
  let declaredFrom: string | null = null;
  const segments = e.segments.map((s) => {
    const opener = s.openedBy.modelChanges.at(-1);
    if (opener) declaredFrom = opener.from;
    return segmentRow(e, s, declaredFrom);
  });
  const cf = e.confounds;
  const notes = [
    ...(cf.ruleFilesOmitted > 0
      ? [
          `${plural(cf.ruleFilesOmitted, "older rule-file event is", "older rule-file events are")} not listed.`,
        ]
      : []),
    ...(cf.ruleFilesIncomplete
      ? [
          "Not every rule-file change can be shown (a check-in without a rules manifest, an incomplete manifest, or a longer history than was read).",
        ]
      : []),
  ];
  return {
    key: `${e.projectKey}/${e.experimentId}`,
    rule: `Rule (${e.rule.file}): "${e.rule.text}"`,
    frozen: `Frozen ${day(e.frozenAt)} · harness ${short(e.harnessHash)} · ${plural(e.checkins, "check-in", "check-ins")} since freeze${e.lastAt ? ` (latest ${day(e.lastAt)})` : ""}`,
    evidence: `Measured (pattern count, checker ${e.checker.preset ?? e.checker.id} v${e.checker.version}).`,
    baseline: `Baseline at freeze: ${ofCounts(e.baseline, e.segments[0]!.verdict.baselineRate)}.`,
    superseded: e.superseded
      ? `Superseded: the rule file ${e.rule.file} was ${e.superseded.change} (first seen in the ${day(e.superseded.at)} check-in). Verdicts stop at the last check-in before it; a new freeze is needed to observe the edited rule.`
      : null,
    ruleEdits: e.ruleEditsVisible
      ? null
      : `The rule file ${e.rule.file} is outside the rule files the check-ins record (steering, root CLAUDE.md / AGENTS.md), and its observations were recorded before they carried per-file harness hashes, so an edit to it cannot be seen: any harness change below may be one.`,
    segments,
    modelChanges: e.modelChanges.map(
      (m) =>
        `Declared model change from ${day(m.from)} (declared on ${day(m.declaredAt)}, not verified): ${modelName(m.model)}. Reason: "${m.reason}"`,
    ),
    confounds: confoundLines(e),
    confoundsNote: notes.length === 0 ? null : notes.join(" "),
    ignored:
      e.declarationsIgnored === 0
        ? null
        : `${plural(e.declarationsIgnored, "declaration does", "declarations do")} not apply (no matching harness change in the window, outside the window, or not a valid record).`,
  };
}

/**
 * "How to read this block" (Issue #139): one plain line per term the block
 * uses, for someone who has never frozen a rule. Wording only; it names no
 * owner command (the page never names them, agent-allowance.test.ts).
 */
export const HARNESS_OBSERVATION_TERMS: readonly {
  term: string;
  meaning: string;
}[] = [
  {
    term: "Harness",
    meaning:
      "the files that steer the AI in this project (steering, CLAUDE.md / AGENTS.md, agents, hooks, settings, AI-DLC memory). Its hash changes whenever one of them changes.",
  },
  {
    term: "Frozen rule",
    meaning:
      "one rule the project owner registered for observation, together with a checker that counts how often code breaks it. The baseline is that count over the code as it was at the freeze.",
  },
  {
    term: "Segment",
    meaning:
      "a stretch of check-ins under one harness (and one declared model). A harness change or a declared model change closes the open segment and opens the next one. Each segment gets its own verdict; verdicts are never added up across segments.",
  },
  {
    term: "Verdict",
    meaning:
      "Working: the violation rate fell below the baseline's by at least the threshold set at the freeze. Not working: it did not fall. Undetermined: too few opportunities, a drop smaller than the threshold, or another named reason.",
  },
  {
    term: "Superseded",
    meaning:
      "the rule's own file was edited or removed, so the observation of that rule ended. Observing the edited rule needs a new freeze.",
  },
  {
    term: "Declared",
    meaning:
      "a statement by the project owner, not a measurement: a model change (the repository cannot show which model wrote the code) or a harness change marked unrelated, which then stays inside its segment.",
  },
  {
    term: "Confound candidates",
    meaning:
      "the harness and rule-file changes seen since the freeze. Any of them, not only the frozen rule, may explain a change in the counts.",
  },
];

/** Shown in a project's Bot check-in history when it has no frozen rule (Issue #139). */
export const NO_FREEZE_LINE =
  "Harness observation (live): no rule is frozen for this project in the Bot results this page has read. Freezing a rule is a step the project owner runs from a terminal on the Crew host (see docs/harness-observation-notes.md in the Wall Doctor repository). The weekly check-ins after it then measure the rule here.";

/**
 * The rows of a project's "Harness observation (live)" block, or null when
 * the adopted listing has no experiment for it (the block is then absent).
 */
export function liveObservationRows(
  experiments: readonly ExperimentObservation[],
  projectKey: string | undefined,
): ExperimentRow[] | null {
  const mine = experimentsOf(experiments, projectKey);
  return mine.length === 0 ? null : mine.map(experimentRow);
}

// --- Cache -------------------------------------------------------------------

export interface ExperimentsStore {
  load(): ExperimentObservation[];
  save(experiments: readonly ExperimentObservation[]): void;
  clear(): void;
}

/** Validate a stored cache value; anything malformed is empty. */
export function parseExperimentsCache(raw: unknown): ExperimentObservation[] {
  if (typeof raw !== "string") return [];
  try {
    const o = obj(JSON.parse(raw));
    if (!o || o.v !== 2) return [];
    return parseExperiments(o.experiments) ?? [];
  } catch {
    return [];
  }
}

const serialize = (experiments: readonly ExperimentObservation[]) =>
  JSON.stringify({ v: 2, experiments });

/** A store over a Web Storage object; every failure degrades to "nothing kept". */
export function storageExperimentsStore(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
): ExperimentsStore {
  const attempt = <T>(fn: (s: NonNullable<typeof storage>) => T, or: T): T => {
    try {
      return storage ? fn(storage) : or;
    } catch {
      return or;
    }
  };
  return {
    load: () =>
      attempt(
        (s) => parseExperimentsCache(s.getItem(EXPERIMENTS_STORE_KEY)),
        [],
      ),
    save: (experiments) =>
      attempt(
        (s) => s.setItem(EXPERIMENTS_STORE_KEY, serialize(experiments)),
        undefined,
      ),
    clear: () => attempt((s) => s.removeItem(EXPERIMENTS_STORE_KEY), undefined),
  };
}

export const memoryExperimentsStore = (): ExperimentsStore => {
  let raw: string | null = null;
  return {
    load: () => parseExperimentsCache(raw),
    save: (experiments) => {
      raw = serialize(experiments);
    },
    clear: () => {
      raw = null;
    },
  };
};
