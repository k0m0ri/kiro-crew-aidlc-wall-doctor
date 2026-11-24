/**
 * Live harness observation of frozen rules (Issue #51, slice S1).
 *
 * Three steps, all on manual-source live checkouts only (an import is a
 * one-shot clone that never changes, so it is never observed):
 *
 * 1. Freeze (`npm run freeze-rule`, owner-run from a terminal; never pinned on
 *    the page or run by the Bot). One rule, one checker with its params, the
 *    harness manifest, a model declaration (or "unknown"), pre-registered
 *    thresholds and a baseline checker run over the tree as it is at freeze:
 *
 *      experiments/<projectKey>/<experimentId>.json   (wall-doctor/experiment-freeze@1)
 *
 * 2. Observe (inside `record-checkin`; no new command, no new approval). For
 *    each freeze of the project, the checker runs again and the scope files
 *    whose raw-byte hash differs from the baseline (or that are new) are
 *    recorded with their counts:
 *
 *      observations/<projectKey>/<experimentId>/<YYYYMMDDTHHMMSSZ>.json
 *                                                (wall-doctor/experiment-observation@1)
 *
 *    The check-in record (checkin@1) is not touched, and nothing here can fail
 *    the check-in: a failure leaves out or degrades the observation.
 *
 * 3. Derive and judge (inside `list-checkins`): one entry per experiment,
 *    split into harness-change segments (S2, below), each with its own
 *    counts and a verdict computed here, never on the page, from the
 *    thresholds the freeze pre-registered. Verdicts are never pooled.
 *
 * Segments and confounds (Issue #51, slice S2) are derived from the records
 * above plus the project's check-in records (their rules manifests) and the
 * owner's declarations; nothing new is written at check-in time:
 *
 * - A harness hash change between consecutive observations (the first one
 *   compared with the freeze) closes segment n at the last observation with
 *   the old hash and opens segment n+1 at the first one with the new hash.
 * - Every rule-file event in the window (added / changed / removed, from
 *   deriveRulesObservation over the freeze's rules-set entries followed by
 *   the check-ins' rules manifests) and every harness hash change is listed
 *   as a confound candidate.
 * - The owner may declare a harness change unrelated (it then does not
 *   split), or declare a model change (it then splits like a harness
 *   change), with `npm run declare-change` from a terminal only:
 *
 *      experiments/<projectKey>/<experimentId>.declarations/<YYYYMMDDTHHMMSSmmmZ>.json
 *                                                (wall-doctor/experiment-declaration@1)
 *
 * - An edit to (or the removal of) the frozen rule's own file ends the
 *   experiment as superseded: observations from that check-in on are not
 *   judged, and no segment opens. Since Issue #138 each observation carries
 *   its harness manifest (`harness`, the per-file hashes behind
 *   `harnessHash`), so this is seen for every file of the harness set, the
 *   memory layer and .kiro/agents|hooks|settings included. Older
 *   observations lack it; for them only a rule file in the rules-manifest
 *   set (steering, root CLAUDE.md / AGENTS.md) is seen, through the check-in
 *   records, and an experiment whose observations all lack it says so
 *   (ruleEditsVisible: false).
 *
 * Safety follows the check-in inbox (core/checkin.ts, wall-doctor-home.ts):
 * the target is only read (through Repo); every directory is a verified 0700
 * real directory created one level at a time; records are created once with
 * `wx`, mode 0600; reads never follow a symlink and are size-capped; parsing
 * is strict. No command is executed and no git history is read.
 */
