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
 * 3. Derive and judge (inside `list-checkins`): one entry per experiment with
 *    the latest observation's totals (cumulative since the freeze, because
 *    each observation compares with the baseline), and a verdict computed
 *    here, never on the page, from the thresholds the freeze pre-registered.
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
import { MAX_RULES_HISTORY, isRulePath } from "./rules-manifest.ts";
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
}

export type VerdictValue = "working" | "not-working" | "undetermined";
export type VerdictReason =
  | "insufficient-opportunities"
  | "harness-changed"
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
  model: ModelDeclaration;
  kiroVersion: string | null;
  thresholds: Thresholds;
  baseline: { opportunities: number; violations: number };
  /** The latest observation's totals (0 / 0 before the first one). */
  post: { opportunities: number; violations: number };
  /** Valid observation records read (check-ins since the freeze). */
  checkins: number;
  /** generatedAt of the latest observation, or null. */
  lastAt: string | null;
  /** generatedAt of the first observation whose harness hash differs from the freeze's. */
  harnessChangedAt: string | null;
  /** generatedAt of the first observation run by another checker version. */
  checkerChangedAt: string | null;
  verdict: Verdict;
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

function parseModel(v: unknown): ModelDeclaration | null {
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
 * wall-doctor/experiment-observation@1 exactly: the ten keys, strict
 * per-file counts, and totals that are their sums.
 */
export function parseObservationRecord(v: unknown): ObservationRecord | null {
  if (
    !isObj(v) ||
    !sameKeys(v, OBSERVATION_KEYS) ||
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
    v.complete !== (v.omitted === 0)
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
  };
}

/** `2026-11-23T00:00:05.123Z` -> `20261123T000005Z.json` (the check-in file name rule). */
export function observationFileName(generatedAt: string): string {
  if (!isIsoTimestamp(generatedAt))
    throw new Error(`not an ISO timestamp: ${generatedAt}`);
  return `${generatedAt.replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z")}.json`;
}

// ------------------------------------------------------------------ write

/** Exclusive-create `file` (mode 0600), write and fsync; remove it again on a failed write. */
function writeOnce(file: string, text: string, what: string): void {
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

const serialise = (r: unknown) => `${JSON.stringify(r, null, 2)}\n`;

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
function existingDir(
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
      const o = observe(repo, freeze, harness.hash, generatedAt, opts);
      if (!parseObservationRecord(o))
        throw new Error("the observation does not match its schema");
      const text = serialise(o);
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

/** What the verdict is computed from. */
export interface JudgeInput {
  thresholds: Thresholds;
  baseline: { opportunities: number; violations: number };
  post: { opportunities: number; violations: number };
  harnessChanged: boolean;
  checkerChanged: boolean;
  /** False when the latest observation is incomplete. */
  latestComplete: boolean;
}

/**
 * The verdict, from the pre-registered thresholds only:
 * - undetermined, with every reason that holds: post opportunities below
 *   minOpportunities (insufficient-opportunities); a harness hash different
 *   from the freeze's in any observation (harness-changed); another checker
 *   version in any observation (checker-changed); a baseline violation rate
 *   below minDrop, or no baseline opportunities (ceiling: no drop that large
 *   is possible); an incomplete latest observation (incomplete-observation);
 * - otherwise working when the drop (baseline rate - post rate) is at least
 *   minDrop, not-working when it is at most 0, else undetermined
 *   (small-effect).
 * The model declaration never enters: an unknown model is a caveat shown
 * with every verdict, not a blocker.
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
  if (i.harnessChanged) reasons.push("harness-changed");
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

/** One experiment's listing entry from its freeze and its observations (oldest first). */
export function deriveExperiment(
  freeze: FreezeRecord,
  observations: readonly ObservationRecord[],
): ExperimentObservation {
  const latest = observations.at(-1);
  const post = latest
    ? { ...latest.totals }
    : { opportunities: 0, violations: 0 };
  const harnessChangedAt =
    observations.find((o) => o.harnessHash !== freeze.harness.hash)
      ?.generatedAt ?? null;
  const checkerChangedAt =
    observations.find(
      (o) =>
        o.checker.id !== freeze.checker.id ||
        o.checker.version !== freeze.checker.version,
    )?.generatedAt ?? null;
  const baseline = {
    opportunities: freeze.baseline.opportunities,
    violations: freeze.baseline.violations,
  };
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
    post,
    checkins: observations.length,
    lastAt: latest?.generatedAt ?? null,
    harnessChangedAt,
    checkerChangedAt,
    verdict: judge({
      thresholds: freeze.thresholds,
      baseline,
      post,
      harnessChanged: harnessChangedAt !== null,
      checkerChanged: checkerChangedAt !== null,
      latestComplete: latest ? latest.complete : true,
    }),
  };
}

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
 * Every experiment in the home, by projectKey then experimentId (read-only:
 * nothing is created). Only real directories named like a project key
 * directly in the experiments area are read, and in them at most
 * MAX_EXPERIMENTS_PER_PROJECT files named like a freeze record. A freeze or
 * observation file that is a symlink, oversized or not strictly valid is left
 * out. An unsafe directory (a symlink, another owner, group- or
 * world-writable) throws, as for the check-in inbox.
 */
export function listExperiments(
  opts: { home?: string } = {},
): ExperimentObservation[] {
  const home = opts.home ?? wallDoctorHome();
  if (!exists(home) || !exists(experimentsDir(home))) return [];
  const homeReal = verifyPrivateDir(home, "Wall Doctor home");
  const area = existingDir(
    homeReal,
    EXPERIMENTS_DIR_NAME,
    EXPERIMENTS_NAME,
    "experiments area",
  );
  if (!area) return [];
  const obsArea = exists(observationsDir(homeReal))
    ? existingDir(
        homeReal,
        OBSERVATIONS_DIR_NAME,
        OBSERVATIONS_NAME,
        "observations area",
      )
    : undefined;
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
      out.push(deriveExperiment(freeze, readObservations(obsArea, freeze)));
    }
  }
  return out;
}
