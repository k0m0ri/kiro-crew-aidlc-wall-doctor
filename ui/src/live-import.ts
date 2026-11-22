// Repository import through the Kiro Crew Gateway: start a diagnostician
// session that runs the pinned import command (`npm run import-repo -- URL`),
// let the human approve it, and read the imported path from the command's own
// output in that session. The path then becomes the patient repo of the live
// treatment flow. The session is bound as soon as its slot exists and picked
// up again on mount; the wait always ends (Issue #105, same pattern as the
// listing flow in ./live-imports-list.ts).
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
  type PendingApproval,
} from "./gateway.ts";
import { IMPORTS_DIR_NAME, NONCE, randomNonce } from "./imports-area.ts";
import { listFromRows, type ImportList } from "./live-imports-list.ts";

/** Must match core/import.ts IMPORT_MARKER / IMPORT_FAILED_MARKER / IMPORT_SCHEMA. */
export const IMPORT_MARKER = "WALL_DOCTOR_IMPORT";
export const IMPORT_FAILED_MARKER = "WALL_DOCTOR_IMPORT_FAILED";
export const IMPORT_SCHEMA = "wall-doctor/import-result@1";
export { IMPORTS_DIR_NAME, NONCE, randomNonce };

// --- URL check (same rules as core/import.ts checkRepoUrl) ------------------

const URL_CHARS = /^https:\/\/[A-Za-z0-9.:/_-]+$/;
const HOST =
  /^[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)*$/;
const SEGMENT = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;
const DENIED_TLDS = new Set([
  "localhost",
  "local",
  "localdomain",
  "internal",
  "lan",
  "home",
  "arpa",
]);

/** Same rules as core/import.ts deniedHost: no loopback, link-local, private or internal hosts. */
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

/** Normalized URL, or an error. Core re-checks it before cloning. */
export function checkImportUrl(
  input: string,
): { ok: true; url: string; name: string } | { ok: false; error: string } {
  const raw = input.trim();
  const fail = (error: string) => ({ ok: false as const, error });
  if (raw === "") return fail("enter a repository URL");
  if (raw.length > 300) return fail("URL is longer than 300 characters");
  if (!raw.startsWith("https://"))
    return fail("only https:// URLs are accepted");
  if (!URL_CHARS.test(raw))
    return fail(
      "URL may contain only letters, digits and . : / _ - (no credentials, query, fragment or encoding)",
    );
  const rest = raw.slice("https://".length).replace(/\/+$/, "");
  const slash = rest.indexOf("/");
  if (slash < 0) return fail("URL needs an owner and a repository path");
  const m = /^([^:]+)(?::(\d{1,5}))?$/.exec(rest.slice(0, slash));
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
  return { ok: true, url: `https://${rest}`, name };
}

const SAFE_PATH = /^\/[A-Za-z0-9._/-]+$/;
const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);

export function importCommand(
  appDir: string,
  url: string,
  nonce: string,
): string {
  return `npm --prefix ${norm(appDir)} run import-repo -- ${url} --nonce ${nonce}`;
}

export function buildImportPrompt(
  appDir: string,
  url: string,
  nonce: string,
): string {
  return [
    "Wall Doctor repository import, started from the dashboard. Follow these steps exactly.",
    "",
    "1. Run exactly this command. It shallow-clones the repository into Wall Doctor's managed imports area (nothing else is written) and waits for the human's approval in the dashboard.",
    `   ${importCommand(appDir, url, nonce)}`,
    '   If it is rejected, do not retry and do not run any other command. Reply "Import rejected; nothing was cloned." and stop.',
    `2. When it has run, copy the line that starts with ${IMPORT_MARKER} (or ${IMPORT_FAILED_MARKER}) from its output into your reply, verbatim.`,
    "",
    "Rules: run no shell command other than this one, and no other tool either: do not read, grep or list the clone, and do not diagnose or modify it. Never push, open pull requests or issues, or send anything to the source repository or any external service.",
  ].join("\n");
}

// --- The command the agent asks to run ---------------------------------------

