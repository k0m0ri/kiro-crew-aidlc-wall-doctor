/**
 * The Bot watch registry, `~/.wall-doctor/watch.json` (Issue #113).
 *
 * The dashboard is the only writer: it runs `npm run watch -- add|set ...`
 * after a panel approval. The wall-doctor Bot only reads the file at each
 * weekly check-in and checks exactly the entries with `watched: true`. The
 * registry is data: it never grants treatment rights and nothing in it is
 * ever run as a command.
 *
 * Safety:
 * - The file lives directly in the verified Wall Doctor home (a real
 *   directory, mode 0700, owned by the current user; see wall-doctor-home.ts).
 * - It is read without following a symlink and with a size cap, and parsed
 *   strictly: a file that does not match the schema exactly is refused, never
 *   repaired or overwritten.
 * - Writes are atomic: the new content goes to a fresh temp file in the home
 *   (exclusive create, mode 0600), which is then renamed over `watch.json`.
 *   A failed write leaves the previous file untouched and removes the temp.
 */
import { createHash, randomBytes } from "node:crypto";
import {
  closeSync,
  fsyncSync,
  openSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeSync,
} from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { isInside } from "./cli.ts";
import {
  IMPORT_DIR_NAME,
  checkRepoUrl,
  defaultImportsDir,
  verifyArea,
} from "./import.ts";
import {
  WATCH_FILE_NAME,
  ensureHome,
  exists,
  isIsoTimestamp,
  oneLine,
  readCapped,
  verifyPrivateDir,
  wallDoctorHome,
  watchFile,
} from "./wall-doctor-home.ts";

export const WATCH_SCHEMA = "wall-doctor/watch@1";
/** Prefix of the one-line JSON printed after every watch command (read by the dashboard). */
export const WATCH_MARKER = "WALL_DOCTOR_WATCH";
/** Prefix of the one-line JSON printed when a watch command fails. */
export const WATCH_FAILED_MARKER = "WALL_DOCTOR_WATCH_FAILED";
export const WATCH_RESULT_SCHEMA = "wall-doctor/watch-result@1";

/** Project keys: one plain path segment (an import's directory name, or a manual slug). */
export const PROJECT_KEY = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;
/** Paths the registry may hold: the same character set the panel accepts for a patient. */
export const SAFE_PATH = /^\/[A-Za-z0-9._/-]+$/;
/** Larger registry files are refused. */
export const MAX_WATCH_BYTES = 256 * 1024;
/** A registry with more entries is refused, and `add` stops there. */
export const MAX_WATCH_PROJECTS = 200;

export type WatchSource = "import" | "manual";
export type WatchAction = "add" | "set" | "remove" | "list";

export interface WatchEntry {
  /** Same key as the check-in inbox (`checkins/<projectKey>/`); unique in the registry. */
  projectKey: string;
  /** Absolute real path of the patient (read-only). */
  path: string;
  /** Display name. */
  name: string;
  /** "import": a clone in the imports area; "manual": any other local project. */
  source: WatchSource;
  /** Imports only: the clone's origin URL when it passes checkRepoUrl, else null. */
  repoUrl: string | null;
  /** When the registry entry was created. */
  addedAt: string;
  /** generatedAt of the adopted diagnosis that triggered registration, or null. */
  firstDiagnosisAt: string | null;
  /** The opt-out flag: false keeps the project and its results, and the Bot skips it. */
  watched: boolean;
  /** Set when `watched` flips to false; null while watched. */
  optedOutAt: string | null;
}

export interface WatchRegistry {
  schema: typeof WATCH_SCHEMA;
  updatedAt: string;
  projects: WatchEntry[];
}

/** A rejected input (bad path, unknown key, ...): the CLI exits 2, not 1. */
export class WatchInputError extends Error {}

// ------------------------------------------------------------------ parse

