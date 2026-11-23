/**
 * Wall Doctor's stable per-user area, `~/.wall-doctor` (Issue #113).
 *
 * It holds the imports area (core/import.ts), the Bot watch registry
 * (`watch.json`, core/watch.ts), the check-in inbox (`checkins/`,
 * core/checkin.ts) and the frozen experiments with their observations
 * (`experiments/`, `observations/`, core/experiment.ts, Issue #51). This
 * module resolves the area once and holds the confinement helpers they share:
 * - every directory is created with mode 0700, one level at a time, and must
 *   be a real directory (never a symlink), owned by the current user and not
 *   group- or world-writable on every use;
 * - every child is named by a fixed pattern and must sit directly in its
 *   parent's real path;
 * - files are read without following a symlink and with a size cap.
 */
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  readSync,
  realpathSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, isAbsolute, join, parse } from "node:path";

/** Environment variable that overrides the Wall Doctor home (absolute path; tests use it). */
export const HOME_ENV = "WALL_DOCTOR_HOME";
/** Directory name of the default home, directly under the user's home directory. */
export const HOME_DIR_NAME = ".wall-doctor";
/** The check-in inbox, directly under the home. */
export const CHECKINS_DIR_NAME = "checkins";
/** The Bot watch registry, directly under the home. */
export const WATCH_FILE_NAME = "watch.json";
/** Frozen harness experiments (`npm run freeze-rule`, Issue #51), directly under the home. */
export const EXPERIMENTS_DIR_NAME = "experiments";
/** Their observations (written by `record-checkin`), directly under the home. */
export const OBSERVATIONS_DIR_NAME = "observations";

/**
 * The Wall Doctor home. `WALL_DOCTOR_HOME` wins when it is a non-empty
 * absolute path; an empty or relative value is ignored (the same rule as
 * `WALL_DOCTOR_IMPORTS_DIR`). Otherwise `~/.wall-doctor`.
 */
export function wallDoctorHome(env: NodeJS.ProcessEnv = process.env): string {
  const override = env[HOME_ENV];
  if (override && isAbsolute(override)) return override;
  return join(homedir(), HOME_DIR_NAME);
}

/** `<home>/checkins` (not checked; see ensureChildDir / verifyPrivateDir). */
export const checkinsDir = (home: string) => join(home, CHECKINS_DIR_NAME);
/** `<home>/watch.json` (not checked). */
export const watchFile = (home: string) => join(home, WATCH_FILE_NAME);
/** `<home>/experiments` (not checked). */
export const experimentsDir = (home: string) =>
  join(home, EXPERIMENTS_DIR_NAME);
/** `<home>/observations` (not checked). */
export const observationsDir = (home: string) =>
  join(home, OBSERVATIONS_DIR_NAME);

/**
 * Verify a Wall Doctor directory and return its real path. Fails closed unless
 * it is a real directory (not a symlink), owned by the current user and not
 * group- or world-writable, so another local user cannot plant or swap files.
 */
export function verifyPrivateDir(dir: string, label: string): string {
  if (!isAbsolute(dir))
    throw new Error(`${label} must be an absolute path: ${dir}`);
  let st;
  try {
    st = lstatSync(dir);
  } catch {
    throw new Error(`${label} does not exist: ${dir}`);
  }
  if (st.isSymbolicLink() || !st.isDirectory())
    throw new Error(
      `${label} must be a real directory, not a symlink or file: ${dir}`,
    );
  const uid = process.getuid?.();
  if (uid !== undefined && st.uid !== uid)
    throw new Error(`${label} is not owned by the current user: ${dir}`);
  if ((st.mode & 0o022) !== 0)
    throw new Error(
      `${label} is group- or world-writable (expected mode 0700): ${dir}`,
    );
  const real = realpathSync(dir);
  if (real === parse(real).root)
    throw new Error(`${label} must not be a filesystem root`);
  return real;
}