import {
  closeSync,
  fsyncSync,
  openSync,
  readdirSync,
  rmSync,
  statSync,
  writeSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { isInside } from "./cli.ts";
import {
  captureHarnessManifest,
  parseHarnessManifest,
  SHA256,
} from "./harness-manifest.ts";
import type { HarnessManifest } from "./harness-manifest.ts";
import { detectAidlc } from "./inventory.ts";
import { openRepo } from "./repo.ts";
import type { Repo } from "./repo.ts";
import {
  MAX_SCOPE_FILES,
  PATTERN_COUNT_ID,
  checkerVersion,
  parsePatternCountParams,
  runChecker,
} from "./rule-checkers.ts";
import type {
  CheckerRun,
  CheckerSpec,
  FileCount,
  PatternCountParams,
} from "./rule-checkers.ts";
import {
  MAX_RULES_HISTORY,
  RULES_ALGORITHM,
  RULES_MANIFEST_SCHEMA,
  deriveRulesObservation,
  isRulePath,
} from "./rules-manifest.ts";
import type {
  RulesEvent,
  RulesFileEntry,
  RulesManifest,
  RulesRecord,
} from "./rules-manifest.ts";
import {
  PROJECT_KEY,
  WatchInputError,
  describeProject,
  readRegistry,
} from "./watch.ts";
import type { LocateOptions, ProjectInfo } from "./watch.ts";
import {
  EXPERIMENTS_DIR_NAME,
  OBSERVATIONS_DIR_NAME,
  childPath,
  ensureChildDir,
  ensureHome,
  exists,
  experimentsDir,
  isIsoTimestamp,
  observationsDir,
  readCapped,
  verifyPrivateDir,
  wallDoctorHome,
} from "./wall-doctor-home.ts";

export const FREEZE_SCHEMA = "wall-doctor/experiment-freeze@1";
export const OBSERVATION_SCHEMA = "wall-doctor/experiment-observation@1";

/** Experiment ids: lowercase, one plain segment (also the record's file and directory name). */
export const EXPERIMENT_ID = /^[a-z0-9][a-z0-9._-]{0,63}$/;
export const FREEZE_FILE = /^[a-z0-9][a-z0-9._-]{0,63}\.json$/;
/** Observation file names: the check-in's diagnosis time to the second, UTC. */
export const OBSERVATION_FILE = /^\d{8}T\d{6}Z\.json$/;

/** Longest rule excerpt a freeze carries. */
export const MAX_RULE_TEXT = 500;
/** Longest freeze reason. */
export const MAX_REASON = 500;
/** Larger freeze records are refused (when written) and skipped (when read). */
export const MAX_FREEZE_BYTES = 512 * 1024;
/** Larger observation records are refused and skipped. */
export const MAX_OBSERVATION_BYTES = 256 * 1024;
/** A project holds at most this many frozen experiments. */
export const MAX_EXPERIMENTS_PER_PROJECT = 20;
/** At most this many project directories are read (core/checkin.ts MAX_CHECKIN_PROJECTS). */
export const MAX_EXPERIMENT_PROJECTS = 200;
/** An experiment keeps at most this many observation records (about ten years weekly). */
export const MAX_OBSERVATIONS_PER_EXPERIMENT = MAX_RULES_HISTORY;

/** exp-001's values, pre-registered at freeze unless the owner gives others. */
export const DEFAULT_THRESHOLDS: Thresholds = {
  minOpportunities: 5,
  minDrop: 0.3,
};
/** Most opportunities a threshold may ask for. */
export const MAX_MIN_OPPORTUNITIES = 1_000_000;
/** Float tolerance when comparing the drop with minDrop. */
export const DROP_EPSILON = 1e-9;

export const DECLARATION_SCHEMA = "wall-doctor/experiment-declaration@1";
/** An experiment's declarations directory: `<experimentId>.declarations` (never a freeze file name). */
export const DECLARATIONS_DIR = /^[a-z0-9][a-z0-9._-]{0,63}\.declarations$/;
/** Declaration file names: declaredAt to the millisecond, UTC. */
export const DECLARATION_FILE = /^\d{8}T\d{9}Z\.json$/;
/** Larger declaration records are refused (when written) and skipped (when read). */
export const MAX_DECLARATION_BYTES = 16 * 1024;
/** An experiment holds at most this many declarations. */
export const MAX_DECLARATIONS_PER_EXPERIMENT = 100;
/** The harness-manifest origins that the rules manifest (check-in records) also lists. */
const RULES_SET_ORIGINS = new Set<string>([
  "steering",
  "CLAUDE.md",
  "AGENTS.md",
]);

const EXPERIMENTS_NAME = /^experiments$/;
const OBSERVATIONS_NAME = /^observations$/;
/** A declared model id or version, Kiro version or AI-DLC version. */
const DECLARED = /^[A-Za-z0-9][A-Za-z0-9._:@+/-]{0,99}$/;
// C0 and C1 controls, DEL, and bidi marks / embeddings / overrides / isolates.
const UNSAFE_CHARS =
  /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;

// ------------------------------------------------------------------ types

export interface Thresholds {
  minOpportunities: number;
  minDrop: number;
}

export interface ModelDeclaration {
  /** The declared model id, or "auto" when unknown. */
  id: string;
  version: string | null;
  source: "declared" | "unknown";
}

export interface Baseline {
  /** Always false: the baseline is the tree at freeze, not past code. */
  measuredRetrospectively: false;
  opportunities: number;
  violations: number;
  /** 1 - violations / opportunities, or null without opportunities. */
  complianceRate: number | null;
  complete: boolean;
  /** Scope files not measured (unreadable, too large, time cap, over the cap). */
  omitted: number;
  perFile: FileCount[];
}

export interface FreezeRecord {
  schema: typeof FREEZE_SCHEMA;
  experimentId: string;
  projectKey: string;
  frozenAt: string;
  reason: string;
  rule: { file: string; sha256: string; text: string };
  checker: CheckerSpec;
  harness: HarnessManifest;
  model: ModelDeclaration;
  kiroVersion: string | null;
  aidlcVersion: string | null;
  thresholds: Thresholds;
  baseline: Baseline;
}

export interface ObservationRecord {
  schema: typeof OBSERVATION_SCHEMA;
  experimentId: string;
  projectKey: string;
  /** The check-in's diagnosis.generatedAt. */
  generatedAt: string;
  harnessHash: string;
  /** The checker that ran (this code's version of the frozen id). */
  checker: { id: typeof PATTERN_COUNT_ID; version: number };
  /** Scope files whose sha256 differs from the baseline, plus new files. */
  changed: FileCount[];
  totals: { opportunities: number; violations: number };
  complete: boolean;
  omitted: number;
  /**
   * The harness manifest this observation's `harnessHash` was computed from
   * (Issue #138): every harness file's sha256, or why it has none. Optional:
   * records written before Issue #138, and records that would exceed
   * MAX_OBSERVATION_BYTES with it, do not carry it.
   */
  harness?: HarnessManifest;
}

export type VerdictValue = "working" | "not-working" | "undetermined";
/**
 * S1's `harness-changed` is gone: since S2 a harness change opens a new
 * segment instead, and a segment's hash only changes through a change the
 * owner declared unrelated.
 */
export type VerdictReason =
  | "insufficient-opportunities"
  | "checker-changed"
  | "ceiling"
  | "incomplete-observation"
  | "small-effect";

export interface Verdict {
  value: VerdictValue;
  /** Empty exactly for working / not-working. */
  reasons: VerdictReason[];
  /** violations / opportunities at the baseline, or null without opportunities. */
  baselineRate: number | null;
  /** The same for the post-change totals. */
  postRate: number | null;
  /** baselineRate - postRate, or null when either is null. */
  drop: number | null;
}

export interface Counts {
  opportunities: number;
  violations: number;
}

/** A harness hash change between two consecutive observations (or the freeze and the first one). */
export interface HarnessChangeRef {
  /** generatedAt of the first observation with the new hash. */
  at: string;
  fromHash: string;
  toHash: string;
}

export type DeclarationRecord =
  | {
      schema: typeof DECLARATION_SCHEMA;
      experimentId: string;
      projectKey: string;
      declaredAt: string;
      kind: "unrelated-harness-change";
      reason: string;
      change: HarnessChangeRef;
    }
  | {
      schema: typeof DECLARATION_SCHEMA;
      experimentId: string;
      projectKey: string;
      declaredAt: string;
      kind: "model-change";
      reason: string;
      /** From when the declared model is in force (inclusive). */
      from: string;
      model: ModelDeclaration;
    };

/** A harness change in the window, with the owner's "declared unrelated" mark if any. */
export interface HarnessChange extends HarnessChangeRef {
  unrelated: { reason: string; declaredAt: string } | null;
}

/** A declared model change that applies to the window. */
export interface ModelChange {
  from: string;
  model: ModelDeclaration;
  reason: string;
  declaredAt: string;
}

/** One harness-change segment of an experiment: judged on its own, never pooled. */
export interface Segment {
  /** 1-based, in order. */
  index: number;
  /** frozenAt for segment 1, else when the change that opened it took effect. */
  since: string;
  /** What opened it: nothing for segment 1. */
  openedBy: {
    harnessChange: HarnessChange | null;
    modelChanges: ModelChange[];
  };
  /** The harness hash in force when the segment opened. */
  harnessHash: string;
  /** The model in force: the freeze's, or the latest declared change. */
  model: ModelDeclaration;
  /** Harness changes inside the segment that the owner declared unrelated. */
  merged: HarnessChange[];
  /** A later segment opened, or the experiment was superseded. */
  closed: boolean;
  /** Observations in the segment. */
  checkins: number;
  lastAt: string | null;
  /**
   * The segment's latest observation, counting only the scope files whose
   * hash differs from the state at the segment's start (for segment 1, the
   * baseline): the work attributed to this segment alone.
   */
  post: Counts;
  /** generatedAt of the segment's first observation run by another checker version. */
  checkerChangedAt: string | null;
  verdict: Verdict;
}

/** Harness events in the experiment window, listed next to the verdicts. */
export interface Confounds {
  /** Every harness hash change, declared unrelated or not. */
  harnessChanges: HarnessChange[];
  /** Rule-file events (rules-manifest set), oldest first, newest MAX_RULES_EVENTS kept. */
  ruleFiles: RulesEvent[];
  ruleFilesOmitted: number;
  /** Not every rule-file change can be shown (a check-in without a manifest, an incomplete manifest, a truncated history). */
  ruleFilesIncomplete: boolean;
}

/** One experiment as the listing carries it (never the records themselves). */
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
  /** The harness hash at freeze. */
  harnessHash: string;
  /** The model declared at freeze. */
  model: ModelDeclaration;
  kiroVersion: string | null;
  thresholds: Thresholds;
  baseline: Counts;
  /** Valid observation records read (check-ins since the freeze, also after a supersede). */
  checkins: number;
  /** generatedAt of the latest observation, or null. */
  lastAt: string | null;
  /** The first check-in that showed the rule's own file changed or removed, or null. */
  superseded: { at: string; change: "changed" | "removed" } | null;
  /**
   * False when an edit to the rule file cannot be seen: the rule file is
   * outside the rules-manifest set and every observation predates per-file
   * harness hashes (Issue #138).
   */
  ruleEditsVisible: boolean;
  /** In order; at least one. */
  segments: Segment[];
  /** Declared model changes that apply, by `from`. */
  modelChanges: ModelChange[];
  confounds: Confounds;
  /**
   * Declarations that do not apply: a mark matching no harness change in the
   * window (or a second mark of one), a model change outside the window, or
   * a declaration file that is not a valid record.
   */
  declarationsIgnored: number;
}

// ------------------------------------------------------------- validation

const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);
const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const sameKeys = (o: Record<string, unknown>, keys: readonly string[]) => {
  const k = Object.keys(o);
  return k.length === keys.length && keys.every((x) => Object.hasOwn(o, x));
};
const isText = (v: unknown, max: number): v is string =>
  typeof v === "string" &&
  v.trim() !== "" &&
  v.length <= max &&
  !UNSAFE_CHARS.test(v);
const isDeclared = (v: unknown): v is string =>
  typeof v === "string" && DECLARED.test(v);
const byPath = (a: { path: string }, b: { path: string }) =>
  a.path < b.path ? -1 : a.path > b.path ? 1 : 0;

/** violations / opportunities, or null without opportunities. */
export const violationRate = (o: number, v: number): number | null =>
  o === 0 ? null : v / o;
const complianceOf = (o: number, v: number): number | null =>
  o === 0 ? null : 1 - v / o;

/** Pre-registered thresholds, or a message saying why they are refused. */
export function thresholdsError(t: unknown): string | undefined {
  if (!isObj(t) || !sameKeys(t, ["minOpportunities", "minDrop"]))
    return "thresholds must have exactly minOpportunities and minDrop";
  if (
    !isCount(t.minOpportunities) ||
    t.minOpportunities < 1 ||
    t.minOpportunities > MAX_MIN_OPPORTUNITIES
  )
    return `minOpportunities must be an integer from 1 to ${MAX_MIN_OPPORTUNITIES}`;
  if (
    typeof t.minDrop !== "number" ||
    !Number.isFinite(t.minDrop) ||
    t.minDrop <= 0 ||
    t.minDrop > 1
  )
    return "minDrop must be a number above 0 and at most 1";
  return undefined;
}

/** Per-file counts rebuilt, or null unless sorted, unique and violations ⊆ opportunities. */
function parseFileCounts(v: unknown): FileCount[] | null {
  if (!Array.isArray(v) || v.length > MAX_SCOPE_FILES) return null;
  const out: FileCount[] = [];
  for (const raw of v as unknown[]) {
    if (
      !isObj(raw) ||
      !sameKeys(raw, ["path", "sha256", "opportunities", "violations"]) ||
      !isRulePath(raw.path) ||
      typeof raw.sha256 !== "string" ||
      !SHA256.test(raw.sha256) ||
      !isCount(raw.opportunities) ||
      !isCount(raw.violations) ||
      raw.violations > raw.opportunities
    )
      return null;
    const prev = out.at(-1);
    if (prev && !(prev.path < raw.path)) return null;
    out.push({
      path: raw.path,
      sha256: raw.sha256,
      opportunities: raw.opportunities,
      violations: raw.violations,
    });
  }
  return out;
}

const sum = (fs: readonly FileCount[]) => ({
  opportunities: fs.reduce((n, f) => n + f.opportunities, 0),
  violations: fs.reduce((n, f) => n + f.violations, 0),
});

