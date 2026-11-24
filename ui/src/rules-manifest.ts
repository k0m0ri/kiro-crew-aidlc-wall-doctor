// Rules manifests and rules observations on the page (Issue #121).
//
// The Bot's record-checkin writes a rules manifest into each check-in record
// (core/rules-manifest.ts): the project's rule files with the SHA-256 and
// size of their raw bytes. The page never derives anything from manifests:
// the listing (`list-checkins`) carries one rules observation per project,
// derived in core over the whole inbox, and never the manifests themselves.
//
// This module holds:
// - the strict manifest validator parseCheckinRecord (checkins.ts) uses for a
//   record's optional sixth key, mirroring core's parseRulesManifest;
// - the strict observation validator for the listing's `rules` field;
// - the observation cache, `kiro-crew-aidlc-wall-doctor.rules.v1`, replaced
//   wholesale on each adopted listing (core saw the whole inbox).
// Data intake only, like checkins.ts: nothing here becomes a command.
// No React here (tested in node).
import { PROJECT_KEY } from "./imports-area.ts";

/** Must match core/rules-manifest.ts. */
export const RULES_MANIFEST_SCHEMA = "wall-doctor/rules-manifest@1";
export const RULES_ALGORITHM = "sha256";
export const MAX_RULE_FILES = 500;
export const MAX_RULE_PATH = 512;
export const MAX_RULES_EVENTS = 20;
/** At most one observation per listed project (core/checkin.ts MAX_CHECKIN_PROJECTS). */
export const MAX_RULES_OBSERVATIONS = 200;

/** localStorage key of the adopted rules observations (a cache; the inbox is the source of truth). */
export const RULES_STORE_KEY = "kiro-crew-aidlc-wall-doctor.rules.v1";

const ROOT_FILES = new Set(["CLAUDE.md", "AGENTS.md"]);
const UNREADABLE = new Set(["outside-root", "io-error", "not-regular"]);
const CHANGES = new Set(["added", "removed", "changed"]);
const SHA256 = /^[0-9a-f]{64}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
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

/** A repo-relative POSIX path a manifest (or an event) may carry; same rule as core's isRulePath. */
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

/** A path inside the rule-file set (steering Markdown or a root CLAUDE.md / AGENTS.md). */
export const isRuleSetPath = (p: string) =>
  ROOT_FILES.has(p) || (p.startsWith(".kiro/steering/") && p.endsWith(".md"));

function isEntry(v: unknown): boolean {
  const e = obj(v);
  if (!e || !isRulePath(e.path) || typeof e.origin !== "string") return false;
  const originOk =
    e.origin === "steering"
      ? e.path.startsWith(".kiro/steering/") && e.path.endsWith(".md")
      : ROOT_FILES.has(e.origin) && e.origin === e.path;
  if (!originOk) return false;
  if (Object.hasOwn(e, "unreadable"))
    return (
      sameKeys(e, ["path", "origin", "unreadable"]) &&
      typeof e.unreadable === "string" &&
      UNREADABLE.has(e.unreadable)
    );
  const linked = Object.hasOwn(e, "symlink");
  return (
    sameKeys(
      e,
      linked
        ? ["path", "origin", "bytes", "sha256", "symlink"]
        : ["path", "origin", "bytes", "sha256"],
    ) &&
    isCount(e.bytes) &&
    typeof e.sha256 === "string" &&
    SHA256.test(e.sha256) &&
    (!linked || e.symlink === true)
  );
}

/**
 * Does `v` match wall-doctor/rules-manifest@1 exactly (core's
 * parseRulesManifest rule)? The page only validates a manifest; entries never
 * carry it.
 */
export function isRulesManifest(v: unknown): boolean {
  const m = obj(v);
  if (
    !m ||
    !sameKeys(m, ["schema", "algorithm", "complete", "omitted", "files"]) ||
    m.schema !== RULES_MANIFEST_SCHEMA ||
    m.algorithm !== RULES_ALGORITHM ||
    typeof m.complete !== "boolean" ||
    !isCount(m.omitted) ||
    m.complete !== (m.omitted === 0) ||
    !Array.isArray(m.files) ||
    m.files.length > MAX_RULE_FILES
  )
    return false;
  let prev: string | undefined;
  for (const f of m.files as unknown[]) {
    if (!isEntry(f)) return false;
    const p = (f as { path: string }).path;
    if (prev !== undefined && !(prev < p)) return false;
    prev = p;
  }
  return true;
}

// --- Observations ------------------------------------------------------------

export type RulesChange = "added" | "removed" | "changed";

export interface RulesEvent {
  path: string;
  change: RulesChange;
  /** generatedAt of the first check-in that showed the change. */
  seenAt: string;
}

/** Must match core/rules-manifest.ts RulesObservation. */
export interface RulesObservation {
  projectKey: string;
  manifestSchema: typeof RULES_MANIFEST_SCHEMA;
  observedSince: string;
  lastAt: string;
  observations: number;
  ruleFiles: number;
  events: RulesEvent[];
  eventsOmitted: number;
  incomplete: boolean;
  definitionChangedAt: string | null;
}