const ENTRY_KEYS = [
  "projectKey",
  "path",
  "name",
  "source",
  "repoUrl",
  "addedAt",
  "firstDiagnosisAt",
  "watched",
  "optedOutAt",
] as const;

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);

const cleanPath = (p: unknown): p is string =>
  typeof p === "string" &&
  SAFE_PATH.test(p) &&
  !p.split("/").includes("..") &&
  !p.split("/").includes(".") &&
  (p === "/" || !p.endsWith("/"));

const sameKeys = (o: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(o).length === keys.length && keys.every((k) => k in o);

/** One entry, or a message saying why it is refused. */
function entryOf(v: unknown, i: number): WatchEntry | string {
  const at = `projects[${i}]`;
  if (!isPlainObject(v) || !sameKeys(v, ENTRY_KEYS))
    return `${at}: expected exactly the fields ${ENTRY_KEYS.join(", ")}`;
  if (typeof v.projectKey !== "string" || !PROJECT_KEY.test(v.projectKey))
    return `${at}.projectKey is not a valid project key`;
  if (!cleanPath(v.path) || v.path === "/")
    return `${at}.path must be a plain absolute path`;
  if (typeof v.name !== "string" || v.name === "" || v.name.length > 200)
    return `${at}.name must be a non-empty string`;
  if (v.source !== "import" && v.source !== "manual")
    return `${at}.source must be "import" or "manual"`;
  if (v.repoUrl !== null) {
    if (typeof v.repoUrl !== "string" || v.source !== "import")
      return `${at}.repoUrl must be null except for imports`;
    const u = checkRepoUrl(v.repoUrl);
    if (!u.ok || u.url !== v.repoUrl)
      return `${at}.repoUrl is not a plain https repository URL`;
  }
  if (!isIsoTimestamp(v.addedAt)) return `${at}.addedAt is not a timestamp`;
  if (v.firstDiagnosisAt !== null && !isIsoTimestamp(v.firstDiagnosisAt))
    return `${at}.firstDiagnosisAt is not a timestamp or null`;
  if (typeof v.watched !== "boolean") return `${at}.watched must be a boolean`;
  if (v.watched ? v.optedOutAt !== null : !isIsoTimestamp(v.optedOutAt))
    return `${at}.optedOutAt must be null while watched and a timestamp after an opt-out`;
  return {
    projectKey: v.projectKey,
    path: v.path,
    name: v.name,
    source: v.source,
    repoUrl: v.repoUrl,
    addedAt: v.addedAt,
    firstDiagnosisAt: v.firstDiagnosisAt,
    watched: v.watched,
    optedOutAt: v.optedOutAt as string | null,
  };
}

/**
 * Validate a parsed registry. Throws unless it matches wall-doctor/watch@1
 * exactly: the schema, typed fields, no unknown fields, unique project keys.
 */
export function parseRegistry(v: unknown): WatchRegistry {
  if (!isPlainObject(v) || !sameKeys(v, ["schema", "updatedAt", "projects"]))
    throw new Error(
      "watch registry: expected exactly the fields schema, updatedAt, projects",
    );
  if (v.schema !== WATCH_SCHEMA)
    throw new Error(`watch registry: schema is not ${WATCH_SCHEMA}`);
  if (!isIsoTimestamp(v.updatedAt))
    throw new Error("watch registry: updatedAt is not a timestamp");
  if (!Array.isArray(v.projects))
    throw new Error("watch registry: projects must be an array");
  if (v.projects.length > MAX_WATCH_PROJECTS)
    throw new Error(`watch registry: more than ${MAX_WATCH_PROJECTS} projects`);
  const projects: WatchEntry[] = [];
  const seen = new Set<string>();
  v.projects.forEach((p, i) => {
    const e = entryOf(p, i);
    if (typeof e === "string") throw new Error(`watch registry: ${e}`);
    if (seen.has(e.projectKey))
      throw new Error(`watch registry: duplicate projectKey ${e.projectKey}`);
    seen.add(e.projectKey);
    projects.push(e);
  });
  return { schema: WATCH_SCHEMA, updatedAt: v.updatedAt, projects };
}

// ---------------------------------------------------------------- project

export interface ProjectInfo {
  projectKey: string;
  /** Absolute real path. */
  path: string;
  name: string;
  source: WatchSource;
  repoUrl: string | null;
}

/**
 * The project key of a manual (non-import) project: a slug of its absolute
 * real path plus 8 hex characters of the path's SHA-256, so two paths that
 * slug alike still get different keys.
 */
export function manualProjectKey(realPath: string): string {
  const slug = realPath
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(-80)
    .replace(/^[-.]+/, "");
  const hash = createHash("sha256").update(realPath).digest("hex").slice(0, 8);
  return `${slug || "project"}-${hash}`;
}

/** origin URL from a clone's `.git/config` when it passes checkRepoUrl, else null. */
export function originUrl(dir: string): string | null {
  const r = readCapped(join(dir, ".git", "config"), 64 * 1024);
  if (!r.ok) return null;
  let inOrigin = false;
  for (const raw of r.text.split(/\r?\n/)) {
    const line = raw.trim();
    const section = /^\[\s*([^\]]*?)\s*\]$/.exec(line);
    if (section) {
      inOrigin = /^remote\s+"origin"$/.test(section[1]!);
      continue;
    }
    const m = inOrigin ? /^url\s*=\s*(\S+)$/.exec(line) : null;
    if (m) {
      const u = checkRepoUrl(m[1]!);
      return u.ok ? u.url : null;
    }
  }
  return null;
}