function parseBaseline(v: unknown): Baseline | null {
  if (
    !isObj(v) ||
    !sameKeys(v, [
      "measuredRetrospectively",
      "opportunities",
      "violations",
      "complianceRate",
      "complete",
      "omitted",
      "perFile",
    ]) ||
    v.measuredRetrospectively !== false ||
    !isCount(v.opportunities) ||
    !isCount(v.violations) ||
    typeof v.complete !== "boolean" ||
    !isCount(v.omitted) ||
    v.complete !== (v.omitted === 0)
  )
    return null;
  const perFile = parseFileCounts(v.perFile);
  if (!perFile) return null;
  const t = sum(perFile);
  if (t.opportunities !== v.opportunities || t.violations !== v.violations)
    return null;
  if (v.complianceRate !== complianceOf(t.opportunities, t.violations))
    return null;
  return {
    measuredRetrospectively: false,
    opportunities: t.opportunities,
    violations: t.violations,
    complianceRate: complianceOf(t.opportunities, t.violations),
    complete: v.complete,
    omitted: v.omitted,
    perFile,
  };
}

export function parseModel(v: unknown): ModelDeclaration | null {
  if (!isObj(v) || !sameKeys(v, ["id", "version", "source"])) return null;
  if (v.source === "unknown")
    return v.id === "auto" && v.version === null
      ? { id: "auto", version: null, source: "unknown" }
      : null;
  if (
    v.source !== "declared" ||
    !isDeclared(v.id) ||
    v.id === "auto" ||
    !(v.version === null || isDeclared(v.version))
  )
    return null;
  return { id: v.id, version: v.version, source: "declared" };
}

const FREEZE_KEYS = [
  "schema",
  "experimentId",
  "projectKey",
  "frozenAt",
  "reason",
  "rule",
  "checker",
  "harness",
  "model",
  "kiroVersion",
  "aidlcVersion",
  "thresholds",
  "baseline",
] as const;

/**
 * A freeze record rebuilt from its fields, or null unless it matches
 * wall-doctor/experiment-freeze@1 exactly: the thirteen keys, strict nested
 * objects, a harness manifest whose hash recomputes, a rule file that is a
 * hashed entry of that manifest with the same sha256, and a baseline whose
 * totals are the sums of its per-file counts.
 */
export function parseFreezeRecord(v: unknown): FreezeRecord | null {
  if (
    !isObj(v) ||
    !sameKeys(v, FREEZE_KEYS) ||
    v.schema !== FREEZE_SCHEMA ||
    typeof v.experimentId !== "string" ||
    !EXPERIMENT_ID.test(v.experimentId) ||
    typeof v.projectKey !== "string" ||
    !PROJECT_KEY.test(v.projectKey) ||
    !isIsoTimestamp(v.frozenAt) ||
    !isText(v.reason, MAX_REASON) ||
    !(v.kiroVersion === null || isDeclared(v.kiroVersion)) ||
    !(v.aidlcVersion === null || isDeclared(v.aidlcVersion)) ||
    thresholdsError(v.thresholds) !== undefined
  )
    return null;
  const rule = v.rule;
  if (
    !isObj(rule) ||
    !sameKeys(rule, ["file", "sha256", "text"]) ||
    !isRulePath(rule.file) ||
    typeof rule.sha256 !== "string" ||
    !SHA256.test(rule.sha256) ||
    !isText(rule.text, MAX_RULE_TEXT)
  )
    return null;
  const c = v.checker;
  if (
    !isObj(c) ||
    !sameKeys(c, ["id", "version", "params"]) ||
    c.id !== PATTERN_COUNT_ID ||
    !isCount(c.version) ||
    c.version < 1
  )
    return null;
  const params = parsePatternCountParams(c.params);
  if (typeof params === "string") return null;
  const harness = parseHarnessManifest(v.harness);
  if (!harness) return null;
  const ruleEntry = harness.files.find((f) => f.path === rule.file);
  if (
    !ruleEntry ||
    !("sha256" in ruleEntry) ||
    ruleEntry.sha256 !== rule.sha256
  )
    return null;
  const model = parseModel(v.model);
  const baseline = parseBaseline(v.baseline);
  if (!model || !baseline) return null;
  const t = v.thresholds as unknown as Thresholds;
  return {
    schema: FREEZE_SCHEMA,
    experimentId: v.experimentId,
    projectKey: v.projectKey,
    frozenAt: v.frozenAt,
    reason: v.reason,
    rule: { file: rule.file, sha256: rule.sha256, text: rule.text },
    checker: { id: PATTERN_COUNT_ID, version: c.version, params },
    harness,
    model,
    kiroVersion: v.kiroVersion as string | null,
    aidlcVersion: v.aidlcVersion as string | null,
    thresholds: { minOpportunities: t.minOpportunities, minDrop: t.minDrop },
    baseline,
  };
}

const OBSERVATION_KEYS = [
  "schema",
  "experimentId",
  "projectKey",
  "generatedAt",
  "harnessHash",
  "checker",
  "changed",
  "totals",
  "complete",
  "omitted",
] as const;

/**
 * An observation record rebuilt from its fields, or null unless it matches
 * wall-doctor/experiment-observation@1 exactly: the ten keys, or eleven where
 * the eleventh is `harness` (Issue #138), a manifest parseHarnessManifest
 * accepts whose hash is the record's `harnessHash`; strict per-file counts,
 * and totals that are their sums.
 */
export function parseObservationRecord(v: unknown): ObservationRecord | null {
  if (!isObj(v)) return null;
  const hasHarness = Object.hasOwn(v, "harness");
  const harness = hasHarness ? parseHarnessManifest(v.harness) : undefined;
  if (harness === null) return null;
  if (
    !sameKeys(
      v,
      hasHarness ? [...OBSERVATION_KEYS, "harness"] : OBSERVATION_KEYS,
    ) ||
    v.schema !== OBSERVATION_SCHEMA ||
    typeof v.experimentId !== "string" ||
    !EXPERIMENT_ID.test(v.experimentId) ||
    typeof v.projectKey !== "string" ||
    !PROJECT_KEY.test(v.projectKey) ||
    !isIsoTimestamp(v.generatedAt) ||
    typeof v.harnessHash !== "string" ||
    !SHA256.test(v.harnessHash) ||
    typeof v.complete !== "boolean" ||
    !isCount(v.omitted) ||
    v.complete !== (v.omitted === 0) ||
    (harness !== undefined && harness.hash !== v.harnessHash)
  )
    return null;
  const c = v.checker;
  const t = v.totals;
  if (
    !isObj(c) ||
    !sameKeys(c, ["id", "version"]) ||
    c.id !== PATTERN_COUNT_ID ||
    !isCount(c.version) ||
    c.version < 1 ||
    !isObj(t) ||
    !sameKeys(t, ["opportunities", "violations"])
  )
    return null;
  const changed = parseFileCounts(v.changed);
  if (!changed) return null;
  const s = sum(changed);
  if (s.opportunities !== t.opportunities || s.violations !== t.violations)
    return null;
  return {
    schema: OBSERVATION_SCHEMA,
    experimentId: v.experimentId,
    projectKey: v.projectKey,
    generatedAt: v.generatedAt,
    harnessHash: v.harnessHash,
    checker: { id: PATTERN_COUNT_ID, version: c.version },
    changed,
    totals: s,
    complete: v.complete,
    omitted: v.omitted,
    ...(harness ? { harness } : {}),
  };
}

/** `2026-11-23T00:00:05.123Z` -> `20261123T000005Z.json` (the check-in file name rule). */
export function observationFileName(generatedAt: string): string {
  if (!isIsoTimestamp(generatedAt))
    throw new Error(`not an ISO timestamp: ${generatedAt}`);
  return `${generatedAt.replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z")}.json`;
}

/** `2026-11-23T00:00:05.123Z` -> `20261123T000005123Z.json`. */
export function declarationFileName(declaredAt: string): string {
  if (!isIsoTimestamp(declaredAt))
    throw new Error(`not an ISO timestamp: ${declaredAt}`);
  return `${declaredAt.replace(/[-:.]/g, "")}.json`;
}

/** `<experimentId>.declarations`. */
export const declarationsDirName = (experimentId: string) =>
  `${experimentId}.declarations`;

const DECLARATION_BASE = [
  "schema",
  "experimentId",
  "projectKey",
  "declaredAt",
  "kind",
  "reason",
] as const;

/**
 * A declaration rebuilt from its fields, or null unless it matches
 * wall-doctor/experiment-declaration@1 exactly: the six common keys plus
 * `change` (kind unrelated-harness-change: two different hashes and the time
 * of the observation that showed the new one) or `from` and `model` (kind
 * model-change: a model declaration as in the freeze record). Unknown keys
 * reject it.
 */
