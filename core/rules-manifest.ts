/**
 * The rules manifest in check-in records, and the rule changes derived from
 * them (Issue #121).
 *
 * Wall Doctor knows nothing about a project's past. From the first check-in
 * record that carries a manifest onward, it observes the project's rule files
 * (the set ruleFileCandidates defines: `.kiro/steering/**\/*.md` plus the root
 * CLAUDE.md / AGENTS.md) through its own ledger, the check-in inbox:
 *
 * - captureRulesManifest(repo): one entry per rule file with the SHA-256 and
 *   size of its raw bytes (Repo.digest), or why it could not be read. Paths,
 *   sizes and hashes only: no content.
 * - parseRulesManifest(v): the strict validator both record parsers use.
 * - deriveRulesObservation(records): added / removed / changed rule files
 *   between consecutive manifests of one project, anchored to the first one.
 *
 * Report-only: nothing here feeds the diagnosis, scoring, verdicts or
 * snapshots. No command is executed and no git history is read. This module
 * does no I/O of its own; the target is read only through Repo.
 */
import {
  ROOT_CONVENTION_FILES,
  ruleFileCandidates,
} from "./checks/conventions.ts";
import type { ConventionOrigin } from "./checks/conventions.ts";
import type { Repo } from "./repo.ts";

export const RULES_MANIFEST_SCHEMA = "wall-doctor/rules-manifest@1";
export const RULES_ALGORITHM = "sha256";
/** A manifest lists at most this many files; the rest are counted as omitted. */
export const MAX_RULE_FILES = 500;
/** Longest path a manifest entry may carry (UTF-16 code units). */
export const MAX_RULE_PATH = 512;
/** The derivation reads at most this many records per project (about ten years weekly). */
export const MAX_RULES_HISTORY = 520;
/** An observation carries at most this many events, newest kept. */
export const MAX_RULES_EVENTS = 20;

const STEERING_PREFIX = ".kiro/steering/";

export type UnreadableReason = "outside-root" | "io-error" | "not-regular";
const UNREADABLE = new Set<string>(["outside-root", "io-error", "not-regular"]);
const ORIGINS = new Set<string>(["steering", ...ROOT_CONVENTION_FILES]);

export type RulesFileEntry =
  | {
      path: string;
      origin: ConventionOrigin;
      bytes: number;
      sha256: string;
      symlink?: true;
    }
  | { path: string; origin: ConventionOrigin; unreadable: UnreadableReason };

export interface RulesManifest {
  schema: typeof RULES_MANIFEST_SCHEMA;
  algorithm: typeof RULES_ALGORITHM;
  /** False when files were left out (the cap, an unlistable path, a degraded record). */
  complete: boolean;
  /** How many rule files are not in `files`. */
  omitted: number;
  /** Sorted by path in code-unit order. */
  files: RulesFileEntry[];
}

// ------------------------------------------------------------------ paths

// C0 and C1 controls, DEL, and the bidi marks / embeddings / overrides /
// isolates, so a planted file name cannot spoof the dashboard line.
const UNSAFE_CHARS =
  /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;

/** A repo-relative POSIX path a manifest may carry. */
export function isRulePath(v: unknown): v is string {
  return (
    typeof v === "string" &&
    v.length > 0 &&
    v.length <= MAX_RULE_PATH &&
    !v.startsWith("/") &&
    !UNSAFE_CHARS.test(v) &&
    v.split("/").every((s) => s !== "" && s !== "." && s !== "..")
  );
}

const originMatches = (origin: string, path: string) =>
  origin === "steering"
    ? path.startsWith(STEERING_PREFIX) && path.endsWith(".md")
    : origin === path;

const byPath = (a: { path: string }, b: { path: string }) =>
  a.path < b.path ? -1 : a.path > b.path ? 1 : 0;

// ---------------------------------------------------------------- capture

/**
 * The rules manifest of `repo`: every rule-file candidate, sorted by path in
 * code-unit order, each hashed over its raw bytes or marked unreadable. Over
 * MAX_RULE_FILES, or with a path the manifest cannot carry (too long, control
 * or bidi characters), the rest is counted in `omitted` and `complete` is
 * false. Symlinked directories under `.kiro/steering` are not descended into.
 */
