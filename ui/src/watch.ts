// Bot watch commands (Issue #113; built in step 1 part A, run by bot-watch.ts).
// The page reaches ~/.wall-doctor only through pinned CLIs that run in an
// app-started diagnostician session after a panel approval, like the imports
// listing (live-imports-list.ts classifyListCommand). This module holds:
// - the exact pinned command shapes the page may approve: `watch add`,
//   `watch set`, `watch list`, `list-checkins` and `remove-import`;
// - the permission-row rule: any row that is not the pinned command voids the
//   result (a foreign command could print a forged line with the nonce);
// - strict parsers for the nonce-bound result lines of `watch` and
//   `remove-import`.
// `record-checkin` is the Bot's command and `watch remove` is CLI-only: the
// page never approves either. No React here (tested in node).
import {
  isToolOutputRow,
  permissionCommand,
  rowTexts,
  type HistoryRow,
} from "./gateway.ts";
import { IMPORTS_DIR_NAME, NONCE, PROJECT_KEY } from "./imports-area.ts";
import { CHECKIN_LIST_MAX_PAGES } from "./checkins.ts";

/** Must match core/watch.ts WATCH_MARKER / WATCH_FAILED_MARKER / WATCH_RESULT_SCHEMA / WATCH_SCHEMA. */
export const WATCH_MARKER = "WALL_DOCTOR_WATCH";
export const WATCH_FAILED_MARKER = "WALL_DOCTOR_WATCH_FAILED";
export const WATCH_RESULT_SCHEMA = "wall-doctor/watch-result@1";
export const WATCH_SCHEMA = "wall-doctor/watch@1";
/** Must match core/import.ts REMOVE_IMPORT_MARKER / REMOVE_IMPORT_FAILED_MARKER / REMOVE_IMPORT_SCHEMA. */
export const REMOVE_IMPORT_MARKER = "WALL_DOCTOR_REMOVE_IMPORT";
export const REMOVE_IMPORT_FAILED_MARKER = "WALL_DOCTOR_REMOVE_IMPORT_FAILED";
export const REMOVE_IMPORT_SCHEMA = "wall-doctor/remove-import@1";

const SAFE_PATH = /^\/[A-Za-z0-9._/-]+$/;
const IMPORT_DIR = /^[A-Za-z0-9_][A-Za-z0-9._-]*-[0-9a-f]{8}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
const cleanPath = (p: unknown): p is string =>
  typeof p === "string" &&
  SAFE_PATH.test(p) &&
  !p.split("/").includes("..") &&
  !p.split("/").includes(".");
const isIso = (v: unknown): v is string => {
  if (typeof v !== "string" || !ISO.test(v)) return false;
  const d = new Date(v);
  return !Number.isNaN(d.getTime()) && d.toISOString() === v;
};
const obj = (v: unknown): Record<string, unknown> | undefined =>
  v !== null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : undefined;