export function parseDeclarationRecord(v: unknown): DeclarationRecord | null {
  if (
    !isObj(v) ||
    v.schema !== DECLARATION_SCHEMA ||
    typeof v.experimentId !== "string" ||
    !EXPERIMENT_ID.test(v.experimentId) ||
    typeof v.projectKey !== "string" ||
    !PROJECT_KEY.test(v.projectKey) ||
    !isIsoTimestamp(v.declaredAt) ||
    !isText(v.reason, MAX_REASON)
  )
    return null;
  const common = {
    schema: DECLARATION_SCHEMA,
    experimentId: v.experimentId,
    projectKey: v.projectKey,
    declaredAt: v.declaredAt,
  } as const;
  if (v.kind === "unrelated-harness-change") {
    const c = v.change;
    if (
      !sameKeys(v, [...DECLARATION_BASE, "change"]) ||
      !isObj(c) ||
      !sameKeys(c, ["at", "fromHash", "toHash"]) ||
      !isIsoTimestamp(c.at) ||
      typeof c.fromHash !== "string" ||
      !SHA256.test(c.fromHash) ||
      typeof c.toHash !== "string" ||
      !SHA256.test(c.toHash) ||
      c.fromHash === c.toHash
    )
      return null;
    return {
      ...common,
      kind: "unrelated-harness-change",
      reason: v.reason,
      change: { at: c.at, fromHash: c.fromHash, toHash: c.toHash },
    };
  }
  if (v.kind === "model-change") {
    if (
      !sameKeys(v, [...DECLARATION_BASE, "from", "model"]) ||
      !isIsoTimestamp(v.from)
    )
      return null;
    const model = parseModel(v.model);
    if (!model) return null;
    return {
      ...common,
      kind: "model-change",
      reason: v.reason,
      from: v.from,
      model,
    };
  }
  return null;
}

// ------------------------------------------------------------------ write

/** Exclusive-create `file` (mode 0600), write and fsync; remove it again on a failed write. */
export function writeOnce(file: string, text: string, what: string): void {
  let fd: number;
  try {
    fd = openSync(file, "wx", 0o600);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "EEXIST")
      throw new Error(
        `${what} already exists; nothing was overwritten: ${file}`,
      );
    throw e;
  }
  try {
    try {
      writeSync(fd, text);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
  } catch (e) {
    rmSync(file, { force: true });
    throw e;
  }
}

export const serialise = (r: unknown) => `${JSON.stringify(r, null, 2)}\n`;

// ----------------------------------------------------------------- freeze

export interface FreezeInput {
  experimentId: string;
  /** Repo-relative path of the file the rule lives in (must be in the harness set). */
  ruleFile: string;
  /** The rule excerpt (at most MAX_RULE_TEXT characters, one line). */
  ruleText: string;
  reason: string;
  params: PatternCountParams;
  /** A declared model, or null for "unknown" (recorded as "auto"). */
  model: { id: string; version: string | null } | null;
  kiroVersion: string | null;
  thresholds: Thresholds;
}

export interface FreezeOptions extends LocateOptions {
  now?: () => Date;
  /** Per-file checker time cap (tests shorten it). */
  timeoutMs?: number;
}

export interface Frozen {
  record: FreezeRecord;
  /** Absolute path of the freeze record. */
  file: string;
}

function baselineOf(run: CheckerRun): Baseline {
  const t = sum(run.files);
  return {
    measuredRetrospectively: false,
    opportunities: t.opportunities,
    violations: t.violations,
    complianceRate: complianceOf(t.opportunities, t.violations),
    complete: run.complete,
    omitted: run.unmeasured.length + run.omitted,
    perFile: run.files,
  };
}

/**
 * Freeze one rule of a registered manual project. Throws WatchInputError for
 * input the owner can fix (exit 2) and Error when the record cannot be
 * written (exit 1). The target is only read; the record is created once.
 */
export function freezeRule(
  targetInput: string,
  input: FreezeInput,
  opts: FreezeOptions = {},
): Frozen {
  const bad = (m: string) => new WatchInputError(m);
  if (!EXPERIMENT_ID.test(input.experimentId))
    throw bad(
      `--id must be 1-64 characters of a-z 0-9 . _ - starting with a letter or digit: ${input.experimentId}`,
    );
  if (!isRulePath(input.ruleFile))
    throw bad(`--rule-file must be a repo-relative path: ${input.ruleFile}`);
  if (!isText(input.ruleText, MAX_RULE_TEXT))
    throw bad(
      `--rule-text must be one non-empty line of at most ${MAX_RULE_TEXT} characters`,
    );
  if (!isText(input.reason, MAX_REASON))
    throw bad(
      `--reason must be one non-empty line of at most ${MAX_REASON} characters`,
    );
  const params = parsePatternCountParams(input.params);
  if (typeof params === "string") throw bad(params);
  const te = thresholdsError(input.thresholds);
  if (te) throw bad(te);
  let model: ModelDeclaration = {
    id: "auto",
    version: null,
    source: "unknown",
  };
  if (input.model && input.model.id !== "auto") {
    if (!isDeclared(input.model.id))
      throw bad(`--model is not a plain model id: ${input.model.id}`);
    if (input.model.version !== null && !isDeclared(input.model.version))
      throw bad(
        `--model-version is not a plain version: ${input.model.version}`,
      );
    model = {
      id: input.model.id,
      version: input.model.version,
      source: "declared",
    };
  } else if (input.model?.version != null) {
    throw bad("--model-version needs a declared --model other than auto");
  }
  if (input.kiroVersion !== null && !isDeclared(input.kiroVersion))
    throw bad(`--kiro-version is not a plain version: ${input.kiroVersion}`);

  const target = resolve(targetInput);
  try {
    if (!statSync(target).isDirectory()) throw new Error("not a directory");
  } catch {
    throw bad(`target repo path is not a readable directory: ${target}`);
  }
  const home = opts.home ?? wallDoctorHome();
  if (isInside(target, home))
    throw bad(
      `the experiments area (${home}) must be outside the target repo (it is never modified)`,
    );
  const info = describeProject(target, opts);
  if (info.source !== "manual")
    throw bad(
      `only a live checkout can be frozen; ${info.projectKey} is an import (a one-shot clone that never changes)`,
    );
  const reg = readRegistry({ home }).registry;
  const entry = reg?.projects.find((p) => p.projectKey === info.projectKey);
  if (!entry || entry.source !== "manual")
    throw bad(
      `${info.path} is not in the watch registry; register it first: npm run watch -- add ${info.path}`,
    );

  const repo = openRepo(info.path);
  const harness = captureHarnessManifest(repo);
  const ruleEntry = harness.files.find((f) => f.path === input.ruleFile);
  if (!ruleEntry)
    throw bad(
      `--rule-file ${input.ruleFile} is not in the harness set (steering, root CLAUDE.md / AGENTS.md, aidlc/spaces/*/memory/**, .kiro/agents|hooks|settings/**), so an edit to it would not be seen`,
    );
  if (!("sha256" in ruleEntry))
    throw bad(
      `--rule-file ${input.ruleFile} cannot be read (${ruleEntry.unreadable})`,
    );
  const now = (opts.now ?? (() => new Date()))();
  const aidlc = detectAidlc(repo);
  const aidlcVersion =
    aidlc.versions.length === 1 && isDeclared(aidlc.version)
      ? aidlc.version
      : null;
  const run = runChecker(
    repo,
    {
      id: PATTERN_COUNT_ID,
      version: checkerVersion(PATTERN_COUNT_ID)!,
      params,
    },
    { timeoutMs: opts.timeoutMs },
  );
  const record: FreezeRecord = {
    schema: FREEZE_SCHEMA,
    experimentId: input.experimentId,
    projectKey: info.projectKey,
    frozenAt: now.toISOString(),
    reason: input.reason,
    rule: {
      file: input.ruleFile,
      sha256: ruleEntry.sha256,
      text: input.ruleText,
    },
    checker: {
      id: PATTERN_COUNT_ID,
      version: checkerVersion(PATTERN_COUNT_ID)!,
      params,
    },
    harness,
    model,
    kiroVersion: input.kiroVersion,
    aidlcVersion,
    thresholds: { ...input.thresholds },
    baseline: baselineOf(run),
  };
  if (!parseFreezeRecord(record))
    throw new Error("the freeze record does not match its schema");
  const text = serialise(record);
  const size = Buffer.byteLength(text, "utf8");
  if (size > MAX_FREEZE_BYTES)
    throw new Error(
      `the freeze record is ${size} bytes, over the ${MAX_FREEZE_BYTES}-byte cap; nothing was written`,
    );

  const homeReal = ensureHome(home);
  const area = ensureChildDir(
    homeReal,
    EXPERIMENTS_DIR_NAME,
    EXPERIMENTS_NAME,
    "experiments area",
  );
  const dir = ensureChildDir(
    area,
    info.projectKey,
    PROJECT_KEY,
    "experiments project directory",
  );
  const held = readdirSync(dir).filter((n) => FREEZE_FILE.test(n)).length;
  if (held >= MAX_EXPERIMENTS_PER_PROJECT)
    throw bad(
      `${info.projectKey} already has ${MAX_EXPERIMENTS_PER_PROJECT} frozen experiments`,
    );
  const file = childPath(dir, `${input.experimentId}.json`, FREEZE_FILE);
  writeOnce(file, text, `experiment ${input.experimentId}`);
  return { record, file };
}

// ---------------------------------------------------------------- observe