export interface LocateOptions {
  /** Wall Doctor home (absolute). Default: wallDoctorHome(). */
  home?: string;
  /** Imports area (absolute). Default: defaultImportsDir(). */
  importsDir?: string;
}

/**
 * Identify a patient: its real path, project key, display name and source.
 * A real directory directly in the (verified) imports area named like an
 * import is an "import" keyed by its directory name. Any other directory is
 * "manual", keyed by manualProjectKey, unless it lies inside Wall Doctor's own
 * home or imports area (those are refused). Nothing is written.
 */
export function describeProject(
  p: string,
  opts: LocateOptions = {},
): ProjectInfo {
  if (p.split(/[\\/]/).includes(".."))
    throw new WatchInputError(`path must not contain '..': ${p}`);
  let real: string;
  try {
    real = realpathSync(resolve(p));
    if (!statSync(real).isDirectory()) throw new Error("not a directory");
  } catch {
    throw new WatchInputError(
      `project path is not a readable directory: ${resolve(p)}`,
    );
  }
  if (!cleanPath(real) || real === "/")
    throw new WatchInputError(
      `project path may contain only letters, digits and . _ - /: ${real}`,
    );
  const importsDir = opts.importsDir ?? defaultImportsDir();
  const home = opts.home ?? wallDoctorHome();
  let area: string | undefined;
  if (exists(importsDir)) {
    area = verifyArea(importsDir);
    if (dirname(real) === area && IMPORT_DIR_NAME.test(basename(real))) {
      const key = basename(real);
      if (!PROJECT_KEY.test(key))
        throw new WatchInputError(`import name is too long: ${key}`);
      return {
        projectKey: key,
        path: real,
        name: key.replace(/-[0-9a-f]{8}$/, ""),
        source: "import",
        repoUrl: originUrl(real),
      };
    }
  }
  for (const own of [home, area].filter((x): x is string => !!x))
    if (isInside(own, real))
      throw new WatchInputError(
        `path is inside Wall Doctor's own area but is not an imported project: ${real}`,
      );
  return {
    projectKey: manualProjectKey(real),
    path: real,
    name: basename(real),
    source: "manual",
    repoUrl: null,
  };
}

// ------------------------------------------------------------- read/write

export interface RegistryRead {
  /** `<home>/watch.json` (the real home when it exists). */
  file: string;
  exists: boolean;
  /** null when the file does not exist yet. */
  registry: WatchRegistry | null;
}

