/**
 * Repository import: shallow-clone a Git URL into a managed imports area so it
 * can be diagnosed like any local target.
 *
 * Safety:
 * - This module writes and deletes ONLY inside the imports area. Every path it
 *   creates or removes is checked to be a direct child of the area's real path.
 *   The area is created with mode 0700 and must be a real directory owned by
 *   the current user and not group/world-writable on every use.
 * - The clone is a read-only diagnosis subject: nothing here pushes, opens pull
 *   requests or sends anything back to the source repository.
 * - Only plain https URLs without credentials, query or fragment, to a public
 *   host (no loopback, link-local, private or internal names), are accepted;
 *   git is restricted to the https transport, symlinks are checked out as plain
 *   files, hooks and submodules are disabled and git never prompts. URLs and
 *   `user:secret@` fragments are redacted from git output before it is shown.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
  unlinkSync,
} from "node:fs";
import { basename, dirname, isAbsolute, join, parse, resolve } from "node:path";
import { wallDoctorHome } from "./wall-doctor-home.ts";

/** Prefix of the one-line JSON printed after a successful import (read by the dashboard). */
export const IMPORT_MARKER = "WALL_DOCTOR_IMPORT";
/** Prefix of the one-line JSON printed when an import fails. */
export const IMPORT_FAILED_MARKER = "WALL_DOCTOR_IMPORT_FAILED";
export const IMPORT_SCHEMA = "wall-doctor/import-result@1";

/** Directory name of the default imports area (the panel checks result paths against it). */
export const IMPORTS_DIR_NAME = "wall-doctor-imports";

/** Environment variable that overrides the default imports area (absolute path). */
export const IMPORTS_DIR_ENV = "WALL_DOCTOR_IMPORTS_DIR";

/**
 * Default imports area. It is dedicated to imports and holds nothing else.
 * `WALL_DOCTOR_IMPORTS_DIR` wins when it is a non-empty absolute path; an empty
 * or relative value is ignored. Otherwise `<home>/wall-doctor-imports`, where
 * the home is `~/.wall-doctor` (or `WALL_DOCTOR_HOME`, see wall-doctor-home.ts).
 * It does not depend on `$TMPDIR`: on the Crew host every session has its own
 * `$TMPDIR`, so an area under it was invisible to later sessions (Issue #104).
 */
export function defaultImportsDir(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const override = env[IMPORTS_DIR_ENV];
  if (override && isAbsolute(override)) return override;
  return join(wallDoctorHome(env), IMPORTS_DIR_NAME);
}

/** Per-import nonce the panel passes with `--nonce` and the CLI echoes in its result line. */
export const NONCE = /^[0-9a-f]{16,64}$/;

// ------------------------------------------------------------------- URL

export interface RepoUrl {
  /** Normalized URL passed to git (no trailing slash). */
  url: string;
  host: string;
  /** Display name: last path segment without `.git`. */
  name: string;
}

export type UrlCheck = ({ ok: true } & RepoUrl) | { ok: false; error: string };

const URL_CHARS = /^https:\/\/[A-Za-z0-9.:/_-]+$/;
const HOST =
  /^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)*$/;
const SEGMENT = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;
const MAX_URL = 300;
const DENIED_TLDS = new Set([
  "localhost",
  "local",
  "localdomain",
  "internal",
  "lan",
  "home",
  "arpa",
]);

/**
 * Why `host` is refused, or "" when it may be cloned from. Refuses single-label
 * names, local/internal suffixes, and IPv4 literals in loopback, link-local
 * (including the 169.254.169.254 metadata address), private, CGNAT, reserved
 * and multicast ranges. Numeric hosts must be plain dotted quads, so decimal,
 * octal and hex spellings of an address are refused too. IPv6 literals never
 * reach this check (brackets are not accepted). A DNS name that resolves to a
 * private address is not detected here.
 */
export function deniedHost(host: string): string {
  const labels = host.toLowerCase().split(".");
  const tld = labels[labels.length - 1]!;
  if (/^[0-9]+$/.test(tld)) {
    if (
      labels.length !== 4 ||
      !labels.every((l) => /^(0|[1-9][0-9]{0,2})$/.test(l) && Number(l) <= 255)
    )
      return "numeric hosts must be a plain dotted IPv4 address";
    const [a, b, c] = labels.map(Number) as [number, number, number];
    const blocked =
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0 && c === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224;
    return blocked
      ? "loopback, link-local, private and reserved addresses are not accepted"
      : "";
  }
  if (labels.length < 2) return "single-label hosts are not accepted";
  if (DENIED_TLDS.has(tld))
    return "local and internal host names are not accepted";
  return "";
}