export type ObservationOutcome =
  | {
      experimentId: string;
      ok: true;
      file: string;
      observation: ObservationRecord;
    }
  | { experimentId: string; ok: false; error: string };

export interface ObserveResult {
  outcomes: ObservationOutcome[];
  /** Set when the experiments area itself could not be read (nothing was observed). */
  error?: string;
}

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** The verified real path of `<parent>/<name>` when it exists, else undefined (never created). */
export function existingDir(
  parent: string,
  name: string,
  pattern: RegExp,
  label: string,
): string | undefined {
  const p = childPath(parent, name, pattern);
  if (!exists(p)) return undefined;
  const real = verifyPrivateDir(p, label);
  if (real !== p) throw new Error(`${label} is outside ${parent}: ${real}`);
  return real;
}

/** A freeze file, strictly: it must name its own directory's key and its file name's id. */
function readFreeze(
  file: string,
  name: string,
  key: string,
): FreezeRecord | string {
  const r = readCapped(file, MAX_FREEZE_BYTES);
  if (!r.ok) return `the freeze record is ${r.reason}`;
  let rec: FreezeRecord | null = null;
  try {
    rec = parseFreezeRecord(JSON.parse(r.text));
  } catch {
    rec = null;
  }
  if (!rec || rec.projectKey !== key || `${rec.experimentId}.json` !== name)
    return "the freeze record is not a valid wall-doctor/experiment-freeze@1 record for this project";
  return rec;
}

/** The changed scope files of a run against a baseline: a different sha256, or not in the baseline. */
export function changedSince(
  baseline: readonly FileCount[],
  run: CheckerRun,
): FileCount[] {
  const base = new Map(baseline.map((f) => [f.path, f.sha256]));
  return run.files.filter((f) => base.get(f.path) !== f.sha256).sort(byPath);
}

/** One observation of `freeze` over `repo` (pure apart from reading the repo). */
export function observe(
  repo: Repo,
  freeze: FreezeRecord,
  harnessHashNow: string,
  generatedAt: string,
  opts: { timeoutMs?: number } = {},
): ObservationRecord {
  const version = checkerVersion(freeze.checker.id);
  if (version === undefined)
    throw new Error(`checker ${freeze.checker.id} is not available`);
  const run = runChecker(
    repo,
    { id: freeze.checker.id, version, params: freeze.checker.params },
    opts,
  );
  const changed = changedSince(freeze.baseline.perFile, run);
  return {
    schema: OBSERVATION_SCHEMA,
    experimentId: freeze.experimentId,
    projectKey: freeze.projectKey,
    generatedAt,
    harnessHash: harnessHashNow,
    checker: { id: PATTERN_COUNT_ID, version },
    changed,
    totals: sum(changed),
    complete: run.complete,
    omitted: run.unmeasured.length + run.omitted,
  };
}

/**
 * Observe every frozen experiment of a project at a check-in (called by
 * recordCheckin after the check-in record is written). Imports are never
 * observed. Nothing is created unless the project has an experiments
 * directory. Never throws: every failure becomes an outcome or `error`.
 */
export function observeExperiments(
  info: ProjectInfo,
  generatedAt: string,
  opts: { home?: string; timeoutMs?: number } = {},
): ObserveResult {
  if (info.source !== "manual") return { outcomes: [] };
  const home = opts.home ?? wallDoctorHome();
  let dir: string | undefined;
  let names: string[];
  try {
    if (!exists(home) || !exists(experimentsDir(home))) return { outcomes: [] };
    const homeReal = verifyPrivateDir(home, "Wall Doctor home");
    const area = existingDir(
      homeReal,
      EXPERIMENTS_DIR_NAME,
      EXPERIMENTS_NAME,
      "experiments area",
    );
    dir = area
      ? existingDir(
          area,
          info.projectKey,
          PROJECT_KEY,
          "experiments project directory",
        )
      : undefined;
    if (!dir) return { outcomes: [] };
    names = readdirSync(dir)
      .filter((n) => FREEZE_FILE.test(n))
      .sort()
      .slice(0, MAX_EXPERIMENTS_PER_PROJECT);
  } catch (e) {
    return { outcomes: [], error: msg(e) };
  }
  if (names.length === 0) return { outcomes: [] };
  const projectDir = dir;
  const repo = openRepo(info.path);
  let harness: HarnessManifest | string;
  try {
    harness = captureHarnessManifest(repo);
  } catch (e) {
    harness = `the harness manifest could not be captured: ${msg(e)}`;
  }
  const outcomes: ObservationOutcome[] = [];
  for (const name of names) {
    const experimentId = name.slice(0, -".json".length);
    try {
      if (typeof harness === "string") throw new Error(harness);
      const freeze = readFreeze(join(projectDir, name), name, info.projectKey);
      if (typeof freeze === "string") throw new Error(freeze);
      const bare = observe(repo, freeze, harness.hash, generatedAt, opts);
      // The per-file harness hashes go inside the same record (Issue #138).
      // Over the record cap with them, the record is written without them,
      // exactly as before Issue #138 (the derivation then falls back for
      // this observation), the way an oversized check-in drops its manifest.
      let o: ObservationRecord = { ...bare, harness };
      let text = serialise(o);
      if (Buffer.byteLength(text, "utf8") > MAX_OBSERVATION_BYTES) {
        o = bare;
        text = serialise(o);
      }
      if (!parseObservationRecord(o))
        throw new Error("the observation does not match its schema");
      const size = Buffer.byteLength(text, "utf8");
      if (size > MAX_OBSERVATION_BYTES)
        throw new Error(
          `the observation is ${size} bytes, over the ${MAX_OBSERVATION_BYTES}-byte cap`,
        );
      const homeReal = ensureHome(home);
      const obs = ensureChildDir(
        homeReal,
        OBSERVATIONS_DIR_NAME,
        OBSERVATIONS_NAME,
        "observations area",
      );
      const pdir = ensureChildDir(
        obs,
        info.projectKey,
        PROJECT_KEY,
        "observations project directory",
      );
      const edir = ensureChildDir(
        pdir,
        experimentId,
        EXPERIMENT_ID,
        "observations experiment directory",
      );
      const held = readdirSync(edir).filter((n) =>
        OBSERVATION_FILE.test(n),
      ).length;
      if (held >= MAX_OBSERVATIONS_PER_EXPERIMENT)
        throw new Error(
          `the experiment already holds ${MAX_OBSERVATIONS_PER_EXPERIMENT} observations; nothing more is written`,
        );
      const file = childPath(
        edir,
        observationFileName(generatedAt),
        OBSERVATION_FILE,
      );
      writeOnce(file, text, `an observation of ${experimentId} at this second`);
      outcomes.push({ experimentId, ok: true, file, observation: o });
    } catch (e) {
      outcomes.push({ experimentId, ok: false, error: msg(e) });
    }
  }
  return { outcomes };
}

// ------------------------------------------------------------------ judge

/** What the verdict is computed from (one segment). */
export interface JudgeInput {
  thresholds: Thresholds;
  baseline: Counts;
  post: Counts;
  checkerChanged: boolean;
  /** False when the segment's latest observation is incomplete. */
  latestComplete: boolean;
}

/**
 * The verdict of one segment, from the pre-registered thresholds only:
 * - undetermined, with every reason that holds: post opportunities below
 *   minOpportunities (insufficient-opportunities); another checker version
 *   in any observation of the segment (checker-changed); a baseline
 *   violation rate below minDrop, or no baseline opportunities (ceiling: no
 *   drop that large is possible); an incomplete latest observation
 *   (incomplete-observation);
 * - otherwise working when the drop (baseline rate - post rate) is at least
 *   minDrop, not-working when it is at most 0, else undetermined
 *   (small-effect).
 * The model declaration never enters: an unknown model is a caveat shown
 * with every verdict, not a blocker. A harness change never enters either:
 * it opens a new segment (deriveExperiment).
 */
export function judge(i: JudgeInput): Verdict {
  const baselineRate = violationRate(
    i.baseline.opportunities,
    i.baseline.violations,
  );
  const postRate = violationRate(i.post.opportunities, i.post.violations);
  const drop =
    baselineRate === null || postRate === null ? null : baselineRate - postRate;
  const rates = { baselineRate, postRate, drop };
  const reasons: VerdictReason[] = [];
  if (i.post.opportunities < i.thresholds.minOpportunities)
    reasons.push("insufficient-opportunities");
  if (i.checkerChanged) reasons.push("checker-changed");
  if (
    baselineRate === null ||
    baselineRate < i.thresholds.minDrop - DROP_EPSILON
  )
    reasons.push("ceiling");
  if (!i.latestComplete) reasons.push("incomplete-observation");
  if (reasons.length > 0) return { value: "undetermined", reasons, ...rates };
  // Both rates exist here: post has opportunities (>= minOpportunities >= 1)
  // and the baseline has some (no ceiling).
  const d = drop!;
  if (d >= i.thresholds.minDrop - DROP_EPSILON)
    return { value: "working", reasons: [], ...rates };
  if (d <= 0) return { value: "not-working", reasons: [], ...rates };
  return { value: "undetermined", reasons: ["small-effect"], ...rates };
}