const sameKeys = (o: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(o).length === keys.length && keys.every((k) => k in o);

// --- Pinned commands ---------------------------------------------------------

/** What the page asks the host to do; every field comes from the page, never from a result or record. */
export type PinnedRequest =
  | { kind: "watch-add"; path: string; diagnosedAt: string }
  | { kind: "watch-set"; projectKey: string; watched: boolean }
  | { kind: "watch-list" }
  /** One page of the check-in listing (Issue #160): one run per page. */
  | { kind: "list-checkins"; page: number }
  | { kind: "remove-import"; path: string };

/**
 * The npm script and the exact arguments after `--` of a request, or null
 * when a field is not acceptable (an unsafe path, a malformed key or
 * timestamp, a bad nonce). Remove-import only takes an import directory.
 */
export function pinnedArgs(
  r: PinnedRequest,
  nonce: string,
): { script: string; args: string[] } | null {
  if (!NONCE.test(nonce)) return null;
  const n = ["--nonce", nonce];
  switch (r.kind) {
    case "watch-add":
      return cleanPath(r.path) && r.path !== "/" && isIso(r.diagnosedAt)
        ? {
            script: "watch",
            args: ["add", norm(r.path), "--diagnosed-at", r.diagnosedAt, ...n],
          }
        : null;
    case "watch-set":
      return PROJECT_KEY.test(r.projectKey)
        ? {
            script: "watch",
            args: ["set", r.projectKey, "--watched", String(r.watched), ...n],
          }
        : null;
    case "watch-list":
      return { script: "watch", args: ["list", ...n] };
    case "list-checkins":
      return Number.isInteger(r.page) &&
        r.page >= 0 &&
        r.page < CHECKIN_LIST_MAX_PAGES
        ? { script: "list-checkins", args: ["--page", String(r.page), ...n] }
        : null;
    case "remove-import": {
      const p = cleanPath(r.path) ? norm(r.path) : "";
      const parts = p.split("/");
      return p &&
        parts.length >= 3 &&
        parts[parts.length - 2] === IMPORTS_DIR_NAME &&
        IMPORT_DIR.test(parts[parts.length - 1]!)
        ? { script: "remove-import", args: [p, ...n] }
        : null;
    }
  }
}

/** The command the page asks the agent to run, or "" when the request is not acceptable. */
export function pinnedCommand(
  appDir: string,
  r: PinnedRequest,
  nonce: string,
): string {
  const a = pinnedArgs(r, nonce);
  return a && cleanPath(appDir)
    ? `npm --prefix ${norm(appDir)} run ${a.script} -- ${a.args.join(" ")}`
    : "";
}

// Same shell tool identities as the other pinned commands (live-treatment.ts,
// live-imports-list.ts), incl. "run_command" as the KAS harness reports it.
const SHELL_TOOLS = new Set([
  "shell",
  "execute_bash",
  "bash",
  "run_shell",
  "run_command",
]);
const UNSAFE_CHARS = /[;|&$`<>(){}*?!~'"\\\n\r]/;

/**
 * Approvable only for `[cd APP &&] npm [--prefix APP] run SCRIPT -- ARGS`
 * where SCRIPT and ARGS are exactly pinnedArgs(request, nonce), with the
 * configured checkout; at least one of the two directories must be given.
 */
export function classifyPinnedCommand(
  tool: string,
  command: string,
  appDir: string,
  request: PinnedRequest,
  nonce: string,
): { approvable: boolean; reason: string } {
  return classifyExactNpm(tool, command, appDir, pinnedArgs(request, nonce));
}

/**
 * The matcher behind every pinned command: approvable only for `[cd APP &&]
 * npm [--prefix APP] run SCRIPT -- ARGS` with exactly `want`'s script and
 * arguments and the configured checkout (at least one of the two directories
 * given). `want` null (the request is not valid) is never approvable.
 */
export function classifyExactNpm(
  tool: string,
  command: string,
  appDir: string,
  want: { script: string; args: string[] } | null,
): { approvable: boolean; reason: string } {
  const no = (reason: string) => ({ approvable: false, reason });
  if (!want) return no("The requested command is not valid");
  if (!SHELL_TOOLS.has(tool.trim().toLowerCase()))
    return no(`Tool "${tool}" is not the ${want.script} command`);
  let cmd = command.trim();
  let cdDir: string | undefined;
  const cd = /^cd\s+(\S+)\s+&&\s+(.*)$/s.exec(cmd);
  if (cd) {
    cdDir = cd[1];
    cmd = cd[2]!;
  }
  if (UNSAFE_CHARS.test(cmd) || (cdDir && UNSAFE_CHARS.test(cdDir)))
    return no("Command contains shell metacharacters");
  const t = cmd.split(/\s+/);
  let i = 0;
  if (t[i++] !== "npm") return no(`Not the ${want.script} command`);
  let prefix: string | undefined;
  if (t[i] === "--prefix") {
    prefix = t[i + 1];
    i += 2;
  }
  if (t[i] !== "run" || t[i + 1] !== want.script || t[i + 2] !== "--")
    return no(`Not the ${want.script} command`);
  i += 3;
  const rest = t.slice(i);
  if (
    rest.length !== want.args.length ||
    rest.some((x, k) => x !== want.args[k])
  )
    return no(
      `Arguments are not exactly: ${want.script} -- ${want.args.join(" ")}`,
    );
  const pinned =
    (prefix !== undefined || cdDir !== undefined) &&
    (prefix === undefined || norm(prefix) === norm(appDir)) &&
    (cdDir === undefined || norm(cdDir) === norm(appDir));
  return pinned
    ? { approvable: true, reason: "" }
    : no("Working directory not pinned to the Wall Doctor checkout");
}

const REJECTED_DECISION = /reject|deny|denied|cancel/i;

/**
 * What the permission rows of a pinned-command session say. `approved`: a
 * resolved, not-rejected row is the pinned command. `foreign`: ANY row that
 * is not the pinned command, pending or resolved, in any state.
 */
export function pinnedPermissions(
  rows: HistoryRow[],
  appDir: string,
  request: PinnedRequest,
  nonce: string,
): { approved: boolean; foreign: boolean } {
  let approved = false;
  let foreign = false;
  for (const r of rows) {
    if (r.role !== "permission") continue;
    const { tool, input } = permissionCommand(r);
    if (
      !classifyPinnedCommand(tool, input, appDir, request, nonce).approvable
    ) {
      foreign = true;
      continue;
    }
    const res = r.meta.resolved;
    if (res && !(typeof res === "string" && REJECTED_DECISION.test(res)))
      approved = true;
  }
  return { approved, foreign };
}

// --- Result lines ------------------------------------------------------------

export interface WatchEntry {
  projectKey: string;
  path: string;
  name: string;
  source: "import" | "manual";
  repoUrl: string | null;
  addedAt: string;
  firstDiagnosisAt: string | null;
  watched: boolean;
  optedOutAt: string | null;
}

export interface WatchRegistry {
  updatedAt: string;
  projects: WatchEntry[];
}

export interface WatchResult {
  action: "add" | "set" | "remove" | "list";
  file: string;
  exists: boolean;
  changed: boolean;
  projectKey: string;
  registry: WatchRegistry | null;
}

export interface RemoveImportResult {
  area: string;
  path: string;
  projectKey: string;
  removed: { importDir: boolean; watchEntry: boolean; checkins: number };
  /**
   * Why the watch entry could not be dropped (the registry was unreadable or
   * unsafe), or null. The directory and check-ins were still removed.
   */
  watchError: string | null;
}

export type ResultLine<T> =
  | { ok: true; nonce: string; result: T }
  | { ok: false; nonce: string; error: string };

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
const REPO_URL = /^https:\/\/[A-Za-z0-9.:/_-]+$/;

function entryOf(v: unknown): WatchEntry | null {
  const e = obj(v);
  if (
    !e ||
    !sameKeys(e, ENTRY_KEYS) ||
    typeof e.projectKey !== "string" ||
    !PROJECT_KEY.test(e.projectKey) ||
    !cleanPath(e.path) ||
    typeof e.name !== "string" ||
    e.name === "" ||
    (e.source !== "import" && e.source !== "manual") ||
    (e.repoUrl !== null &&
      (typeof e.repoUrl !== "string" ||
        e.source !== "import" ||
        !REPO_URL.test(e.repoUrl))) ||
    !isIso(e.addedAt) ||
    (e.firstDiagnosisAt !== null && !isIso(e.firstDiagnosisAt)) ||
    typeof e.watched !== "boolean" ||
    (e.watched ? e.optedOutAt !== null : !isIso(e.optedOutAt))
  )
    return null;
  return {
    projectKey: e.projectKey,
    path: e.path,
    name: e.name,
    source: e.source,
    repoUrl: e.repoUrl as string | null,
    addedAt: e.addedAt,
    firstDiagnosisAt: e.firstDiagnosisAt as string | null,
    watched: e.watched,
    optedOutAt: e.optedOutAt as string | null,
  };
}

/** A wall-doctor/watch@1 registry, or null unless it matches exactly (unique keys). */
export function parseWatchRegistry(v: unknown): WatchRegistry | null {
  const r = obj(v);
  if (
    !r ||
    !sameKeys(r, ["schema", "updatedAt", "projects"]) ||
    r.schema !== WATCH_SCHEMA ||
    !isIso(r.updatedAt) ||
    !Array.isArray(r.projects)
  )
    return null;
  const projects: WatchEntry[] = [];
  for (const p of r.projects) {
    const e = entryOf(p);
    if (!e || projects.some((x) => x.projectKey === e.projectKey)) return null;
    projects.push(e);
  }
  return { updatedAt: r.updatedAt, projects };
}

function lineJson(
  line: string,
  marker: string,
  failedMarker: string,
): { failed: boolean; j: Record<string, unknown> } | null {
  const t = line.trim();
  for (const [m, failed] of [
    [failedMarker, true],
    [marker, false],
  ] as const) {
    if (!t.startsWith(`${m} {`)) continue;
    try {
      const j = obj(JSON.parse(t.slice(m.length + 1)));
      return j ? { failed, j } : null;
    } catch {
      return null;
    }
  }
  return null;
}

const WATCH_ACTIONS = new Set(["add", "set", "remove", "list"]);

/** One `WALL_DOCTOR_WATCH[_FAILED]` line, or null when it does not match the schema exactly. */
export function parseWatchLine(line: string): ResultLine<WatchResult> | null {
  const p = lineJson(line, WATCH_MARKER, WATCH_FAILED_MARKER);
  if (!p) return null;
  const { j } = p;
  if (j.schema !== WATCH_RESULT_SCHEMA || typeof j.nonce !== "string")
    return null;
  if (p.failed)
    return typeof j.error === "string"
      ? { ok: false, nonce: j.nonce, error: j.error }
      : null;
  if (
    typeof j.action !== "string" ||
    !WATCH_ACTIONS.has(j.action) ||
    !cleanPath(j.file) ||
    j.file.split("/").pop() !== "watch.json" ||
    typeof j.exists !== "boolean" ||
    typeof j.changed !== "boolean" ||
    typeof j.projectKey !== "string" ||
    (j.action === "list"
      ? j.projectKey !== "" || j.changed
      : !PROJECT_KEY.test(j.projectKey))
  )
    return null;
  let registry: WatchRegistry | null = null;
  if (j.registry !== null) {
    registry = parseWatchRegistry(j.registry);
    if (!registry) return null;
  }
  // A registry is reported exactly when the file exists; a change implies it.
  if (j.exists !== (registry !== null) || (j.changed && !j.exists)) return null;
  return {
    ok: true,
    nonce: j.nonce,
    result: {
      action: j.action as WatchResult["action"],
      file: j.file,
      exists: j.exists,
      changed: j.changed,
      projectKey: j.projectKey,
      registry,
    },
  };
}

const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0;

/** One `WALL_DOCTOR_REMOVE_IMPORT[_FAILED]` line, or null when it does not match the schema exactly. */
export function parseRemoveImportLine(
  line: string,
): ResultLine<RemoveImportResult> | null {
  const p = lineJson(line, REMOVE_IMPORT_MARKER, REMOVE_IMPORT_FAILED_MARKER);
  if (!p) return null;
  const { j } = p;
  if (j.schema !== REMOVE_IMPORT_SCHEMA || typeof j.nonce !== "string")
    return null;
  if (p.failed)
    return typeof j.error === "string"
      ? { ok: false, nonce: j.nonce, error: j.error }
      : null;
  const removed = obj(j.removed);
  if (
    !cleanPath(j.area) ||
    j.area.split("/").pop() !== IMPORTS_DIR_NAME ||
    typeof j.projectKey !== "string" ||
    !IMPORT_DIR.test(j.projectKey) ||
    !PROJECT_KEY.test(j.projectKey) ||
    j.path !== `${j.area}/${j.projectKey}` ||
    !removed ||
    !sameKeys(removed, ["importDir", "watchEntry", "checkins"]) ||
    typeof removed.importDir !== "boolean" ||
    typeof removed.watchEntry !== "boolean" ||
    !isCount(removed.checkins) ||
    (j.watchError !== null &&
      (typeof j.watchError !== "string" ||
        j.watchError === "" ||
        removed.watchEntry))
  )
    return null;
  return {
    ok: true,
    nonce: j.nonce,
    result: {
      area: j.area,
      path: j.path,
      projectKey: j.projectKey,
      removed: {
        importDir: removed.importDir,
        watchEntry: removed.watchEntry,
        checkins: removed.checkins,
      },
      watchError: j.watchError as string | null,
    },
  };
}

/**
 * The result of a pinned-command session, read only from its tool-output rows
 * and only from lines carrying `nonce`. It is adopted only when the pinned
 * command was approved (from this page, `approvedHere`, or a resolved pinned
 * permission row) and no permission row for any other command is in the
 * history. Two different results are a conflict; `matches` lets the caller
 * require the requested path or key.
 *
 * A result printed as several lines (the check-in listing's parts, Issue
 * #160) is put together by `assemble` from the distinct parsed lines; it
 * returns null when they conflict. Without it, more than one distinct line is
 * a conflict.
 */
export function pinnedResult<P, T = P>(opts: {
  rows: HistoryRow[];
  appDir: string;
  request: PinnedRequest;
  nonce: string;
  approvedHere: boolean;
  parse: (line: string) => ResultLine<P> | null;
  assemble?: (parts: P[]) => T | null;
  matches?: (r: T) => boolean;
}):
  | { status: "adopted"; result: T }
  | { status: "failed"; error: string }
  | {
      status: "foreign" | "not-approved" | "conflict" | "mismatch" | "none";
    } {
  const perms = pinnedPermissions(
    opts.rows,
    opts.appDir,
    opts.request,
    opts.nonce,
  );
  if (perms.foreign) return { status: "foreign" };
  const found = new Map<string, P>();
  let error: string | undefined;
  for (const r of opts.rows) {
    if (!isToolOutputRow(r)) continue;
    for (const text of rowTexts(r))
      for (const line of text.split(/\r?\n/)) {
        const p = opts.parse(line);
        if (!p || p.nonce !== opts.nonce) continue;
        if (p.ok) found.set(JSON.stringify(p.result), p.result);
        else error ??= p.error;
      }
  }
  if (found.size === 0 && error === undefined) return { status: "none" };
  if (!opts.approvedHere && !perms.approved) return { status: "not-approved" };
  if (found.size === 0) return { status: "failed", error: error! };
  const assemble =
    opts.assemble ??
    ((ps: P[]) => (ps.length === 1 ? (ps[0] as unknown as T) : null));
  const result = assemble([...found.values()]);
  if (result === null) return { status: "conflict" };
  if (opts.matches && !opts.matches(result)) return { status: "mismatch" };
  return { status: "adopted", result };
}