/**
 * Read the registry (read-only: a missing home or file is reported, never
 * created). An existing home must pass verifyPrivateDir, and an existing file
 * must be a regular file within MAX_WATCH_BYTES that parses strictly.
 */
export function readRegistry(opts: { home?: string } = {}): RegistryRead {
  const home = opts.home ?? wallDoctorHome();
  if (!exists(home))
    return { file: watchFile(home), exists: false, registry: null };
  const real = verifyPrivateDir(home, "Wall Doctor home");
  const file = watchFile(real);
  const r = readCapped(file, MAX_WATCH_BYTES);
  if (!r.ok) {
    if (r.reason === "missing") return { file, exists: false, registry: null };
    throw new Error(
      r.reason === "oversized"
        ? `watch registry is larger than ${MAX_WATCH_BYTES} bytes: ${file}`
        : `watch registry must be a regular file, not a symlink or directory: ${file}`,
    );
  }
  let json: unknown;
  try {
    json = JSON.parse(r.text);
  } catch {
    throw new Error(`watch registry is not valid JSON: ${file}`);
  }
  return { file, exists: true, registry: parseRegistry(json) };
}

export type Rename = (from: string, to: string) => void;

/**
 * Write `reg` to `<homeReal>/watch.json` atomically: exclusive-create a temp
 * file next to it (mode 0600), write and fsync, then rename it over the file.
 * On any failure the temp file is removed and the old file stays as it was.
 */
