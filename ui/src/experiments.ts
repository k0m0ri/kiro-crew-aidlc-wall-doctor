// Live harness observation on the page (Issue #51, slice S1).
//
// The owner freezes a rule of a watched live checkout from a terminal, with
// core's freeze CLI (the page never pins, emits or approves it). Each
// weekly Bot check-in then also writes an observation of it, and the
// check-in listing (`list-checkins`) carries one entry per experiment with
// its verdict, judged in core from the thresholds pre-registered at freeze.
//
// This module holds:
// - the strict validator for the listing's `experiments` field;
// - the cache, `kiro-crew-aidlc-wall-doctor.experiments.v1`, replaced
//   wholesale on each adopted listing (core saw every experiment);
// - the wording of the "Harness observation (live)" block. It formats only:
//   every count, rate and verdict comes from core.
// Data intake only, like checkins.ts: nothing here becomes a command.
// No React here (tested in node).
import { PROJECT_KEY } from "./imports-area.ts";
import { isRulePath } from "./rules-manifest.ts";

/** Must match core/experiment.ts and core/rule-checkers.ts. */
export const PATTERN_COUNT_ID = "pattern-count";
export const MAX_RULE_TEXT = 500;
export const EXPERIMENT_ID = /^[a-z0-9][a-z0-9._-]{0,63}$/;
/** core: MAX_EXPERIMENT_PROJECTS × MAX_EXPERIMENTS_PER_PROJECT. */
export const MAX_EXPERIMENTS = 200 * 20;

/** localStorage key of the adopted experiments (a cache; the host records are the source of truth). */
export const EXPERIMENTS_STORE_KEY =
  "kiro-crew-aidlc-wall-doctor.experiments.v1";

export type VerdictValue = "working" | "not-working" | "undetermined";
export type VerdictReason =
  | "insufficient-opportunities"
  | "harness-changed"
  | "checker-changed"
  | "ceiling"
  | "incomplete-observation"
  | "small-effect";

/** The design's order; core lists reasons in it. */
export const REASON_ORDER: readonly VerdictReason[] = [
  "insufficient-opportunities",
  "harness-changed",
  "checker-changed",
  "ceiling",
  "incomplete-observation",
  "small-effect",
];

export interface Counts {
  opportunities: number;
  violations: number;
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
  model: { id: string; version: string | null; source: "declared" | "unknown" };
  kiroVersion: string | null;
  thresholds: { minOpportunities: number; minDrop: number };
  baseline: Counts;
  post: Counts;
  checkins: number;
  lastAt: string | null;
  harnessChangedAt: string | null;
  checkerChangedAt: string | null;
  verdict: {
    value: VerdictValue;
    reasons: VerdictReason[];
    baselineRate: number | null;
    postRate: number | null;
    drop: number | null;
  };
}

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const SHA256 = /^[0-9a-f]{64}$/;
const DECLARED = /^[A-Za-z0-9][A-Za-z0-9._:@+/-]{0,99}$/;
const PRESET = /^[a-z0-9][a-z0-9-]{0,63}$/;
// C0 / C1 controls, DEL and bidi marks, embeddings, overrides and isolates.
const UNSAFE_CHARS =
  /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;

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
  "post",
  "checkins",
  "lastAt",
  "harnessChangedAt",
  "checkerChangedAt",
  "verdict",
] as const;