// --------------------------------------------------------------- segments

/** The project's check-in records the derivation reads (their rules manifests), in file-name order. */
export interface CheckinChain {
  records: readonly RulesRecord[];
  /** The history was longer than what was read. */
  truncated: boolean;
}

export interface DeriveContext {
  checkins?: CheckinChain;
  /** The experiment's valid declarations, in file-name order. */
  declarations?: readonly DeclarationRecord[];
  /** Declaration files that were not valid records (counted as ignored). */
  invalidDeclarations?: number;
}

/** The freeze's rules-set entries as a rules manifest: the anchor of the rule-file chain. */
function rulesViewOf(h: HarnessManifest): RulesManifest {
  return {
    schema: RULES_MANIFEST_SCHEMA,
    algorithm: RULES_ALGORITHM,
    // An incomplete harness manifest may have left rule files out.
    complete: h.complete,
    omitted: h.omitted,
    files: h.files.filter((f) =>
      RULES_SET_ORIGINS.has(f.origin),
    ) as RulesFileEntry[],
  };
}

const onlyPath = (r: RulesRecord, path: string): RulesRecord =>
  r.rules
    ? {
        ...r,
        rules: {
          ...r.rules,
          files: r.rules.files.filter((f) => f.path === path),
        },
      }
    : r;

/**
 * The first check-in that showed `path` changed or removed, by
 * deriveRulesObservation over the chain narrowed to that one path. Its
 * event cap keeps the newest events, so when it drops some the chain is cut
 * at the earliest kept one and derived again (the first edit is never later).
 */
function firstEditOf(
  chain: readonly RulesRecord[],
  path: string,
  truncated: boolean,
): { at: string; change: "changed" | "removed" } | null {
  let c = chain.map((r) => onlyPath(r, path));
  for (;;) {
    const o = deriveRulesObservation(c, { truncated });
    if (!o) return null;
    if (o.eventsOmitted === 0) {
      // The path is in the anchor, so its first event is never "added".
      const e = o.events.find((x) => x.change !== "added");
      return e
        ? { at: e.seenAt, change: e.change as "changed" | "removed" }
        : null;
    }
    const cut = o.events[0]!.seenAt;
    c = c.filter((r) => r.diagnosis.generatedAt <= cut);
  }
}

/**
 * The first observation whose per-file harness hashes (Issue #138) show the
 * frozen rule's own file changed or removed, oldest first. The rules-manifest
 * comparison's rules apply: changed is a hash that differs from the freeze's;
 * removed is the path missing from a complete manifest; an unreadable entry
 * has no hash and is never either. Observations without per-file hashes
 * (older records) are skipped: they can show neither.
 */
function firstPerFileEditOf(
  freeze: FreezeRecord,
  observations: readonly ObservationRecord[],
): { at: string; change: "changed" | "removed" } | null {
  for (const o of observations) {
    // After the freeze only, as for the check-in chain.
    if (!o.harness || o.generatedAt <= freeze.frozenAt) continue;
    const e = o.harness.files.find((f) => f.path === freeze.rule.file);
    if (!e) {
      if (o.harness.complete) return { at: o.generatedAt, change: "removed" };
      continue;
    }
    if ("sha256" in e && e.sha256 !== freeze.rule.sha256)
      return { at: o.generatedAt, change: "changed" };
  }
  return null;
}

const sameChange = (a: HarnessChangeRef, b: HarnessChangeRef) =>
  a.at === b.at && a.fromHash === b.fromHash && a.toHash === b.toHash;

/**
 * One experiment's listing entry from its freeze, its observations (oldest
 * first), the project's check-in records and the owner's declarations.
 *
 * - Superseded: the first check-in after the freeze that showed the rule's
 *   own file changed or removed, the earlier of two sources: the
 *   observations' per-file harness hashes where present (any harness file,
 *   Issue #138), and the check-in records' rules manifests (rules-manifest
 *   set only). Observations from then on are left out of every segment; no
 *   segment opens for it.
 * - Harness changes: each observation compared with the previous one (the
 *   first with the freeze). A change the owner declared unrelated (the same
 *   `at`, `fromHash` and `toHash`) stays in its segment as `merged`; any
 *   other one opens a segment at its observation.
 * - Model changes: a declared change opens a segment at the first
 *   observation at or after its `from` (or an empty one after the last
 *   observation), like a harness change. One with `from` before the freeze
 *   or at or after the supersede is ignored.
 * - Per segment: post counts the segment's latest observation's changed
 *   files whose hash differs from the state at the segment's start (the
 *   baseline overlaid with the previous observation's changed files), and
 *   judge() runs on those counts against the freeze baseline with the
 *   pre-registered thresholds. Segment 1 without any change is exactly S1.
 * - Confounds: every harness change, plus the rule-file events of the
 *   window from deriveRulesObservation (the freeze's rules-set entries, then
 *   each manifest-bearing check-in after the freeze, up to the supersede).
 */
export function deriveExperiment(
  freeze: FreezeRecord,
  observations: readonly ObservationRecord[],
  ctx: DeriveContext = {},
): ExperimentObservation {
  const baseline = {
    opportunities: freeze.baseline.opportunities,
    violations: freeze.baseline.violations,
  };
  const ruleEntry = freeze.harness.files.find(
    (f) => f.path === freeze.rule.file,
  );
  const inRulesSet =
    ruleEntry !== undefined && RULES_SET_ORIGINS.has(ruleEntry.origin);
  // Edits are visible through the check-ins' rules manifests (rules-manifest
  // set), or through the observations' per-file harness hashes (Issue #138):
  // false only when every observation is an older record without them.
  const ruleEditsVisible =
    inRulesSet ||
    observations.length === 0 ||
    observations.some((o) => o.harness !== undefined);
  const truncated = ctx.checkins?.truncated === true;
  const after = (ctx.checkins?.records ?? []).filter(
    (r) => r.diagnosis.generatedAt > freeze.frozenAt,
  );
  const anchor: RulesRecord = {
    projectKey: freeze.projectKey,
    diagnosis: { generatedAt: freeze.frozenAt },
    rules: rulesViewOf(freeze.harness),
  };
  const chain = [anchor, ...after];

  // The earlier of the two sources; a tie keeps the check-in chain's.
  const byChain = inRulesSet
    ? firstEditOf(chain, freeze.rule.file, truncated)
    : null;
  const byFile = firstPerFileEditOf(freeze, observations);
  const superseded =
    byFile !== null && (byChain === null || byFile.at < byChain.at)
      ? byFile
      : byChain;
  const inWindow = (at: string) => superseded === null || at < superseded.at;
  const obs = observations.filter((o) => inWindow(o.generatedAt));

  let ignored = ctx.invalidDeclarations ?? 0;
  const decls = ctx.declarations ?? [];
  const marks = decls.filter((d) => d.kind === "unrelated-harness-change");
  const usedMarks = new Set<DeclarationRecord>();

  // Harness changes, each with its mark (the earliest declared one).
  const changeAt = new Map<number, HarnessChange>();
  let prevHash = freeze.harness.hash;
  obs.forEach((o, i) => {
    if (o.harnessHash === prevHash) return;
    const ref = {
      at: o.generatedAt,
      fromHash: prevHash,
      toHash: o.harnessHash,
    };
    const mark = marks.find(
      (m) => !usedMarks.has(m) && sameChange(m.change, ref),
    );
    if (mark) usedMarks.add(mark);
    changeAt.set(i, {
      ...ref,
      unrelated: mark
        ? { reason: mark.reason, declaredAt: mark.declaredAt }
        : null,
    });
    prevHash = o.harnessHash;
  });
  ignored += marks.length - usedMarks.size;

  // Declared model changes that apply, by from (then declaredAt).
  const modelChanges: ModelChange[] = [];
  for (const d of decls) {
    if (d.kind !== "model-change") continue;
    if (d.from < freeze.frozenAt || !inWindow(d.from)) {
      ignored++;
      continue;
    }
    modelChanges.push({
      from: d.from,
      model: { ...d.model },
      reason: d.reason,
      declaredAt: d.declaredAt,
    });
  }
  modelChanges.sort((a, b) =>
    a.from !== b.from
      ? a.from < b.from
        ? -1
        : 1
      : a.declaredAt < b.declaredAt
        ? -1
        : a.declaredAt > b.declaredAt
          ? 1
          : 0,
  );

  // Segment boundaries: the observation index each segment after the first starts at.
  const bounds = new Map<
    number,
    { harnessChange: HarnessChange | null; modelChanges: ModelChange[] }
  >();
  const bound = (i: number) => {
    let b = bounds.get(i);
    if (!b) {
      b = { harnessChange: null, modelChanges: [] };
      bounds.set(i, b);
    }
    return b;
  };
  for (const [i, c] of changeAt) if (!c.unrelated) bound(i).harnessChange = c;
  for (const m of modelChanges) {
    const i = obs.findIndex((o) => o.generatedAt >= m.from);
    bound(i === -1 ? obs.length : i).modelChanges.push(m);
  }
  const starts = [0, ...[...bounds.keys()].sort((a, b) => a - b)];

  const segments: Segment[] = [];
  let model: ModelDeclaration = { ...freeze.model };
  starts.forEach((start, k) => {
    const end = k + 1 < starts.length ? starts[k + 1]! : obs.length;
    const b = k === 0 ? undefined : bounds.get(start)!;
    const lastModel = b?.modelChanges.at(-1);
    if (lastModel) model = { ...lastModel.model };
    const times = [
      ...(b?.harnessChange ? [b.harnessChange.at] : []),
      ...(b?.modelChanges.map((m) => m.from) ?? []),
    ].sort();
    const harnessHash =
      k === 0
        ? freeze.harness.hash
        : (b?.harnessChange?.toHash ??
          obs[start - 1]?.harnessHash ??
          freeze.harness.hash);
    const slice = obs.slice(start, end);
    const state = new Map(
      freeze.baseline.perFile.map((f) => [f.path, f.sha256]),
    );
    for (const f of obs[start - 1]?.changed ?? []) state.set(f.path, f.sha256);
    const latest = slice.at(-1);
    const post = latest
      ? sum(latest.changed.filter((f) => state.get(f.path) !== f.sha256))
      : { opportunities: 0, violations: 0 };
    const checkerChangedAt =
      slice.find(
        (o) =>
          o.checker.id !== freeze.checker.id ||
          o.checker.version !== freeze.checker.version,
      )?.generatedAt ?? null;
    const merged: HarnessChange[] = [];
    for (let i = start; i < end; i++) {
      const c = changeAt.get(i);
      if (c?.unrelated) merged.push(c);
    }
    segments.push({
      index: k + 1,
      since: k === 0 ? freeze.frozenAt : times[0]!,
      openedBy: {
        harnessChange: b?.harnessChange ?? null,
        modelChanges: b?.modelChanges ?? [],
      },
      harnessHash,
      model: { ...model },
      merged,
      closed: k + 1 < starts.length || superseded !== null,
      checkins: slice.length,
      lastAt: latest?.generatedAt ?? null,
      post,
      checkerChangedAt,
      verdict: judge({
        thresholds: freeze.thresholds,
        baseline,
        post,
        checkerChanged: checkerChangedAt !== null,
        latestComplete: latest ? latest.complete : true,
      }),
    });
  });

  // Confounds: the rule-file events of the window (the supersede included).
  const windowChain = chain.filter(
    (r) => superseded === null || r.diagnosis.generatedAt <= superseded.at,
  );
  const ro = deriveRulesObservation(windowChain, { truncated });
  const manifested = new Set(
    windowChain.filter((r) => r.rules).map((r) => r.diagnosis.generatedAt),
  );
  const unmanifested = obs.some((o) => !manifested.has(o.generatedAt));
  const latest = observations.at(-1);
  return {
    projectKey: freeze.projectKey,
    experimentId: freeze.experimentId,
    frozenAt: freeze.frozenAt,
    rule: { file: freeze.rule.file, text: freeze.rule.text },
    checker: {
      id: freeze.checker.id,
      version: freeze.checker.version,
      preset: freeze.checker.params.preset,
    },
    harnessHash: freeze.harness.hash,
    model: { ...freeze.model },
    kiroVersion: freeze.kiroVersion,
    thresholds: { ...freeze.thresholds },
    baseline,
    checkins: observations.length,
    lastAt: latest?.generatedAt ?? null,
    superseded,
    ruleEditsVisible,
    segments,
    modelChanges,
    confounds: {
      harnessChanges: [...changeAt.values()],
      ruleFiles: ro?.events ?? [],
      ruleFilesOmitted: ro?.eventsOmitted ?? 0,
      ruleFilesIncomplete: (ro?.incomplete ?? false) || unmanifested,
    },
    declarationsIgnored: ignored,
  };
}