export function writeRegistry(
  homeReal: string,
  reg: WatchRegistry,
  rename: Rename = renameSync,
): string {
  const text = `${JSON.stringify(parseRegistry(reg), null, 2)}\n`;
  const file = join(homeReal, WATCH_FILE_NAME);
  const tmp = join(
    homeReal,
    `.${WATCH_FILE_NAME}.${process.pid}-${randomBytes(6).toString("hex")}.tmp`,
  );
  const fd = openSync(tmp, "wx", 0o600);
  try {
    try {
      writeSync(fd, text);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    rename(tmp, file);
  } catch (e) {
    rmSync(tmp, { force: true });
    throw e;
  }
  return file;
}

export interface WatchOptions extends LocateOptions {
  now?: () => Date;
  /** Injectable for the atomic-write test. */
  rename?: Rename;
}

export interface WatchChange {
  action: WatchAction;
  file: string;
  /** Does the registry file exist after the action? */
  exists: boolean;
  /** Did the action change the registry? */
  changed: boolean;
  /** The entry the action was about ("" for list). */
  projectKey: string;
  /** The registry after the action (null for list with no file yet). */
  registry: WatchRegistry | null;
}

function mutate(
  opts: WatchOptions,
  action: Exclude<WatchAction, "list">,
  projectKey: string,
  fn: (reg: WatchRegistry, now: string) => boolean,
): WatchChange {
  const now = (opts.now ?? (() => new Date()))().toISOString();
  const homeReal = ensureHome(opts.home ?? wallDoctorHome());
  const before = readRegistry({ home: homeReal });
  const reg: WatchRegistry = before.registry
    ? {
        ...before.registry,
        projects: before.registry.projects.map((p) => ({ ...p })),
      }
    : { schema: WATCH_SCHEMA, updatedAt: now, projects: [] };
  const changed = fn(reg, now);
  if (!changed)
    return {
      action,
      file: before.file,
      exists: before.exists,
      changed,
      projectKey,
      registry: before.registry,
    };
  reg.updatedAt = now;
  const file = writeRegistry(homeReal, reg, opts.rename);
  return { action, file, exists: true, changed, projectKey, registry: reg };
}

/**
 * Register a project for the Bot's watch (watched: true). Adding a project
 * that is already listed changes nothing except filling a missing
 * firstDiagnosisAt; in particular it never undoes an opt-out.
 */
export function addWatch(
  p: string,
  opts: WatchOptions & { diagnosedAt?: string } = {},
): WatchChange {
  if (opts.diagnosedAt !== undefined && !isIsoTimestamp(opts.diagnosedAt))
    throw new WatchInputError(
      `--diagnosed-at must be an ISO timestamp like 2026-11-23T00:00:00.000Z: ${opts.diagnosedAt}`,
    );
  const info = describeProject(p, opts);
  return mutate(opts, "add", info.projectKey, (reg, now) => {
    const hit = reg.projects.find((e) => e.projectKey === info.projectKey);
    if (hit) {
      if (hit.firstDiagnosisAt !== null || opts.diagnosedAt === undefined)
        return false;
      hit.firstDiagnosisAt = opts.diagnosedAt;
      return true;
    }
    if (reg.projects.length >= MAX_WATCH_PROJECTS)
      throw new WatchInputError(
        `the watch registry already holds ${MAX_WATCH_PROJECTS} projects`,
      );
    reg.projects.push({
      ...info,
      addedAt: now,
      firstDiagnosisAt: opts.diagnosedAt ?? null,
      watched: true,
      optedOutAt: null,
    });
    return true;
  });
}

const checkKey = (key: string) => {
  if (!PROJECT_KEY.test(key))
    throw new WatchInputError(`not a valid project key: ${key}`);
};

/** Opt a listed project out of (false) or back into (true) the watch. Its files and results stay. */
export function setWatched(
  key: string,
  watched: boolean,
  opts: WatchOptions = {},
): WatchChange {
  checkKey(key);
  return mutate(opts, "set", key, (reg, now) => {
    const hit = reg.projects.find((e) => e.projectKey === key);
    if (!hit)
      throw new WatchInputError(
        `no such project in the watch registry: ${key}`,
      );
    if (hit.watched === watched) return false;
    hit.watched = watched;
    hit.optedOutAt = watched ? null : now;
    return true;
  });
}

/** Drop a project's entry (no tombstone). Removing an unlisted key changes nothing. */
export function removeWatch(key: string, opts: WatchOptions = {}): WatchChange {
  checkKey(key);
  const home = opts.home ?? wallDoctorHome();
  // Nothing to remove when there is no home or no file: never create either.
  const cur = readRegistry({ home });
  if (!cur.registry?.projects.some((e) => e.projectKey === key))
    return {
      action: "remove",
      file: cur.file,
      exists: cur.exists,
      changed: false,
      projectKey: key,
      registry: cur.registry,
    };
  return mutate(opts, "remove", key, (reg) => {
    const n = reg.projects.length;
    reg.projects = reg.projects.filter((e) => e.projectKey !== key);
    return reg.projects.length !== n;
  });
}

/** The registry as it is (read-only). */
export function listWatch(opts: { home?: string } = {}): WatchChange {
  const r = readRegistry(opts);
  return {
    action: "list",
    file: r.file,
    exists: r.exists,
    changed: false,
    projectKey: "",
    registry: r.registry,
  };
}

// ------------------------------------------------------------ result line

export interface WatchResultJson extends WatchChange {
  schema: typeof WATCH_RESULT_SCHEMA;
  /** The `--nonce` the command was started with ("" when none was given). */
  nonce: string;
}

/** `WALL_DOCTOR_WATCH {json}` on a single line. */
export function watchResultLine(c: WatchChange, nonce = ""): string {
  const json: WatchResultJson = { schema: WATCH_RESULT_SCHEMA, nonce, ...c };
  return `${WATCH_MARKER} ${JSON.stringify(json)}`;
}

/** `WALL_DOCTOR_WATCH_FAILED {json}` on a single line. */
export function watchFailedLine(
  action: WatchAction | "",
  error: string,
  nonce = "",
): string {
  return `${WATCH_FAILED_MARKER} ${JSON.stringify({
    schema: WATCH_RESULT_SCHEMA,
    nonce,
    action,
    error: oneLine(error),
  })}`;
}