export function captureRulesManifest(repo: Repo): RulesManifest {
  const candidates = ruleFileCandidates(repo)
    .map((c) => ({ path: c.file, origin: c.origin }))
    .sort(byPath);
  const listable = candidates.filter((c) => isRulePath(c.path));
  const kept = listable.slice(0, MAX_RULE_FILES);
  const files: RulesFileEntry[] = kept.map(({ path, origin }) => {
    const d = repo.digest(path);
    if (!d.ok) return { path, origin, unreadable: d.reason };
    return {
      path,
      origin,
      bytes: d.bytes,
      sha256: d.sha256,
      ...(d.symlink ? { symlink: true as const } : {}),
    };
  });
  const omitted = candidates.length - files.length;
  return {
    schema: RULES_MANIFEST_SCHEMA,
    algorithm: RULES_ALGORITHM,
    complete: omitted === 0,
    omitted,
    files,
  };
}

/** The same manifest with no entries: every file counted as omitted (for a record over the size cap). */
export function degradeRulesManifest(m: RulesManifest): RulesManifest {
  const total = m.files.length + m.omitted;
  return {
    schema: m.schema,
    algorithm: m.algorithm,
    complete: total === 0,
    omitted: total,
    files: [],
  };
}

// ------------------------------------------------------------- validation

const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);
const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const SHA256 = /^[0-9a-f]{64}$/;
const sameKeys = (o: Record<string, unknown>, keys: readonly string[]) => {
  const k = Object.keys(o);
  return k.length === keys.length && keys.every((x) => Object.hasOwn(o, x));
};

function parseEntry(v: unknown): RulesFileEntry | null {
  if (!isObj(v) || !isRulePath(v.path) || typeof v.origin !== "string")
    return null;
  if (!ORIGINS.has(v.origin) || !originMatches(v.origin, v.path)) return null;
  const path = v.path;
  const origin = v.origin as ConventionOrigin;
  if (Object.hasOwn(v, "unreadable")) {
    if (
      !sameKeys(v, ["path", "origin", "unreadable"]) ||
      typeof v.unreadable !== "string" ||
      !UNREADABLE.has(v.unreadable)
    )
      return null;
    return { path, origin, unreadable: v.unreadable as UnreadableReason };
  }
  const linked = Object.hasOwn(v, "symlink");
  if (
    !sameKeys(
      v,
      linked
        ? ["path", "origin", "bytes", "sha256", "symlink"]
        : ["path", "origin", "bytes", "sha256"],
    ) ||
    !isCount(v.bytes) ||
    typeof v.sha256 !== "string" ||
    !SHA256.test(v.sha256) ||
    (linked && v.symlink !== true)
  )
    return null;
  return {
    path,
    origin,
    bytes: v.bytes,
    sha256: v.sha256,
    ...(linked ? { symlink: true as const } : {}),
  };
}

/**
 * A rules manifest, rebuilt from its fields, or null unless it matches
 * wall-doctor/rules-manifest@1 exactly: the five keys, at most MAX_RULE_FILES
 * entries with strict key sets, unique paths in code-unit order, and
 * `complete` exactly when nothing is omitted. Unknown keys reject it.
 */
export function parseRulesManifest(v: unknown): RulesManifest | null {
  if (
    !isObj(v) ||
    !sameKeys(v, ["schema", "algorithm", "complete", "omitted", "files"]) ||
    v.schema !== RULES_MANIFEST_SCHEMA ||
    v.algorithm !== RULES_ALGORITHM ||
    typeof v.complete !== "boolean" ||
    !isCount(v.omitted) ||
    v.complete !== (v.omitted === 0) ||
    !Array.isArray(v.files) ||
    v.files.length > MAX_RULE_FILES
  )
    return null;
  const files: RulesFileEntry[] = [];
  for (const raw of v.files as unknown[]) {
    const e = parseEntry(raw);
    if (!e) return null;
    const prev = files.at(-1);
    if (prev && !(prev.path < e.path)) return null;
    files.push(e);
  }
  return {
    schema: RULES_MANIFEST_SCHEMA,
    algorithm: RULES_ALGORITHM,
    complete: v.complete,
    omitted: v.omitted,
    files,
  };
}

// ------------------------------------------------------------- derivation

export type RulesChange = "added" | "removed" | "changed";

export interface RulesEvent {
  path: string;
  change: RulesChange;
  /** diagnosis.generatedAt of the first check-in that showed the change. */
  seenAt: string;
}