// ------------------------------------------------------------------- read

/** An experiment's valid observations, oldest first (the newest MAX_OBSERVATIONS_PER_EXPERIMENT files). */
function readObservations(
  obsArea: string | undefined,
  freeze: FreezeRecord,
): ObservationRecord[] {
  if (!obsArea) return [];
  const pdir = existingDir(
    obsArea,
    freeze.projectKey,
    PROJECT_KEY,
    "observations project directory",
  );
  const edir = pdir
    ? existingDir(
        pdir,
        freeze.experimentId,
        EXPERIMENT_ID,
        "observations experiment directory",
      )
    : undefined;
  if (!edir) return [];
  const names = readdirSync(edir)
    .filter((n) => OBSERVATION_FILE.test(n))
    .sort()
    .slice(-MAX_OBSERVATIONS_PER_EXPERIMENT);
  const out: ObservationRecord[] = [];
  for (const name of names) {
    let r;
    try {
      r = readCapped(join(edir, name), MAX_OBSERVATION_BYTES);
    } catch {
      continue;
    }
    if (!r.ok) continue;
    let o: ObservationRecord | null = null;
    try {
      o = parseObservationRecord(JSON.parse(r.text));
    } catch {
      o = null;
    }
    if (
      !o ||
      o.projectKey !== freeze.projectKey ||
      o.experimentId !== freeze.experimentId ||
      observationFileName(o.generatedAt) !== name ||
      o.generatedAt < freeze.frozenAt
    )
      continue;
    out.push(o);
  }
  return out;
}

/**
 * An experiment's declarations, in file-name order (at most
 * MAX_DECLARATIONS_PER_EXPERIMENT files), plus how many files named like one
 * were not valid records for it (a symlink, oversized, not strictly valid,
 * another experiment or project, or a name that is not its declaredAt).
 * Nothing is created; an unsafe directory throws.
 */
function readDeclarations(
  projectDir: string,
  freeze: FreezeRecord,
): { declarations: DeclarationRecord[]; invalid: number } {
  const ddir = existingDir(
    projectDir,
    declarationsDirName(freeze.experimentId),
    DECLARATIONS_DIR,
    "declarations directory",
  );
  if (!ddir) return { declarations: [], invalid: 0 };
  const names = readdirSync(ddir)
    .filter((n) => DECLARATION_FILE.test(n))
    .sort()
    .slice(0, MAX_DECLARATIONS_PER_EXPERIMENT);
  const declarations: DeclarationRecord[] = [];
  let invalid = 0;
  for (const name of names) {
    let d: DeclarationRecord | null = null;
    try {
      const r = readCapped(join(ddir, name), MAX_DECLARATION_BYTES);
      d = r.ok ? parseDeclarationRecord(JSON.parse(r.text)) : null;
    } catch {
      d = null;
    }
    if (
      !d ||
      d.projectKey !== freeze.projectKey ||
      d.experimentId !== freeze.experimentId ||
      declarationFileName(d.declaredAt) !== name
    ) {
      invalid++;
      continue;
    }
    declarations.push(d);
  }
  return { declarations, invalid };
}

/** The verified experiments area and observations area, or undefined when the experiments area does not exist. */
function areasIfAny(
  home: string,
): { homeReal: string; area: string; obsArea: string | undefined } | undefined {
  if (!exists(home) || !exists(experimentsDir(home))) return undefined;
  const homeReal = verifyPrivateDir(home, "Wall Doctor home");
  const area = existingDir(
    homeReal,
    EXPERIMENTS_DIR_NAME,
    EXPERIMENTS_NAME,
    "experiments area",
  );
  if (!area) return undefined;
  const obsArea = exists(observationsDir(homeReal))
    ? existingDir(
        homeReal,
        OBSERVATIONS_DIR_NAME,
        OBSERVATIONS_NAME,
        "observations area",
      )
    : undefined;
  return { homeReal, area, obsArea };
}

/**
 * One frozen experiment of a project, read strictly (read-only: nothing is
 * created), for the probe-task commands (core/probe.ts, Issue #51 S3a):
 * undefined when the experiments area, the project directory or the freeze
 * file does not exist; a message when the freeze file is not a valid record
 * for it. An unsafe directory throws.
 */
export function loadFreeze(
  home: string,
  projectKey: string,
  experimentId: string,
): { projectDir: string; freeze: FreezeRecord } | string | undefined {
  if (!PROJECT_KEY.test(projectKey) || !EXPERIMENT_ID.test(experimentId))
    return undefined;
  const areas = areasIfAny(home);
  if (!areas) return undefined;
  const dir = existingDir(
    areas.area,
    projectKey,
    PROJECT_KEY,
    "experiments project directory",
  );
  if (!dir) return undefined;
  const name = `${experimentId}.json`;
  const file = childPath(dir, name, FREEZE_FILE);
  if (!exists(file)) return undefined;
  const freeze = readFreeze(file, name, projectKey);
  return typeof freeze === "string" ? freeze : { projectDir: dir, freeze };
}

/**
 * Every experiment in the home, by projectKey then experimentId (read-only:
 * nothing is created). Only real directories named like a project key
 * directly in the experiments area are read, and in them at most
 * MAX_EXPERIMENTS_PER_PROJECT files named like a freeze record. A freeze,
 * observation or declaration file that is a symlink, oversized or not
 * strictly valid is left out. An unsafe directory (a symlink, another owner,
 * group- or world-writable) throws, as for the check-in inbox.
 *
 * `checkins` gives each project's check-in records (listCheckins passes the
 * ones it read for the rules observation); without them no rule-file event
 * and no supersede can be seen.
 */
