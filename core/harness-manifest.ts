/**
 * The harness manifest of a live harness observation (Issue #51, S1).
 *
 * A wider set than the rules manifest (core/rules-manifest.ts), kept as its
 * own schema so the rules manifest and every project's "Rules since
 * observation start" chain stay as they are:
 *
 * - the rules-manifest set (ruleFileCandidates: `.kiro/steering/**\/*.md`
 *   plus the root CLAUDE.md / AGENTS.md);
 * - the AI-DLC memory layer, `aidlc/spaces/*\/memory/**` (AI-DLC 2.11.4's
 *   layout);
 * - `.kiro/agents/**`, `.kiro/hooks/**` and `.kiro/settings/**`.
 *
 * Entries look like rules-manifest entries: the SHA-256 and size of the raw
 * bytes (Repo.digest), or why a file has none (a link out of the repo's real
 * root is never read, sized or hashed). Symlinked directories are not
 * descended into. At most MAX_RULE_FILES entries.
 *
 * The hash (`harnessHash`) is SHA-256, lowercase hex, over the UTF-8 bytes of
 * one line per listed entry in path order (code-unit order):
 *
 *     <path> NUL <sha256> LF      for a hashed entry
 *     <path> NUL -        LF      for an unreadable entry
 *
 * Entries left out by the cap or by an unsafe path are not in the hash;
 * `complete` is false then. docs/harness-observation-notes.md carries the
 * same definition so the hash can be recomputed outside Wall Doctor.
 *
 * This module does no I/O of its own; the target is read only through Repo.
 */
import { createHash } from "node:crypto";
import { ruleFileCandidates } from "./checks/conventions.ts";
import type { Repo } from "./repo.ts";
import { MAX_RULE_FILES, isRulePath } from "./rules-manifest.ts";
import type { UnreadableReason } from "./rules-manifest.ts";

export const HARNESS_MANIFEST_SCHEMA = "wall-doctor/harness-manifest@1";
export const HARNESS_ALGORITHM = "sha256";
/** A harness manifest lists at most this many files (the rules manifest's cap). */
export const MAX_HARNESS_FILES = MAX_RULE_FILES;

export type HarnessOrigin =
  | "steering"
  | "CLAUDE.md"
  | "AGENTS.md"
  | "memory"
  | "agents"
  | "hooks"
  | "settings";

const ORIGINS = new Set<string>([
  "steering",
  "CLAUDE.md",
  "AGENTS.md",
  "memory",
  "agents",
  "hooks",
  "settings",
]);
const UNREADABLE = new Set<string>(["outside-root", "io-error", "not-regular"]);
const MEMORY = /^aidlc\/spaces\/[^/]+\/memory\/.+/;
const KIRO_DIRS = ["agents", "hooks", "settings"] as const;

export type HarnessFileEntry =
  | {
      path: string;
      origin: HarnessOrigin;
      bytes: number;
      sha256: string;
      symlink?: true;
    }
  | { path: string; origin: HarnessOrigin; unreadable: UnreadableReason };

export interface HarnessManifest {
  schema: typeof HARNESS_MANIFEST_SCHEMA;
  algorithm: typeof HARNESS_ALGORITHM;
  /** harnessHash(files). */
  hash: string;
  complete: boolean;
  omitted: number;
  /** Sorted by path in code-unit order. */
  files: HarnessFileEntry[];
}

/** Does `path` belong to `origin`'s part of the set? */
export function originMatches(origin: string, path: string): boolean {
  switch (origin) {
    case "steering":
      return path.startsWith(".kiro/steering/") && path.endsWith(".md");
    case "CLAUDE.md":
    case "AGENTS.md":
      return path === origin;
    case "memory":
      return MEMORY.test(path);
    case "agents":
    case "hooks":
    case "settings":
      return path.startsWith(`.kiro/${origin}/`);
    default:
      return false;
  }
}

