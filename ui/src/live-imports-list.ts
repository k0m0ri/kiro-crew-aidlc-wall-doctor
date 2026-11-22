// Imported-project picker (Issue #92): list the projects in Wall Doctor's
// managed imports area on the Crew host and offer them as patient repos.
// The list is read from the host the same way as every other host read of the
// panel: a diagnostician session runs one pinned, read-only command
// (`npm run list-imports -- --nonce N`) after the human approves it, and the
// list is taken from that command's own tool output, bound by the nonce. Chat
// text is never parsed for imports. Listing and picking never write anything.
// No React here (tested in node); every Gateway call goes through ./gateway.ts.
import {
  DIAGNOSTICIAN_AGENT,
  isToolOutputRow,
  pendingApprovals,
  rowTexts,
  type Decision,
  type Gateway,
  type HistoryRow,
} from "./gateway.ts";
import { IMPORTS_DIR_NAME, NONCE, randomNonce } from "./imports-area.ts";
import type { PendingImport } from "./live-import.ts";

/** Must match core/import.ts IMPORT_LIST_MARKER / IMPORT_LIST_FAILED_MARKER / IMPORT_LIST_SCHEMA / PROJECT_NAME. */
export const IMPORT_LIST_MARKER = "WALL_DOCTOR_IMPORT_LIST";
export const IMPORT_LIST_FAILED_MARKER = "WALL_DOCTOR_IMPORT_LIST_FAILED";
export const IMPORT_LIST_SCHEMA = "wall-doctor/import-list@1";
export const PROJECT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;

/** Slot name prefix of a listing session (`wall-doctor-imports-list-<ms>`). */
export const LIST_SLOT_PREFIX = "wall-doctor-imports-list-";

const SAFE_PATH = /^\/[A-Za-z0-9._/-]+$/;
const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
const cleanPath = (p: string) =>
  SAFE_PATH.test(p) && !p.split("/").includes("..");

export interface ImportedProject {
  name: string;
  /** Absolute path: `area/name`. */
  path: string;
}

export interface ImportList {
  area: string;
  /** False when the imports area does not exist yet. */
  exists: boolean;
  projects: ImportedProject[];
}

export function listCommand(appDir: string, nonce: string): string {
  return `npm --prefix ${norm(appDir)} run list-imports -- --nonce ${nonce}`;
}

export function buildListPrompt(appDir: string, nonce: string): string {
  return [
    "Wall Doctor imported-project listing, started from the dashboard. Follow these steps exactly.",
    "",
    "1. Run exactly this command. It only lists the project directories in Wall Doctor's managed imports area; it creates, changes and deletes nothing. It waits for the human's approval in the dashboard.",
    `   ${listCommand(appDir, nonce)}`,
    '   If it is rejected, do not retry and do not run any other command. Reply "Listing rejected." and stop.',
    `2. When it has run, reply "Listing done." and stop. Do not copy or summarize its output.`,
    "",
    "Rules: run no shell command other than this one, and no other tool either: do not read, grep or list anything yourself. Never push, open pull requests or issues, or send anything to any external service.",
  ].join("\n");
}

// --- The command the agent asks to run ---------------------------------------

