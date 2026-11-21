/**
 * Repository import: shallow-clone a Git URL into a managed imports area so it
 * can be diagnosed like any local target.
 *
 * Safety:
 * - This module writes and deletes ONLY inside the imports area. Every path it
 *   creates or removes is checked to be a direct child of the area's real path.
 * - The clone is a read-only diagnosis subject: nothing here pushes, opens pull
 *   requests or sends anything back to the source repository.
 * - Only plain https URLs without credentials, query or fragment are accepted;
 *   git is restricted to the https transport, symlinks are checked out as plain
 *   files, hooks and submodules are disabled and git never prompts.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  realpathSync,
  rmSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, parse, resolve } from "node:path";

/** Prefix of the one-line JSON printed after a successful import (read by the dashboard). */
export const IMPORT_MARKER = "WALL_DOCTOR_IMPORT";
/** Prefix of the one-line JSON printed when an import fails. */
export const IMPORT_FAILED_MARKER = "WALL_DOCTOR_IMPORT_FAILED";
export const IMPORT_SCHEMA = "wall-doctor/import-result@1";

/** Default imports area. It is dedicated to imports and holds nothing else. */
export function defaultImportsDir(): string {
  return join(tmpdir(), "wall-doctor-imports");
}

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

function realArea(importsDir: string): string {
  if (!isAbsolute(importsDir))
    throw new Error(`imports area must be an absolute path: ${importsDir}`);
  const area = realpathSync(importsDir);
  if (area === parse(area).root)
    throw new Error("imports area must not be a filesystem root");
  if (!statSync(area).isDirectory())
    throw new Error(`imports area is not a directory: ${area}`);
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
  /** Imports area (absolute). Created when missing. Default: defaultImportsDir(). */
  importsDir?: string;
  git?: GitRunner;
  /** 8 lowercase hex characters; injectable for tests. */
  randomId?: () => string;
}

export interface ImportResult {
  url: string;
  name: string;
  /** Absolute real path of the clone (a direct child of the imports area). */
  path: string;
}

function tail(s: string, max = 5): string {
  return s.trimEnd().split(/\r?\n/).slice(-max).join("\n");
}

/** Shallow-clone `url` into the imports area and check that it looks like a project root. */
export function importRepository(
  input: string,
  opts: ImportOptions = {},
): ImportResult {
  const u = checkRepoUrl(input);
  if (!u.ok) throw new Error(`invalid repository URL: ${u.error}`);
  const dir = opts.importsDir ?? defaultImportsDir();
  if (!isAbsolute(dir))
    throw new Error(`imports area must be an absolute path: ${dir}`);
  mkdirSync(dir, { recursive: true });
  const area = realArea(dir);
  const id = (opts.randomId ?? (() => randomBytes(4).toString("hex")))();
  const dest = assertImportPath(area, join(area, `${u.name}-${id}`));
  if (existsSync(dest))
    throw new Error(`import directory already exists: ${dest}`);

  const git = opts.git ?? defaultGit;
  const r = git(cloneArgs(u.url, dest), GIT_ENV);
  if (r.exitCode !== 0) {
    removeInside(area, dest);
    throw new Error(`git clone failed (exit ${r.exitCode}): ${tail(r.output)}`);
  }
  let st;
  try {
    st = lstatSync(dest);
  } catch {
    throw new Error("git clone reported success but created no directory");
  }
  if (st.isSymbolicLink() || !st.isDirectory()) {
    throw new Error(`clone result is not a directory: ${dest}`);
  }
  if (!looksLikeProjectRoot(dest)) {
    removeInside(area, dest);
    throw new Error(
      "the cloned repository does not look like a project root (no package.json, README, CLAUDE.md, AGENTS.md, .kiro or .claude); it was discarded",
    );
  }
  return { url: u.url, name: u.name, path: dest };
}

/** Remove an imported clone. Rejects any path that is not an import directory inside the area. */
export function discardImport(
  p: string,
  opts: { importsDir?: string } = {},
): string {
  const area = realArea(opts.importsDir ?? defaultImportsDir());
  const safe = assertImportPath(area, p);
  if (!existsSync(safe)) throw new Error(`no such import: ${safe}`);
  removeInside(area, safe);
  return safe;
}

export interface ImportResultJson extends ImportResult {
  schema: typeof IMPORT_SCHEMA;
}

/** `WALL_DOCTOR_IMPORT {json}` on a single line. */
export function importResultLine(r: ImportResult): string {
  const json: ImportResultJson = { schema: IMPORT_SCHEMA, ...r };
  return `${IMPORT_MARKER} ${JSON.stringify(json)}`;
}

/**
 * `WALL_DOCTOR_IMPORT_FAILED {json}` on a single line. An invalid input is
 * never echoed (it may carry credentials); `url` is then empty.
 */
export function importFailedLine(url: string, error: string): string {
  const u = checkRepoUrl(url);
  return `${IMPORT_FAILED_MARKER} ${JSON.stringify({
    schema: IMPORT_SCHEMA,
    url: u.ok ? u.url : "",
    error: error.replace(/\s+/g, " ").trim(),
  })}`;
}