const OBSERVATION_KEYS = [
  "projectKey",
  "manifestSchema",
  "observedSince",
  "lastAt",
  "observations",
  "ruleFiles",
  "events",
  "eventsOmitted",
  "incomplete",
  "definitionChangedAt",
] as const;

/** One observation, rebuilt from its fields, or null unless it matches exactly. */
export function parseRulesObservation(v: unknown): RulesObservation | null {
  const o = obj(v);
  if (
    !o ||
    !sameKeys(o, OBSERVATION_KEYS) ||
    typeof o.projectKey !== "string" ||
    !PROJECT_KEY.test(o.projectKey) ||
    o.manifestSchema !== RULES_MANIFEST_SCHEMA ||
    !isIso(o.observedSince) ||
    !isIso(o.lastAt) ||
    o.lastAt < o.observedSince ||
    !isCount(o.observations) ||
    o.observations < 1 ||
    !isCount(o.ruleFiles) ||
    !Array.isArray(o.events) ||
    o.events.length > MAX_RULES_EVENTS ||
    !isCount(o.eventsOmitted) ||
    typeof o.incomplete !== "boolean" ||
    !(o.definitionChangedAt === null || isIso(o.definitionChangedAt)) ||
    (o.definitionChangedAt !== null && !o.incomplete)
  )
    return null;
  const since = o.observedSince;
  const last = o.lastAt;
  const events: RulesEvent[] = [];
  for (const raw of o.events as unknown[]) {
    const e = obj(raw);
    if (
      !e ||
      !sameKeys(e, ["path", "change", "seenAt"]) ||
      !isRulePath(e.path) ||
      !isRuleSetPath(e.path) ||
      typeof e.change !== "string" ||
      !CHANGES.has(e.change) ||
      !isIso(e.seenAt) ||
      !(e.seenAt > since && e.seenAt <= last) ||
      (events.length > 0 && e.seenAt < events.at(-1)!.seenAt)
    )
      return null;
    events.push({
      path: e.path,
      change: e.change as RulesChange,
      seenAt: e.seenAt,
    });
  }
  return {
    projectKey: o.projectKey,
    manifestSchema: RULES_MANIFEST_SCHEMA,
    observedSince: since,
    lastAt: last,
    observations: o.observations,
    ruleFiles: o.ruleFiles,
    events,
    eventsOmitted: o.eventsOmitted,
    incomplete: o.incomplete,
    definitionChangedAt: o.definitionChangedAt as string | null,
  };
}

/** The listing's `rules` field, or null unless every observation is valid and each project appears once. */
export function parseRulesObservations(v: unknown): RulesObservation[] | null {
  if (!Array.isArray(v) || v.length > MAX_RULES_OBSERVATIONS) return null;
  const out: RulesObservation[] = [];
  for (const raw of v as unknown[]) {
    const o = parseRulesObservation(raw);
    if (!o || out.some((x) => x.projectKey === o.projectKey)) return null;
    out.push(o);
  }
  return out;
}

/** A project's observation, if the adopted listing had one. */
export function rulesOf(
  observations: readonly RulesObservation[],
  projectKey: string | undefined,
): RulesObservation | undefined {
  return projectKey === undefined
    ? undefined
    : observations.find((o) => o.projectKey === projectKey);
}

// --- Cache -------------------------------------------------------------------

export interface RulesStore {
  /** The cached observations, re-validated (a malformed value is empty). */
  load(): RulesObservation[];
  save(observations: readonly RulesObservation[]): void;
  clear(): void;
}

/** Validate a stored cache value; anything malformed is empty. */
export function parseRulesCache(raw: unknown): RulesObservation[] {
  if (typeof raw !== "string") return [];
  try {
    const o = obj(JSON.parse(raw));
    if (!o || o.v !== 1) return [];
    return parseRulesObservations(o.observations) ?? [];
  } catch {
    return [];
  }
}

const serialize = (observations: readonly RulesObservation[]) =>
  JSON.stringify({ v: 1, observations });

/** A store over a Web Storage object; every failure degrades to "nothing kept". */
export function storageRulesStore(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
): RulesStore {
  const attempt = <T>(fn: (s: NonNullable<typeof storage>) => T, or: T): T => {
    try {
      return storage ? fn(storage) : or;
    } catch {
      return or;
    }
  };
  return {
    load: () => attempt((s) => parseRulesCache(s.getItem(RULES_STORE_KEY)), []),
    save: (observations) =>
      attempt(
        (s) => s.setItem(RULES_STORE_KEY, serialize(observations)),
        undefined,
      ),
    clear: () => attempt((s) => s.removeItem(RULES_STORE_KEY), undefined),
  };
}

export const memoryRulesStore = (): RulesStore => {
  let raw: string | null = null;
  return {
    load: () => parseRulesCache(raw),
    save: (observations) => {
      raw = serialize(observations);
    },
    clear: () => {
      raw = null;
    },
  };
};