// Same shell tool identities as the treat commands (live-treatment.ts), incl.
// "run_command" as the KAS harness reports it (Issue #94).
const SHELL_TOOLS = new Set([
  "shell",
  "execute_bash",
  "bash",
  "run_shell",
  "run_command",
]);
const UNSAFE_CHARS = /[;|&$`<>(){}*?!~'"\\\n\r]/;

/**
 * Approvable only for `[cd APP &&] npm [--prefix APP] run list-imports -- --nonce NONCE`
 * with the configured checkout and this listing's nonce; at least one of the
 * two directories must be given.
 */
export function classifyListCommand(
  tool: string,
  command: string,
  appDir: string,
  nonce: string,
): { approvable: boolean; reason: string } {
  const no = (reason: string) => ({ approvable: false, reason });
  if (!SHELL_TOOLS.has(tool.trim().toLowerCase()))
    return no(`Tool "${tool}" is not the listing command`);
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
  if (t[i++] !== "npm") return no("Not the listing command");
  let prefix: string | undefined;
  if (t[i] === "--prefix") {
    prefix = t[i + 1];
    i += 2;
  }
  if (t[i] !== "run" || t[i + 1] !== "list-imports" || t[i + 2] !== "--")
    return no("Not the listing command");
  i += 3;
  if (t[i++] !== "--nonce" || t[i++] !== nonce)
    return no("Missing or wrong --nonce for this listing");
  if (i !== t.length) return no("Unexpected extra arguments");
  const pinned =
    (prefix !== undefined || cdDir !== undefined) &&
    (prefix === undefined || norm(prefix) === norm(appDir)) &&
    (cdDir === undefined || norm(cdDir) === norm(appDir));
  return pinned
    ? { approvable: true, reason: "" }
    : no("Working directory not pinned to the Wall Doctor checkout");
}

// --- Result lines ------------------------------------------------------------

export type ListLine =
  | { ok: true; nonce: string; list: ImportList }
  | { ok: false; nonce: string; error: string };

/**
 * Parse one listing line. The marker must start the line and the rest must be
 * one JSON object. The area must be an absolute `.../wall-doctor-imports` and
 * every project a plain name directly under it; otherwise the line is ignored.
 */
export function parseListLine(line: string): ListLine | null {
  const t = line.trim();
  for (const [marker, failed] of [
    [IMPORT_LIST_FAILED_MARKER, true],
    [IMPORT_LIST_MARKER, false],
  ] as const) {
    if (!t.startsWith(`${marker} {`)) continue;
    let j: Record<string, unknown>;
    try {
      j = JSON.parse(t.slice(marker.length + 1));
    } catch {
      return null;
    }
    if (j.schema !== IMPORT_LIST_SCHEMA || typeof j.nonce !== "string")
      return null;
    if (failed)
      return typeof j.error === "string"
        ? { ok: false, nonce: j.nonce, error: j.error }
        : null;
    const area = j.area;
    if (
      typeof area !== "string" ||
      !cleanPath(area) ||
      area.split("/").pop() !== IMPORTS_DIR_NAME ||
      typeof j.exists !== "boolean" ||
      !Array.isArray(j.projects)
    )
      return null;
    const projects: ImportedProject[] = [];
    for (const p of j.projects as unknown[]) {
      const r = (p ?? {}) as Record<string, unknown>;
      if (
        typeof r.name !== "string" ||
        typeof r.path !== "string" ||
        !PROJECT_NAME.test(r.name) ||
        r.path !== `${area}/${r.name}`
      )
        return null;
      projects.push({ name: r.name, path: r.path });
    }
    if (!j.exists && projects.length > 0) return null;
    return {
      ok: true,
      nonce: j.nonce,
      list: { area, exists: j.exists, projects },
    };
  }
  return null;
}

/**
 * The listing in the tool-output rows of `rows` whose index is in (from, end),
 * carrying `nonce`. Two different lists are a conflict: `conflict` is set and
 * no list is returned. When a row in range carries the listing marker but no
 * line is accepted (unparseable, outside the area, another nonce),
 * `unrecognised` is set. Rows that are not tool output are never read.
 */
export function listFromRows(
  rows: HistoryRow[],
  from: number,
  end: number,
  nonce: string,
): {
  list?: ImportList;
  error?: string;
  conflict?: boolean;
  unrecognised?: boolean;
} {
  const lists = new Map<string, ImportList>();
  let error: string | undefined;
  let sawMarker = false;
  for (const r of rows) {
    if (r.index <= from || r.index >= end || !isToolOutputRow(r)) continue;
    for (const text of rowTexts(r))
      for (const line of text.split(/\r?\n/)) {
        // IMPORT_LIST_FAILED_MARKER starts with IMPORT_LIST_MARKER.
        if (line.includes(IMPORT_LIST_MARKER)) sawMarker = true;
        const p = parseListLine(line);
        if (!p || p.nonce !== nonce) continue;
        if (p.ok) lists.set(JSON.stringify(p.list), p.list);
        else error ??= p.error;
      }
  }
  if (lists.size > 1) return { conflict: true };
  const only = [...lists.values()][0];
  if (only) return { list: only };
  if (error !== undefined) return { error };
  return sawMarker ? { unrecognised: true } : {};
}

// --- Picker view ---------------------------------------------------------------

export interface PickerView {
  /** The select is disabled: nothing to pick. */
  disabled: boolean;
  /** Short line shown next to the select. */
  label: string;
  options: ImportedProject[];
  /** The option matching the Patient repo field, or "" (the placeholder). */
  selected: string;
}

/** What the pulldown shows for a list (undefined = not loaded yet) and the Patient field value. */
export function pickerView(
  list: ImportList | undefined,
  target: string,
): PickerView {
  const none = (label: string): PickerView => ({
    disabled: true,
    label,
    options: [],
    selected: "",
  });
  if (!list)
    return none(
      "Imported projects not loaded yet. Load them to pick one (a read-only listing that waits for your approval).",
    );
  if (!list.exists)
    return none(
      "No imports area on the Crew host yet: import a repository by URL first.",
    );
  if (list.projects.length === 0)
    return none("The imports area is empty: import a repository by URL first.");
  const t = norm(target.trim());
  return {
    disabled: false,
    label: `${list.projects.length} imported project(s) in ${list.area}`,
    options: list.projects,
    selected: list.projects.some((p) => p.path === t) ? t : "",
  };
}

/**
 * The Patient repo value after picking `value` in the select: the project's
 * absolute path, or the current value unchanged for the placeholder or an
 * entry that is not in the list.
 */
export function pickTarget(
  list: ImportList | undefined,
  value: string,
  current: string,
): string {
  const p = list?.projects.find((x) => x.path === value);
  return p ? p.path : current;
}

// --- Controller --------------------------------------------------------------

export interface ListState {
  phase: "idle" | "starting" | "waiting" | "listed" | "failed";
  appDir?: string;
  slot?: string;
  pending: PendingImport[];
  /** The newest list read from the host (kept while a new listing runs). */
  list?: ImportList;
  deciding?: string;
  error?: string;
}

export interface ImportsList {
  getState(): ListState;
  subscribe(fn: () => void): () => void;
  /** Start a listing session for this checkout. */
  start(appDir: string): Promise<void>;
  refresh(): Promise<void>;
  approve(key: string): Promise<void>;
  reject(key: string): Promise<void>;
  /** Take a list another approved command printed (the import command lists the area after cloning). */
  adopt(list: ImportList): void;
}

const keyOf = (a: { id: string; mid: string }) => `${a.id}#${a.mid}`;
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function createImportsList(
  gateway: Gateway | null,
  now: () => Date = () => new Date(),
  makeNonce: () => string = randomNonce,
): ImportsList {
  let state: ListState = { phase: "idle", pending: [] };
  let approvedMid: string | undefined;
  let nonce = "";
  /**
   * Set by adopt() while a listing session is starting or waiting: that
   * listing was started before the adopted (newer, post-import) list was read,
   * so whatever it prints when it lands must not replace the adopted list.
   * Cleared by start().
   */
  let superseded = false;
  const decided = new Set<string>();
  const subs = new Set<() => void>();
  const set = (patch: Partial<ListState>) => {
    state = { ...state, ...patch };
    for (const fn of subs) fn();
  };

  /** The list from the approved command's own tool output (after its permission row, before the next one). */
  const readResult = (rows: HistoryRow[]): Partial<ListState> => {
    if (approvedMid === undefined) return {};
    const at = rows.find(
      (r) => r.role === "permission" && r.meta.mid === approvedMid,
    );
    if (!at) return {};
    const next = rows.find(
      (r) => r.index > at.index && r.role === "permission",
    );
    const r = listFromRows(rows, at.index, next ? next.index : Infinity, nonce);
    const landed =
      r.conflict || r.list || r.error !== undefined || r.unrecognised;
    if (!landed) return {};
    // The in-flight listing is older than the adopted list: end it, keep the list.
    if (superseded) return { phase: "listed", error: undefined };
    if (r.conflict)
      return {
        phase: "failed",
        error: "Conflicting listings in the session; none was used.",
      };
    if (r.list) return { phase: "listed", list: r.list, error: undefined };
    if (r.error !== undefined)
      return {
        phase: "failed",
        error: `Imports area not listed: ${r.error}`,
      };
    return {
      phase: "failed",
      error:
        "Imports area not listed: listing output not recognised (the command printed a listing line this page does not accept, for example a path outside letters, digits and . _ - /).",
    };
  };

  const refresh = async () => {
    if (!gateway || !state.slot || !state.appDir) return;
    if (state.phase !== "waiting") return;
    try {
      const rows = await gateway.readHistory(state.slot);
      const appDir = state.appDir;
      const pending = pendingApprovals(rows, state.slot)
        .filter((a) => !decided.has(keyOf(a)))
        .map((approval) => ({
          key: keyOf(approval),
          approval,
          ...classifyListCommand(approval.tool, approval.input, appDir, nonce),
        }));
      const result = readResult(rows);
      set({
        pending: result.phase ? [] : pending,
        ...result,
      });
    } catch (e) {
      set({ error: `Could not read the listing session: ${message(e)}` });
    }
  };

  const decide = async (key: string, decision: Decision) => {
    const p = state.pending.find((x) => x.key === key);
    if (!gateway || !p) {
      set({ error: "That approval is no longer pending." });
      return;
    }
    if (decision === "approved" && !p.approvable) {
      set({ error: `Not approvable from the dashboard: ${p.reason}` });
      return;
    }
    set({ deciding: key, error: undefined });
    try {
      if (decision === "approved") await gateway.approveAction(p.approval);
      else await gateway.rejectAction(p.approval);
    } catch (e) {
      set({ deciding: undefined, error: `Decision not sent: ${message(e)}` });
      return;
    }
    decided.add(key);
    if (decision === "approved") approvedMid = p.approval.mid;
    set({
      deciding: undefined,
      pending: state.pending.filter((x) => x.key !== key),
      ...(decision === "rejected"
        ? { phase: "failed" as const, error: "Listing rejected." }
        : {}),
    });
    if (decision === "approved") await refresh();
  };

  return {
    getState: () => state,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    async start(appDir) {
      if (!gateway) return;
      if (state.phase === "starting" || state.phase === "waiting") return;
      if (!cleanPath(appDir)) {
        set({
          phase: "failed",
          error:
            "Wall Doctor checkout: use an absolute path of letters, digits and . _ - / only",
        });
        return;
      }
      approvedMid = undefined;
      superseded = false;
      decided.clear();
      nonce = makeNonce();
      if (!NONCE.test(nonce)) {
        set({ phase: "failed", error: "Could not create a listing nonce" });
        return;
      }
      set({
        phase: "starting",
        appDir: norm(appDir),
        slot: undefined,
        pending: [],
        error: undefined,
      });
      try {
        const slot = await gateway.startSession(
          `${LIST_SLOT_PREFIX}${now().getTime()}`,
          DIAGNOSTICIAN_AGENT,
          buildListPrompt(norm(appDir), nonce),
        );
        set({ phase: "waiting", slot });
      } catch (e) {
        set({
          phase: "failed",
          error: `Listing session not started: ${message(e)}`,
        });
        return;
      }
      await refresh();
    },
    refresh,
    approve: (key) => decide(key, "approved"),
    reject: (key) => decide(key, "rejected"),
    adopt(list) {
      // A listing session still starting or waiting keeps running (its
      // approval stays decidable), but its result is ignored when it lands.
      const inFlight = state.phase === "waiting" || state.phase === "starting";
      if (inFlight) superseded = true;
      set({
        list,
        ...(inFlight ? {} : { phase: "listed" as const, error: undefined }),
      });
    },
  };
}
