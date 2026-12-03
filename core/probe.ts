/**
 * Probe tasks of a frozen rule (Issue #51, slice S3a: records, scoring, the
 * terminal path).
 *
 * A probe task is a small task the owner chose to exercise a frozen rule.
 * It is run in a scratch copy of the live checkout, never in the checkout
 * itself, and scored by the freeze's own checker as net-new counts per file
 * (post - pre). It is evidence of a different kind from the weekly
 * measurement: it never enters an experiment's verdict, its segments, its
 * confounds or its thresholds (deriveExperiment does not read anything
 * here), and the listing carries it in its own top-level `probes` array.
 *
 * Records (define-probe is owner-run from a terminal only; prepare, score
 * and abandon also run as pinned commands from the dashboard panel, S3b,
 * under the probe-runner agent, never the diagnostician or the Bot):
 *
 *   experiments/<projectKey>/<experimentId>.probes/<probeId>.json
 *                                   wall-doctor/probe-task@1  (npm run define-probe)
 *   probes/<projectKey>/<experimentId>/<runId>.prepared.json
 *                                   wall-doctor/probe-run@1   (npm run probe -- prepare)
 *   probes/<projectKey>/<experimentId>/<runId>.json
 *                                   wall-doctor/probe@1       (npm run probe -- score)
 *   probes/<projectKey>/<experimentId>/<runId>.abandoned.json
 *                                   wall-doctor/probe-abandoned@1 (npm run probe -- abandon)
 *   copies/<patient>-<YYYYMMDD-HHMMSS>-<4 hex>/   the scratch copy, kept after scoring
 *
 * Between prepare and score the task is done in the copy. A terminal run
 * (S3a): the owner does it by hand in any Kiro session whose workspace is
 * the copy (delivery "workspace"). A panel run (S3b, prepare --nonce, the
 * record carries runner "panel"): the panel starts a probe-worker session
 * whose prompt lists the copy and its harness files (delivery
 * "listed-in-prompt") and the owner approves each write it asks for.
 *
 * Safety follows core/experiment.ts and core/wall-doctor-home.ts: the
 * target is only read (located through describeProject, its harness through
 * Repo with the #122 confinement, the copy made with copyRepo's semantics:
 * no .git, no node_modules, no links); every directory is a verified 0700
 * real directory created one level at a time; records are created once with
 * `wx`, mode 0600; reads never follow a symlink and are size-capped; parsing
 * is strict. Nothing is installed, built or executed in the copy, no git is
 * run, and a link in the copy is never read.
 */
import { createHash } from "node:crypto";
import {
  chmodSync,
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  readSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
  writeSync,
} from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";
import { isInside } from "./cli.ts";
import {
  EXPERIMENT_ID,
  existingDir,
  loadFreeze,
  parseModel,
  serialise,
  writeOnce,
} from "./experiment.ts";
import type {
  ExperimentObservation,
  FreezeRecord,
  ModelDeclaration,
} from "./experiment.ts";
import {
  captureHarnessManifest,
  parseHarnessManifest,
  SHA256,
} from "./harness-manifest.ts";
import type { HarnessManifest } from "./harness-manifest.ts";
import { openRepo } from "./repo.ts";
import type { Repo } from "./repo.ts";
import {
  MAX_SCOPE_FILES,
  PATTERN_COUNT_ID,
  checkerVersion,
  runChecker,
} from "./rule-checkers.ts";
import type { FileCount, PatternCountParams } from "./rule-checkers.ts";
import { isRulePath } from "./rules-manifest.ts";
import { copyRepo } from "./treat.ts";
import {
  PROJECT_KEY,
  WatchInputError,
  describeProject,
  readRegistry,
} from "./watch.ts";
import type { LocateOptions, ProjectInfo } from "./watch.ts";
import {
  childPath,
  ensureChildDir,
  ensureHome,
  exists,
  isIsoTimestamp,
  oneLine,
  readCapped,
  verifyPrivateDir,
  wallDoctorHome,
} from "./wall-doctor-home.ts";

export const PROBE_TASK_SCHEMA = "wall-doctor/probe-task@1";
export const PROBE_RUN_SCHEMA = "wall-doctor/probe-run@1";
export const PROBE_SCHEMA = "wall-doctor/probe@1";
export const PROBE_ABANDONED_SCHEMA = "wall-doctor/probe-abandoned@1";
/** The schema of the two result lines (WALL_DOCTOR_PROBE_PREPARED, WALL_DOCTOR_PROBE). */
export const PROBE_RESULT_SCHEMA = "wall-doctor/probe-result@1";
export const PROBE_PREPARED_MARKER = "WALL_DOCTOR_PROBE_PREPARED";
export const PROBE_MARKER = "WALL_DOCTOR_PROBE";

/** Probe ids: the experiment-id pattern (also the definition's file name). */
export const PROBE_ID = EXPERIMENT_ID;
/** An experiment's probe definitions directory: `<experimentId>.probes`. */
export const PROBES_DIR = /^[a-z0-9][a-z0-9._-]{0,63}\.probes$/;
export const PROBE_FILE = /^[a-z0-9][a-z0-9._-]{0,63}\.json$/;
/** Run ids: the prepare time to the millisecond, UTC. */
export const RUN_ID = /^\d{8}T\d{9}Z$/;
const RUN_FILE = /^(\d{8}T\d{9}Z)(\.prepared|\.abandoned)?\.json$/;
/** The probe-task area and the copies area, directly under the home. */
export const PROBES_AREA_NAME = "probes";
export const COPIES_AREA_NAME = "copies";
const PROBES_AREA = /^probes$/;
const COPIES_AREA = /^copies$/;
/** A copy directory name: the live-form rule, `<patient>-<YYYYMMDD-HHMMSS>-<4 hex>`. */
export const COPY_NAME =
  /^[A-Za-z0-9_][A-Za-z0-9._-]{0,99}-\d{8}-\d{6}-[0-9a-f]{4}$/;

export const MIN_TASK_TEXT = 20;
export const MAX_TASK_TEXT = 2000;
export const MAX_REASON = 500;
export const DEFAULT_MIN_NEW_OPPORTUNITIES = 1;
export const MAX_MIN_NEW_OPPORTUNITIES = 1000;
export const DEFAULT_MAX_CHANGED_FILES = 10;
export const MIN_MAX_CHANGED_FILES = 1;
export const MAX_MAX_CHANGED_FILES = 20;
export const DEFAULT_TIMEOUT_MINUTES = 30;
export const MIN_TIMEOUT_MINUTES = 5;
export const MAX_TIMEOUT_MINUTES = 60;
/** Panel resumes allowed (S3b); the terminal path records 0. */
export const MAX_RESUMES = 3;

export const MAX_PROBE_TASK_BYTES = 16 * 1024;
export const MAX_PROBE_RUN_BYTES = 2 * 1024 * 1024;
export const MAX_PROBE_BYTES = 64 * 1024;
export const MAX_ABANDONED_BYTES = 4 * 1024;
/** A copy holds at most this many files (prepare refuses a larger one). */
export const MAX_COPY_FILES = 10_000;
/** An in-root harness link is materialised only up to this size. */
export const MAX_MATERIALISED_BYTES = 8 * 1024 * 1024;
/** Per-file entries a probe@1 record carries at most (the rest is omitted). */
export const MAX_PROBE_FILES = 200;

export const MAX_PROBE_PROJECTS = 200;
export const MAX_PROBE_EXPERIMENTS_PER_PROJECT = 20;
export const MAX_PROBES_PER_EXPERIMENT = 5;
export const MAX_SCORED_RUNS_PER_PROBE = 20;
export const MAX_RUNS_LISTED_PER_GROUP = 10;
/** Run files read per experiment (5 probes, each with 20 scored and abandoned runs, with room). */
export const MAX_RUN_FILES_PER_EXPERIMENT = 600;
/** A prepared run older than this can only be abandoned. */
export const PREPARED_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

// C0 and C1 controls but LF, DEL, and bidi marks / embeddings / overrides / isolates.
const UNSAFE_TASK_CHARS =
  /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
// The same without the LF exception (one-line fields).
const UNSAFE_CHARS =
  /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
const SKIP_DIRS = new Set([".git", "node_modules"]);
const CHUNK = 64 * 1024;

// ------------------------------------------------------------------ types

export interface Counts {
  opportunities: number;
  violations: number;
}

export interface ProbeTaskRecord {
  schema: typeof PROBE_TASK_SCHEMA;
  probeId: string;
  experimentId: string;
  projectKey: string;
  definedAt: string;
  reason: string;
  task: { text: string; sha256: string };
  binding: {
    /** The freeze's rule.sha256. */
    ruleSha256: string;
    /** The freeze's checker: id, version and the sha256 of its params (canonical JSON). */
    checker: {
      id: typeof PATTERN_COUNT_ID;
      version: number;
      paramsSha256: string;
    };
  };
  expect: { minNewOpportunities: number };
  limits: { maxChangedFiles: number; timeoutMinutes: number };
}

export interface ProbeRunRecord {
  schema: typeof PROBE_RUN_SCHEMA;
  runId: string;
  probeId: string;
  experimentId: string;
  projectKey: string;
  preparedAt: string;
  copyDir: string;
  task: { sha256: string };
  /** The copy's harness manifest at prepare. */
  harness: HarnessManifest;
  checker: { id: typeof PATTERN_COUNT_ID; version: number };
  /** The checker over the copy before the task. */
  pre: { perFile: FileCount[]; complete: boolean; omitted: number };
  /** Every copied file with the sha256 of its bytes, sorted by path. */
  files: { count: number; entries: { path: string; sha256: string }[] };
  /**
   * Who started the run (S3b): "panel" when prepare ran with --nonce (a
   * pinned command from the dashboard panel). Absent for a terminal run, so
   * every S3a record stays valid. Score binds to it: a terminal run is
   * scored with --session manual only, a panel run with ended / stopped /
   * throttled only.
   */
  runner?: "panel";
}

export type SessionState = "manual" | "ended" | "stopped" | "throttled";
export type Runner = "terminal" | "panel";
export type Delivery = "workspace" | "listed-in-prompt";
/** How a panel task session ended (score --session on a panel run). */
export type PanelSessionState = Exclude<SessionState, "manual">;

/**
 * How the harness reaches the agent, fixed in core per runner (never passed
 * by the page). A terminal run is done in a Kiro session opened on the copy
 * (the workspace loads its steering). A panel session cannot be given a
 * working directory (S3b-0 spike, Crew 0.14.1), so the panel lists the
 * copy's harness files in the task prompt instead.
 */
export const DELIVERY: Record<Runner, Delivery> = {
  terminal: "workspace",
  panel: "listed-in-prompt",
};
/** The most worker write requests outside the copy a panel run records. */
export const MAX_OUTSIDE_SCOPE = 1000;
/** The agent definition whose pinned model a panel run records (the task session's agent). */
export const PANEL_WORKER_AGENT_FILE = "agents/probe-worker.json";

export interface ProbeFileCounts {
  path: string;
  /** sha256 of the file after the task, or null when it was deleted. */
  sha256: string | null;
  pre: Counts | null;
  post: Counts | null;
}