/**
 * Accept `https://host[:port]/owner/repo[.git]` (two or more path segments).
 * Rejected: other schemes, credentials, query, fragment, percent-encoding,
 * whitespace, `.`/`..` segments and segments starting with `-` or `.`.
 */
export function checkRepoUrl(input: string): UrlCheck {
  const raw = input.trim();
  const fail = (error: string): UrlCheck => ({ ok: false, error });
  if (raw === "") return fail("enter a repository URL");
  if (raw.length > MAX_URL)
    return fail(`URL is longer than ${MAX_URL} characters`);
  if (!raw.startsWith("https://"))
    return fail("only https:// URLs are accepted");
  if (!URL_CHARS.test(raw))
    return fail(
      "URL may contain only letters, digits and . : / _ - (no credentials, query, fragment or encoding)",
    );
  const rest = raw.slice("https://".length).replace(/\/+$/, "");
  const slash = rest.indexOf("/");
  if (slash < 0) return fail("URL needs an owner and a repository path");
  const authority = rest.slice(0, slash);
  const m = /^([^:]+)(?::(\d{1,5}))?$/.exec(authority);
  if (!m || !HOST.test(m[1]!)) return fail("URL host is not valid");
  const denied = deniedHost(m[1]!);
  if (denied) return fail(`URL host: ${denied}`);
  if (m[2] !== undefined && (Number(m[2]) < 1 || Number(m[2]) > 65535))
    return fail("URL port is not valid");
  const segments = rest.slice(slash + 1).split("/");
  if (segments.length < 2)
    return fail("URL needs an owner and a repository path");
  if (!segments.every((s) => SEGMENT.test(s)))
    return fail(
      "URL path segments must be plain names (no empty, '.', '..' or leading '-')",
    );
  const last = segments[segments.length - 1]!;
  const name = last.endsWith(".git") ? last.slice(0, -4) : last;
  if (!SEGMENT.test(name)) return fail("URL does not name a repository");
  return { ok: true, url: `https://${rest}`, host: m[1]!.toLowerCase(), name };
}

// ------------------------------------------------------------ confinement

/** Directory names this module creates in the area: `<name>-<8 hex>`. */
export const IMPORT_DIR_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]*-[0-9a-f]{8}$/;

/**
 * Verify the imports area and return its real path. Fails closed unless it is
 * a real directory (not a symlink), owned by the current user and not group-
 * or world-writable, so another local user cannot plant or swap a clone.
 */
export function verifyArea(importsDir: string): string {
  if (!isAbsolute(importsDir))
    throw new Error(`imports area must be an absolute path: ${importsDir}`);
  let st;
  try {
    st = lstatSync(importsDir);
  } catch {
    throw new Error(`imports area does not exist: ${importsDir}`);
  }
  if (st.isSymbolicLink() || !st.isDirectory())
    throw new Error(
      `imports area must be a real directory, not a symlink or file: ${importsDir}`,
    );
  const uid = process.getuid?.();
  if (uid !== undefined && st.uid !== uid)
    throw new Error(
      `imports area is not owned by the current user: ${importsDir}`,
    );
  if ((st.mode & 0o022) !== 0)
    throw new Error(
      `imports area is group- or world-writable (expected mode 0700): ${importsDir}`,
    );
  const area = realpathSync(importsDir);
  if (area === parse(area).root)
    throw new Error("imports area must not be a filesystem root");
  return area;
}

/**
 * Throw unless `p` is a direct child of `area` named like an import directory.
 * `area` must already be a real path. Rejects `..` segments outright, so a
 * traversal attempt fails even when it would resolve back into the area.
 */
export function assertImportPath(area: string, p: string): string {
  if (!isAbsolute(p)) throw new Error(`path must be absolute: ${p}`);
  if (p.split(/[\\/]/).includes(".."))
    throw new Error(`path must not contain '..': ${p}`);
  const abs = resolve(p);
  let parent: string;
  try {
    parent = realpathSync(dirname(abs));
  } catch {
    throw new Error(`path is outside the imports area: ${abs}`);
  }
  if (parent !== area)
    throw new Error(`path is outside the imports area: ${abs}`);
  if (!IMPORT_DIR_NAME.test(basename(abs)))
    throw new Error(`path is not an import directory: ${abs}`);
  return join(area, basename(abs));
}