/** What the listing carries per project (never the manifests themselves). */
export interface RulesObservation {
  projectKey: string;
  /** The manifest schema the observation compared. */
  manifestSchema: typeof RULES_MANIFEST_SCHEMA;
  /** diagnosis.generatedAt of the baseline: the first manifest-bearing record read. */
  observedSince: string;
  /** diagnosis.generatedAt of the last record compared. */
  lastAt: string;
  /** How many manifests were compared (the baseline included). */
  observations: number;
  /** Rule files in the last compared manifest (listed plus omitted). */
  ruleFiles: number;
  /** Oldest first, at most MAX_RULES_EVENTS (the newest kept). */
  events: RulesEvent[];
  /** Older events left out by the cap. */
  eventsOmitted: number;
  /**
   * Not every change can be shown: a manifest in the chain was incomplete or
   * had unreadable entries, the history was longer than what was read, or the
   * manifest schema changed.
   */
  incomplete: boolean;
  /** generatedAt of the first record with a different manifest schema; comparison stopped before it. */
  definitionChangedAt: string | null;
}

/** The part of a check-in record the derivation reads. */
export interface RulesRecord {
  projectKey: string;
  diagnosis: { generatedAt: string };
  rules?: RulesManifest;
}

/**
 * Rule changes of one project across its check-in records, in file-name order
 * (the caller's; listCheckins sorts by file name, never by recordedAt).
 *
 * - Records without a manifest are not observations: they neither start the
 *   baseline nor break the chain. Absent is not empty: `files: []` is a real
 *   baseline. No manifest-bearing record gives null.
 * - Baseline: the first manifest-bearing record (of the newest
 *   MAX_RULES_HISTORY; beyond that, `incomplete`). It produces no events.
 * - Each consecutive pair (prev, next), with seenAt = next's generatedAt:
 *   added: a path next lists that is not known, once some manifest in the
 *   chain was complete (before that an unknown path may just have been
 *   omitted); removed: a known path next does not list, only when next is
 *   complete; changed: a known path whose hash in next differs from its last
 *   known hash (size alone never counts). An unreadable entry has no hash: it
 *   keeps the path known and its last known hash, so it is never reported as
 *   changed or removed.
 * - Only manifests with the baseline's schema are compared: the first record
 *   with another schema ends the comparison (definitionChangedAt).
 */
export function deriveRulesObservation(
  records: readonly RulesRecord[],
  opts: { truncated?: boolean } = {},
): RulesObservation | null {
  let chain = records.filter(
    (r): r is RulesRecord & { rules: RulesManifest } => r.rules !== undefined,
  );
  let incomplete = opts.truncated === true;
  if (chain.length > MAX_RULES_HISTORY) {
    chain = chain.slice(-MAX_RULES_HISTORY);
    incomplete = true;
  }
  const base = chain[0];
  if (!base) return null;
  const gaps = (m: RulesManifest) =>
    !m.complete || m.files.some((f) => "unreadable" in f);
  const hashOf = (f: RulesFileEntry) => ("sha256" in f ? f.sha256 : undefined);

  const known = new Map<string, string | undefined>();
  for (const f of base.rules.files) known.set(f.path, hashOf(f));
  let sawComplete = base.rules.complete;
  if (gaps(base.rules)) incomplete = true;
  let last = base;
  let observations = 1;
  let definitionChangedAt: string | null = null;
  const events: RulesEvent[] = [];
  for (const next of chain.slice(1)) {
    const m = next.rules;
    const seenAt = next.diagnosis.generatedAt;
    if (m.schema !== base.rules.schema) {
      definitionChangedAt = seenAt;
      incomplete = true;
      break;
    }
    if (gaps(m)) incomplete = true;
    const pair: RulesEvent[] = [];
    const listed = new Set<string>();
    for (const f of m.files) {
      listed.add(f.path);
      const h = hashOf(f);
      if (!known.has(f.path)) {
        if (sawComplete) pair.push({ path: f.path, change: "added", seenAt });
        known.set(f.path, h);
        continue;
      }
      if (h === undefined) continue;
      const prev = known.get(f.path);
      if (prev !== undefined && prev !== h)
        pair.push({ path: f.path, change: "changed", seenAt });
      known.set(f.path, h);
    }
    if (m.complete) {
      for (const p of [...known.keys()])
        if (!listed.has(p)) {
          pair.push({ path: p, change: "removed", seenAt });
          known.delete(p);
        }
      sawComplete = true;
    }
    events.push(...pair.sort(byPath));
    last = next;
    observations++;
  }
  const eventsOmitted = Math.max(0, events.length - MAX_RULES_EVENTS);
  return {
    projectKey: base.projectKey,
    manifestSchema: base.rules.schema,
    observedSince: base.diagnosis.generatedAt,
    lastAt: last.diagnosis.generatedAt,
    observations,
    ruleFiles: last.rules.files.length + last.rules.omitted,
    events: events.slice(eventsOmitted),
    eventsOmitted,
    incomplete,
    definitionChangedAt,
  };
}
