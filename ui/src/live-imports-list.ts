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
  SendError,
  historyStats,
  isToolOutputRow,
  pendingApprovals,
  permissionCommand,
  rowTexts,
  type Decision,
  type Gateway,
  type HistoryRow,
  type HistoryStats,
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

/**
 * The checkout and nonce of a listing prompt this panel sent (buildListPrompt),
 * or null for any other text: the whole text must be exactly that prompt.
 */
export function listingFromPrompt(
  text: string,
): { appDir: string; nonce: string } | null {
  const m =
    /^\s*npm --prefix (\S+) run list-imports -- --nonce (\S+)\s*$/m.exec(text);
  if (!m) return null;
  const appDir = m[1]!;
  const nonce = m[2]!;
  if (!cleanPath(appDir) || !NONCE.test(nonce)) return null;
  return text.trim() === buildListPrompt(appDir, nonce).trim()
    ? { appDir: norm(appDir), nonce }
    : null;
}

/** The listing prompt among a slot's `user` rows (the panel wrote it; the agent never supplies the nonce). */
export function listingFromRows(
  rows: HistoryRow[],
): { appDir: string; nonce: string } | null {
  for (const r of rows) {
    if (r.role !== "user") continue;
    const p = listingFromPrompt(r.content);
    if (p) return p;
  }
  return null;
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

// --- Finding the listing session again ---------------------------------------

/**
 * What a remount needs to pick its listing session up again. The checkout and
 * the nonce are not stored: they are read back from the session's own prompt.
 */
export interface SavedListing {
  v: 1;
  slot: string;
  /** The pinned command was approved from this panel. */
  approved: boolean;
}

export interface ListingStore {
  load(): SavedListing | null;
  save(s: SavedListing): void;
  clear(): void;
  /** Listing slots that ended in an error or were superseded: never picked up again. */
  dismissed(): string[];
  dismiss(slot: string): void;
}

export const LISTING_STORE_KEY = "kiro-crew-aidlc-wall-doctor.imports-list.v1";
export const LISTING_DISMISSED_KEY =
  "kiro-crew-aidlc-wall-doctor.imports-list-dismissed.v1";
/** How many dismissed listing slots are kept (oldest dropped first). */
const DISMISSED_MAX = 50;

const strOf = (v: unknown): string => (typeof v === "string" ? v : "");
const withDismissed = (list: string[], slot: string) =>
  [...list.filter((s) => s !== slot), slot].slice(-DISMISSED_MAX);

/** Validate a stored record; anything else is ignored (and never acted on). */
export function parseSavedListing(raw: unknown): SavedListing | null {
  if (typeof raw !== "string") return null;
  try {
    const o = JSON.parse(raw) as Record<string, unknown> | null;
    if (
      !o ||
      o.v !== 1 ||
      typeof o.slot !== "string" ||
      !o.slot.startsWith(LIST_SLOT_PREFIX) ||
      typeof o.approved !== "boolean"
    )
      return null;
    return { v: 1, slot: o.slot, approved: o.approved };
  } catch {
    return null;
  }
}

function parseDismissedListings(raw: unknown): string[] {
  if (typeof raw !== "string") return [];
  try {
    const j: unknown = JSON.parse(raw);
    return Array.isArray(j)
      ? j.filter(
          (s): s is string =>
            typeof s === "string" && s.startsWith(LIST_SLOT_PREFIX),
        )
      : [];
  } catch {
    return [];
  }
}

/** A store over a Web Storage object; every failure degrades to "nothing kept". */
export function storageListingStore(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
): ListingStore {
  const attempt = <T>(fn: (s: NonNullable<typeof storage>) => T, or: T): T => {
    try {
      return storage ? fn(storage) : or;
    } catch {
      return or;
    }
  };
  return {
    load: () =>
      attempt((s) => parseSavedListing(s.getItem(LISTING_STORE_KEY)), null),
    save: (v) =>
      attempt(
        (s) => s.setItem(LISTING_STORE_KEY, JSON.stringify(v)),
        undefined,
      ),
    clear: () => attempt((s) => s.removeItem(LISTING_STORE_KEY), undefined),
    dismissed: () =>
      attempt(
        (s) => parseDismissedListings(s.getItem(LISTING_DISMISSED_KEY)),
        [],
      ),
    dismiss: (slot) =>
      attempt((s) => {
        const list = parseDismissedListings(s.getItem(LISTING_DISMISSED_KEY));
        s.setItem(
          LISTING_DISMISSED_KEY,
          JSON.stringify(withDismissed(list, slot)),
        );
      }, undefined),
  };
}

export const memoryListingStore = (): ListingStore => {
  let v: SavedListing | null = null;
  let gone: string[] = [];
  return {
    load: () => v,
    save: (x) => {
      v = { ...x };
    },
    clear: () => {
      v = null;
    },
    dismissed: () => [...gone],
    dismiss: (slot) => {
      gone = withDismissed(gone, slot);
    },
  };
};

/**
 * Listing sessions in the slot list, newest first: a
 * `wall-doctor-imports-list-<ms>` key, the diagnostician (when the row names an
 * agent), not dismissed here. Each one is still checked against its own prompt
 * (listingFromRows) before the picker binds to it.
 */
export function listingCandidates(
  slots: Record<string, unknown>[],
  dismissed: ReadonlySet<string> = new Set(),
): { slot: string; ms: number }[] {
  const out: { slot: string; ms: number }[] = [];
  for (const r of slots) {
    const slot = strOf(r.key) || strOf(r.slot);
    if (!slot.startsWith(LIST_SLOT_PREFIX) || dismissed.has(slot)) continue;
    const agent = strOf(r.agent);
    if (agent && !agent.includes(DIAGNOSTICIAN_AGENT)) continue;
    const ms = Number(slot.slice(LIST_SLOT_PREFIX.length));
    out.push({ slot, ms: Number.isFinite(ms) ? ms : 0 });
  }
  return out.sort((a, b) => b.ms - a.ms);
}

// --- Reading the listing session ---------------------------------------------

/** With no approval card shown and nothing landed for this long, the listing ends in an error. */
export const LIST_TIMEOUT_MS = 180_000;
/** The closing replies buildListPrompt asks the agent for. */
export const LISTING_DONE_REPLY = "Listing done.";
export const LISTING_REJECTED_REPLY = "Listing rejected.";
const REJECTED_DECISION = /reject|deny|denied|cancel/i;

/**
 * What the permission rows of a listing session say. `approved`: a resolved,
 * not-rejected row is the pinned listing command. `foreign`: ANY row that is
 * not the pinned listing command, pending or resolved, in any state (a
 * command other than the listing may print a forged line with this nonce).
 * A row the history read no longer shows cannot be counted here.
 */
export function listingPermissions(
  rows: HistoryRow[],
  appDir: string,
  nonce: string,
): { approved: boolean; foreign: boolean } {
  let approved = false;
  let foreign = false;
  for (const r of rows) {
    if (r.role !== "permission") continue;
    const { tool, input } = permissionCommand(r);
    if (!classifyListCommand(tool, input, appDir, nonce).approvable) {
      foreign = true;
      continue;
    }
    const res = r.meta.resolved;
    if (res && !(typeof res === "string" && REJECTED_DECISION.test(res)))
      approved = true;
  }
  return { approved, foreign };
}

/**
 * The agent's closing reply, if any: an agent row whose whole trimmed text is
 * the reply (a row that only quotes the phrase does not count). Used only to
 * stop waiting (it never supplies a list): "done" with nothing landed ends in
 * an error.
 */
export function closingReply(
  rows: HistoryRow[],
): "done" | "rejected" | undefined {
  let out: "done" | "rejected" | undefined;
  for (const r of rows) {
    if (r.role === "user" || r.role === "permission" || isToolOutputRow(r))
      continue;
    const t = r.content.trim();
    if (t === LISTING_REJECTED_REPLY) out = "rejected";
    else if (t === LISTING_DONE_REPLY) out = "done";
  }
  return out;
}

// --- Controller --------------------------------------------------------------

export interface ListState {
  phase: "idle" | "starting" | "waiting" | "listed" | "failed";
  appDir?: string;
  /** The listing session the picker reads (its own session, never the treatment session). */
  slot?: string;
  /** The listing session was picked up again on mount. */
  rediscovered?: boolean;
  pending: PendingImport[];
  /** The newest list read from the host (kept while a new listing runs). */
  list?: ImportList;
  /** What the last read of the listing session held. */
  stats?: HistoryStats;
  deciding?: string;
  error?: string;
}

export interface ImportsList {
  getState(): ListState;
  subscribe(fn: () => void): () => void;
  /** On mount: pick up the listing session this panel started earlier (never creates one). */
  connect(): Promise<void>;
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
const NOT_LISTED = "Imports area not listed:";

export function createImportsList(
  gateway: Gateway | null,
  now: () => Date = () => new Date(),
  makeNonce: () => string = randomNonce,
  store: ListingStore = memoryListingStore(),
): ImportsList {
  let state: ListState = { phase: "idle", pending: [] };
  let nonce = "";
  /** The pinned command was approved from this panel (this mount, or the saved record). */
  let approvedHere = false;
  /**
   * Set by adopt() while a listing session is starting or waiting: that
   * listing was started before the adopted (newer, post-import) list was read,
   * so whatever it prints when it lands must not replace the adopted list.
   * Cleared by start().
   */
  let superseded = false;
  /** When the current wait began: start, pick-up, approval, or the last read that showed an approval card. */
  let waitingSince = 0;
  /** Reads in a row that showed the closing reply with nothing landed. */
  let finishedReads = 0;
  /**
   * A permission row for another command was seen in any read of this
   * listing (kept, so a row the Gateway drops once resolved still counts).
   */
  let foreignSeen = false;
  const decided = new Set<string>();
  const subs = new Set<() => void>();
  const set = (patch: Partial<ListState>) => {
    state = { ...state, ...patch };
    for (const fn of subs) fn();
  };
  const phaseNow = (): ListState["phase"] => state.phase;
  const persist = () => {
    if (state.slot && !superseded)
      store.save({ v: 1, slot: state.slot, approved: approvedHere });
  };
  /** The listing is over: listed, or an error. A superseded listing always ends as listed. */
  const settle = (patch: Partial<ListState>) => {
    // (never with its own list: the adopted one stays)
    if (superseded)
      patch = { stats: patch.stats, phase: "listed", error: undefined };
    if ((patch.phase === "failed" || superseded) && state.slot) {
      store.dismiss(state.slot);
      store.clear();
    }
    set({ pending: [], ...patch });
  };
  const timedOut = () => now().getTime() - waitingSince >= LIST_TIMEOUT_MS;
  const timeoutOutcome = (slot: string): Partial<ListState> => ({
    phase: "failed",
    error: `${NOT_LISTED} no listing output appeared in session ${slot} within ${LIST_TIMEOUT_MS / 60_000} minutes.`,
  });

  /**
   * The outcome of one read of the listing session, or null to keep waiting.
   * The list is taken only from tool-output rows of the listing session that
   * carry this listing's nonce, and only when the pinned command was approved
   * (here, or as a resolved pinned permission row) and no other command was.
   */
  const outcome = (
    rows: HistoryRow[],
    pending: number,
  ): Partial<ListState> | null => {
    const appDir = state.appDir!;
    const slot = state.slot!;
    const r = listFromRows(rows, -1, Infinity, nonce);
    const perms = listingPermissions(rows, appDir, nonce);
    if (perms.foreign) foreignSeen = true;
    const approved = approvedHere || perms.approved;
    const landed =
      r.conflict || r.list || r.error !== undefined || r.unrecognised;
    if (landed && foreignSeen)
      return {
        phase: "failed",
        error: `${NOT_LISTED} the listing session also holds a permission request (pending or decided) for a command other than the pinned listing, so its output was not used.`,
      };
    if (landed && approved) {
      if (r.conflict)
        return {
          phase: "failed",
          error: "Conflicting listings in the session; none was used.",
        };
      if (r.list) return { phase: "listed", list: r.list, error: undefined };
      if (r.error !== undefined)
        return { phase: "failed", error: `${NOT_LISTED} ${r.error}` };
      return {
        phase: "failed",
        error: `${NOT_LISTED} listing output not recognised (the command printed a listing line this page does not accept, for example a path outside letters, digits and . _ - /).`,
      };
    }
    if (pending > 0) {
      waitingSince = now().getTime();
      finishedReads = 0;
      return null;
    }
    const reply = closingReply(rows);
    if (reply === "rejected")
      return { phase: "failed", error: "Listing rejected." };
    if (reply === "done") {
      // Seen on two reads in a row, so a tool row stored just after the reply still counts.
      if (++finishedReads >= 2)
        return {
          phase: "failed",
          error: landed
            ? `${NOT_LISTED} the listing in session ${slot} was not approved from this page (and no approved listing request is shown in the session), so it was not used.`
            : `${NOT_LISTED} session ${slot} finished, but no listing output from the command was found in its history.`,
        };
      return null;
    }
    finishedReads = 0;
    return timedOut() ? timeoutOutcome(slot) : null;
  };

  const refresh = async () => {
    if (!gateway || !state.slot || !state.appDir) return;
    if (state.phase !== "waiting") return;
    const slot = state.slot;
    const appDir = state.appDir;
    const current = () => state.phase === "waiting" && state.slot === slot;
    let rows: HistoryRow[];
    try {
      rows = await gateway.readHistory(slot);
    } catch (e) {
      if (!current()) return;
      if (timedOut()) settle(timeoutOutcome(slot));
      else set({ error: `Could not read the listing session: ${message(e)}` });
      return;
    }
    // another listing started, or this one ended, while reading
    if (!current()) return;
    const pending = pendingApprovals(rows, slot)
      .filter((a) => !decided.has(keyOf(a)))
      .map((approval) => ({
        key: keyOf(approval),
        approval,
        ...classifyListCommand(approval.tool, approval.input, appDir, nonce),
      }));
    const stats = historyStats(rows);
    const done = outcome(rows, pending.length);
    if (done) settle({ stats, ...done });
    else set({ pending, stats });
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
    set({
      deciding: undefined,
      pending: state.pending.filter((x) => x.key !== key),
    });
    if (decision === "rejected") {
      settle({ phase: "failed", error: "Listing rejected." });
      return;
    }
    approvedHere = true;
    waitingSince = now().getTime();
    finishedReads = 0;
    persist();
    await refresh();
  };

  /** Follow `slot` as the current listing (start or pick-up). */
  const bind = (slot: string, patch: Partial<ListState> = {}) => {
    waitingSince = now().getTime();
    finishedReads = 0;
    foreignSeen = false;
    set({ phase: "waiting", slot, ...patch });
    persist();
  };

  return {
    getState: () => state,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    async connect() {
      if (!gateway || state.phase !== "idle") return;
      let slots: Record<string, unknown>[];
      try {
        slots = await gateway.listSlots();
      } catch {
        // no slot list: nothing to pick up (Load still starts a new listing)
        return;
      }
      const saved = store.load();
      const dismissed = new Set(store.dismissed());
      const listed = new Set(slots.map((r) => strOf(r.key) || strOf(r.slot)));
      // A saved slot the Gateway no longer lists is gone.
      if (saved && !listed.has(saved.slot)) store.clear();
      // The saved slot first, then the newest other listing sessions.
      const first =
        saved && listed.has(saved.slot) && !dismissed.has(saved.slot)
          ? [saved.slot]
          : [];
      const order = [
        ...first,
        ...listingCandidates(slots, dismissed)
          .map((c) => c.slot)
          .filter((s) => !first.includes(s)),
      ];
      for (const slot of order.slice(0, 3)) {
        const rows = await gateway.readHistory(slot).catch(() => null);
        const found = rows ? listingFromRows(rows) : null;
        if (!found) continue;
        // a listing was started (or a list adopted) meanwhile
        if (state.phase !== "idle") return;
        nonce = found.nonce;
        approvedHere = saved?.slot === slot && saved.approved;
        superseded = false;
        decided.clear();
        bind(slot, {
          appDir: found.appDir,
          rediscovered: true,
          pending: [],
          error: undefined,
        });
        await refresh();
        return;
      }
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
      approvedHere = false;
      superseded = false;
      finishedReads = 0;
      decided.clear();
      nonce = makeNonce();
      if (!NONCE.test(nonce)) {
        set({ phase: "failed", error: "Could not create a listing nonce" });
        return;
      }
      store.clear();
      set({
        phase: "starting",
        appDir: norm(appDir),
        slot: undefined,
        rediscovered: false,
        pending: [],
        stats: undefined,
        error: undefined,
      });
      try {
        // Bound as soon as the slot exists, so the picker reads this session
        // (and a remount finds it) even when the send receipt is late.
        await gateway.startSession(
          `${LIST_SLOT_PREFIX}${now().getTime()}`,
          DIAGNOSTICIAN_AGENT,
          buildListPrompt(norm(appDir), nonce),
          (slot) => {
            if (phaseNow() !== "starting") return false;
            bind(slot);
            return true;
          },
        );
      } catch (e) {
        const slot = e instanceof SendError ? e.slot : undefined;
        if (slot === undefined || state.slot !== slot) {
          // (read through a call: `set` changed the phase since the guard above)
          const phase = phaseNow();
          if (phase === "starting" || phase === "waiting")
            set({
              phase: "failed",
              error: `Listing session not started: ${message(e)}`,
            });
          return;
        }
        if (e instanceof SendError && e.status !== undefined) {
          // The Gateway refused the prompt: the session holds nothing to read.
          settle({
            phase: "failed",
            error: `Listing session not started: ${message(e)}`,
          });
          return;
        }
        // No readable answer: the prompt may have been delivered. Keep
        // following the session; the reads below (and the timeout) tell.
        set({
          error: `The listing prompt's receipt could not be read (${message(e)}); following the session.`,
        });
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
      // The adopted list is newer than any listing session's: a remount must
      // not pick that older listing up again.
      if (state.slot) store.dismiss(state.slot);
      store.clear();
      set({
        list,
        ...(inFlight ? {} : { phase: "listed" as const, error: undefined }),
      });
    },
  };
}