export interface ProbeRecord {
  schema: typeof PROBE_SCHEMA;
  evidence: "probe";
  runId: string;
  probeId: string;
  experimentId: string;
  projectKey: string;
  preparedAt: string;
  scoredAt: string;
  copyDir: string;
  task: { sha256: string };
  /** The frozen rule: its file and the freeze's sha256. */
  rule: { file: string; sha256: string };
  /** The rule file's sha256 in the copy at score, or null when it has none. */
  ruleAtScore: { sha256: string | null };
  harness: { hash: string };
  harnessAtScore: { hash: string };
  /** The checker that scored the run (this code's version of the frozen id). */
  checker: { id: typeof PATTERN_COUNT_ID; version: number };
  runner: Runner;
  delivery: Delivery;
  session: {
    state: SessionState;
    resumes: number;
    source: "declared-by-owner" | "reported-by-panel";
  };
  model: ModelDeclaration;
  changes: {
    added: number;
    changed: number;
    deleted: number;
    linksAdded: number;
    /** Writes outside the copy the runner saw (the terminal path sees none: 0). */
    outsideScope: number;
  };
  /** The scope files whose bytes differ between pre and post, sorted by path. */
  files: ProbeFileCounts[];
  complete: boolean;
  omitted: number;
}

export interface ProbeAbandonedRecord {
  schema: typeof PROBE_ABANDONED_SCHEMA;
  runId: string;
  probeId: string;
  experimentId: string;
  projectKey: string;
  abandonedAt: string;
}

export type InvalidReason =
  | "harness-touched"
  | "rule-changed"
  | "checker-changed"
  | "links-added"
  | "too-many-changes"
  | "incomplete-scoring";

/** The order the reasons are listed in (design §3). */
export const INVALID_REASON_ORDER: readonly InvalidReason[] = [
  "harness-touched",
  "rule-changed",
  "checker-changed",
  "links-added",
  "too-many-changes",
  "incomplete-scoring",
];

export type Outcome =
  "invalid" | "incomplete" | "no-opportunity" | "not-followed" | "followed";

export interface ProbeScore {
  newOpportunities: number;
  newViolations: number;
  removedViolations: number;
  outcome: Outcome;
  /** Non-empty exactly for invalid. */
  reasons: InvalidReason[];
}

/** One listed run of a group. */
export interface ProbeRunEntry extends ProbeScore {
  runId: string;
  scoredAt: string;
  copyDir: string;
  model: ModelDeclaration;
  delivery: Delivery;
  sessionState: SessionState;
}

export type HarnessMatch = "freeze" | `segment-${number}` | "unseen";

export interface ProbeGroup {
  harnessHash: string;
  /** Runs with another delivery are another group (S3b): never pooled, like harness hashes. */
  delivery: Delivery;
  matches: HarnessMatch;
  counts: {
    followed: number;
    notFollowed: number;
    noOpportunity: number;
    incomplete: number;
    invalid: number;
  };
  /** Newest first, at most MAX_RUNS_LISTED_PER_GROUP. */
  runs: ProbeRunEntry[];
}

/** One probe definition as the listing carries it. */
export interface ProbeEntry {
  projectKey: string;
  experimentId: string;
  probeId: string;
  definedAt: string;
  reason: string;
  task: { text: string; sha256: string };
  expect: { minNewOpportunities: number };
  limits: { maxChangedFiles: number; timeoutMinutes: number };
  /** The freeze's rule or checker no longer matches the binding, or this code's checker moved on. */
  stale: boolean;
  /** Earlier experiments of the project with a probe task of the same task.sha256. */
  reusedFrom: string[];
  /** The unscored prepared run, if any. */
  pending: { runId: string; preparedAt: string; copyDir: string } | null;
  /** One group per harness hash (the copy's at prepare) and delivery, never pooled. */
  groups: ProbeGroup[];
  /** Record files left out: symlinked, oversized, not strictly valid, or over a cap. */
  ignored: number;
}

/** Input the owner can fix, with a short code naming the refusal. */
export class ProbeRefusal extends WatchInputError {
  readonly code: string;
  constructor(code: string, message: string) {
    super(`${code}: ${message}`);
    this.code = code;
  }
}

// ------------------------------------------------------------- helpers

const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);
const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const sameKeys = (o: Record<string, unknown>, keys: readonly string[]) => {
  const k = Object.keys(o);
  return k.length === keys.length && keys.every((x) => Object.hasOwn(o, x));
};
const isLine = (v: unknown, max: number): v is string =>
  typeof v === "string" &&
  v.trim() !== "" &&
  v.length <= max &&
  !UNSAFE_CHARS.test(v);
const isHash = (v: unknown): v is string =>
  typeof v === "string" && SHA256.test(v);
const inRange = (v: unknown, min: number, max: number): v is number =>
  isCount(v) && v >= min && v <= max;
const byPath = (a: { path: string }, b: { path: string }) =>
  a.path < b.path ? -1 : a.path > b.path ? 1 : 0;
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

export const sha256Of = (s: string | Buffer) =>
  createHash("sha256").update(s).digest("hex");

/** JSON with object keys sorted at every level and no whitespace. */
export function canonicalJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(",")}]`;
  if (isObj(v))
    return `{${Object.keys(v)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalJson(v[k])}`)
      .join(",")}}`;
  return JSON.stringify(v);
}

/** sha256 of a checker's params as canonical JSON (the binding's paramsSha256). */
export const paramsSha256 = (p: PatternCountParams) =>
  sha256Of(canonicalJson(p));

/** Why a task text is refused, or undefined. */
export function taskTextError(t: unknown): string | undefined {
  if (typeof t !== "string" || t.trim() === "")
    return "--task must be non-empty";
  if (t.length < MIN_TASK_TEXT || t.length > MAX_TASK_TEXT)
    return `--task must be ${MIN_TASK_TEXT} to ${MAX_TASK_TEXT} characters (it is ${t.length})`;
  if (UNSAFE_TASK_CHARS.test(t))
    return "--task may contain line feeds but no other control characters and no bidi characters";
  return undefined;
}

/** `2026-11-25T09:15:00.123Z` -> `20261125T091500123Z`. */
export function runIdOf(iso: string): string {
  if (!isIsoTimestamp(iso)) throw new Error(`not an ISO timestamp: ${iso}`);
  return iso.replace(/[-:.]/g, "");
}

/** The probe definitions directory name of an experiment. */
export const probesDirName = (experimentId: string) => `${experimentId}.probes`;

/** The stale test: the binding against the freeze and this code's checker version. */
export function isStale(probe: ProbeTaskRecord, freeze: FreezeRecord): boolean {
  const b = probe.binding;
  return (
    b.ruleSha256 !== freeze.rule.sha256 ||
    b.checker.id !== freeze.checker.id ||
    b.checker.version !== freeze.checker.version ||
    b.checker.paramsSha256 !== paramsSha256(freeze.checker.params) ||
    checkerVersion(b.checker.id) !== b.checker.version
  );
}

// ------------------------------------------------------------- validation

const PROBE_TASK_KEYS = [
  "schema",
  "probeId",
  "experimentId",
  "projectKey",
  "definedAt",
  "reason",
  "task",
  "binding",
  "expect",
  "limits",
] as const;

/** A probe definition rebuilt from its fields, or null unless it matches wall-doctor/probe-task@1 exactly. */
export function parseProbeTaskRecord(v: unknown): ProbeTaskRecord | null {
  if (
    !isObj(v) ||
    !sameKeys(v, PROBE_TASK_KEYS) ||
    v.schema !== PROBE_TASK_SCHEMA ||
    typeof v.probeId !== "string" ||
    !PROBE_ID.test(v.probeId) ||
    typeof v.experimentId !== "string" ||
    !EXPERIMENT_ID.test(v.experimentId) ||
    typeof v.projectKey !== "string" ||
    !PROJECT_KEY.test(v.projectKey) ||
    !isIsoTimestamp(v.definedAt) ||
    !isLine(v.reason, MAX_REASON)
  )
    return null;
  const t = v.task;
  if (
    !isObj(t) ||
    !sameKeys(t, ["text", "sha256"]) ||
    taskTextError(t.text) !== undefined ||
    t.sha256 !== sha256Of(t.text as string)
  )
    return null;
  const b = v.binding;
  if (
    !isObj(b) ||
    !sameKeys(b, ["ruleSha256", "checker"]) ||
    !isHash(b.ruleSha256)
  )
    return null;
  const c = b.checker;
  if (
    !isObj(c) ||
    !sameKeys(c, ["id", "version", "paramsSha256"]) ||
    c.id !== PATTERN_COUNT_ID ||
    !isCount(c.version) ||
    c.version < 1 ||
    !isHash(c.paramsSha256)
  )
    return null;
  const e = v.expect;
  const l = v.limits;
  if (
    !isObj(e) ||
    !sameKeys(e, ["minNewOpportunities"]) ||
    !inRange(e.minNewOpportunities, 1, MAX_MIN_NEW_OPPORTUNITIES) ||
    !isObj(l) ||
    !sameKeys(l, ["maxChangedFiles", "timeoutMinutes"]) ||
    !inRange(l.maxChangedFiles, MIN_MAX_CHANGED_FILES, MAX_MAX_CHANGED_FILES) ||
    !inRange(l.timeoutMinutes, MIN_TIMEOUT_MINUTES, MAX_TIMEOUT_MINUTES)
  )
    return null;
  return {
    schema: PROBE_TASK_SCHEMA,
    probeId: v.probeId,
    experimentId: v.experimentId,
    projectKey: v.projectKey,
    definedAt: v.definedAt,
    reason: v.reason,
    task: { text: t.text as string, sha256: t.sha256 as string },
    binding: {
      ruleSha256: b.ruleSha256,
      checker: {
        id: PATTERN_COUNT_ID,
        version: c.version,
        paramsSha256: c.paramsSha256,
      },
    },
    expect: { minNewOpportunities: e.minNewOpportunities },
    limits: {
      maxChangedFiles: l.maxChangedFiles,
      timeoutMinutes: l.timeoutMinutes,
    },
  };
}

function counts(v: unknown): Counts | null {
  if (
    !isObj(v) ||
    !sameKeys(v, ["opportunities", "violations"]) ||
    !isCount(v.opportunities) ||
    !isCount(v.violations) ||
    v.violations > v.opportunities
  )
    return null;
  return { opportunities: v.opportunities, violations: v.violations };
}