/**
 * Does `dir` exist at all (lstat, so a dangling symlink counts as existing and
 * is then refused by verifyPrivateDir)? Errors other than ENOENT are thrown.
 */
export function exists(dir: string): boolean {
  try {
    lstatSync(dir);
    return true;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw e;
  }
}

/** Create the home (mode 0700) when missing, then verify it. Returns its real path. */
export function ensureHome(home: string): string {
  if (!isAbsolute(home))
    throw new Error(`Wall Doctor home must be an absolute path: ${home}`);
  mkdirSync(home, { recursive: true, mode: 0o700 });
  return verifyPrivateDir(home, "Wall Doctor home");
}

/**
 * The path of child `name` directly in `parent` (a real path). Throws unless
 * `name` matches `pattern` and is a single plain segment.
 */
export function childPath(
  parent: string,
  name: string,
  pattern: RegExp,
): string {
  if (
    name === "" ||
    name === "." ||
    name === ".." ||
    name.includes("/") ||
    name.includes("\\") ||
    !pattern.test(name)
  )
    throw new Error(`not a valid name here: ${JSON.stringify(name)}`);
  const p = join(parent, name);
  if (basename(p) !== name) throw new Error(`not a valid name here: ${name}`);
  return p;
}

/**
 * Create directory `name` directly in `parent` (a verified real path) with
 * mode 0700 when missing (never recursively, so a symlink on the way is never
 * followed), then verify it and that its real path is still directly in
 * `parent`. Returns that real path.
 */
export function ensureChildDir(
  parent: string,
  name: string,
  pattern: RegExp,
  label: string,
): string {
  const p = childPath(parent, name, pattern);
  try {
    mkdirSync(p, { mode: 0o700 });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
  }
  const real = verifyPrivateDir(p, label);
  if (real !== p) throw new Error(`${label} is outside ${parent}: ${real}`);
  return real;
}

export type ReadResult =
  | { ok: true; text: string }
  | { ok: false; reason: "missing" | "symlink" | "not-file" | "oversized" };

/**
 * Read a regular file without following a symlink at its last component,
 * refusing it when it is larger than `maxBytes`. The size is checked on the
 * opened descriptor, so a file swapped after the check cannot be read past
 * the cap.
 */
export function readCapped(path: string, maxBytes: number): ReadResult {
  let st;
  try {
    st = lstatSync(path);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT")
      return { ok: false, reason: "missing" };
    throw e;
  }
  if (st.isSymbolicLink()) return { ok: false, reason: "symlink" };
  if (!st.isFile()) return { ok: false, reason: "not-file" };
  let fd: number;
  try {
    fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code === "ELOOP") return { ok: false, reason: "symlink" };
    if (code === "ENOENT") return { ok: false, reason: "missing" };
    throw e;
  }
  try {
    const f = fstatSync(fd);
    if (!f.isFile()) return { ok: false, reason: "not-file" };
    if (f.size > maxBytes) return { ok: false, reason: "oversized" };
    const buf = Buffer.alloc(maxBytes + 1);
    let n = 0;
    for (;;) {
      const r = readSync(fd, buf, n, buf.length - n, null);
      if (r === 0) break;
      n += r;
      if (n > maxBytes) return { ok: false, reason: "oversized" };
    }
    return { ok: true, text: buf.subarray(0, n).toString("utf8") };
  } finally {
    closeSync(fd);
  }
}

/** ISO 8601 UTC timestamps exactly as `Date.prototype.toISOString` prints them. */
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
export function isIsoTimestamp(v: unknown): v is string {
  if (typeof v !== "string" || !ISO.test(v)) return false;
  const d = new Date(v);
  return !Number.isNaN(d.getTime()) && d.toISOString() === v;
}

/** Per-request nonce the panel passes with `--nonce` and the CLI echoes (same rule as core/import.ts). */
export const NONCE = /^[0-9a-f]{16,64}$/;

/** One-line error text for a result line. */
export const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