/** Remove `p` only when it is an import directory inside `area` (never follows a symlink). */
function removeInside(area: string, p: string): void {
  const safe = assertImportPath(area, p);
  let st;
  try {
    st = lstatSync(safe);
  } catch {
    return; // nothing to remove
  }
  if (st.isSymbolicLink() || !st.isDirectory())
    throw new Error(`not an import directory (symlink or file): ${safe}`);
  rmSync(safe, { recursive: true, force: true });
}

/** Remove whatever a failed clone left at `p` (inside `area`): a symlink or file is unlinked, never followed. */
function removeLeftover(area: string, p: string): void {
  const safe = assertImportPath(area, p);
  let st;
  try {
    st = lstatSync(safe);
  } catch {
    return;
  }
  if (st.isSymbolicLink() || !st.isDirectory()) unlinkSync(safe);
  else rmSync(safe, { recursive: true, force: true });
}

/** Replace URLs and `user:secret@` fragments in git output (a redirect target can carry credentials). */
export function redact(s: string): string {
  return s
    .replace(/[A-Za-z][A-Za-z0-9+.-]*:\/\/[^\s'"<>]+/g, "<url>")
    .replace(/[^\s'"@/:]+:[^\s'"@/]+@/g, "<redacted>@");
}

// -------------------------------------------------------------- project root

const ROOT_FILES = [
  "package.json",
  "README.md",
  "README",
  "readme.md",
  "CLAUDE.md",
  "AGENTS.md",
  "pyproject.toml",
  "go.mod",
  "Cargo.toml",
];
const ROOT_DIRS = [".kiro", ".claude"];

/** A directory looks like a project root when it holds a manifest, a README or a harness directory. */
export function looksLikeProjectRoot(dir: string): boolean {
  const is = (rel: string, dirWanted: boolean) => {
    try {
      const st = statSync(join(dir, rel));
      return dirWanted ? st.isDirectory() : st.isFile();
    } catch {
      return false;
    }
  };
  return (
    ROOT_FILES.some((f) => is(f, false)) || ROOT_DIRS.some((d) => is(d, true))
  );
}

// --------------------------------------------------------------------- git

export type GitRunner = (
  args: string[],
  env: Record<string, string>,
) => { exitCode: number; output: string };

export const defaultGit: GitRunner = (args, env) => {
  const r = spawnSync("git", args, {
    encoding: "utf8",
    timeout: 300_000,
    maxBuffer: 16 * 1024 * 1024,
    env: { ...process.env, ...env },
  });
  return {
    exitCode: r.status ?? 1,
    output: `${r.stdout ?? ""}${r.stderr ?? ""}${r.error ? String(r.error) : ""}`,
  };
};

/** Environment for the clone: never prompt for credentials, never fetch LFS blobs. */
export const GIT_ENV: Record<string, string> = {
  GIT_TERMINAL_PROMPT: "0",
  GIT_LFS_SKIP_SMUDGE: "1",
};

/** The exact `git` arguments of a shallow, restricted clone. */
export function cloneArgs(url: string, dest: string): string[] {
  return [
    "-c",
    "protocol.allow=never",
    "-c",
    "protocol.https.allow=always",
    "-c",
    "core.symlinks=false",
    "-c",
    "core.hooksPath=/dev/null",
    // The host check is textual: never let the server redirect the clone
    // (for example to a link-local or private address).
    "-c",
    "http.followRedirects=false",
    "-c",
    "submodule.recurse=false",
    "clone",
    "--depth",
    "1",
    "--single-branch",
    "--no-tags",
    "--no-recurse-submodules",
    "--quiet",
    "--",
    url,
    dest,
  ];
}

// ------------------------------------------------------------------ import

export interface ImportOptions {
  /** Imports area (absolute). Created with mode 0700 when missing. Default: defaultImportsDir(). */
  importsDir?: string;
  git?: GitRunner;
  /** 8 lowercase hex characters; injectable for tests. */
  randomId?: () => string;
}

export interface ImportResult {
  url: string;
  name: string;
  /** Real path of the imports area the clone was made in. */
  area: string;
  /** Absolute real path of the clone (a direct child of `area`). */
  path: string;
}

function tail(s: string, max = 5): string {
  return redact(s).trimEnd().split(/\r?\n/).slice(-max).join("\n");
}

/** Create the imports area (mode 0700) when missing, then verify it. */
function ensureArea(dir: string): string {
  if (!isAbsolute(dir))
    throw new Error(`imports area must be an absolute path: ${dir}`);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return verifyArea(dir);
}

/** Shallow-clone `url` into the imports area and check that it looks like a project root. */
export function importRepository(
  input: string,
  opts: ImportOptions = {},
): ImportResult {
  const u = checkRepoUrl(input);
  if (!u.ok) throw new Error(`invalid repository URL: ${u.error}`);
  const area = ensureArea(opts.importsDir ?? defaultImportsDir());
  const id = (opts.randomId ?? (() => randomBytes(4).toString("hex")))();
  const dest = assertImportPath(area, join(area, `${u.name}-${id}`));
  if (existsSync(dest))
    throw new Error(`import directory already exists: ${dest}`);

  const git = opts.git ?? defaultGit;
  const r = git(cloneArgs(u.url, dest), GIT_ENV);
  if (r.exitCode !== 0) {
    removeLeftover(area, dest);
    throw new Error(`git clone failed (exit ${r.exitCode}): ${tail(r.output)}`);
  }
  let st;
  try {
    st = lstatSync(dest);
  } catch {
    throw new Error("git clone reported success but created no directory");
  }
  if (st.isSymbolicLink() || !st.isDirectory()) {
    removeLeftover(area, dest);
    throw new Error(
      `clone result is not a directory (symlink or file); it was removed: ${dest}`,
    );
  }
  if (!looksLikeProjectRoot(dest)) {
    removeInside(area, dest);
    throw new Error(
      "the cloned repository does not look like a project root (no package.json, README, CLAUDE.md, AGENTS.md, .kiro or .claude); it was discarded",
    );
  }
  return { url: u.url, name: u.name, area, path: dest };
}

/** Remove an imported clone. Rejects any path that is not an import directory inside the area. */
export function discardImport(
  p: string,
  opts: { importsDir?: string } = {},
): string {
  const area = verifyArea(opts.importsDir ?? defaultImportsDir());
  const safe = assertImportPath(area, p);
  if (!existsSync(safe)) throw new Error(`no such import: ${safe}`);
  removeInside(area, safe);
  return safe;
}

export interface RemovedImport {
  /** Real path of the imports area. */
  area: string;
  /** The import directory (`area/<name>-<8 hex>`). */
  path: string;
  /** Its directory name, which is also its project key (core/watch.ts). */
  name: string;
  /** False when the directory was already gone (the call is then a no-op). */
  removed: boolean;
}

/**
 * Remove an imported project's directory (dashboard delete, Issue #113).
 * Unlike discardImport, an already removed directory is not an error, so a
 * delete that failed half-way can be repeated. The path must still be an
 * import directory directly inside the verified area; a symlink or file there
 * is refused, never followed. The watch entry and check-in records are
 * cleared by the remove-import CLI (core/import-cli.ts), not here.
 */
export function removeImport(
  p: string,
  opts: { importsDir?: string } = {},
): RemovedImport {
  const area = verifyArea(opts.importsDir ?? defaultImportsDir());
  const safe = assertImportPath(area, p);
  let present = true;
  try {
    lstatSync(safe);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    present = false;
  }
  if (present) removeInside(area, safe);
  return { area, path: safe, name: basename(safe), removed: present };
}

/** Prefix of the one-line JSON printed after `npm run remove-import` (read by the dashboard). */
export const REMOVE_IMPORT_MARKER = "WALL_DOCTOR_REMOVE_IMPORT";
/** Prefix of the one-line JSON printed when a remove-import fails. */
export const REMOVE_IMPORT_FAILED_MARKER = "WALL_DOCTOR_REMOVE_IMPORT_FAILED";
export const REMOVE_IMPORT_SCHEMA = "wall-doctor/remove-import@1";

export interface RemoveImportSummary extends RemovedImport {
  /** The project key (the import's directory name). */
  projectKey: string;
  /** Was a watch registry entry dropped? (false when the registry could not be read or written) */
  watchEntry: boolean;
  /**
   * Why the watch step failed (an unreadable, corrupt or unsafe registry), or
   * null when it succeeded. The delete goes on without it.
   */
  watchError: string | null;
  /** How many check-in records were removed. */
  checkins: number;
}

/** `WALL_DOCTOR_REMOVE_IMPORT {json}` on a single line. */
export function removeImportLine(r: RemoveImportSummary, nonce = ""): string {
  return `${REMOVE_IMPORT_MARKER} ${JSON.stringify({
    schema: REMOVE_IMPORT_SCHEMA,
    nonce,
    area: r.area,
    path: r.path,
    projectKey: r.projectKey,
    removed: {
      importDir: r.removed,
      watchEntry: r.watchEntry,
      checkins: r.checkins,
    },
    watchError:
      r.watchError === null ? null : r.watchError.replace(/\s+/g, " ").trim(),
  })}`;
}

/** `WALL_DOCTOR_REMOVE_IMPORT_FAILED {json}` on a single line. */
export function removeImportFailedLine(error: string, nonce = ""): string {
  return `${REMOVE_IMPORT_FAILED_MARKER} ${JSON.stringify({
    schema: REMOVE_IMPORT_SCHEMA,
    nonce,
    error: error.replace(/\s+/g, " ").trim(),
  })}`;
}

export interface ImportResultJson extends ImportResult {
  schema: typeof IMPORT_SCHEMA;
  /** The `--nonce` the import was started with ("" when none was given). */
  nonce: string;
}

/** `WALL_DOCTOR_IMPORT {json}` on a single line. */
export function importResultLine(r: ImportResult, nonce = ""): string {
  const json: ImportResultJson = { schema: IMPORT_SCHEMA, nonce, ...r };
  return `${IMPORT_MARKER} ${JSON.stringify(json)}`;
}

/**
 * `WALL_DOCTOR_IMPORT_FAILED {json}` on a single line. An invalid input is
 * never echoed (it may carry credentials); `url` is then empty.
 */
export function importFailedLine(
  url: string,
  error: string,
  nonce = "",
): string {
  const u = checkRepoUrl(url);
  return `${IMPORT_FAILED_MARKER} ${JSON.stringify({
    schema: IMPORT_SCHEMA,
    nonce,
    url: u.ok ? u.url : "",
    error: error.replace(/\s+/g, " ").trim(),
  })}`;
}

// -------------------------------------------------------------------- list

/** Prefix of the one-line JSON listing the imported projects (read by the dashboard picker). */
export const IMPORT_LIST_MARKER = "WALL_DOCTOR_IMPORT_LIST";
/** Prefix of the one-line JSON printed when the imports area cannot be listed. */
export const IMPORT_LIST_FAILED_MARKER = "WALL_DOCTOR_IMPORT_LIST_FAILED";
export const IMPORT_LIST_SCHEMA = "wall-doctor/import-list@1";

/** Names a listed project may have: a plain path segment (no hidden entries, no spaces). */
export const PROJECT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;

export interface ImportedProject {
  /** Directory name directly under the imports area. */
  name: string;
  /** Absolute path of that directory (`area/name`). */
  path: string;
}

export interface ImportList {
  /** Real path of the imports area, or the configured path when it does not exist. */
  area: string;
  exists: boolean;
  /** Sorted by name. */
  projects: ImportedProject[];
}

/**
 * List the imported projects: the real directories directly under the imports
 * area (files, symlinks and hidden or oddly named entries are skipped; nothing
 * below the first level is read). Read-only: a missing area is reported as
 * missing, never created. An existing area must pass verifyArea.
 */
export function listImports(opts: { importsDir?: string } = {}): ImportList {
  const dir = opts.importsDir ?? defaultImportsDir();
  if (!isAbsolute(dir))
    throw new Error(`imports area must be an absolute path: ${dir}`);
  try {
    lstatSync(dir);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT")
      return { area: dir, exists: false, projects: [] };
    throw e;
  }
  const area = verifyArea(dir);
  const projects = readdirSync(area, { withFileTypes: true })
    .filter((d) => d.isDirectory() && PROJECT_NAME.test(d.name))
    .map((d) => ({ name: d.name, path: join(area, d.name) }))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return { area, exists: true, projects };
}

/** `WALL_DOCTOR_IMPORT_LIST {json}` on a single line. */
export function importListLine(l: ImportList, nonce = ""): string {
  return `${IMPORT_LIST_MARKER} ${JSON.stringify({
    schema: IMPORT_LIST_SCHEMA,
    nonce,
    ...l,
  })}`;
}

/** `WALL_DOCTOR_IMPORT_LIST_FAILED {json}` on a single line. */
export function importListFailedLine(error: string, nonce = ""): string {
  return `${IMPORT_LIST_FAILED_MARKER} ${JSON.stringify({
    schema: IMPORT_LIST_SCHEMA,
    nonce,
    error: error.replace(/\s+/g, " ").trim(),
  })}`;
}