export function listExperiments(
  opts: { home?: string; checkins?: ReadonlyMap<string, CheckinChain> } = {},
): ExperimentObservation[] {
  const areas = areasIfAny(opts.home ?? wallDoctorHome());
  if (!areas) return [];
  const { area, obsArea } = areas;
  const out: ExperimentObservation[] = [];
  const dirs = readdirSync(area, { withFileTypes: true })
    .filter((d) => d.isDirectory() && PROJECT_KEY.test(d.name))
    .map((d) => d.name)
    .sort()
    .slice(0, MAX_EXPERIMENT_PROJECTS);
  for (const key of dirs) {
    const dir = existingDir(
      area,
      key,
      PROJECT_KEY,
      "experiments project directory",
    );
    if (!dir) continue;
    const names = readdirSync(dir)
      .filter((n) => FREEZE_FILE.test(n))
      .sort()
      .slice(0, MAX_EXPERIMENTS_PER_PROJECT);
    for (const name of names) {
      let freeze: FreezeRecord | string;
      try {
        freeze = readFreeze(join(dir, name), name, key);
      } catch {
        continue;
      }
      if (typeof freeze === "string") continue;
      const { declarations, invalid } = readDeclarations(dir, freeze);
      out.push(
        deriveExperiment(freeze, readObservations(obsArea, freeze), {
          checkins: opts.checkins?.get(key),
          declarations,
          invalidDeclarations: invalid,
        }),
      );
    }
  }
  return out;
}

// ---------------------------------------------------------------- declare

export type DeclareInput =
  | {
      kind: "unrelated-harness-change";
      experimentId: string;
      /** The change's observation time (ISO), or its day (YYYY-MM-DD) when only one change falls on it. */
      at: string;
      reason: string;
    }
  | {
      kind: "model-change";
      experimentId: string;
      /** A declared model, or null for "unknown" (recorded as "auto"). */
      model: { id: string; version: string | null } | null;
      /** From when it is in force (ISO); null for now. */
      from: string | null;
      reason: string;
    };

export interface Declared {
  record: DeclarationRecord;
  /** Absolute path of the declaration record. */
  file: string;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Every harness hash change across an experiment's observations (the first compared with the freeze). */
export function harnessChangesOf(
  freeze: FreezeRecord,
  observations: readonly ObservationRecord[],
): HarnessChangeRef[] {
  const out: HarnessChangeRef[] = [];
  let prev = freeze.harness.hash;
  for (const o of observations) {
    if (o.harnessHash === prev) continue;
    out.push({ at: o.generatedAt, fromHash: prev, toHash: o.harnessHash });
    prev = o.harnessHash;
  }
  return out;
}

/**
 * Record one owner declaration for a frozen experiment (`npm run
 * declare-change`, owner-run from a terminal; never pinned on the page or
 * run by the Bot). Throws WatchInputError for input the owner can fix (exit
 * 2) and Error when the record cannot be written (exit 1). The target is
 * only located (its project key), never changed; the record is created once
 * (`wx`, 0600) in a 0700 directory next to the freeze record.
 *
 * - unrelated-harness-change: `at` must name exactly one harness change of
 *   the experiment's observations that has no mark yet.
 * - model-change: `from` (default now) must be at or after the freeze and
 *   not in the future.
 */
export function declareChange(
  targetInput: string,
  input: DeclareInput,
  opts: LocateOptions & { now?: () => Date } = {},
): Declared {
  const bad = (m: string) => new WatchInputError(m);
  if (!EXPERIMENT_ID.test(input.experimentId))
    throw bad(`--id is not an experiment id: ${input.experimentId}`);
  if (!isText(input.reason, MAX_REASON))
    throw bad(
      `--reason must be one non-empty line of at most ${MAX_REASON} characters`,
    );
  const target = resolve(targetInput);
  try {
    if (!statSync(target).isDirectory()) throw new Error("not a directory");
  } catch {
    throw bad(`target repo path is not a readable directory: ${target}`);
  }
  const home = opts.home ?? wallDoctorHome();
  if (isInside(target, home))
    throw bad(
      `the experiments area (${home}) must be outside the target repo (it is never modified)`,
    );
  const info = describeProject(target, opts);
  const missing = () =>
    bad(
      `${info.projectKey} has no frozen experiment ${input.experimentId}; freeze one first with npm run freeze-rule`,
    );
  const areas = areasIfAny(home);
  if (!areas) throw missing();
  const dir = existingDir(
    areas.area,
    info.projectKey,
    PROJECT_KEY,
    "experiments project directory",
  );
  if (!dir) throw missing();
  const name = `${input.experimentId}.json`;
  const freezeFile = childPath(dir, name, FREEZE_FILE);
  if (!exists(freezeFile)) throw missing();
  const freeze = readFreeze(freezeFile, name, info.projectKey);
  if (typeof freeze === "string") throw bad(freeze);
  const now = (opts.now ?? (() => new Date()))();
  const declaredAt = now.toISOString();
  const { declarations } = readDeclarations(dir, freeze);
  if (declarations.length >= MAX_DECLARATIONS_PER_EXPERIMENT)
    throw bad(
      `${input.experimentId} already has ${MAX_DECLARATIONS_PER_EXPERIMENT} declarations`,
    );
  const common = {
    schema: DECLARATION_SCHEMA,
    experimentId: freeze.experimentId,
    projectKey: freeze.projectKey,
    declaredAt,
  } as const;

  let record: DeclarationRecord;
  if (input.kind === "unrelated-harness-change") {
    const changes = harnessChangesOf(
      freeze,
      readObservations(areas.obsArea, freeze),
    );
    const list = () =>
      changes.length === 0
        ? "the experiment's observations show no harness change"
        : `harness changes: ${changes.map((c) => c.at).join(", ")}`;
    let hits: HarnessChangeRef[];
    if (isIsoTimestamp(input.at))
      hits = changes.filter((c) => c.at === input.at);
    else if (DAY.test(input.at))
      hits = changes.filter((c) => c.at.slice(0, 10) === input.at);
    else
      throw bad(
        `--at must be a check-in time (such as 2026-12-07T00:00:05.123Z) or a day (YYYY-MM-DD): ${input.at}`,
      );
    if (hits.length === 0)
      throw bad(
        `no harness change of ${input.experimentId} at ${input.at}; ${list()}`,
      );
    if (hits.length > 1)
      throw bad(
        `more than one harness change of ${input.experimentId} on ${input.at}; give the full time (${hits.map((c) => c.at).join(", ")})`,
      );
    const change = hits[0]!;
    if (
      declarations.some(
        (d) =>
          d.kind === "unrelated-harness-change" && sameChange(d.change, change),
      )
    )
      throw bad(
        `the harness change at ${change.at} is already declared unrelated`,
      );
    record = {
      ...common,
      kind: "unrelated-harness-change",
      reason: input.reason,
      change: { ...change },
    };
  } else {
    const from = input.from ?? declaredAt;
    if (!isIsoTimestamp(from))
      throw bad(
        `--from must be a time such as 2026-12-01T00:00:00.000Z: ${from}`,
      );
    if (from < freeze.frozenAt)
      throw bad(
        `--from ${from} is before the freeze (${freeze.frozenAt}); a model change before it is not part of the experiment`,
      );
    if (from > declaredAt) throw bad(`--from ${from} is in the future`);
    let model: ModelDeclaration = {
      id: "auto",
      version: null,
      source: "unknown",
    };
    if (input.model && input.model.id !== "auto") {
      if (!isDeclared(input.model.id))
        throw bad(`--model is not a plain model id: ${input.model.id}`);
      if (input.model.version !== null && !isDeclared(input.model.version))
        throw bad(
          `--model-version is not a plain version: ${input.model.version}`,
        );
      model = {
        id: input.model.id,
        version: input.model.version,
        source: "declared",
      };
    } else if (input.model?.version != null) {
      throw bad("--model-version needs a declared --model other than auto");
    }
    record = {
      ...common,
      kind: "model-change",
      reason: input.reason,
      from,
      model,
    };
  }
  if (!parseDeclarationRecord(record))
    throw new Error("the declaration does not match its schema");
  const text = serialise(record);
  const size = Buffer.byteLength(text, "utf8");
  if (size > MAX_DECLARATION_BYTES)
    throw new Error(
      `the declaration is ${size} bytes, over the ${MAX_DECLARATION_BYTES}-byte cap; nothing was written`,
    );
  const ddir = ensureChildDir(
    dir,
    declarationsDirName(freeze.experimentId),
    DECLARATIONS_DIR,
    "declarations directory",
  );
  const file = childPath(
    ddir,
    declarationFileName(declaredAt),
    DECLARATION_FILE,
  );
  writeOnce(
    file,
    text,
    `a declaration of ${freeze.experimentId} at this millisecond`,
  );
  return { record, file };
}
