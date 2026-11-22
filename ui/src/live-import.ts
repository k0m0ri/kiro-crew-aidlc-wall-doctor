// Repository import through the Kiro Crew Gateway: start a diagnostician
// session that runs the pinned import command (`npm run import-repo -- URL`),
// let the human approve it, and read the imported path from the command's own
// output. The path then becomes the patient repo of the live treatment flow.
// No React here (tested in node); every Gateway call goes through ./gateway.ts.
import {
  DIAGNOSTICIAN_AGENT,
  isToolOutputRow,
  pendingApprovals,
  rowTexts,
  type Decision,
  type Gateway,
  type HistoryRow,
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

// --- Controller --------------------------------------------------------------

export interface PendingImport {
  key: string;
  approval: PendingApproval;
  approvable: boolean;
  reason: string;
}

export interface ImportState {
  phase: "idle" | "starting" | "waiting" | "imported" | "failed";
  appDir?: string;
  url?: string;
  slot?: string;
  pending: PendingImport[];
  /** Read from the approved command's own tool output. */
  imported?: Imported;
  /** Only relayed in the agent's reply: shown, never used as the patient repo. */
  relayed?: Imported;
  /** The imports area as the approved import command listed it after cloning (feeds the picker). */
  list?: ImportList;
  deciding?: string;
  error?: string;
}

export interface LiveImport {
  getState(): ImportState;
  subscribe(fn: () => void): () => void;
  start(appDir: string, url: string): Promise<void>;
  refresh(): Promise<void>;
  approve(key: string): Promise<void>;
  reject(key: string): Promise<void>;
}

const keyOf = (a: { id: string; mid: string }) => `${a.id}#${a.mid}`;
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function createLiveImport(
  gateway: Gateway | null,
  now: () => Date = () => new Date(),
  makeNonce: () => string = randomNonce,
): LiveImport {
  let state: ImportState = { phase: "idle", pending: [] };
  /** The permission row approved here, with the URL and nonce it was for. */
  let approved: { mid: string; url: string; nonce: string } | undefined;
  let nonce = "";
  const decided = new Set<string>();
  const subs = new Set<() => void>();
  const set = (patch: Partial<ImportState>) => {
    state = { ...state, ...patch };
    for (const fn of subs) fn();
  };

  /**
   * Bind a result to the approved import command's own tool result:
   * - the approved permission row must be in the history read (otherwise nothing binds);
   * - only tool-output rows after it and before the next permission row are candidates;
   * - a line counts only when it starts with the marker, carries this import's
   *   nonce (unknown to any file in the clone, which predates it) and the
   *   requested URL, and names a path directly inside the reported imports area.
   * Two different qualifying results are a conflict and neither is used.
   * Lines relayed by the agent are shown only, never used.
   */
  const readResult = (rows: HistoryRow[]): Partial<ImportState> => {
    if (!approved) return {};
    const a = approved;
    const at = rows.find(
      (r) => r.role === "permission" && r.meta.mid === a.mid,
    );
    if (!at) return {};
    const next = rows.find(
      (r) => r.index > at.index && r.role === "permission",
    );
    const end = next ? next.index : Infinity;
    const results = new Map<string, Imported>();
    let failure: string | undefined;
    let relayed: Imported | undefined;
    for (const r of rows) {
      if (r.index <= at.index || r.index >= end) continue;
      for (const text of rowTexts(r))
        for (const line of text.split(/\r?\n/)) {
          const p = parseImportLine(line);
          if (!p || p.nonce !== a.nonce) continue;
          if (p.ok && p.imported.url !== a.url) continue;
          if (!isToolOutputRow(r)) {
            if (p.ok) relayed = p.imported;
            continue;
          }
          if (p.ok) results.set(p.imported.path, p.imported);
          else failure ??= p.error;
        }
    }
    if (results.size > 1)
      return {
        phase: "failed",
        error:
          "Conflicting import results in the session; none was used as the patient repo.",
      };
    const only = [...results.values()][0];
    if (only)
      return {
        phase: "imported",
        imported: only,
        list: listFromRows(rows, at.index, end, a.nonce).list,
        error: undefined,
      };
    if (failure !== undefined)
      return { phase: "failed", error: `Import failed: ${failure}`, relayed };
    return relayed ? { relayed } : {};
  };

  const refresh = async () => {
    if (!gateway || !state.slot || !state.appDir || !state.url) return;
    if (state.phase === "imported") return;
    try {
      const rows = await gateway.readHistory(state.slot);
      const appDir = state.appDir;
      const url = state.url;
      const pending = pendingApprovals(rows, state.slot)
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
      set({ pending, ...readResult(rows) });
    } catch (e) {
      set({ error: `Could not read the import session: ${message(e)}` });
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
    if (decision === "approved")
      approved = { mid: p.approval.mid, url: state.url!, nonce };
    set({
      deciding: undefined,
      pending: state.pending.filter((x) => x.key !== key),
      ...(decision === "rejected"
        ? {
            phase: "failed" as const,
            error: "Import rejected; nothing was cloned.",
          }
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
      approved = undefined;
      decided.clear();
      nonce = makeNonce();
      if (!NONCE.test(nonce)) {
        set({ phase: "failed", error: "Could not create an import nonce" });
        return;
      }
      set({
        phase: "starting",
        appDir: norm(appDir),
        url: u.url,
        slot: undefined,
        pending: [],
        imported: undefined,
        relayed: undefined,
        list: undefined,
        error: undefined,
      });
      try {
        const slot = await gateway.startSession(
          `wall-doctor-import-${now().getTime()}`,
          DIAGNOSTICIAN_AGENT,
          buildImportPrompt(appDir, u.url, nonce),
        );
        set({ phase: "waiting", slot });
      } catch (e) {
        set({
          phase: "failed",
          error: `Import session not started: ${message(e)}`,
        });
        return;
      }
      await refresh();
    },
    refresh,
    approve: (key) => decide(key, "approved"),
    reject: (key) => decide(key, "rejected"),
  };
}