const byPath = (a: { path: string }, b: { path: string }) =>
  a.path < b.path ? -1 : a.path > b.path ? 1 : 0;

/** The harness hash of manifest entries (see the module comment). */
export function harnessHash(
  files: readonly { path: string; sha256?: string }[],
): string {
  const h = createHash("sha256");
  for (const f of [...files].sort(byPath))
    h.update(`${f.path}\0${f.sha256 ?? "-"}\n`, "utf8");
  return h.digest("hex");
}

/** Every harness candidate of `repo` with its origin, sorted by path. */
export function harnessCandidates(
  repo: Repo,
): { path: string; origin: HarnessOrigin }[] {
  const out = new Map<string, HarnessOrigin>();
  for (const c of ruleFileCandidates(repo)) out.set(c.file, c.origin);
  for (const f of repo.walkNoFollow("aidlc/spaces"))
    if (MEMORY.test(f)) out.set(f, "memory");
  for (const d of KIRO_DIRS)
    for (const f of repo.walkNoFollow(`.kiro/${d}`)) out.set(f, d);
  return [...out].map(([path, origin]) => ({ path, origin })).sort(byPath);
}

/** The harness manifest of `repo` (read-only). */
export function captureHarnessManifest(repo: Repo): HarnessManifest {
  const candidates = harnessCandidates(repo);
  const kept = candidates
    .filter((c) => isRulePath(c.path))
    .slice(0, MAX_HARNESS_FILES);
  const files: HarnessFileEntry[] = kept.map(({ path, origin }) => {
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
    schema: HARNESS_MANIFEST_SCHEMA,
    algorithm: HARNESS_ALGORITHM,
    hash: harnessHash(files),
    complete: omitted === 0,
    omitted,
    files,
  };
}

// ------------------------------------------------------------- validation

const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);
const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
export const SHA256 = /^[0-9a-f]{64}$/;
const sameKeys = (o: Record<string, unknown>, keys: readonly string[]) => {
  const k = Object.keys(o);
  return k.length === keys.length && keys.every((x) => Object.hasOwn(o, x));
};

function parseEntry(v: unknown): HarnessFileEntry | null {
  if (!isObj(v) || !isRulePath(v.path) || typeof v.origin !== "string")
    return null;
  if (!ORIGINS.has(v.origin) || !originMatches(v.origin, v.path)) return null;
  const path = v.path;
  const origin = v.origin as HarnessOrigin;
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
 * A harness manifest rebuilt from its fields, or null unless it matches
 * wall-doctor/harness-manifest@1 exactly: the six keys, strict entries with
 * unique paths in code-unit order, `complete` exactly when nothing is
 * omitted, and a `hash` that recomputes from the entries.
 */
export function parseHarnessManifest(v: unknown): HarnessManifest | null {
  if (
    !isObj(v) ||
    !sameKeys(v, [
      "schema",
      "algorithm",
      "hash",
      "complete",
      "omitted",
      "files",
    ]) ||
    v.schema !== HARNESS_MANIFEST_SCHEMA ||
    v.algorithm !== HARNESS_ALGORITHM ||
    typeof v.hash !== "string" ||
    !SHA256.test(v.hash) ||
    typeof v.complete !== "boolean" ||
    !isCount(v.omitted) ||
    v.complete !== (v.omitted === 0) ||
    !Array.isArray(v.files) ||
    v.files.length > MAX_HARNESS_FILES
  )
    return null;
  const files: HarnessFileEntry[] = [];
  for (const raw of v.files as unknown[]) {
    const e = parseEntry(raw);
    if (!e) return null;
    const prev = files.at(-1);
    if (prev && !(prev.path < e.path)) return null;
    files.push(e);
  }
  if (harnessHash(files) !== v.hash) return null;
  return {
    schema: HARNESS_MANIFEST_SCHEMA,
    algorithm: HARNESS_ALGORITHM,
    hash: v.hash,
    complete: v.complete,
    omitted: v.omitted,
    files,
  };
}