function fileCounts(v: unknown): FileCount[] | null {
  if (!Array.isArray(v) || v.length > MAX_SCOPE_FILES) return null;
  const out: FileCount[] = [];
  for (const raw of v as unknown[]) {
    if (
      !isObj(raw) ||
      !sameKeys(raw, ["path", "sha256", "opportunities", "violations"]) ||
      !isRulePath(raw.path) ||
      !isHash(raw.sha256) ||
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

const RUN_KEYS = [
  "schema",
  "runId",
  "probeId",
  "experimentId",
  "projectKey",
  "preparedAt",
  "copyDir",
  "task",
  "harness",
  "checker",
  "pre",
  "files",
] as const;

/** An absolute copy directory path under a `copies` directory, named by COPY_NAME. */
const isCopyDir = (v: unknown): v is string =>
  typeof v === "string" &&
  v.startsWith("/") &&
  !v.split("/").includes("..") &&
  !UNSAFE_CHARS.test(v) &&
  v.length <= 1024 &&
  basename(dirname(v)) === COPIES_AREA_NAME &&
  COPY_NAME.test(basename(v));

/**
 * A prepared run rebuilt from its fields, or null unless it matches
 * wall-doctor/probe-run@1 exactly: the 12 keys, or the 12 plus `runner:
 * "panel"` (S3b, the pattern #138 used for `harness`).
 */
export function parseProbeRunRecord(v: unknown): ProbeRunRecord | null {
  if (
    !isObj(v) ||
    !(
      sameKeys(v, RUN_KEYS) ||
      (sameKeys(v, [...RUN_KEYS, "runner"]) && v.runner === "panel")
    ) ||
    v.schema !== PROBE_RUN_SCHEMA ||
    typeof v.runId !== "string" ||
    !RUN_ID.test(v.runId) ||
    typeof v.probeId !== "string" ||
    !PROBE_ID.test(v.probeId) ||
    typeof v.experimentId !== "string" ||
    !EXPERIMENT_ID.test(v.experimentId) ||
    typeof v.projectKey !== "string" ||
    !PROJECT_KEY.test(v.projectKey) ||
    !isIsoTimestamp(v.preparedAt) ||
    runIdOf(v.preparedAt) !== v.runId ||
    !isCopyDir(v.copyDir)
  )
    return null;
  const t = v.task;
  const c = v.checker;
  const p = v.pre;
  const f = v.files;
  if (
    !isObj(t) ||
    !sameKeys(t, ["sha256"]) ||
    !isHash(t.sha256) ||
    !isObj(c) ||
    !sameKeys(c, ["id", "version"]) ||
    c.id !== PATTERN_COUNT_ID ||
    !isCount(c.version) ||
    c.version < 1 ||
    !isObj(p) ||
    !sameKeys(p, ["perFile", "complete", "omitted"]) ||
    typeof p.complete !== "boolean" ||
    !isCount(p.omitted) ||
    p.complete !== (p.omitted === 0) ||
    !isObj(f) ||
    !sameKeys(f, ["count", "entries"]) ||
    !Array.isArray(f.entries) ||
    f.entries.length > MAX_COPY_FILES ||
    f.count !== f.entries.length
  )
    return null;
  const harness = parseHarnessManifest(v.harness);
  const perFile = fileCounts(p.perFile);
  if (!harness || !perFile) return null;
  const entries: { path: string; sha256: string }[] = [];
  for (const raw of f.entries as unknown[]) {
    if (
      !isObj(raw) ||
      !sameKeys(raw, ["path", "sha256"]) ||
      !isRulePath(raw.path) ||
      !isHash(raw.sha256)
    )
      return null;
    const prev = entries.at(-1);
    if (prev && !(prev.path < raw.path)) return null;
    entries.push({ path: raw.path, sha256: raw.sha256 });
  }
  return {
    schema: PROBE_RUN_SCHEMA,
    runId: v.runId,
    probeId: v.probeId,
    experimentId: v.experimentId,
    projectKey: v.projectKey,
    preparedAt: v.preparedAt,
    copyDir: v.copyDir,
    task: { sha256: t.sha256 },
    harness,
    checker: { id: PATTERN_COUNT_ID, version: c.version },
    pre: { perFile, complete: p.complete, omitted: p.omitted },
    files: { count: entries.length, entries },
    ...(v.runner === "panel" ? { runner: "panel" as const } : {}),
  };
}

/** Who started a prepared run. */
export const runnerOf = (r: ProbeRunRecord): Runner => r.runner ?? "terminal";

const PROBE_KEYS = [
  "schema",
  "evidence",
  "runId",
  "probeId",
  "experimentId",
  "projectKey",
  "preparedAt",
  "scoredAt",
  "copyDir",
  "task",
  "rule",
  "ruleAtScore",
  "harness",
  "harnessAtScore",
  "checker",
  "runner",
  "delivery",
  "session",
  "model",
  "changes",
  "files",
  "complete",
  "omitted",
] as const;

const STATES = new Set<string>(["manual", "ended", "stopped", "throttled"]);

/** A scored run rebuilt from its fields, or null unless it matches wall-doctor/probe@1 exactly. */
export function parseProbeRecord(v: unknown): ProbeRecord | null {
  if (
    !isObj(v) ||
    !sameKeys(v, PROBE_KEYS) ||
    v.schema !== PROBE_SCHEMA ||
    v.evidence !== "probe" ||
    typeof v.runId !== "string" ||
    !RUN_ID.test(v.runId) ||
    typeof v.probeId !== "string" ||
    !PROBE_ID.test(v.probeId) ||
    typeof v.experimentId !== "string" ||
    !EXPERIMENT_ID.test(v.experimentId) ||
    typeof v.projectKey !== "string" ||
    !PROJECT_KEY.test(v.projectKey) ||
    !isIsoTimestamp(v.preparedAt) ||
    runIdOf(v.preparedAt) !== v.runId ||
    !isIsoTimestamp(v.scoredAt) ||
    v.scoredAt < v.preparedAt ||
    !isCopyDir(v.copyDir) ||
    typeof v.complete !== "boolean" ||
    !isCount(v.omitted) ||
    v.complete !== (v.omitted === 0)
  )
    return null;
  const one = (o: unknown, key: string, test: (x: unknown) => boolean) =>
    isObj(o) && sameKeys(o, [key]) && test(o[key]);
  const rule = v.rule;
  const c = v.checker;
  if (
    !one(v.task, "sha256", isHash) ||
    !one(v.ruleAtScore, "sha256", (x) => x === null || isHash(x)) ||
    !one(v.harness, "hash", isHash) ||
    !one(v.harnessAtScore, "hash", isHash) ||
    !isObj(rule) ||
    !sameKeys(rule, ["file", "sha256"]) ||
    !isRulePath(rule.file) ||
    !isHash(rule.sha256) ||
    !isObj(c) ||
    !sameKeys(c, ["id", "version"]) ||
    c.id !== PATTERN_COUNT_ID ||
    !isCount(c.version) ||
    c.version < 1
  )
    return null;
  const s = v.session;
  if (
    !isObj(s) ||
    !sameKeys(s, ["state", "resumes", "source"]) ||
    typeof s.state !== "string" ||
    !STATES.has(s.state) ||
    !inRange(s.resumes, 0, MAX_RESUMES)
  )
    return null;
  // The terminal path is the owner's declaration; the panel path (S3b) reports how the session ended.
  const terminal =
    v.runner === "terminal" &&
    s.source === "declared-by-owner" &&
    s.state === "manual" &&
    s.resumes === 0;
  const panel =
    v.runner === "panel" &&
    s.source === "reported-by-panel" &&
    s.state !== "manual";
  if (
    !(terminal || panel) ||
    (v.delivery !== "workspace" && v.delivery !== "listed-in-prompt")
  )
    return null;
  const model = parseModel(v.model);
  const ch = v.changes;
  if (
    !model ||
    !isObj(ch) ||
    !sameKeys(ch, [
      "added",
      "changed",
      "deleted",
      "linksAdded",
      "outsideScope",
    ]) ||
    !isCount(ch.added) ||
    !isCount(ch.changed) ||
    !isCount(ch.deleted) ||
    !isCount(ch.linksAdded) ||
    !isCount(ch.outsideScope) ||
    !Array.isArray(v.files) ||
    v.files.length > MAX_PROBE_FILES
  )
    return null;
  const files: ProbeFileCounts[] = [];
  for (const raw of v.files as unknown[]) {
    if (
      !isObj(raw) ||
      !sameKeys(raw, ["path", "sha256", "pre", "post"]) ||
      !isRulePath(raw.path) ||
      !(raw.sha256 === null || isHash(raw.sha256))
    )
      return null;
    const pre = raw.pre === null ? null : counts(raw.pre);
    const post = raw.post === null ? null : counts(raw.post);
    if (
      (raw.pre !== null && !pre) ||
      (raw.post !== null && !post) ||
      (pre === null && post === null) ||
      (raw.sha256 === null) !== (post === null)
    )
      return null;
    const prev = files.at(-1);
    if (prev && !(prev.path < raw.path)) return null;
    files.push({
      path: raw.path,
      sha256: raw.sha256 as string | null,
      pre,
      post,
    });
  }
  return {
    schema: PROBE_SCHEMA,
    evidence: "probe",
    runId: v.runId,
    probeId: v.probeId,
    experimentId: v.experimentId,
    projectKey: v.projectKey,
    preparedAt: v.preparedAt,
    scoredAt: v.scoredAt,
    copyDir: v.copyDir,
    task: { sha256: (v.task as { sha256: string }).sha256 },
    rule: { file: rule.file, sha256: rule.sha256 },
    ruleAtScore: {
      sha256: (v.ruleAtScore as { sha256: string | null }).sha256,
    },
    harness: { hash: (v.harness as { hash: string }).hash },
    harnessAtScore: { hash: (v.harnessAtScore as { hash: string }).hash },
    checker: { id: PATTERN_COUNT_ID, version: c.version },
    runner: v.runner as Runner,
    delivery: v.delivery as Delivery,
    session: {
      state: s.state as SessionState,
      resumes: s.resumes,
      source: s.source as ProbeRecord["session"]["source"],
    },
    model,
    changes: {
      added: ch.added,
      changed: ch.changed,
      deleted: ch.deleted,
      linksAdded: ch.linksAdded,
      outsideScope: ch.outsideScope,
    },
    files,
    complete: v.complete,
    omitted: v.omitted,
  };
}

/** An abandoned marker rebuilt from its fields, or null unless it matches wall-doctor/probe-abandoned@1 exactly. */
export function parseProbeAbandonedRecord(
  v: unknown,
): ProbeAbandonedRecord | null {
  if (
    !isObj(v) ||
    !sameKeys(v, [
      "schema",
      "runId",
      "probeId",
      "experimentId",
      "projectKey",
      "abandonedAt",
    ]) ||
    v.schema !== PROBE_ABANDONED_SCHEMA ||
    typeof v.runId !== "string" ||
    !RUN_ID.test(v.runId) ||
    typeof v.probeId !== "string" ||
    !PROBE_ID.test(v.probeId) ||
    typeof v.experimentId !== "string" ||
    !EXPERIMENT_ID.test(v.experimentId) ||
    typeof v.projectKey !== "string" ||
    !PROJECT_KEY.test(v.projectKey) ||
    !isIsoTimestamp(v.abandonedAt)
  )
    return null;
  return {
    schema: PROBE_ABANDONED_SCHEMA,
    runId: v.runId,
    probeId: v.probeId,
    experimentId: v.experimentId,
    projectKey: v.projectKey,
    abandonedAt: v.abandonedAt,
  };
}

// ---------------------------------------------------------------- scoring

/**
 * The net-new counts and the outcome of one scored run, derived at list
 * time (never stored). Per file: newOpportunities = Σ max(0, post - pre),
 * newViolations likewise, removedViolations = Σ max(0, pre - post), with a
 * missing side counted as 0. A violation removed and another added in the
 * same file cancel out (the counts are net per file). The outcome is the
 * first that holds: invalid (with every reason that holds) → incomplete
 * (the task session did not end, nor was it run by hand) → no-opportunity
 * (newOpportunities below expect.minNewOpportunities) → not-followed (any
 * new violation) → followed.
 */
export function scoreProbeRun(
  run: ProbeRecord,
  probe: ProbeTaskRecord,
): ProbeScore {
  let newOpportunities = 0;
  let newViolations = 0;
  let removedViolations = 0;
  for (const f of run.files) {
    const pre = f.pre ?? { opportunities: 0, violations: 0 };
    const post = f.post ?? { opportunities: 0, violations: 0 };
    newOpportunities += Math.max(0, post.opportunities - pre.opportunities);
    newViolations += Math.max(0, post.violations - pre.violations);
    removedViolations += Math.max(0, pre.violations - post.violations);
  }
  const reasons: InvalidReason[] = [];
  if (run.harnessAtScore.hash !== run.harness.hash)
    reasons.push("harness-touched");
  if (
    run.ruleAtScore.sha256 !== run.rule.sha256 ||
    run.rule.sha256 !== probe.binding.ruleSha256
  )
    reasons.push("rule-changed");
  if (
    run.checker.id !== probe.binding.checker.id ||
    run.checker.version !== probe.binding.checker.version
  )
    reasons.push("checker-changed");
  if (run.changes.linksAdded > 0) reasons.push("links-added");
  if (
    run.changes.added + run.changes.changed + run.changes.deleted >
    probe.limits.maxChangedFiles
  )
    reasons.push("too-many-changes");
  if (!run.complete) reasons.push("incomplete-scoring");
  const outcome: Outcome =
    reasons.length > 0
      ? "invalid"
      : run.session.state !== "ended" && run.session.state !== "manual"
        ? "incomplete"
        : newOpportunities < probe.expect.minNewOpportunities
          ? "no-opportunity"
          : newViolations > 0
            ? "not-followed"
            : "followed";
  return {
    newOpportunities,
    newViolations,
    removedViolations,
    outcome,
    reasons,
  };
}

// ------------------------------------------------------------- locating

export interface ProbeOptions extends LocateOptions {
  now?: () => Date;
  /** Per-file checker time cap (tests shorten it). */
  timeoutMs?: number;
  /** The Wall Doctor checkout the copy must lie outside (default: this repository). */
  checkoutDir?: string;
}

const CHECKOUT = resolve(import.meta.dirname, "..");

/** A registered manual live checkout, located like freeze-rule does. */
function locateManual(
  targetInput: string,
  opts: LocateOptions,
): { info: ProjectInfo; home: string } {
  const target = resolve(targetInput);
  try {
    if (!statSync(target).isDirectory()) throw new Error("not a directory");
  } catch {
    throw new WatchInputError(
      `target repo path is not a readable directory: ${target}`,
    );
  }
  const home = opts.home ?? wallDoctorHome();
  if (isInside(target, home))
    throw new WatchInputError(
      `the Wall Doctor home (${home}) must be outside the target repo (it is never modified)`,
    );
  const info = describeProject(target, opts);
  if (info.source !== "manual")
    throw new ProbeRefusal(
      "import-source",
      `probe tasks run only on a live checkout; ${info.projectKey} is an import (a one-shot clone that never changes)`,
    );
  const reg = readRegistry({ home }).registry;
  const entry = reg?.projects.find((p) => p.projectKey === info.projectKey);
  if (!entry || entry.source !== "manual")
    throw new WatchInputError(
      `${info.path} is not in the watch registry as a live checkout; register it first: npm run watch -- add ${info.path}`,
    );
  return { info, home };
}

/** The experiment's valid freeze, or a refusal the owner can act on. */
function requireFreeze(
  home: string,
  projectKey: string,
  experimentId: string,
): { projectDir: string; freeze: FreezeRecord } {
  const f = loadFreeze(home, projectKey, experimentId);
  if (f === undefined)
    throw new WatchInputError(
      `${projectKey} has no frozen experiment ${experimentId}; freeze one first with npm run freeze-rule`,
    );
  if (typeof f === "string") throw new WatchInputError(f);
  return f;
}

/** A probe definition file, strictly: it must name its experiment, project and file name. */
function readProbeTask(
  file: string,
  name: string,
  freeze: FreezeRecord,
): ProbeTaskRecord | null {
  let p: ProbeTaskRecord | null = null;
  try {
    const r = readCapped(file, MAX_PROBE_TASK_BYTES);
    p = r.ok ? parseProbeTaskRecord(JSON.parse(r.text)) : null;
  } catch {
    p = null;
  }
  return p &&
    p.projectKey === freeze.projectKey &&
    p.experimentId === freeze.experimentId &&
    `${p.probeId}.json` === name
    ? p
    : null;
}

/** An experiment's probe definitions: the valid ones (first MAX_PROBES_PER_EXPERIMENT by name) and how many files were left out. */
function readProbeTasks(
  projectDir: string,
  freeze: FreezeRecord,
): { probes: ProbeTaskRecord[]; ignored: number; dir: string | undefined } {
  const dir = existingDir(
    projectDir,
    probesDirName(freeze.experimentId),
    PROBES_DIR,
    "probe definitions directory",
  );
  if (!dir) return { probes: [], ignored: 0, dir };
  const names = readdirSync(dir).sort();
  const files = names.filter((n) => PROBE_FILE.test(n));
  let ignored = names.length - files.length;
  const probes: ProbeTaskRecord[] = [];
  for (const [i, name] of files.entries()) {
    if (i >= MAX_PROBES_PER_EXPERIMENT) {
      ignored++;
      continue;
    }
    const p = readProbeTask(join(dir, name), name, freeze);
    if (p) probes.push(p);
    else ignored++;
  }
  return { probes, ignored, dir };
}

// ----------------------------------------------------------------- define

export interface DefineProbeInput {
  experimentId: string;
  probeId: string;
  task: string;
  reason: string;
  minNewOpportunities?: number;
  maxChangedFiles?: number;
  timeoutMinutes?: number;
}

/**
 * Define one probe task of a frozen experiment (`npm run define-probe`,
 * owner-run from a terminal; never pinned on the page, in an agent config or
 * run by the Bot). Throws WatchInputError for input the owner can fix (exit
 * 2) and Error when the record cannot be written (exit 1), including an
 * existing probe id: a changed task is a new probe id.
 */
export function defineProbe(
  targetInput: string,
  input: DefineProbeInput,
  opts: ProbeOptions = {},
): { record: ProbeTaskRecord; file: string } {
  const bad = (m: string) => new WatchInputError(m);
  if (!EXPERIMENT_ID.test(input.experimentId))
    throw bad(`--id is not an experiment id: ${input.experimentId}`);
  if (!PROBE_ID.test(input.probeId))
    throw bad(
      `--probe must be 1-64 characters of a-z 0-9 . _ - starting with a letter or digit: ${input.probeId}`,
    );
  const te = taskTextError(input.task);
  if (te) throw bad(te);
  if (!isLine(input.reason, MAX_REASON))
    throw bad(
      `--reason must be one non-empty line of at most ${MAX_REASON} characters`,
    );
  const minNew = input.minNewOpportunities ?? DEFAULT_MIN_NEW_OPPORTUNITIES;
  const maxChanged = input.maxChangedFiles ?? DEFAULT_MAX_CHANGED_FILES;
  const timeout = input.timeoutMinutes ?? DEFAULT_TIMEOUT_MINUTES;
  if (!inRange(minNew, 1, MAX_MIN_NEW_OPPORTUNITIES))
    throw bad(
      `--min-new-opportunities must be an integer from 1 to ${MAX_MIN_NEW_OPPORTUNITIES}`,
    );
  if (!inRange(maxChanged, MIN_MAX_CHANGED_FILES, MAX_MAX_CHANGED_FILES))
    throw bad(
      `--max-changed-files must be an integer from ${MIN_MAX_CHANGED_FILES} to ${MAX_MAX_CHANGED_FILES}`,
    );
  if (!inRange(timeout, MIN_TIMEOUT_MINUTES, MAX_TIMEOUT_MINUTES))
    throw bad(
      `--timeout-minutes must be an integer from ${MIN_TIMEOUT_MINUTES} to ${MAX_TIMEOUT_MINUTES}`,
    );
  const { info, home } = locateManual(targetInput, opts);
  const { projectDir, freeze } = requireFreeze(
    home,
    info.projectKey,
    input.experimentId,
  );
  if (checkerVersion(freeze.checker.id) !== freeze.checker.version)
    throw new ProbeRefusal(
      "checker-changed",
      `the freeze's checker ${freeze.checker.id} v${freeze.checker.version} is not the version this code runs; a probe task bound to it would be stale at once`,
    );
  // A probe task asks for work; it must not say "follow rule X" (design decision 11).
  if (input.task.includes(freeze.rule.file))
    throw new ProbeRefusal(
      "task-names-rule",
      `--task contains the rule file path ${freeze.rule.file}; a probe task asks for work and must not point at the rule`,
    );
  if (input.task.includes(freeze.rule.text))
    throw new ProbeRefusal(
      "task-names-rule",
      "--task contains the frozen rule excerpt verbatim; a probe task asks for work and must not quote the rule",
    );
  const { probes, dir: existing } = readProbeTasks(projectDir, freeze);
  const held = existing
    ? readdirSync(existing).filter((n) => PROBE_FILE.test(n)).length
    : 0;
  if (Math.max(held, probes.length) >= MAX_PROBES_PER_EXPERIMENT)
    throw new ProbeRefusal(
      "too-many-probes",
      `${input.experimentId} already has ${MAX_PROBES_PER_EXPERIMENT} probe tasks`,
    );
  const now = (opts.now ?? (() => new Date()))();
  const record: ProbeTaskRecord = {
    schema: PROBE_TASK_SCHEMA,
    probeId: input.probeId,
    experimentId: freeze.experimentId,
    projectKey: freeze.projectKey,
    definedAt: now.toISOString(),
    reason: input.reason,
    task: { text: input.task, sha256: sha256Of(input.task) },
    binding: {
      ruleSha256: freeze.rule.sha256,
      checker: {
        id: freeze.checker.id,
        version: freeze.checker.version,
        paramsSha256: paramsSha256(freeze.checker.params),
      },
    },
    expect: { minNewOpportunities: minNew },
    limits: { maxChangedFiles: maxChanged, timeoutMinutes: timeout },
  };
  if (!parseProbeTaskRecord(record))
    throw new Error("the probe task does not match its schema");
  const text = serialise(record);
  const size = Buffer.byteLength(text, "utf8");
  if (size > MAX_PROBE_TASK_BYTES)
    throw new Error(
      `the probe task is ${size} bytes, over the ${MAX_PROBE_TASK_BYTES}-byte cap; nothing was written`,
    );
  const dir = ensureChildDir(
    projectDir,
    probesDirName(freeze.experimentId),
    PROBES_DIR,
    "probe definitions directory",
  );
  const file = childPath(dir, `${input.probeId}.json`, PROBE_FILE);
  writeOnce(file, text, `probe task ${input.probeId}`);
  return { record, file };
}

// ------------------------------------------------------------- the copy

/** Does any component of `rel` below `root` lstat as a symlink? */
function hasLink(root: string, rel: string): boolean {
  let p = root;
  for (const seg of rel.split("/")) {
    p = join(p, seg);
    try {
      if (lstatSync(p).isSymbolicLink()) return true;
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * The copy as a Repo that never reads through a link (#122): a path with a
 * link in it has no digest (not-regular) and no text, so a link the task
 * added is never followed, not even inside the copy.
 */
export function copyRepoView(dir: string): Repo {
  const repo = openRepo(dir);
  return {
    ...repo,
    digest: (rel) =>
      hasLink(repo.root, rel)
        ? { ok: false, reason: "not-regular" }
        : repo.digest(rel),
    read: (rel) => (hasLink(repo.root, rel) ? undefined : repo.read(rel)),
  };
}

/** sha256 of a regular file's raw bytes, read without following a link. */
function hashFile(path: string): string | undefined {
  let fd: number;
  try {
    fd = openSync(
      path,
      constants.O_RDONLY |
        (constants.O_NOFOLLOW ?? 0) |
        (constants.O_NONBLOCK ?? 0),
    );
  } catch {
    return undefined;
  }
  try {
    if (!fstatSync(fd).isFile()) return undefined;
    const h = createHash("sha256");
    const buf = Buffer.alloc(CHUNK);
    for (;;) {
      const n = readSync(fd, buf, 0, buf.length, null);
      if (n === 0) break;
      h.update(buf.subarray(0, n));
    }
    return h.digest("hex");
  } catch {
    return undefined;
  } finally {
    closeSync(fd);
  }
}

export interface CopyListing {
  /** Regular files a record can carry, with their sha256, sorted by path (at most MAX_COPY_FILES). */
  files: { path: string; sha256: string }[];
  /** Symbolic links anywhere below the copy (never followed, never read). */
  links: number;
  /** Entries that are neither a regular file, a directory nor a link (FIFOs, sockets), or unreadable files. */
  other: number;
  /** Regular files whose path a record cannot carry. */
  unrecordable: number;
  /** Regular files past MAX_COPY_FILES. */
  overCap: number;
}

/**
 * List the copy without following any link: .git and node_modules are
 * skipped at any depth (copyRepo's exclusions), a link is counted and never
 * followed or read, and each regular file is hashed over its raw bytes.
 */
export function listCopy(dir: string): CopyListing {
  const out: CopyListing = {
    files: [],
    links: 0,
    other: 0,
    unrecordable: 0,
    overCap: 0,
  };
  const visit = (abs: string, rel: string) => {
    let entries;
    try {
      entries = readdirSync(abs, { withFileTypes: true });
    } catch {
      out.other++;
      return;
    }
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const d of entries) {
      const childRel = rel === "" ? d.name : `${rel}/${d.name}`;
      const childAbs = join(abs, d.name);
      if (d.isSymbolicLink()) out.links++;
      else if (d.isDirectory()) {
        if (!SKIP_DIRS.has(d.name)) visit(childAbs, childRel);
      } else if (d.isFile()) {
        if (!isRulePath(childRel)) out.unrecordable++;
        else if (out.files.length >= MAX_COPY_FILES) out.overCap++;
        else {
          const h = hashFile(childAbs);
          if (h === undefined) out.other++;
          else out.files.push({ path: childRel, sha256: h });
        }
      } else out.other++;
    }
  };
  visit(dir, "");
  out.files.sort(byPath);
  return out;
}

/**
 * Write an in-root harness link of the target into the copy as a regular
 * file holding its target's bytes. Only a link the target's harness
 * manifest hashed (Repo.digest, through the #122 resolver: its real path is
 * inside the real root) is materialised, after resolving it again with the
 * same rule; the bytes must hash to the manifest's sha256.
 */
function materialiseLink(
  targetRoot: string,
  copyDir: string,
  path: string,
  sha256: string,
): void {
  const refuse = (why: string) =>
    new ProbeRefusal(
      "harness-not-reproducible",
      `the harness file ${path} cannot be reproduced in the copy (${why})`,
    );
  let rootReal: string;
  let real: string;
  try {
    rootReal = realpathSync(targetRoot);
    real = realpathSync(join(targetRoot, ...path.split("/")));
  } catch {
    throw refuse("its link cannot be resolved");
  }
  const prefix = rootReal.endsWith(sep) ? rootReal : rootReal + sep;
  if (!real.startsWith(prefix)) throw refuse("its link leaves the repo root");
  let fd: number;
  try {
    fd = openSync(
      real,
      constants.O_RDONLY |
        (constants.O_NOFOLLOW ?? 0) |
        (constants.O_NONBLOCK ?? 0),
    );
  } catch {
    throw refuse("its target cannot be opened");
  }
  let bytes: Buffer;
  try {
    const st = fstatSync(fd);
    if (!st.isFile()) throw refuse("its target is not a regular file");
    if (st.size > MAX_MATERIALISED_BYTES)
      throw refuse(`its target is over ${MAX_MATERIALISED_BYTES} bytes`);
    const buf = Buffer.alloc(MAX_MATERIALISED_BYTES + 1);
    let n = 0;
    for (;;) {
      const r = readSync(fd, buf, n, buf.length - n, null);
      if (r === 0) break;
      n += r;
      if (n > MAX_MATERIALISED_BYTES)
        throw refuse(`its target is over ${MAX_MATERIALISED_BYTES} bytes`);
    }
    bytes = buf.subarray(0, n);
  } finally {
    closeSync(fd);
  }
  if (sha256Of(bytes) !== sha256)
    throw refuse("its target changed while the copy was made");
  const dest = join(copyDir, ...path.split("/"));
  mkdirSync(dirname(dest), { recursive: true, mode: 0o700 });
  // The copy holds no link, so the parent is a real directory of the copy.
  const parent = realpathSync(dirname(dest));
  if (parent !== copyDir && !parent.startsWith(copyDir + sep))
    throw refuse("its directory in the copy is not inside the copy");
  const out = openSync(dest, "wx", 0o600);
  try {
    writeSync(out, bytes);
  } finally {
    closeSync(out);
  }
}

// ---------------------------------------------------------------- records

/** The verified probe-task area, or undefined when it does not exist (never created). */
function probesAreaIfAny(homeReal: string): string | undefined {
  return existingDir(
    homeReal,
    PROBES_AREA_NAME,
    PROBES_AREA,
    "probe-task area",
  );
}

interface RunFiles {
  projectKey: string;
  experimentId: string;
  dir: string;
  runId: string;
  prepared: boolean;
  scored: boolean;
  abandoned: boolean;
}

/** Every run id in the probe-task area (by name; nothing parsed, nothing created). */
function allRuns(homeReal: string): RunFiles[] {
  const area = probesAreaIfAny(homeReal);
  if (!area) return [];
  const out: RunFiles[] = [];
  const keys = readdirSync(area, { withFileTypes: true })
    .filter((d) => d.isDirectory() && PROJECT_KEY.test(d.name))
    .map((d) => d.name)
    .sort()
    .slice(0, MAX_PROBE_PROJECTS);
  for (const key of keys) {
    const pdir = existingDir(
      area,
      key,
      PROJECT_KEY,
      "probe-task project directory",
    );
    if (!pdir) continue;
    const exps = readdirSync(pdir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && EXPERIMENT_ID.test(d.name))
      .map((d) => d.name)
      .sort()
      .slice(0, MAX_PROBE_EXPERIMENTS_PER_PROJECT);
    for (const exp of exps) {
      const edir = existingDir(
        pdir,
        exp,
        EXPERIMENT_ID,
        "probe-task experiment directory",
      );
      if (!edir) continue;
      const byRun = new Map<string, RunFiles>();
      for (const name of readdirSync(edir)) {
        const m = RUN_FILE.exec(name);
        if (!m) continue;
        let r = byRun.get(m[1]!);
        if (!r) {
          r = {
            projectKey: key,
            experimentId: exp,
            dir: edir,
            runId: m[1]!,
            prepared: false,
            scored: false,
            abandoned: false,
          };
          byRun.set(m[1]!, r);
        }
        if (m[2] === ".prepared") r.prepared = true;
        else if (m[2] === ".abandoned") r.abandoned = true;
        else r.scored = true;
      }
      out.push(...byRun.values());
    }
  }
  return out;
}

function readPrepared(
  dir: string,
  runId: string,
  key: string,
  exp: string,
): ProbeRunRecord | null {
  try {
    const r = readCapped(
      join(dir, `${runId}.prepared.json`),
      MAX_PROBE_RUN_BYTES,
    );
    const p = r.ok ? parseProbeRunRecord(JSON.parse(r.text)) : null;
    return p &&
      p.runId === runId &&
      p.projectKey === key &&
      p.experimentId === exp
      ? p
      : null;
  } catch {
    return null;
  }
}

/** The valid unscored, unabandoned prepared runs in the home. */
function pendingRuns(homeReal: string): ProbeRunRecord[] {
  return allRuns(homeReal)
    .filter((r) => r.prepared && !r.scored && !r.abandoned)
    .map((r) => readPrepared(r.dir, r.runId, r.projectKey, r.experimentId))
    .filter((p): p is ProbeRunRecord => p !== null);
}

/** The one prepared run with this id (score / abandon), strictly. */
function findPrepared(
  homeReal: string,
  runId: string,
): { files: RunFiles; run: ProbeRunRecord } {
  if (!RUN_ID.test(runId))
    throw new WatchInputError(
      `--run must be a run id such as 20261125T091500123Z: ${runId}`,
    );
  const hits = allRuns(homeReal).filter((r) => r.runId === runId && r.prepared);
  if (hits.length === 0)
    throw new WatchInputError(`no prepared probe-task run ${runId}`);
  if (hits.length > 1)
    throw new WatchInputError(
      `more than one prepared probe-task run is named ${runId}`,
    );
  const files = hits[0]!;
  const run = readPrepared(
    files.dir,
    runId,
    files.projectKey,
    files.experimentId,
  );
  if (!run)
    throw new WatchInputError(
      `the prepared record of ${runId} is not a valid wall-doctor/probe-run@1 record`,
    );
  return { files, run };
}

// ---------------------------------------------------------------- prepare

export interface PrepareInput {
  experimentId: string;
  probeId: string;
  copyTo: string;
  /** "panel" for a pinned command from the dashboard panel (prepare --nonce); default "terminal". */
  runner?: Runner;
}

export interface Prepared {
  record: ProbeRunRecord;
  file: string;
  /** The copy's harness hash equals the freeze's. */
  harnessMatches: boolean;
}

/** The copy's harness files, in path order: what a listed-in-prompt task prompt lists, without singling out the rule. */
export const harnessPathsOf = (r: ProbeRunRecord): string[] =>
  r.harness.files.map((f) => f.path);

/**
 * Prepare one probe-task run (`npm run probe -- prepare`, owner-run from a
 * terminal in S3a): copy the live checkout into `copyTo`, check that the
 * harness is reproduced and the frozen rule unchanged, run the freeze's
 * checker over the copy (the pre-state), hash every copied file and write
 * wall-doctor/probe-run@1. Installs, builds, executes and runs git nothing.
 * Throws WatchInputError (a ProbeRefusal names its code) for input the owner
 * can fix (exit 2) and Error otherwise (exit 1); on any failure after the
 * copy began, the copy directory is removed again.
 */
export function prepareProbe(
  targetInput: string,
  input: PrepareInput,
  opts: ProbeOptions = {},
): Prepared {
  const bad = (m: string) => new WatchInputError(m);
  if (!EXPERIMENT_ID.test(input.experimentId))
    throw bad(`--id is not an experiment id: ${input.experimentId}`);
  if (!PROBE_ID.test(input.probeId))
    throw bad(`--probe is not a probe id: ${input.probeId}`);
  if (input.runner !== undefined && !Object.hasOwn(DELIVERY, input.runner))
    throw bad(`not a runner: ${String(input.runner)}`);
  const { info, home } = locateManual(targetInput, opts);
  const { projectDir, freeze } = requireFreeze(
    home,
    info.projectKey,
    input.experimentId,
  );
  const ddir = existingDir(
    projectDir,
    probesDirName(freeze.experimentId),
    PROBES_DIR,
    "probe definitions directory",
  );
  const pname = `${input.probeId}.json`;
  const pfile = ddir ? childPath(ddir, pname, PROBE_FILE) : undefined;
  if (!pfile || !exists(pfile))
    throw bad(
      `${freeze.experimentId} has no probe task ${input.probeId}; define it first with npm run define-probe`,
    );
  const probe = readProbeTask(pfile, pname, freeze);
  if (!probe)
    throw bad(
      `the probe task ${input.probeId} is not a valid wall-doctor/probe-task@1 record for this experiment`,
    );
  if (isStale(probe, freeze))
    throw new ProbeRefusal(
      "stale",
      `the probe task ${probe.probeId} is stale: the freeze's rule or checker no longer matches its binding, or this code's checker version moved on`,
    );
  const version = checkerVersion(freeze.checker.id)!;

  const homeReal = ensureHome(home);
  const pending = pendingRuns(homeReal);
  if (pending.length > 0)
    throw new ProbeRefusal(
      "run-in-flight",
      `a probe-task run is already prepared and not scored: ${pending[0]!.runId} (${pending[0]!.projectKey}/${pending[0]!.experimentId}/${pending[0]!.probeId}); score it or abandon it first`,
    );
  const scored = allRuns(homeReal).filter(
    (r) =>
      r.scored &&
      r.projectKey === freeze.projectKey &&
      r.experimentId === freeze.experimentId,
  );
  let held = 0;
  for (const r of scored) {
    try {
      const x = readCapped(join(r.dir, `${r.runId}.json`), MAX_PROBE_BYTES);
      const p = x.ok ? parseProbeRecord(JSON.parse(x.text)) : null;
      if (p && p.probeId === probe.probeId) held++;
    } catch {
      // not a valid record: not counted
    }
  }
  if (held >= MAX_SCORED_RUNS_PER_PROBE)
    throw new ProbeRefusal(
      "too-many-runs",
      `the probe task ${probe.probeId} already has ${MAX_SCORED_RUNS_PER_PROBE} scored runs`,
    );

  // The copy directory: directly in <home>/copies, named by the live-form rule.
  const copyTo = resolve(input.copyTo);
  if (
    copyTo !== input.copyTo.replace(/\/+$/, "") ||
    input.copyTo.split("/").includes("..")
  )
    throw bad(
      `--copy-to must be an absolute path without '..': ${input.copyTo}`,
    );
  const name = basename(copyTo);
  if (!COPY_NAME.test(name))
    throw bad(
      `--copy-to must be named <patient>-<YYYYMMDD-HHMMSS>-<4 hex>, as the Live session names copies: ${name}`,
    );
  const copies = ensureChildDir(
    homeReal,
    COPIES_AREA_NAME,
    COPIES_AREA,
    "copies area",
  );
  let parentReal: string;
  try {
    parentReal = realpathSync(dirname(copyTo));
  } catch {
    parentReal = "";
  }
  if (parentReal !== copies)
    throw bad(`--copy-to must be directly in ${copies}: ${copyTo}`);
  const copyDir = childPath(copies, name, COPY_NAME);
  const checkout = opts.checkoutDir ?? CHECKOUT;
  for (const [what, p] of [
    ["the target", info.path],
    ["the Wall Doctor checkout", checkout],
  ] as const)
    if (isInside(p, copyDir) || isInside(copyDir, p))
      throw bad(`the copy (${copyDir}) must lie outside ${what} (${p})`);
  let created = false;
  if (exists(copyDir)) {
    const real = verifyPrivateDir(copyDir, "copy directory");
    if (real !== copyDir)
      throw bad(`the copy directory is outside ${copies}: ${real}`);
    if (readdirSync(copyDir).length > 0)
      throw bad(`the copy directory exists and is not empty: ${copyDir}`);
  } else {
    ensureChildDir(copies, name, COPY_NAME, "copy directory");
    created = true;
  }
  const clean = () => {
    try {
      if (created) rmSync(copyDir, { recursive: true, force: true });
      else
        for (const n of readdirSync(copyDir))
          rmSync(join(copyDir, n), { recursive: true, force: true });
    } catch {
      // best effort: the error that led here is reported
    }
  };

  try {
    const repo = openRepo(info.path);
    const targetHarness = captureHarnessManifest(repo);
    const ruleEntry = targetHarness.files.find(
      (f) => f.path === freeze.rule.file,
    );
    if (
      !ruleEntry ||
      !("sha256" in ruleEntry) ||
      ruleEntry.sha256 !== freeze.rule.sha256
    )
      throw new ProbeRefusal(
        "rule-changed",
        `the rule file ${freeze.rule.file} is not the frozen one (${!ruleEntry ? "missing" : "sha256" in ruleEntry ? "its sha256 differs from the freeze's" : `unreadable: ${ruleEntry.unreadable}`}); a new freeze is needed`,
      );
    for (const e of targetHarness.files)
      if ("unreadable" in e)
        throw new ProbeRefusal(
          "harness-not-reproducible",
          `the harness file ${e.path} cannot be reproduced in the copy (${e.unreadable === "outside-root" ? "a link out of the repo root is never followed" : e.unreadable})`,
        );
    const listed = repo.walkNoFollow("").length;
    if (listed > MAX_COPY_FILES)
      throw new ProbeRefusal(
        "copy-too-large",
        `the target lists ${listed} files, over the ${MAX_COPY_FILES}-file cap of a probe-task copy`,
      );

    // copyRepo's semantics: no .git, no node_modules, no links.
    try {
      copyRepo(info.path, copyDir);
    } catch (e) {
      throw new Error(`the target could not be copied: ${msg(e)}`);
    }
    chmodSync(copyDir, 0o700);
    for (const e of targetHarness.files)
      if ("sha256" in e && e.symlink)
        materialiseLink(info.path, copyDir, e.path, e.sha256);

    const view = copyRepoView(copyDir);
    const harness = captureHarnessManifest(view);
    for (const t of targetHarness.files) {
      const c = harness.files.find((f) => f.path === t.path);
      if (!("sha256" in t) || !c || !("sha256" in c) || c.sha256 !== t.sha256)
        throw new ProbeRefusal(
          "harness-not-reproducible",
          `the harness file ${t.path} is not the same in the copy`,
        );
    }
    if (harness.hash !== targetHarness.hash)
      throw new ProbeRefusal(
        "harness-not-reproducible",
        "the copy's harness hash differs from the target's",
      );

    const listing = listCopy(copyDir);
    if (listing.unrecordable > 0)
      throw new ProbeRefusal(
        "copy-not-recordable",
        `${listing.unrecordable} copied file(s) have a path a record cannot carry`,
      );
    if (listing.overCap > 0)
      throw new ProbeRefusal(
        "copy-too-large",
        `the copy holds more than ${MAX_COPY_FILES} files`,
      );
    if (listing.links > 0 || listing.other > 0)
      throw new Error(
        `the copy holds ${listing.links} link(s) and ${listing.other} other entr(ies); a probe-task copy holds regular files only`,
      );

    const run = runChecker(
      view,
      { id: freeze.checker.id, version, params: freeze.checker.params },
      { timeoutMs: opts.timeoutMs },
    );
    const now = (opts.now ?? (() => new Date()))();
    const preparedAt = now.toISOString();
    const record: ProbeRunRecord = {
      schema: PROBE_RUN_SCHEMA,
      runId: runIdOf(preparedAt),
      probeId: probe.probeId,
      experimentId: freeze.experimentId,
      projectKey: freeze.projectKey,
      preparedAt,
      copyDir,
      task: { sha256: probe.task.sha256 },
      harness,
      checker: { id: PATTERN_COUNT_ID, version },
      pre: {
        perFile: run.files,
        complete: run.complete,
        omitted: run.unmeasured.length + run.omitted,
      },
      files: { count: listing.files.length, entries: listing.files },
      ...(input.runner === "panel" ? { runner: "panel" as const } : {}),
    };
    if (!parseProbeRunRecord(record))
      throw new Error("the prepared record does not match its schema");
    const text = serialise(record);
    const size = Buffer.byteLength(text, "utf8");
    if (size > MAX_PROBE_RUN_BYTES)
      throw new ProbeRefusal(
        "copy-too-large",
        `the prepared record is ${size} bytes, over the ${MAX_PROBE_RUN_BYTES}-byte cap`,
      );
    const area = ensureChildDir(
      homeReal,
      PROBES_AREA_NAME,
      PROBES_AREA,
      "probe-task area",
    );
    const pdir = ensureChildDir(
      area,
      freeze.projectKey,
      PROJECT_KEY,
      "probe-task project directory",
    );
    const edir = ensureChildDir(
      pdir,
      freeze.experimentId,
      EXPERIMENT_ID,
      "probe-task experiment directory",
    );
    const file = join(edir, `${record.runId}.prepared.json`);
    writeOnce(file, text, `a probe-task run at this millisecond`);
    return {
      record,
      file,
      harnessMatches: harness.hash === freeze.harness.hash,
    };
  } catch (e) {
    clean();
    throw e;
  }
}

// ------------------------------------------------------------------ score

export interface ScoreInput {
  runId: string;
  /**
   * "manual" for a terminal run; "ended", "stopped" or "throttled" for a
   * panel run (how the panel's task session ended). The prepared record's
   * runner decides which are allowed.
   */
  session: SessionState;
  /**
   * A declared model, or null for "unknown" (recorded as "auto"). Terminal
   * runs only: a panel run records the model pinned in the probe-worker
   * agent definition.
   */
  model: { id: string; version: string | null } | null;
  /** Panel runs only: how often the owner clicked Continue (0-3; default 0). */
  resumes?: number;
  /** Panel runs only: worker write requests rejected for being outside the copy (default 0). */
  outsideScope?: number;
}

export interface Scored {
  record: ProbeRecord;
  file: string;
  probe: ProbeTaskRecord;
  score: ProbeScore;
}

const DECLARED = /^[A-Za-z0-9][A-Za-z0-9._:@+/-]{0,99}$/;

function modelOf(m: ScoreInput["model"]): ModelDeclaration {
  if (!m || m.id === "auto") {
    if (m?.version != null)
      throw new WatchInputError(
        "--model-version needs a declared --model other than auto",
      );
    return { id: "auto", version: null, source: "unknown" };
  }
  if (!DECLARED.test(m.id))
    throw new WatchInputError(`--model is not a plain model id: ${m.id}`);
  if (m.version !== null && !DECLARED.test(m.version))
    throw new WatchInputError(
      `--model-version is not a plain version: ${m.version}`,
    );
  return { id: m.id, version: m.version, source: "declared" };
}

/**
 * The model a panel run records: the one pinned in the probe-worker agent
 * definition of this checkout (`"model"`), declared there and not verified
 * (the session list and header only ever say "auto", S3b-0 spike). A
 * missing, unreadable or "auto" model records "unknown".
 */
export function panelModel(checkoutDir: string = CHECKOUT): ModelDeclaration {
  const unknown: ModelDeclaration = {
    id: "auto",
    version: null,
    source: "unknown",
  };
  try {
    const r = readCapped(
      join(checkoutDir, ...PANEL_WORKER_AGENT_FILE.split("/")),
      64 * 1024,
    );
    if (!r.ok) return unknown;
    const v = JSON.parse(r.text) as unknown;
    const m = isObj(v) ? v.model : undefined;
    return typeof m === "string" && m !== "auto" && DECLARED.test(m)
      ? { id: m, version: null, source: "declared" }
      : unknown;
  } catch {
    return unknown;
  }
}

const PANEL_STATES = new Set<string>(["ended", "stopped", "throttled"]);

/** The session, model and change counts a score records for its run's runner, or a refusal. */
function sessionFor(
  run: ProbeRunRecord,
  input: ScoreInput,
  checkoutDir: string | undefined,
): {
  runner: Runner;
  session: ProbeRecord["session"];
  model: ModelDeclaration;
  outsideScope: number;
} {
  const runner = runnerOf(run);
  if (runner === "terminal") {
    if (input.session !== "manual")
      throw new ProbeRefusal(
        "runner-mismatch",
        `the run ${run.runId} was prepared from a terminal; score it with --session manual (ended / stopped / throttled are for runs started on the dashboard panel)`,
      );
    if (input.resumes !== undefined || input.outsideScope !== undefined)
      throw new ProbeRefusal(
        "runner-mismatch",
        "--resumes and --outside-scope are for runs started on the dashboard panel",
      );
    return {
      runner,
      session: { state: "manual", resumes: 0, source: "declared-by-owner" },
      model: modelOf(input.model),
      outsideScope: 0,
    };
  }
  if (!PANEL_STATES.has(input.session))
    throw new ProbeRefusal(
      "runner-mismatch",
      `the run ${run.runId} was started on the dashboard panel; it is scored from the panel with --session ended, stopped or throttled`,
    );
  if (input.model !== null)
    throw new ProbeRefusal(
      "runner-mismatch",
      `--model is for terminal runs; a panel run records the model pinned in ${PANEL_WORKER_AGENT_FILE}`,
    );
  const resumes = input.resumes ?? 0;
  const outsideScope = input.outsideScope ?? 0;
  if (!inRange(resumes, 0, MAX_RESUMES))
    throw new WatchInputError(
      `--resumes must be an integer from 0 to ${MAX_RESUMES}`,
    );
  if (!inRange(outsideScope, 0, MAX_OUTSIDE_SCOPE))
    throw new WatchInputError(
      `--outside-scope must be an integer from 0 to ${MAX_OUTSIDE_SCOPE}`,
    );
  return {
    runner,
    session: {
      state: input.session,
      resumes,
      source: "reported-by-panel",
    },
    model: panelModel(checkoutDir),
    outsideScope,
  };
}

/** The copy directory of a run, verified: a private real directory directly in the copies area. */
function verifiedCopy(homeReal: string, copyDir: string): string {
  const copies = existingDir(
    homeReal,
    COPIES_AREA_NAME,
    COPIES_AREA,
    "copies area",
  );
  if (!copies || dirname(copyDir) !== copies || !exists(copyDir))
    throw new WatchInputError(
      `the copy ${copyDir} is gone or not in the copies area; abandon the run with npm run probe -- abandon`,
    );
  const real = verifyPrivateDir(copyDir, "copy directory");
  if (real !== copyDir)
    throw new WatchInputError(
      `the copy directory is not a plain directory: ${real}`,
    );
  return real;
}

/**
 * Score one prepared run (`npm run probe -- score`, owner-run from a
 * terminal in S3a): re-hash the copy, recapture its harness manifest, count
 * files added / changed / deleted against the prepared list and links added
 * anywhere (never read), run the checker and write wall-doctor/probe@1
 * (measurements only; the outcome is derived when listed). The copy is kept.
 */
export function scoreProbe(input: ScoreInput, opts: ProbeOptions = {}): Scored {
  if (!STATES.has(input.session))
    throw new WatchInputError(
      `--session must be manual (a terminal run) or ended, stopped or throttled (a panel run): ${String(input.session)}`,
    );
  const home = opts.home ?? wallDoctorHome();
  if (!exists(home))
    throw new WatchInputError(`no prepared probe-task run ${input.runId}`);
  const homeReal = verifyPrivateDir(home, "Wall Doctor home");
  const { files: rf, run } = findPrepared(homeReal, input.runId);
  if (rf.scored)
    throw new WatchInputError(`the run ${run.runId} is already scored`);
  if (rf.abandoned)
    throw new WatchInputError(`the run ${run.runId} was abandoned`);
  const { runner, session, model, outsideScope } = sessionFor(
    run,
    input,
    opts.checkoutDir,
  );
  const now = (opts.now ?? (() => new Date()))();
  if (now.getTime() - Date.parse(run.preparedAt) > PREPARED_MAX_AGE_MS)
    throw new ProbeRefusal(
      "too-old",
      `the run ${run.runId} was prepared more than 7 days ago; it can only be abandoned (npm run probe -- abandon --run ${run.runId})`,
    );
  const f = requireFreeze(home, run.projectKey, run.experimentId);
  const freeze = f.freeze;
  const ddir = existingDir(
    f.projectDir,
    probesDirName(freeze.experimentId),
    PROBES_DIR,
    "probe definitions directory",
  );
  const pname = `${run.probeId}.json`;
  const probe = ddir ? readProbeTask(join(ddir, pname), pname, freeze) : null;
  if (!probe)
    throw new WatchInputError(
      `the probe task ${run.probeId} of ${run.experimentId} is gone or not valid; abandon the run`,
    );
  const version = checkerVersion(freeze.checker.id);
  if (version === undefined)
    throw new Error(`checker ${freeze.checker.id} is not available`);
  const copyDir = verifiedCopy(homeReal, run.copyDir);

  const listing = listCopy(copyDir);
  const before = new Map(run.files.entries.map((e) => [e.path, e.sha256]));
  const after = new Map(listing.files.map((e) => [e.path, e.sha256]));
  let added = 0;
  let changed = 0;
  for (const [p, h] of after) {
    const b = before.get(p);
    if (b === undefined) added++;
    else if (b !== h) changed++;
  }
  // Files over the listing cap are not known to be gone.
  let deleted = 0;
  if (listing.overCap === 0)
    for (const p of before.keys()) if (!after.has(p)) deleted++;

  const view = copyRepoView(copyDir);
  const harnessAtScore = captureHarnessManifest(view);
  const ruleAt = harnessAtScore.files.find((x) => x.path === freeze.rule.file);
  const post = runChecker(
    view,
    { id: freeze.checker.id, version, params: freeze.checker.params },
    { timeoutMs: opts.timeoutMs },
  );
  const pre = new Map(run.pre.perFile.map((x) => [x.path, x]));
  const postBy = new Map(post.files.map((x) => [x.path, x]));
  const paths = [...new Set([...pre.keys(), ...postBy.keys()])].sort();
  let perFile: ProbeFileCounts[] = [];
  for (const p of paths) {
    const a = pre.get(p);
    const b = postBy.get(p);
    if (a && b && a.sha256 === b.sha256) continue;
    // A scope file the checker could not measure after the task is not "deleted".
    if (a && !b && after.has(p)) continue;
    perFile.push({
      path: p,
      sha256: b ? b.sha256 : null,
      pre: a
        ? { opportunities: a.opportunities, violations: a.violations }
        : null,
      post: b
        ? { opportunities: b.opportunities, violations: b.violations }
        : null,
    });
  }
  const differing = perFile.length;
  perFile = perFile.slice(0, MAX_PROBE_FILES);
  // Scope files whose counts the record cannot carry: the run is incomplete.
  let dropped = differing - perFile.length;
  const omittedBase =
    run.pre.omitted +
    post.unmeasured.length +
    post.omitted +
    listing.unrecordable +
    listing.overCap +
    listing.other;
  const build = (): ProbeRecord => {
    const omitted = omittedBase + dropped;
    return {
      schema: PROBE_SCHEMA,
      evidence: "probe",
      runId: run.runId,
      probeId: run.probeId,
      experimentId: run.experimentId,
      projectKey: run.projectKey,
      preparedAt: run.preparedAt,
      scoredAt: now.toISOString(),
      copyDir: run.copyDir,
      task: { sha256: run.task.sha256 },
      rule: { file: freeze.rule.file, sha256: freeze.rule.sha256 },
      ruleAtScore: {
        sha256: ruleAt && "sha256" in ruleAt ? ruleAt.sha256 : null,
      },
      harness: { hash: run.harness.hash },
      harnessAtScore: { hash: harnessAtScore.hash },
      checker: { id: PATTERN_COUNT_ID, version },
      runner,
      delivery: DELIVERY[runner],
      session,
      model,
      changes: {
        added,
        changed,
        deleted,
        linksAdded: listing.links,
        outsideScope,
      },
      files: perFile,
      complete: omitted === 0,
      omitted,
    };
  };
  let record = build();
  let text = serialise(record);
  while (
    Buffer.byteLength(text, "utf8") > MAX_PROBE_BYTES &&
    perFile.length > 0
  ) {
    perFile = perFile.slice(0, Math.floor(perFile.length / 2));
    dropped = differing - perFile.length;
    record = build();
    text = serialise(record);
  }
  if (!parseProbeRecord(record))
    throw new Error("the probe record does not match its schema");
  const size = Buffer.byteLength(text, "utf8");
  if (size > MAX_PROBE_BYTES)
    throw new Error(
      `the probe record is ${size} bytes, over the ${MAX_PROBE_BYTES}-byte cap; nothing was written`,
    );
  const file = join(rf.dir, `${run.runId}.json`);
  writeOnce(file, text, `the scored run ${run.runId}`);
  return { record, file, probe, score: scoreProbeRun(record, probe) };
}

// ---------------------------------------------------------------- abandon

/** Abandon one prepared, unscored run (`npm run probe -- abandon`): writes `<runId>.abandoned.json`. */
export function abandonProbe(
  runId: string,
  opts: ProbeOptions = {},
): { record: ProbeAbandonedRecord; file: string; copyDir: string } {
  const home = opts.home ?? wallDoctorHome();
  if (!exists(home))
    throw new WatchInputError(`no prepared probe-task run ${runId}`);
  const homeReal = verifyPrivateDir(home, "Wall Doctor home");
  const { files: rf, run } = findPrepared(homeReal, runId);
  if (rf.scored)
    throw new WatchInputError(
      `the run ${run.runId} is already scored; it cannot be abandoned`,
    );
  if (rf.abandoned)
    throw new WatchInputError(`the run ${run.runId} is already abandoned`);
  const now = (opts.now ?? (() => new Date()))();
  const record: ProbeAbandonedRecord = {
    schema: PROBE_ABANDONED_SCHEMA,
    runId: run.runId,
    probeId: run.probeId,
    experimentId: run.experimentId,
    projectKey: run.projectKey,
    abandonedAt: now.toISOString(),
  };
  const file = join(rf.dir, `${run.runId}.abandoned.json`);
  writeOnce(file, serialise(record), `the abandoned marker of ${run.runId}`);
  return { record, file, copyDir: run.copyDir };
}

// ------------------------------------------------------------------- list

/** Which check-in harness a run's copy hash was seen under. */
export function harnessMatchOf(
  hash: string,
  freezeHash: string,
  experiment: ExperimentObservation | undefined,
): HarnessMatch {
  if (hash === freezeHash) return "freeze";
  for (const s of experiment?.segments ?? []) {
    if (s.index === 1) continue;
    if (s.harnessHash === hash) return `segment-${s.index}`;
  }
  for (const s of experiment?.segments ?? [])
    if (s.merged.some((m) => m.toHash === hash)) return `segment-${s.index}`;
  return "unseen";
}

const matchRank = (m: HarnessMatch) =>
  m === "freeze"
    ? 0
    : m === "unseen"
      ? Number.MAX_SAFE_INTEGER
      : Number(m.slice(8));

/** Group order within one harness hash: the workspace delivery first. */
const DELIVERY_RANK: Record<Delivery, number> = {
  workspace: 0,
  "listed-in-prompt": 1,
};

const COUNT_KEY: Record<Outcome, keyof ProbeGroup["counts"]> = {
  followed: "followed",
  "not-followed": "notFollowed",
  "no-opportunity": "noOpportunity",
  incomplete: "incomplete",
  invalid: "invalid",
};

/** The probeId a record file names, if it parses as JSON at all (to attribute an invalid file). */
function probeIdIn(dir: string, name: string): string | undefined {
  try {
    const r = readCapped(join(dir, name), MAX_PROBE_RUN_BYTES);
    if (!r.ok) return undefined;
    const v = JSON.parse(r.text) as unknown;
    return isObj(v) && typeof v.probeId === "string" ? v.probeId : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Every probe definition of the listed experiments, by projectKey,
 * experimentId and probeId, with its scored runs grouped by the copy's
 * harness hash at prepare (never pooled across groups) and each run's
 * outcome derived here. Read-only: nothing is created. `experiments` is
 * listExperiments' output (the segments name the harness hashes the
 * check-ins saw); it is only read, never changed.
 */
export function listProbes(opts: {
  home?: string;
  experiments: readonly ExperimentObservation[];
}): ProbeEntry[] {
  const home = opts.home ?? wallDoctorHome();
  if (!exists(home)) return [];
  const homeReal = verifyPrivateDir(home, "Wall Doctor home");
  const area = probesAreaIfAny(homeReal);
  const projects = new Set<string>();
  const perExp: {
    x: ExperimentObservation;
    freeze: FreezeRecord;
    probes: ProbeTaskRecord[];
    ignored: number;
  }[] = [];
  for (const x of opts.experiments) {
    if (!projects.has(x.projectKey)) {
      if (projects.size >= MAX_PROBE_PROJECTS) continue;
      projects.add(x.projectKey);
    }
    if (
      perExp.filter((e) => e.x.projectKey === x.projectKey).length >=
      MAX_PROBE_EXPERIMENTS_PER_PROJECT
    )
      continue;
    const f = loadFreeze(home, x.projectKey, x.experimentId);
    if (!f || typeof f === "string") continue;
    const { probes, ignored } = readProbeTasks(f.projectDir, f.freeze);
    if (probes.length === 0) continue;
    perExp.push({ x, freeze: f.freeze, probes, ignored });
  }

  const out: ProbeEntry[] = [];
  for (const { x, freeze, probes, ignored: defIgnored } of perExp) {
    const own = new Map<string, number>(probes.map((p) => [p.probeId, 0]));
    const scored = new Map<string, ProbeRecord[]>(
      probes.map((p) => [p.probeId, []]),
    );
    const pending = new Map<string, ProbeRunRecord>();
    let shared = defIgnored;
    const blame = (dir: string, name: string) => {
      const id = probeIdIn(dir, name);
      if (id !== undefined && own.has(id)) own.set(id, own.get(id)! + 1);
      else shared++;
    };
    const pdir = area
      ? existingDir(
          area,
          x.projectKey,
          PROJECT_KEY,
          "probe-task project directory",
        )
      : undefined;
    const edir = pdir
      ? existingDir(
          pdir,
          x.experimentId,
          EXPERIMENT_ID,
          "probe-task experiment directory",
        )
      : undefined;
    if (edir) {
      const names = readdirSync(edir).sort();
      const runNames = names.filter((n) => RUN_FILE.test(n));
      shared += names.length - runNames.length;
      const kept = runNames.slice(0, MAX_RUN_FILES_PER_EXPERIMENT);
      shared += runNames.length - kept.length;
      const set = new Set(kept);
      const runIds = [...new Set(kept.map((n) => RUN_FILE.exec(n)![1]!))];
      for (const runId of runIds) {
        const sName = `${runId}.json`;
        const aName = `${runId}.abandoned.json`;
        const pName = `${runId}.prepared.json`;
        if (set.has(sName)) {
          let rec: ProbeRecord | null = null;
          try {
            const r = readCapped(join(edir, sName), MAX_PROBE_BYTES);
            rec = r.ok ? parseProbeRecord(JSON.parse(r.text)) : null;
          } catch {
            rec = null;
          }
          if (
            rec &&
            rec.runId === runId &&
            rec.projectKey === x.projectKey &&
            rec.experimentId === x.experimentId &&
            scored.has(rec.probeId)
          )
            scored.get(rec.probeId)!.push(rec);
          else blame(edir, sName);
        }
        if (set.has(aName)) {
          let rec: ProbeAbandonedRecord | null = null;
          try {
            const r = readCapped(join(edir, aName), MAX_ABANDONED_BYTES);
            rec = r.ok ? parseProbeAbandonedRecord(JSON.parse(r.text)) : null;
          } catch {
            rec = null;
          }
          if (
            !rec ||
            rec.runId !== runId ||
            rec.projectKey !== x.projectKey ||
            rec.experimentId !== x.experimentId ||
            !own.has(rec.probeId)
          )
            blame(edir, aName);
        }
        if (set.has(pName) && !set.has(sName) && !set.has(aName)) {
          const rec = readPrepared(edir, runId, x.projectKey, x.experimentId);
          if (rec && own.has(rec.probeId)) {
            const cur = pending.get(rec.probeId);
            if (!cur || cur.runId < rec.runId) pending.set(rec.probeId, rec);
          } else blame(edir, pName);
        }
      }
    }

    for (const p of probes) {
      // Newest first; past the cap, older records are left out and counted.
      const runs = scored
        .get(p.probeId)!
        .sort((a, b) => (a.runId < b.runId ? 1 : a.runId > b.runId ? -1 : 0));
      const over = Math.max(0, runs.length - MAX_SCORED_RUNS_PER_PROBE);
      const groups = new Map<string, ProbeGroup>();
      for (const r of runs.slice(0, MAX_SCORED_RUNS_PER_PROBE)) {
        const s = scoreProbeRun(r, p);
        // One group per (harness hash, delivery): a harness listed in the
        // prompt is another delivery path than one loaded by the workspace.
        const gk = `${r.harness.hash}\0${r.delivery}`;
        let g = groups.get(gk);
        if (!g) {
          g = {
            harnessHash: r.harness.hash,
            delivery: r.delivery,
            matches: harnessMatchOf(r.harness.hash, freeze.harness.hash, x),
            counts: {
              followed: 0,
              notFollowed: 0,
              noOpportunity: 0,
              incomplete: 0,
              invalid: 0,
            },
            runs: [],
          };
          groups.set(gk, g);
        }
        g.counts[COUNT_KEY[s.outcome]]++;
        if (g.runs.length < MAX_RUNS_LISTED_PER_GROUP)
          g.runs.push({
            runId: r.runId,
            scoredAt: r.scoredAt,
            ...s,
            copyDir: r.copyDir,
            model: { ...r.model },
            delivery: r.delivery,
            sessionState: r.session.state,
          });
      }
      const reusedFrom = [
        ...new Set(
          perExp
            .filter(
              (o) =>
                o.x.projectKey === x.projectKey &&
                o.freeze.frozenAt < freeze.frozenAt &&
                o.probes.some((q) => q.task.sha256 === p.task.sha256),
            )
            .map((o) => o.x.experimentId),
        ),
      ].sort();
      const pend = pending.get(p.probeId);
      out.push({
        projectKey: p.projectKey,
        experimentId: p.experimentId,
        probeId: p.probeId,
        definedAt: p.definedAt,
        reason: p.reason,
        task: { ...p.task },
        expect: { ...p.expect },
        limits: { ...p.limits },
        stale: isStale(p, freeze),
        reusedFrom,
        pending: pend
          ? {
              runId: pend.runId,
              preparedAt: pend.preparedAt,
              copyDir: pend.copyDir,
            }
          : null,
        groups: [...groups.values()].sort((a, b) =>
          matchRank(a.matches) !== matchRank(b.matches)
            ? matchRank(a.matches) - matchRank(b.matches)
            : a.harnessHash !== b.harnessHash
              ? a.harnessHash < b.harnessHash
                ? -1
                : 1
              : DELIVERY_RANK[a.delivery] - DELIVERY_RANK[b.delivery],
        ),
        ignored: own.get(p.probeId)! + shared + over,
      });
    }
  }
  return out;
}

// ------------------------------------------------------------ result lines

/** The marker of an abandoned run's line and of a failed prepare / score / abandon (S3b, printed for the panel). */
export const PROBE_ABANDONED_MARKER = "WALL_DOCTOR_PROBE_ABANDONED";
export const PROBE_FAILED_MARKER = "WALL_DOCTOR_PROBE_FAILED";

// `nonce` carries the value of --nonce ("" from a terminal, so its output stays as it was).
const line = (marker: string, nonce: string, body: Record<string, unknown>) =>
  `${marker} ${JSON.stringify({ schema: PROBE_RESULT_SCHEMA, nonce, ...body })}`;

/**
 * `WALL_DOCTOR_PROBE_PREPARED {json}` on a single line. A panel run's line
 * also carries `harnessPaths`, the copy's harness files in path order, so the
 * task prompt can list them all (delivery listed-in-prompt) without singling
 * out the rule.
 */
export function probePreparedLine(p: Prepared, nonce = ""): string {
  const r = p.record;
  return line(PROBE_PREPARED_MARKER, nonce, {
    runId: r.runId,
    projectKey: r.projectKey,
    experimentId: r.experimentId,
    probeId: r.probeId,
    copyDir: r.copyDir,
    taskSha256: r.task.sha256,
    harnessHash: r.harness.hash,
    harnessMatches: p.harnessMatches,
    file: p.file,
    ...(runnerOf(r) === "panel" ? { harnessPaths: harnessPathsOf(r) } : {}),
  });
}

/** `WALL_DOCTOR_PROBE_ABANDONED {json}` on a single line. */
export function probeAbandonedLine(
  a: { record: ProbeAbandonedRecord; file: string; copyDir: string },
  nonce = "",
): string {
  return line(PROBE_ABANDONED_MARKER, nonce, {
    runId: a.record.runId,
    projectKey: a.record.projectKey,
    experimentId: a.record.experimentId,
    probeId: a.record.probeId,
    copyDir: a.copyDir,
    file: a.file,
  });
}

/** `WALL_DOCTOR_PROBE_FAILED {json}` on a single line: the step, the refusal code ("" for none) and the message. */
export function probeFailedLine(
  step: "prepare" | "score" | "abandon",
  e: unknown,
  nonce = "",
): string {
  return line(PROBE_FAILED_MARKER, nonce, {
    step,
    code: e instanceof ProbeRefusal ? e.code : "",
    error: oneLine(msg(e)),
  });
}

/** `WALL_DOCTOR_PROBE {json}` on a single line (the outcome derived as the listing derives it). */
export function probeLine(s: Scored, nonce = ""): string {
  const r = s.record;
  return line(PROBE_MARKER, nonce, {
    runId: r.runId,
    projectKey: r.projectKey,
    experimentId: r.experimentId,
    probeId: r.probeId,
    copyDir: r.copyDir,
    harnessHash: r.harness.hash,
    harnessAtScore: r.harnessAtScore.hash,
    changes: { ...r.changes },
    newOpportunities: s.score.newOpportunities,
    newViolations: s.score.newViolations,
    removedViolations: s.score.removedViolations,
    outcome: s.score.outcome,
    reasons: [...s.score.reasons],
    file: s.file,
  });
}