/**
 * One experiment, rebuilt from its fields, or null unless it matches exactly:
 * the sixteen keys with strict nested key sets, counts with violations never
 * above opportunities, dates in order, and a verdict whose reasons fit its
 * value (none for working / not-working; small-effect only alone; the change
 * reasons only with the date core named).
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
    typeof o.harnessHash !== "string" ||
    !SHA256.test(o.harnessHash) ||
    !(o.kiroVersion === null || isDeclared(o.kiroVersion)) ||
    !isCount(o.checkins) ||
    !(o.lastAt === null || isIso(o.lastAt)) ||
    (o.checkins === 0) !== (o.lastAt === null) ||
    (o.lastAt !== null && o.lastAt < o.frozenAt)
  )
    return null;
  const frozenAt = o.frozenAt;
  const lastAt = o.lastAt as string | null;
  const within = (x: unknown): x is string | null =>
    x === null || (isIso(x) && lastAt !== null && x >= frozenAt && x <= lastAt);
  if (!within(o.harnessChangedAt) || !within(o.checkerChangedAt)) return null;

  const rule = obj(o.rule);
  if (
    !rule ||
    !sameKeys(rule, ["file", "text"]) ||
    !isRulePath(rule.file) ||
    typeof rule.text !== "string" ||
    rule.text.trim() === "" ||
    rule.text.length > MAX_RULE_TEXT ||
    UNSAFE_CHARS.test(rule.text)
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
  const m = obj(o.model);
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
  const t = obj(o.thresholds);
  if (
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
  const post = counts(o.post);
  if (!baseline || !post) return null;

  const vd = obj(o.verdict);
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
    (reasons.includes("small-effect") && reasons.length !== 1) ||
    reasons.includes("harness-changed") !== (o.harnessChangedAt !== null) ||
    reasons.includes("checker-changed") !== (o.checkerChangedAt !== null)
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
    model: {
      id: m.id as string,
      version: m.version as string | null,
      source: m.source as "declared" | "unknown",
    },
    kiroVersion: o.kiroVersion as string | null,
    thresholds: { minOpportunities: t.minOpportunities, minDrop: t.minDrop },
    baseline,
    post,
    checkins: o.checkins,
    lastAt,
    harnessChangedAt: o.harnessChangedAt as string | null,
    checkerChangedAt: o.checkerChangedAt as string | null,
    verdict: {
      value,
      reasons,
      baselineRate: vd.baselineRate as number | null,
      postRate: vd.postRate as number | null,
      drop: vd.drop as number | null,
    },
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
const rate = (r: number) => r.toFixed(2);
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const ofCounts = (c: Counts, r: number | null) =>
  `${plural(c.violations, "violation", "violations")} of ${plural(c.opportunities, "opportunity", "opportunities")}${r === null ? "" : ` (violation rate ${rate(r)})`}`;

/** One reason in words, with the counts or the date it rests on. */
export function reasonWords(
  e: ExperimentObservation,
  r: VerdictReason,
): string {
  const t = e.thresholds;
  switch (r) {
    case "insufficient-opportunities":
      return `${e.post.opportunities} of ${t.minOpportunities} opportunities needed`;
    case "harness-changed":
      return `the harness changed (first seen in the ${day(e.harnessChangedAt ?? "")} check-in)`;
    case "checker-changed":
      return `the checker changed (first seen in the ${day(e.checkerChangedAt ?? "")} check-in)`;
    case "ceiling":
      return e.baseline.opportunities === 0
        ? "the baseline had no opportunities, so no drop can be measured (ceiling)"
        : `the baseline had ${ofCounts(e.baseline, e.verdict.baselineRate)}, below the ${t.minDrop} drop the threshold asks for, so no drop that large is possible (ceiling)`;
    case "incomplete-observation":
      return "the latest check-in could not measure every scope file";
    case "small-effect":
      return `the violation rate dropped by ${rate(e.verdict.drop ?? 0)}, less than the ${t.minDrop} threshold (small effect)`;
  }
}

/** The verdict line: the value in words, always with n and the project. */
export function verdictLine(e: ExperimentObservation): string {
  const n = plural(e.post.opportunities, "opportunity", "opportunities");
  switch (e.verdict.value) {
    case "working":
      return `Working on this evidence: ${n}, 1 project.`;
    case "not-working":
      return `Not working on this evidence: ${n}, 1 project. Review the rule; this alone is not a reason to delete it.`;
    case "undetermined": {
      const words = e.verdict.reasons.map((r) => reasonWords(e, r)).join("; ");
      return `Undetermined: ${words}.`;
    }
  }
}

/** "Model: …", naming whether it was declared; "auto (concrete model not recorded)" when unknown. */
export function modelLine(e: ExperimentObservation): string {
  const m =
    e.model.source === "unknown"
      ? "Model: auto (concrete model not recorded)"
      : `Model: ${e.model.id}${e.model.version ? ` ${e.model.version}` : ""} (declared at freeze, not verified)`;
  const kiro =
    e.kiroVersion === null
      ? "Kiro version not recorded"
      : `Kiro ${e.kiroVersion} (declared)`;
  return `${m}. ${kiro}.`;
}

export interface ExperimentRow {
  /** `<projectKey>/<experimentId>`. */
  key: string;
  rule: string;
  frozen: string;
  evidence: string;
  baseline: string;
  post: string;
  verdict: string;
  model: string;
}

/** One block row, every line formatted from core's fields. */
export function experimentRow(e: ExperimentObservation): ExperimentRow {
  return {
    key: `${e.projectKey}/${e.experimentId}`,
    rule: `Rule (${e.rule.file}): "${e.rule.text}"`,
    frozen: `Frozen ${day(e.frozenAt)} · harness ${e.harnessHash.slice(0, 12)} · ${plural(e.checkins, "check-in", "check-ins")} since freeze${e.lastAt ? ` (latest ${day(e.lastAt)})` : ""}`,
    evidence: `Measured (pattern count, checker ${e.checker.preset ?? e.checker.id} v${e.checker.version}).`,
    baseline: `Baseline at freeze: ${ofCounts(e.baseline, e.verdict.baselineRate)}.`,
    post: `Since freeze, in the scope files changed or added: ${ofCounts(e.post, e.verdict.postRate)}.`,
    verdict: verdictLine(e),
    model: modelLine(e),
  };
}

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
    if (!o || o.v !== 1) return [];
    return parseExperiments(o.experiments) ?? [];
  } catch {
    return [];
  }
}

const serialize = (experiments: readonly ExperimentObservation[]) =>
  JSON.stringify({ v: 1, experiments });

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