// Same shell tool identities as the treat commands (live-treatment.ts), incl.
// "run_command" as the KAS harness reports it (device, Crew 0.13.0, Issues #94
// and #96). The tool name alone never makes an action approvable: the command
// below must still be the pinned import command.
const SHELL_TOOLS = new Set([
  "shell",
  "execute_bash",
  "bash",
  "run_shell",
  "run_command",
]);
const UNSAFE_CHARS = /[;|&$`<>(){}*?!~'"\\\n\r]/;

/**
 * Approvable only for
 * `[cd APP &&] npm [--prefix APP] run import-repo -- URL --nonce NONCE` with the
 * configured checkout, the requested URL and this import's nonce; at least one
 * of the two directories must be given.
 */
export function classifyImportCommand(
  tool: string,
  command: string,
  appDir: string,
  url: string,
  nonce: string,
): { approvable: boolean; reason: string } {
  const no = (reason: string) => ({ approvable: false, reason });
  if (!SHELL_TOOLS.has(tool.trim().toLowerCase()))
    return no(`Tool "${tool}" is not the import command`);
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
  if (t[i++] !== "npm") return no("Not the import command");
  let prefix: string | undefined;
  if (t[i] === "--prefix") {
    prefix = t[i + 1];
    i += 2;
  }
  if (t[i] !== "run" || t[i + 1] !== "import-repo" || t[i + 2] !== "--")
    return no("Not the import command");
  i += 3;
  const got = t[i++];
  if (t[i++] !== "--nonce" || t[i++] !== nonce)
    return no("Missing or wrong --nonce for this import");
  if (i !== t.length) return no("Unexpected extra arguments");
  if (got !== url) return no("Repository URL is not the requested one");
  const pinned =
    (prefix !== undefined || cdDir !== undefined) &&
    (prefix === undefined || norm(prefix) === norm(appDir)) &&
    (cdDir === undefined || norm(cdDir) === norm(appDir));
  return pinned
    ? { approvable: true, reason: "" }
    : no("Working directory not pinned to the Wall Doctor checkout");
}

// --- Results -----------------------------------------------------------------

export interface Imported {
  url: string;
  name: string;
  /** The imports area the CLI reported; `path` is a direct child of it. */
  area: string;
  path: string;
}

export type ImportLine =
  | { ok: true; nonce: string; imported: Imported }
  | { ok: false; nonce: string; error: string };

const IMPORT_DIR = /^[A-Za-z0-9_][A-Za-z0-9._-]*-[0-9a-f]{8}$/;

/** `area` is an absolute `.../wall-doctor-imports`, and `path` is `area/<name>-<8 hex>`. */
function insideArea(area: string, path: string, name: string): boolean {
  const clean = (p: string) =>
    SAFE_PATH.test(p) && !p.split("/").includes("..");
  if (!clean(area) || !clean(path)) return false;
  if (area.split("/").pop() !== IMPORTS_DIR_NAME) return false;
  const last = path.slice(area.length + 1);
  return (
    path.startsWith(`${area}/`) &&
    IMPORT_DIR.test(last) &&
    last.startsWith(`${name}-`) &&
    last.length === name.length + 9
  );
}

/**
 * Parse one result line. The marker must start the line (after leading
 * whitespace) and the rest must be exactly one JSON object, so a marker quoted
 * inside other output (a grep hit, an error message) never parses.
 */
export function parseImportLine(line: string): ImportLine | null {
  const t = line.trim();
  for (const [marker, failed] of [
    [IMPORT_FAILED_MARKER, true],
    [IMPORT_MARKER, false],
  ] as const) {
    if (!t.startsWith(`${marker} {`)) continue;
    let j: Record<string, unknown>;
    try {
      j = JSON.parse(t.slice(marker.length + 1));
    } catch {
      return null;
    }
    if (
      j.schema !== IMPORT_SCHEMA ||
      typeof j.url !== "string" ||
      typeof j.nonce !== "string"
    )
      return null;
    if (failed)
      return typeof j.error === "string"
        ? { ok: false, nonce: j.nonce, error: j.error }
        : null;
    if (
      typeof j.name !== "string" ||
      typeof j.area !== "string" ||
      typeof j.path !== "string" ||
      !insideArea(j.area, j.path, j.name)
    )
      return null;
    return {
      ok: true,
      nonce: j.nonce,
      imported: { url: j.url, name: j.name, area: j.area, path: j.path },
    };
  }
  return null;
}

// --- Finding the import session again ----------------------------------------

/** Slot name prefix of an import session (`wall-doctor-import-<ms>`). */
export const IMPORT_SLOT_PREFIX = "wall-doctor-import-";

const isImportSlot = (s: string) =>
  s.startsWith(IMPORT_SLOT_PREFIX) &&
  /^[0-9]+$/.test(s.slice(IMPORT_SLOT_PREFIX.length));

/**
 * The checkout, URL and nonce of an import prompt this panel sent
 * (buildImportPrompt), or null for any other text: the whole text must be
 * exactly that prompt.
 */
export function importFromPrompt(
  text: string,
): { appDir: string; url: string; nonce: string } | null {
  const m =
    /^\s*npm --prefix (\S+) run import-repo -- (\S+) --nonce (\S+)\s*$/m.exec(
      text,
    );
  if (!m) return null;
  const appDir = m[1]!;
  const url = m[2]!;
  const nonce = m[3]!;
  const u = checkImportUrl(url);
  if (
    !SAFE_PATH.test(appDir) ||
    appDir.split("/").includes("..") ||
    !u.ok ||
    u.url !== url ||
    !NONCE.test(nonce)
  )
    return null;
  return text.trim() === buildImportPrompt(appDir, url, nonce).trim()
    ? { appDir: norm(appDir), url, nonce }
    : null;
}

/** The import prompt among a slot's `user` rows (the panel wrote it; the agent never supplies the nonce). */
export function importFromRows(
  rows: HistoryRow[],
): { appDir: string; url: string; nonce: string } | null {
  for (const r of rows) {
    if (r.role !== "user") continue;
    const p = importFromPrompt(r.content);
    if (p) return p;
  }
  return null;
}

/**
 * What a remount needs to pick its import session up again. The checkout,
 * URL and nonce are not stored: they are read back from the session's prompt.
 */
export interface SavedImport {
  v: 1;
  slot: string;
  /** The pinned command was approved from this panel. */
  approved: boolean;
}

export interface ImportStore {
  load(): SavedImport | null;
  save(s: SavedImport): void;
  clear(): void;
  /** Import slots that reached a terminal state or were superseded: never picked up again. */
  dismissed(): string[];
  dismiss(slot: string): void;
}

export const IMPORT_STORE_KEY = "kiro-crew-aidlc-wall-doctor.import.v1";
export const IMPORT_DISMISSED_KEY =
  "kiro-crew-aidlc-wall-doctor.import-dismissed.v1";
/** How many dismissed import slots are kept (oldest dropped first). */
const DISMISSED_MAX = 50;

const strOf = (v: unknown): string => (typeof v === "string" ? v : "");
const withDismissed = (list: string[], slot: string) =>
  [...list.filter((s) => s !== slot), slot].slice(-DISMISSED_MAX);

/** Validate a stored record; anything else is ignored (and never acted on). */
export function parseSavedImport(raw: unknown): SavedImport | null {
  if (typeof raw !== "string") return null;
  try {
    const o = JSON.parse(raw) as Record<string, unknown> | null;
    if (
      !o ||
      o.v !== 1 ||
      typeof o.slot !== "string" ||
      !isImportSlot(o.slot) ||
      typeof o.approved !== "boolean"
    )
      return null;
    return { v: 1, slot: o.slot, approved: o.approved };
  } catch {
    return null;
  }
}

function parseDismissedImports(raw: unknown): string[] {
  if (typeof raw !== "string") return [];
  try {
    const j: unknown = JSON.parse(raw);
    return Array.isArray(j)
      ? j.filter((s): s is string => typeof s === "string" && isImportSlot(s))
      : [];
  } catch {
    return [];
  }
}

/** A store over a Web Storage object; every failure degrades to "nothing kept". */
export function storageImportStore(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
): ImportStore {
  const attempt = <T>(fn: (s: NonNullable<typeof storage>) => T, or: T): T => {
    try {
      return storage ? fn(storage) : or;
    } catch {
      return or;
    }
  };
  return {
    load: () =>
      attempt((s) => parseSavedImport(s.getItem(IMPORT_STORE_KEY)), null),
    save: (v) =>
      attempt((s) => s.setItem(IMPORT_STORE_KEY, JSON.stringify(v)), undefined),
    clear: () => attempt((s) => s.removeItem(IMPORT_STORE_KEY), undefined),
    dismissed: () =>
      attempt(
        (s) => parseDismissedImports(s.getItem(IMPORT_DISMISSED_KEY)),
        [],
      ),
    dismiss: (slot) =>
      attempt((s) => {
        const list = parseDismissedImports(s.getItem(IMPORT_DISMISSED_KEY));
        s.setItem(
          IMPORT_DISMISSED_KEY,
          JSON.stringify(withDismissed(list, slot)),
        );
      }, undefined),
  };
}

export const memoryImportStore = (): ImportStore => {
  let v: SavedImport | null = null;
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
 * Import sessions in the slot list, newest first: a `wall-doctor-import-<ms>`
 * key, the diagnostician (when the row names an agent), not dismissed here.
 * Each one is still checked against its own prompt (importFromRows) before the
 * panel binds to it.
 */
export function importCandidates(
  slots: Record<string, unknown>[],
  dismissed: ReadonlySet<string> = new Set(),
): { slot: string; ms: number }[] {
  const out: { slot: string; ms: number }[] = [];
  for (const r of slots) {
    const slot = strOf(r.key) || strOf(r.slot);
    if (!isImportSlot(slot) || dismissed.has(slot)) continue;
    const agent = strOf(r.agent);
    if (agent && !agent.includes(DIAGNOSTICIAN_AGENT)) continue;
    out.push({ slot, ms: Number(slot.slice(IMPORT_SLOT_PREFIX.length)) });
  }
  return out.sort((a, b) => b.ms - a.ms);
}

// --- Reading the import session ----------------------------------------------

/**
 * With no approval card shown and nothing landed for this long, the wait ends
 * (the import CLI gives git clone 5 minutes; one more for the agent).
 */
export const IMPORT_TIMEOUT_MS = 360_000;
/** The reply buildImportPrompt asks the agent for after a rejection. */
export const IMPORT_REJECTED_REPLY = "Import rejected; nothing was cloned.";
const REJECTED_DECISION = /reject|deny|denied|cancel/i;

/**
 * What the permission rows of an import session say. `approved`: a resolved,
 * not-rejected row is the pinned import command. `foreign`: ANY row that is
 * not the pinned import command, pending or resolved, in any state (a command
 * other than the import may print a forged line with this nonce). A row the
 * history read no longer shows cannot be counted here.
 */
export function importPermissions(
  rows: HistoryRow[],
  appDir: string,
  url: string,
  nonce: string,
): { approved: boolean; foreign: boolean } {
  let approved = false;
  let foreign = false;
  for (const r of rows) {
    if (r.role !== "permission") continue;
    const { tool, input } = permissionCommand(r);
    if (!classifyImportCommand(tool, input, appDir, url, nonce).approvable) {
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
 * The import result in the session's tool-output rows that carry `nonce` (and,
 * for a success, `url`). Two different successes are a conflict and neither
 * is returned. Lines in other rows (the agent's reply) are only `relayed`.
 */
export function resultFromRows(
  rows: HistoryRow[],
  url: string,
  nonce: string,
): {
  imported?: Imported;
  failure?: string;
  conflict?: boolean;
  relayed?: Imported;
} {
  const results = new Map<string, Imported>();
  let failure: string | undefined;
  let relayed: Imported | undefined;
  for (const r of rows) {
    if (r.role === "user" || r.role === "permission") continue;
    for (const text of rowTexts(r))
      for (const line of text.split(/\r?\n/)) {
        const p = parseImportLine(line);
        if (!p || p.nonce !== nonce) continue;
        if (p.ok && p.imported.url !== url) continue;
        if (!isToolOutputRow(r)) {
          if (p.ok) relayed = p.imported;
          continue;
        }
        if (p.ok) results.set(p.imported.path, p.imported);
        else failure ??= p.error;
      }
  }
  if (results.size > 1) return { conflict: true, relayed };
  const only = [...results.values()][0];
  if (only) return { imported: only, relayed };
  if (failure !== undefined) return { failure, relayed };
  return relayed ? { relayed } : {};
}

/**
 * The agent's closing reply, if any. "done": an agent row carries a result
 * line with this nonce (buildImportPrompt asks it to copy the line). "rejected":
 * an agent row whose whole trimmed text is the rejection reply (a row that only
 * quotes the phrase does not count). Used only to stop waiting: it never
 * supplies a result.
 */
export function importClosingReply(
  rows: HistoryRow[],
  nonce: string,
): "done" | "rejected" | undefined {
  let out: "done" | "rejected" | undefined;
  for (const r of rows) {
    if (r.role === "user" || r.role === "permission" || isToolOutputRow(r))
      continue;
    if (r.content.trim() === IMPORT_REJECTED_REPLY) {
      out = "rejected";
      continue;
    }
    for (const line of r.content.split(/\r?\n/))
      if (parseImportLine(line)?.nonce === nonce) out = "done";
  }
  return out;
}

// --- Controller --------------------------------------------------------------

export interface PendingImport {
  key: string;
  approval: PendingApproval;
  approvable: boolean;
  reason: string;
}

export interface ImportState {
  /**
   * Terminal: "imported" (result adopted), "failed" (the import-failed line,
   * a rejection, or a result that could not be used), "ended" (the session
   * finished or the wait ran out without a result line).
   */
  phase: "idle" | "starting" | "waiting" | "imported" | "failed" | "ended";
  appDir?: string;
  url?: string;
  /** The import session (its own session, bound as soon as its slot exists). */
  slot?: string;
  /** The import session was picked up again on mount. */
  rediscovered?: boolean;
  pending: PendingImport[];
  /** Read from the approved command's own tool output. */
  imported?: Imported;
  /** Only relayed in the agent's reply: shown, never used as the patient repo. */
  relayed?: Imported;
  /** The imports area as the approved import command listed it after cloning (feeds the picker). */
  list?: ImportList;
  /** What the last read of the import session held. */
  stats?: HistoryStats;
  deciding?: string;
  error?: string;
}

export interface LiveImport {
  getState(): ImportState;
  subscribe(fn: () => void): () => void;
  /** On mount: pick up the import session this panel started earlier (never creates one). */
  connect(): Promise<void>;
  start(appDir: string, url: string): Promise<void>;
  refresh(): Promise<void>;
  approve(key: string): Promise<void>;
  reject(key: string): Promise<void>;
}

const keyOf = (a: { id: string; mid: string }) => `${a.id}#${a.mid}`;
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
const NOT_IMPORTED = "Import result not adopted:";
const TERMINAL = new Set<ImportState["phase"]>(["imported", "failed", "ended"]);

export function createLiveImport(
  gateway: Gateway | null,
  now: () => Date = () => new Date(),
  makeNonce: () => string = randomNonce,
  store: ImportStore = memoryImportStore(),
): LiveImport {
  let state: ImportState = { phase: "idle", pending: [] };
  let nonce = "";
  /** The pinned command was approved from this panel (this mount, or the saved record). */
  let approvedHere = false;
  /** When the current wait began: start, pick-up, approval, or the last read that showed an approval card. */
  let waitingSince = 0;
  /** Reads in a row that showed the closing reply with nothing adopted. */
  let finishedReads = 0;
  /**
   * A permission row for another command was seen in any read of this
   * session (kept, so a row the Gateway drops once resolved still counts).
   */
  let foreignSeen = false;
  /** Bumped by every start, so a late `onCreated` can tell it was abandoned. */
  let generation = 0;
  const decided = new Set<string>();
  const subs = new Set<() => void>();
  const set = (patch: Partial<ImportState>) => {
    state = { ...state, ...patch };
    for (const fn of subs) fn();
  };
  const phaseNow = (): ImportState["phase"] => state.phase;
  const persist = () => {
    if (state.slot)
      store.save({ v: 1, slot: state.slot, approved: approvedHere });
  };
  /**
   * The import is over. Its session is not picked up again on a remount: an
   * adopted result would otherwise overwrite the Patient repo field each time.
   */
  const settle = (patch: Partial<ImportState>) => {
    if (state.slot) {
      store.dismiss(state.slot);
      store.clear();
    }
    set({ pending: [], ...patch });
  };
  const timedOut = () => now().getTime() - waitingSince >= IMPORT_TIMEOUT_MS;
  const timeoutOutcome = (slot: string): Partial<ImportState> => ({
    phase: "ended",
    error: `${NOT_IMPORTED} no ${IMPORT_MARKER} line from the import command appeared in session ${slot} within ${IMPORT_TIMEOUT_MS / 60_000} minutes.`,
  });

  /**
   * The outcome of one read of the import session, or null to keep waiting.
   * The result is taken only from tool-output rows of the import session that
   * carry this import's nonce, and only when the pinned command was approved
   * (here, or as a resolved pinned permission row) and no other command was
   * seen. It does not depend on the approved permission row staying in the
   * history: on Crew 0.13.0 resolved permission rows are dropped from reads.
   */
  const outcome = (
    rows: HistoryRow[],
    pending: number,
  ): Partial<ImportState> | null => {
    const appDir = state.appDir!;
    const url = state.url!;
    const slot = state.slot!;
    const r = resultFromRows(rows, url, nonce);
    const perms = importPermissions(rows, appDir, url, nonce);
    if (perms.foreign) foreignSeen = true;
    const approved = approvedHere || perms.approved;
    const landed = r.conflict || r.imported || r.failure !== undefined;
    if (landed && foreignSeen)
      return {
        phase: "failed",
        error: `${NOT_IMPORTED} the import session also holds a permission request (pending or decided) for a command other than the pinned import, so its output was not used.`,
      };
    if (landed && approved) {
      if (r.conflict)
        return {
          phase: "failed",
          error:
            "Conflicting import results in the session; none was used as the patient repo.",
        };
      if (r.imported)
        return {
          phase: "imported",
          imported: r.imported,
          list: listFromRows(rows, -1, Infinity, nonce).list,
          error: undefined,
        };
      return { phase: "failed", error: `Import failed: ${r.failure}` };
    }
    if (pending > 0) {
      waitingSince = now().getTime();
      finishedReads = 0;
      return null;
    }
    const reply = importClosingReply(rows, nonce);
    if (reply === "rejected")
      return { phase: "failed", error: IMPORT_REJECTED_REPLY };
    if (reply === "done") {
      // Seen on two reads in a row, so a tool row stored just after the reply still counts.
      if (++finishedReads >= 2)
        return landed
          ? {
              phase: "failed",
              error: `${NOT_IMPORTED} the import in session ${slot} was not approved from this page (and no approved import request is shown in the session), so its result was not used.`,
            }
          : {
              phase: "ended",
              error: `${NOT_IMPORTED} session ${slot} finished, but no ${IMPORT_MARKER} line from the import command was found in its history.`,
            };
      return null;
    }
    finishedReads = 0;
    return timedOut() ? timeoutOutcome(slot) : null;
  };

  const refresh = async () => {
    if (!gateway || !state.slot || !state.appDir || !state.url) return;
    if (state.phase !== "waiting") return;
    const slot = state.slot;
    const appDir = state.appDir;
    const url = state.url;
    const current = () => state.phase === "waiting" && state.slot === slot;
    let rows: HistoryRow[];
    try {
      rows = await gateway.readHistory(slot);
    } catch (e) {
      if (!current()) return;
      if (timedOut()) settle(timeoutOutcome(slot));
      else set({ error: `Could not read the import session: ${message(e)}` });
      return;
    }
    // another import started while reading
    if (!current()) return;
    const pending = pendingApprovals(rows, slot)
      .filter((a) => !decided.has(keyOf(a)))
      .map((approval) => ({
        key: keyOf(approval),
        approval,
        ...classifyImportCommand(
          approval.tool,
          approval.input,
          appDir,
          url,
          nonce,
        ),
      }));
    const stats = historyStats(rows);
    const relayed = resultFromRows(rows, url, nonce).relayed;
    const done = outcome(rows, pending.length);
    if (done) settle({ stats, relayed, ...done });
    else set({ pending, stats, relayed });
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
      settle({ phase: "failed", error: IMPORT_REJECTED_REPLY });
      return;
    }
    approvedHere = true;
    waitingSince = now().getTime();
    finishedReads = 0;
    persist();
    await refresh();
  };

  /** Follow `slot` as the current import (start or pick-up). */
  const bind = (slot: string, patch: Partial<ImportState> = {}) => {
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
        // no slot list: nothing to pick up (Import still starts a new session)
        return;
      }
      const saved = store.load();
      const dismissed = new Set(store.dismissed());
      const listed = new Set(slots.map((r) => strOf(r.key) || strOf(r.slot)));
      // A saved slot the Gateway no longer lists is gone.
      if (saved && !listed.has(saved.slot)) store.clear();
      // The saved slot first, then the newest other import sessions.
      const first =
        saved && listed.has(saved.slot) && !dismissed.has(saved.slot)
          ? [saved.slot]
          : [];
      const order = [
        ...first,
        ...importCandidates(slots, dismissed)
          .map((c) => c.slot)
          .filter((s) => !first.includes(s)),
      ];
      for (const slot of order.slice(0, 3)) {
        const rows = await gateway.readHistory(slot).catch(() => null);
        const found = rows ? importFromRows(rows) : null;
        if (!found) continue;
        // an import was started meanwhile
        if (state.phase !== "idle") return;
        nonce = found.nonce;
        approvedHere = saved?.slot === slot && saved.approved;
        decided.clear();
        bind(slot, {
          appDir: found.appDir,
          url: found.url,
          rediscovered: true,
          pending: [],
          imported: undefined,
          relayed: undefined,
          list: undefined,
          stats: undefined,
          error: undefined,
        });
        await refresh();
        return;
      }
    },
    async start(appDir, input) {
      if (!gateway) return;
      const u = checkImportUrl(input);
      const dirOk = SAFE_PATH.test(appDir) && !appDir.split("/").includes("..");
      if (!u.ok || !dirOk) {
        set({
          phase: "failed",
          error: !u.ok
            ? `Repository URL: ${u.error}`
            : "Wall Doctor checkout: use an absolute path of letters, digits and . _ - / only",
        });
        return;
      }
      // An import still waiting is superseded: never picked up again.
      if (state.slot && !TERMINAL.has(state.phase)) store.dismiss(state.slot);
      approvedHere = false;
      finishedReads = 0;
      foreignSeen = false;
      decided.clear();
      nonce = makeNonce();
      if (!NONCE.test(nonce)) {
        set({ phase: "failed", error: "Could not create an import nonce" });
        return;
      }
      store.clear();
      const gen = ++generation;
      set({
        phase: "starting",
        appDir: norm(appDir),
        url: u.url,
        slot: undefined,
        rediscovered: false,
        pending: [],
        imported: undefined,
        relayed: undefined,
        list: undefined,
        stats: undefined,
        error: undefined,
      });
      let slot: string;
      try {
        // Bound as soon as the slot exists, so the panel reads this session
        // (and a remount finds it) even when the send receipt is late.
        slot = await gateway.startSession(
          `${IMPORT_SLOT_PREFIX}${now().getTime()}`,
          DIAGNOSTICIAN_AGENT,
          buildImportPrompt(appDir, u.url, nonce),
          (created) => {
            if (gen !== generation || phaseNow() !== "starting") return false;
            bind(created);
            return true;
          },
        );
      } catch (e) {
        if (gen !== generation) return;
        const failedSlot = e instanceof SendError ? e.slot : undefined;
        if (failedSlot === undefined || state.slot !== failedSlot) {
          const phase = phaseNow();
          if (phase === "starting" || phase === "waiting")
            set({
              phase: "failed",
              error: `Import session not started: ${message(e)}`,
            });
          return;
        }
        if (e instanceof SendError && e.status !== undefined) {
          // The Gateway refused the prompt: the session holds nothing to read.
          settle({
            phase: "failed",
            error: `Import session not started: ${message(e)}`,
          });
          return;
        }
        // No readable answer: the prompt may have been delivered. Keep
        // following the session; the reads below (and the timeout) tell.
        set({
          error: `The import prompt's receipt could not be read (${message(e)}); following the session.`,
        });
        await refresh();
        return;
      }
      if (gen !== generation) return;
      // A Gateway that did not call onCreated: bind now.
      if (phaseNow() === "starting") bind(slot);
      await refresh();
    },
    refresh,
    approve: (key) => decide(key, "approved"),
    reject: (key) => decide(key, "rejected"),
  };
}
