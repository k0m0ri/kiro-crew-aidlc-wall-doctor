// Bot watch wiring (Issue #113, step 1 part B): the controllers behind the
// dashboard's Bot check-in entries, watch state, registration offer and
// Delete. The command shapes, the permission-row rule and the result parsers
// are part A's (watch.ts, checkins.ts); this module only runs them:
// - one diagnostician session per pinned command, started by an explicit
//   click, with one approval card (the check-in listing runs one such
//   session per page, back to back after one click, Issue #160);
// - the result read only through pinnedResult (tool-output rows, this run's
//   nonce, foreign permission rows void it);
// - what an adopted result changes on the page (the ledger cache, the rules
//   observations and their cache (Issue #121), the live harness experiments
//   and their cache (Issue #51), the probe tasks and their cache (Issue #51
//   S3a), the in-page watch registry
//   view, the removal of a deleted project).
// Nothing here starts a session, approves anything or posts on mount:
// reattach() only reads the ledger, rules, experiments and probes caches. record-checkin and `watch remove`
// are never requested (PinnedRequest has no such kind).
// No React here (tested in node); every Gateway call goes through ./gateway.ts.
import {
  DIAGNOSTICIAN_AGENT,
  SendError,
  historyStats,
  isToolOutputRow,
  pendingApprovals,
  type Decision,
  type Gateway,
  type HistoryRow,
  type HistoryStats,
} from "./gateway.ts";
import { NONCE, randomNonce } from "./imports-area.ts";
import type { PendingImport } from "./live-import.ts";
import {
  CHECKIN_LIST_MAX_PAGES,
  CHECKIN_LIST_SLOT_PREFIX,
  adoptCheckins,
  assembleCheckinList,
  dropProject,
  memoryLedgerStore,
  parseCheckinListLine,
  type CheckinEntry,
  type CheckinList,
  type CheckinListPart,
  type LedgerStore,
} from "./checkins.ts";
import {
  memoryRulesStore,
  type RulesObservation,
  type RulesStore,
} from "./rules-manifest.ts";
import {
  memoryExperimentsStore,
  type ExperimentObservation,
  type ExperimentsStore,
} from "./experiments.ts";
import {
  memoryProbesStore,
  type ProbeEntry,
  type ProbesStore,
} from "./probes.ts";
import { isImportedPath } from "./recorded-results.ts";
import {
  classifyPinnedCommand,
  parseRemoveImportLine,
  parseWatchLine,
  pinnedArgs,
  pinnedCommand,
  pinnedPermissions,
  pinnedResult,
  type PinnedRequest,
  type RemoveImportResult,
  type ResultLine,
  type WatchEntry,
  type WatchRegistry,
  type WatchResult,
} from "./watch.ts";

/** Slot name prefixes of the page's watch and delete sessions (`<prefix><ms>`). */
export const WATCH_SLOT_PREFIX = "wall-doctor-watch-";
export const REMOVE_SLOT_PREFIX = "wall-doctor-remove-import-";
export { CHECKIN_LIST_SLOT_PREFIX };

/** With no approval card shown and nothing landed for this long, the run ends in an error. */
export const PINNED_TIMEOUT_MS = 180_000;
/** The closing replies buildPinnedPrompt asks the agent for. */
export const PINNED_DONE_REPLY = "Command done.";
export const PINNED_REJECTED_REPLY = "Command rejected.";

const SAFE_PATH = /^\/[A-Za-z0-9._/-]+$/;
const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
const keyOf = (a: { id: string; mid: string }) => `${a.id}#${a.mid}`;

// --- Prompt ------------------------------------------------------------------

const PURPOSE: Record<PinnedRequest["kind"], string> = {
  "watch-add":
    "It registers the imported project for the wall-doctor Bot's weekly read-only check-in in Wall Doctor's watch registry (~/.wall-doctor/watch.json). It changes nothing in the project and grants no treatment rights.",
  "watch-set":
    "It sets the project's opt-out flag in Wall Doctor's watch registry (~/.wall-doctor/watch.json). The project and its recorded results stay.",
  "watch-list":
    "It only prints Wall Doctor's watch registry; it creates, changes and deletes nothing.",
  "list-checkins":
    "It only prints one page of the listing of the Bot's check-in records in Wall Doctor's check-in inbox (~/.wall-doctor/checkins); it creates, changes and deletes nothing.",
  "remove-import":
    "It deletes the imported project's clone from Wall Doctor's imports area, its check-in records and its watch registry entry. Nothing outside Wall Doctor's area is touched.",
};

/** What the run is called in messages. */
export const RUN_LABEL: Record<PinnedRequest["kind"], string> = {
  "watch-add": "Bot watch registration",
  "watch-set": "Bot watch change",
  "watch-list": "Bot watch state",
  "list-checkins": "Bot check-in listing",
  "remove-import": "Delete",
};

/** The prompt of a pinned-command session, or "" when the request yields no command. */
export function buildPinnedPrompt(
  appDir: string,
  r: PinnedRequest,
  nonce: string,
): string {
  const cmd = pinnedCommand(appDir, r, nonce);
  if (!cmd) return "";
  return [
    `Wall Doctor ${RUN_LABEL[r.kind].toLowerCase()}, started from the dashboard. Follow these steps exactly.`,
    "",
    `1. Run exactly this command. ${PURPOSE[r.kind]} It waits for the human's approval in the dashboard.`,
    `   ${cmd}`,
    `   If it is rejected, do not retry and do not run any other command. Reply "${PINNED_REJECTED_REPLY}" and stop.`,
    `2. When it has run, reply "${PINNED_DONE_REPLY}" and stop. Do not copy or summarize its output.`,
    "",
    "Rules: run no shell command other than this one, and no other tool either: do not read, grep or list anything yourself. Never push, open pull requests or issues, or send anything to any external service.",
  ].join("\n");
}

/**
 * The request, checkout and nonce of a prompt this page sent
 * (buildPinnedPrompt), or null for any other text: the whole text must be
 * exactly that prompt.
 */
export function pinnedFromPrompt(
  text: string,
): { appDir: string; request: PinnedRequest; nonce: string } | null {
  const m = /^\s*npm --prefix (\S+) run (\S+) -- (.+)$/m.exec(text);
  if (!m) return null;
  const appDir = m[1]!;
  const script = m[2]!;
  const a = m[3]!.trim().split(/\s+/);
  let request: PinnedRequest | null = null;
  let nonce = "";
  const tail = (i: number) =>
    a.length === i + 2 && a[i] === "--nonce" ? a[i + 1]! : "";
  if (script === "list-checkins") {
    // The CLI's bound (core/checkin-cli.ts) and pinnedArgs': 0-999, no leading zeros.
    const page =
      a[0] === "--page" &&
      /^(?:0|[1-9]\d*)$/.test(a[1] ?? "") &&
      Number(a[1]) < CHECKIN_LIST_MAX_PAGES;
    nonce = page ? tail(2) : "";
    request = page ? { kind: "list-checkins", page: Number(a[1]) } : null;
  } else if (script === "remove-import") {
    nonce = tail(1);
    request = { kind: "remove-import", path: a[0]! };
  } else if (script === "watch" && a[0] === "list") {
    nonce = tail(1);
    request = { kind: "watch-list" };
  } else if (
    script === "watch" &&
    a[0] === "add" &&
    a[2] === "--diagnosed-at"
  ) {
    nonce = tail(4);
    request = { kind: "watch-add", path: a[1]!, diagnosedAt: a[3]! };
  } else if (
    script === "watch" &&
    a[0] === "set" &&
    a[2] === "--watched" &&
    (a[3] === "true" || a[3] === "false")
  ) {
    nonce = tail(4);
    request = {
      kind: "watch-set",
      projectKey: a[1]!,
      watched: a[3] === "true",
    };
  }
  if (!request || !NONCE.test(nonce) || !SAFE_PATH.test(appDir)) return null;
  return text.trim() === buildPinnedPrompt(appDir, request, nonce).trim()
    ? { appDir: norm(appDir), request, nonce }
    : null;
}

// --- Result of a run ---------------------------------------------------------

/**
 * One page of the check-in listing as one run read it (Issue #160): the
 * distinct part lines of that page with this run's nonce. Parts of the page
 * that were cut in the history row are simply absent; the page sequence
 * (createBotWatch) puts the pages together and counts what is missing.
 */
export interface CheckinListPage {
  listing: string;
  page: number;
  pages: number;
  parts: CheckinListPart[];
}

/** What an adopted pinned-command result is, by command. */
export type PinnedOutput =
  | { kind: "watch"; result: WatchResult }
  | { kind: "remove-import"; result: RemoveImportResult }
  | { kind: "list-checkins"; result: CheckinListPage };

/**
 * What one result line is: a whole result, or one part of the check-in
 * listing (Issue #160), which assemblePinned puts together.
 */
export type PinnedPart =
  | Exclude<PinnedOutput, { kind: "list-checkins" }>
  | { kind: "list-checkins"; result: CheckinListPart };

const lift =
  <T>(
    kind: PinnedPart["kind"],
    parse: (line: string) => ResultLine<T> | null,
  ) =>
  (line: string): ResultLine<PinnedPart> | null => {
    const p = parse(line);
    if (!p) return null;
    return p.ok
      ? {
          ok: true,
          nonce: p.nonce,
          result: { kind, result: p.result } as PinnedPart,
        }
      : p;
  };

const parseListing = (line: string): ResultLine<CheckinListPart> | null => {
  const p = parseCheckinListLine(line);
  if (!p) return null;
  return p.ok
    ? { ok: true, nonce: p.nonce, result: p.part }
    : { ok: false, nonce: p.nonce, error: p.error };
};

/** The parser of a request's result line. */
export function parserFor(
  r: PinnedRequest,
): (line: string) => ResultLine<PinnedPart> | null {
  switch (r.kind) {
    case "list-checkins":
      return lift("list-checkins", parseListing);
    case "remove-import":
      return lift("remove-import", parseRemoveImportLine);
    default:
      return lift("watch", parseWatchLine);
  }
}

/**
 * The result from the distinct lines of a run, or null (a conflict): the
 * listing's parts must all be on one page of one listing and put together
 * without a conflict (assembleCheckinList); any other result must be one
 * line.
 */
export function assemblePinned(parts: PinnedPart[]): PinnedOutput | null {
  const listing = parts.flatMap((p) =>
    p.kind === "list-checkins" ? [p.result] : [],
  );
  if (listing.length > 0) {
    if (listing.length !== parts.length) return null;
    const first = listing[0]!;
    if (
      listing.some(
        (p) =>
          p.listing !== first.listing ||
          p.page !== first.page ||
          p.pages !== first.pages,
      ) ||
      !assembleCheckinList(listing)
    )
      return null;
    return {
      kind: "list-checkins",
      result: {
        listing: first.listing,
        page: first.page,
        pages: first.pages,
        parts: [...listing].sort((a, b) => a.index - b.index),
      },
    };
  }
  const only = parts.length === 1 ? parts[0] : undefined;
  return only && only.kind !== "list-checkins" ? only : null;
}

const baseName = (p: string) => norm(p).split("/").pop() ?? "";

/** Whether a result answers the request: the requested action, project and path. */
export function resultMatches(r: PinnedRequest, o: PinnedOutput): boolean {
  switch (r.kind) {
    case "list-checkins":
      return o.kind === "list-checkins" && o.result.page === r.page;
    case "remove-import":
      return (
        o.kind === "remove-import" &&
        o.result.path === norm(r.path) &&
        o.result.projectKey === baseName(r.path)
      );
    case "watch-list":
      return o.kind === "watch" && o.result.action === "list";
    case "watch-set":
      return (
        o.kind === "watch" &&
        o.result.action === "set" &&
        o.result.projectKey === r.projectKey
      );
    case "watch-add":
      return (
        o.kind === "watch" &&
        o.result.action === "add" &&
        o.result.projectKey === baseName(r.path) &&
        (o.result.registry?.projects.some(
          (p) =>
            p.projectKey === o.result.projectKey && p.path === norm(r.path),
        ) ??
          false)
      );
  }
}

/** The agent's closing reply: an agent row whose whole trimmed text is the reply. */
export function closingReply(
  rows: HistoryRow[],
): "done" | "rejected" | undefined {
  let out: "done" | "rejected" | undefined;
  for (const r of rows) {
    if (r.role === "user" || r.role === "permission" || isToolOutputRow(r))
      continue;
    const t = r.content.trim();
    if (t === PINNED_REJECTED_REPLY) out = "rejected";
    else if (t === PINNED_DONE_REPLY) out = "done";
  }
  return out;
}

// --- One pinned-command run --------------------------------------------------

/**
 * Why a run failed: the page sequence of the check-in listing stops on
 * "rejected", "foreign", "cli-failed" and "not-started", and counts any
 * other failure as one page that could not be read.
 */
export type PinnedFailure =
  | "rejected"
  | "foreign"
  | "cli-failed"
  | "not-started"
  | "conflict"
  | "mismatch"
  | "not-approved"
  | "no-result"
  | "timeout"
  | "unreadable";

export interface PinnedRunState {
  phase: "idle" | "starting" | "waiting" | "done" | "failed";
  /** Set with phase "failed". */
  failure?: PinnedFailure;
  request?: PinnedRequest;
  appDir?: string;
  /** The run's own session (never the treatment, import or listing session). */
  slot?: string;
  pending: PendingImport[];
  /** The adopted result (phase "done"). */
  output?: PinnedOutput;
  stats?: HistoryStats;
  deciding?: string;
  error?: string;
}

export interface PinnedRun {
  getState(): PinnedRunState;
  subscribe(fn: () => void): () => void;
  /** Start a session for this request (refused while one runs). */
  start(appDir: string, request: PinnedRequest): Promise<void>;
  refresh(): Promise<void>;
  approve(key: string): Promise<void>;
  reject(key: string): Promise<void>;
}

const running = (s: PinnedRunState) =>
  s.phase === "starting" || s.phase === "waiting";

export function createPinnedRun(opts: {
  gateway: Gateway | null;
  slotPrefix: string;
  now?: () => Date;
  makeNonce?: () => string;
  /** Called once with an adopted result, before the run shows it as done. */
  onOutput?: (o: PinnedOutput, r: PinnedRequest) => void;
}): PinnedRun {
  const { gateway, slotPrefix } = opts;
  const now = opts.now ?? (() => new Date());
  const makeNonce = opts.makeNonce ?? randomNonce;
  let state: PinnedRunState = { phase: "idle", pending: [] };
  let nonce = "";
  let approvedHere = false;
  let waitingSince = 0;
  let finishedReads = 0;
  /** A foreign permission row was seen in any read of this run (kept across reads). */
  let foreignSeen = false;
  let gen = 0;
  const decided = new Set<string>();
  const subs = new Set<() => void>();
  const set = (patch: Partial<PinnedRunState>) => {
    state = { ...state, ...patch };
    for (const fn of subs) fn();
  };
  const label = () => (state.request ? RUN_LABEL[state.request.kind] : "Run");
  const timedOut = () => now().getTime() - waitingSince >= PINNED_TIMEOUT_MS;

  const outcome = (
    rows: HistoryRow[],
    pending: number,
  ): Partial<PinnedRunState> | null => {
    const appDir = state.appDir!;
    const request = state.request!;
    const slot = state.slot!;
    if (pinnedPermissions(rows, appDir, request, nonce).foreign)
      foreignSeen = true;
    if (foreignSeen)
      return {
        phase: "failed",
        failure: "foreign",
        error: `${label()} not used: the session ${slot} holds a permission request (pending or decided) for a command other than the pinned one. Reject it in the Crew chat if it is still open.`,
      };
    const r = pinnedResult({
      rows,
      appDir,
      request,
      nonce,
      approvedHere,
      parse: parserFor(request),
      assemble: assemblePinned,
      matches: (o) => resultMatches(request, o),
    });
    switch (r.status) {
      case "adopted":
        return { phase: "done", output: r.result, error: undefined };
      case "failed":
        return {
          phase: "failed",
          failure: "cli-failed",
          error: `${label()} failed: ${r.error}`,
        };
      case "conflict":
        return {
          phase: "failed",
          failure: "conflict",
          error: `${label()}: conflicting results in the session; none was used.`,
        };
      case "mismatch":
        return {
          phase: "failed",
          failure: "mismatch",
          error: `${label()}: the result names another action, project, path or page than the one requested; it was not used.`,
        };
      case "foreign":
        // (covered above)
        return {
          phase: "failed",
          failure: "foreign",
          error: `${label()} not used.`,
        };
    }
    if (pending > 0) {
      waitingSince = now().getTime();
      finishedReads = 0;
      return null;
    }
    const reply = closingReply(rows);
    if (reply === "rejected")
      return {
        phase: "failed",
        failure: "rejected",
        error: `${label()} rejected.`,
      };
    if (reply === "done") {
      if (++finishedReads >= 2)
        return {
          phase: "failed",
          failure: r.status === "not-approved" ? "not-approved" : "no-result",
          error:
            r.status === "not-approved"
              ? `${label()}: the result in session ${slot} was not approved from this page, so it was not used.`
              : `${label()}: session ${slot} finished, but no result from the command was found in its history.`,
        };
      return null;
    }
    finishedReads = 0;
    return timedOut()
      ? {
          phase: "failed",
          failure: "timeout",
          error: `${label()}: no result appeared in session ${slot} within ${PINNED_TIMEOUT_MS / 60_000} minutes.`,
        }
      : null;
  };

  const refresh = async () => {
    if (!gateway || state.phase !== "waiting" || !state.slot) return;
    const slot = state.slot;
    const mine = gen;
    const current = () =>
      gen === mine && state.phase === "waiting" && state.slot === slot;
    let rows: HistoryRow[];
    try {
      rows = await gateway.readHistory(slot);
    } catch (e) {
      if (!current()) return;
      if (timedOut())
        set({
          phase: "failed",
          failure: "unreadable",
          pending: [],
          error: `${label()}: could not read session ${slot}: ${message(e)}`,
        });
      else set({ error: `Could not read the session: ${message(e)}` });
      return;
    }
    if (!current()) return;
    const appDir = state.appDir!;
    const request = state.request!;
    const pending = pendingApprovals(rows, slot)
      .filter((a) => !decided.has(keyOf(a)))
      .map((approval) => ({
        key: keyOf(approval),
        approval,
        ...classifyPinnedCommand(
          approval.tool,
          approval.input,
          appDir,
          request,
          nonce,
        ),
      }));
    const stats = historyStats(rows);
    const done = outcome(rows, pending.length);
    if (!done) {
      set({ pending, stats });
      return;
    }
    if (done.phase === "done" && done.output)
      opts.onOutput?.(done.output, request);
    // A foreign card stays visible so it can still be rejected from here.
    set({
      stats,
      ...done,
      pending:
        done.phase === "failed" ? pending.filter((p) => !p.approvable) : [],
    });
  };

  const decide = async (key: string, decision: Decision) => {
    const p = state.pending.find((x) => x.key === key);
    if (!gateway || !p) {
      set({ error: "That approval is no longer pending." });
      return;
    }
    if (
      decision === "approved" &&
      (!p.approvable || state.phase !== "waiting")
    ) {
      set({
        error: `Not approvable from the dashboard: ${p.reason || "the run is over"}`,
      });
      return;
    }
    set({
      deciding: key,
      error: state.phase === "failed" ? state.error : undefined,
    });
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
    if (state.phase !== "waiting") return;
    if (decision === "rejected") {
      set({
        phase: "failed",
        failure: "rejected",
        pending: [],
        error: `${label()} rejected.`,
      });
      return;
    }
    approvedHere = true;
    waitingSince = now().getTime();
    finishedReads = 0;
    await refresh();
  };

  return {
    getState: () => state,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    async start(appDir, request) {
      if (!gateway || running(state)) return;
      const n = makeNonce();
      const prompt = NONCE.test(n) ? buildPinnedPrompt(appDir, request, n) : "";
      const mine = ++gen;
      nonce = n;
      approvedHere = false;
      foreignSeen = false;
      finishedReads = 0;
      decided.clear();
      if (!prompt) {
        set({
          phase: "failed",
          failure: "not-started",
          request,
          appDir: undefined,
          slot: undefined,
          pending: [],
          output: undefined,
          stats: undefined,
          error: `${RUN_LABEL[request.kind]}: the Wall Doctor checkout or the project path is not usable (absolute path of letters, digits and . _ - / only).`,
        });
        return;
      }
      set({
        phase: "starting",
        failure: undefined,
        request,
        appDir: norm(appDir),
        slot: undefined,
        pending: [],
        output: undefined,
        stats: undefined,
        error: undefined,
      });
      try {
        await gateway.startSession(
          `${slotPrefix}${now().getTime()}`,
          DIAGNOSTICIAN_AGENT,
          prompt,
          (slot) => {
            if (gen !== mine || state.phase !== "starting") return false;
            waitingSince = now().getTime();
            set({ phase: "waiting", slot });
            return true;
          },
        );
      } catch (e) {
        if (gen !== mine) return;
        const slot = e instanceof SendError ? e.slot : undefined;
        if (
          slot === undefined ||
          state.slot !== slot ||
          (e instanceof SendError && e.status !== undefined)
        ) {
          set({
            phase: "failed",
            failure: "not-started",
            pending: [],
            error: `${RUN_LABEL[request.kind]}: session not started: ${message(e)}`,
          });
          return;
        }
        // No readable answer: the prompt may have been delivered. Keep following.
        set({
          error: `The prompt's receipt could not be read (${message(e)}); following the session.`,
        });
      }
      await refresh();
    },
    refresh,
    approve: (key) => decide(key, "approved"),
    reject: (key) => decide(key, "rejected"),
  };
}

// --- The page's Bot watch state ----------------------------------------------

/**
 * The watch registry as this page knows it: not loaded until a `watch`
 * result line was adopted in this page (list, set or add). `registry: null`
 * means the line said no registry file exists yet.
 */
export type WatchView =
  { loaded: false } | { loaded: true; registry: WatchRegistry | null };

export interface ListingSummary {
  /** When the listing was adopted (page clock). */
  at: string;
  exists: boolean;
  listed: number;
  added: number;
  dropped: number;
  omitted: number;
  skipped: { invalid: number; symlink: number; oversized: number };
  /** Lines the CLI printed for the listing, and how many of them were not readable (Issue #160). */
  parts: number;
  missingParts: number;
  /** Pages (runs) of the listing, and how many of them gave no readable line. */
  pages: number;
  missingPages: number;
  /**
   * Page runs whose lines belong to another listing than page 1's (the inbox
   * changed during the check); they were not used and are in missingPages.
   */
  changedPages: number;
  /** Why the page sequence stopped before its last page (a rejection, a foreign command, a CLI failure), if it did. */
  stopped?: string;
}

/**
 * The page sequence of one "Check for Bot results" (Issue #160): one pinned
 * run per page of the listing, each with its own session, nonce and
 * approval card. `pages` is known once a page run was read.
 */
export interface ListingProgress {
  active: boolean;
  /** The page the current (or last) run reads, 0-based. */
  page: number;
  pages?: number;
  /**
   * Why the last sequence adopted nothing: its pages conflict, or page 0's
   * run ended without a usable result (Issue #168).
   */
  error?: string;
}

export interface RemovalNotice {
  path: string;
  projectKey: string;
  name: string;
  /** Why the watch entry could not be dropped, or null. */
  watchError: string | null;
  checkins: number;
  /** Increments per removal, so the page applies each one once. */
  seq: number;
}

export interface BotWatchState {
  /** The adopted check-in entries (the ledger cache), newest first. */
  ledger: CheckinEntry[];
  /**
   * The rules observations of the last adopted listing (their own cache),
   * one per project. Replaced wholesale on each adoption: core derived them
   * over the whole inbox. Never derived from the ledger.
   */
  rules: RulesObservation[];
  /**
   * The frozen experiments of the last adopted listing (their own cache),
   * each judged in core (Issue #51). Replaced wholesale on each adoption.
   */
  experiments: ExperimentObservation[];
  /**
   * The probe tasks of the last adopted listing (their own cache), each
   * run's outcome derived in core (Issue #51, S3a). Replaced wholesale on
   * each adoption; never part of an experiment.
   */
  probes: ProbeEntry[];
  /** reattach() ran: the cache was read. */
  reattached: boolean;
  lastListing?: ListingSummary;
  watch: WatchView;
  /** Import paths registered from this page (a `watch add` result). */
  registeredHere: string[];
  /** Import paths whose registration offer was dismissed in this page session. */
  dismissedOffers: string[];
  lastRemoval?: RemovalNotice;
  /** The check-in listing's page sequence. */
  listing: ListingProgress;
  checkins: PinnedRunState;
  watchRun: PinnedRunState;
  removeRun: PinnedRunState;
}

export interface BotWatch {
  getState(): BotWatchState;
  subscribe(fn: () => void): () => void;
  /** On mount: read the ledger cache. Never starts a session, never calls the Gateway. */
  reattach(): void;
  /**
   * "Check for Bot results": the pinned list-checkins command, one run (one
   * session, one approval card) per page of the listing, back to back.
   */
  checkForResults(appDir: string): Promise<void>;
  /** The pinned `watch list` (one approval card). */
  loadWatch(appDir: string): Promise<void>;
  /** Opt-out / opt-in: the pinned `watch set` (one approval card). */
  setWatched(
    appDir: string,
    projectKey: string,
    watched: boolean,
  ): Promise<void>;
  /** The post-adoption offer: the pinned `watch add` with the diagnosis time (one approval card). */
  register(appDir: string, path: string, diagnosedAt: string): Promise<void>;
  /** Dismiss the registration offer for this project for the rest of the page session. */
  dismissOffer(path: string): void;
  /** Delete: the pinned remove-import (one approval card). */
  remove(appDir: string, path: string): Promise<void>;
  refresh(): Promise<void>;
  runs: { checkins: PinnedRun; watch: PinnedRun; remove: PinnedRun };
}

/** The project key of an imported project: its directory name (core/watch.ts describeProject). */
export function importProjectKey(path: string): string | undefined {
  return isImportedPath(path) ? baseName(path) : undefined;
}

export function createBotWatch(opts: {
  gateway: Gateway | null;
  ledger?: LedgerStore;
  rules?: RulesStore;
  experiments?: ExperimentsStore;
  probes?: ProbesStore;
  now?: () => Date;
  makeNonce?: () => string;
}): BotWatch {
  const store = opts.ledger ?? memoryLedgerStore();
  const rulesStore = opts.rules ?? memoryRulesStore();
  const experimentsStore = opts.experiments ?? memoryExperimentsStore();
  const probesStore = opts.probes ?? memoryProbesStore();
  const now = opts.now ?? (() => new Date());
  const subs = new Set<() => void>();
  let removals = 0;
  /**
   * Adopt a listing put together from its pages. Its records merge into the
   * ledger. The rules, experiments and probe caches are replaced wholesale,
   * so only by a complete listing: an incomplete one (a part or a page not
   * readable, Issue #160) adds its valid records and leaves them as they were.
   */
  const adoptListing = (
    list: CheckinList,
    extra: { changedPages: number; stopped?: string },
  ) => {
    const { entries, added } = adoptCheckins(state.ledger, list.entries);
    store.save(entries);
    const complete = list.missingParts === 0 && list.missingPages === 0;
    const rules = complete ? [...list.rules] : state.rules;
    const experiments = complete ? [...list.experiments] : state.experiments;
    const probes = complete ? [...list.probes] : state.probes;
    if (complete) {
      rulesStore.save(rules);
      experimentsStore.save(experiments);
      probesStore.save(probes);
    }
    patch({
      ledger: entries,
      rules,
      experiments,
      probes,
      lastListing: {
        at: now().toISOString(),
        exists: list.exists,
        listed: list.entries.length,
        added,
        dropped: list.dropped,
        omitted: list.omitted,
        skipped: { ...list.skipped },
        parts: list.parts,
        missingParts: list.missingParts,
        pages: list.pages,
        missingPages: list.missingPages,
        changedPages: extra.changedPages,
        ...(extra.stopped !== undefined ? { stopped: extra.stopped } : {}),
      },
    });
  };
  const onOutput = (o: PinnedOutput, r: PinnedRequest) => {
    // A listing page is collected by the page sequence below.
    if (o.kind === "list-checkins") return;
    if (o.kind === "watch") {
      patch({
        watch: { loaded: true, registry: o.result.registry },
        ...(r.kind === "watch-add"
          ? {
              registeredHere: [
                ...state.registeredHere.filter((p) => p !== norm(r.path)),
                norm(r.path),
              ],
            }
          : {}),
      });
      return;
    }
    const res = o.result;
    const ledger = dropProject(state.ledger, res.projectKey);
    store.save(ledger);
    const rules = dropProject(state.rules, res.projectKey);
    rulesStore.save(rules);
    const experiments = dropProject(state.experiments, res.projectKey);
    experimentsStore.save(experiments);
    const probes = dropProject(state.probes, res.projectKey);
    probesStore.save(probes);
    // The line says the entry is gone: the page's registry view drops it too.
    // With watchError the entry is still in the file, so the view keeps it.
    const w = state.watch;
    const watch: WatchView =
      w.loaded && w.registry && res.removed.watchEntry
        ? {
            loaded: true,
            registry: {
              ...w.registry,
              projects: w.registry.projects.filter(
                (p) => p.projectKey !== res.projectKey,
              ),
            },
          }
        : w;
    patch({
      ledger,
      rules,
      experiments,
      probes,
      watch,
      registeredHere: state.registeredHere.filter((p) => p !== res.path),
      lastRemoval: {
        path: res.path,
        projectKey: res.projectKey,
        name: res.projectKey,
        watchError: res.watchError,
        checkins: res.removed.checkins,
        seq: ++removals,
      },
    });
  };
  const mk = (slotPrefix: string) =>
    createPinnedRun({
      gateway: opts.gateway,
      slotPrefix,
      now,
      makeNonce: opts.makeNonce,
      onOutput,
    });
  const listingRun = mk(CHECKIN_LIST_SLOT_PREFIX);

  // --- The listing's page sequence (Issue #160) ---------------------------
  // Page 0 tells how many pages the listing has; each further page is its
  // own pinned run, started when the previous one has ended. Pages are kept
  // in memory only and adopted once, when the sequence ends.
  interface Sequence {
    appDir: string;
    page: number;
    listing?: string;
    pages?: number;
    parts: CheckinListPart[];
    changedPages: number;
  }
  let seq: Sequence | undefined;
  let advancing: Promise<void> | undefined;
  const STOPS = new Set<PinnedFailure>([
    "rejected",
    "foreign",
    "cli-failed",
    "not-started",
  ]);
  const progress = () =>
    patch({
      listing: seq
        ? {
            active: true,
            page: seq.page,
            ...(seq.pages !== undefined ? { pages: seq.pages } : {}),
          }
        : {
            page: state.listing.page,
            active: false,
            ...(state.listing.pages !== undefined
              ? { pages: state.listing.pages }
              : {}),
          },
    });
  const finish = (q: Sequence, stopped?: string, lost?: string) => {
    seq = undefined;
    progress();
    if (lost !== undefined) {
      // Page 0 was lost: the page count is unknown, so nothing follows and
      // nothing is adopted; the listing state still records the check.
      patch({
        listing: {
          ...state.listing,
          error: `${RUN_LABEL["list-checkins"]}: the check ran, but its first page gave no usable result, so nothing was adopted (${lost}).`,
        },
      });
      return;
    }
    if (q.parts.length === 0) return;
    const list = assembleCheckinList(q.parts);
    if (!list) {
      patch({
        listing: {
          ...state.listing,
          error: `${RUN_LABEL["list-checkins"]}: the pages put together conflict; none was used.`,
        },
      });
      return;
    }
    adoptListing(list, { changedPages: q.changedPages, stopped });
  };
  const step = async () => {
    for (;;) {
      const q = seq;
      if (!q) return;
      const s = listingRun.getState();
      if (
        (s.phase !== "done" && s.phase !== "failed") ||
        s.request?.kind !== "list-checkins" ||
        s.request.page !== q.page
      )
        return;
      let stopped: string | undefined;
      let lost: string | undefined;
      if (s.phase === "done" && s.output?.kind === "list-checkins") {
        const pg = s.output.result;
        if (q.listing === undefined) {
          q.listing = pg.listing;
          q.pages = pg.pages;
        }
        if (pg.listing === q.listing && pg.pages === q.pages)
          q.parts.push(...pg.parts);
        else q.changedPages++;
      } else if (!s.failure || STOPS.has(s.failure)) {
        stopped = s.error ?? "the run failed";
      } else if (q.pages === undefined) {
        lost = s.error ?? "the run failed";
      }
      const next = q.page + 1;
      if (stopped !== undefined || q.pages === undefined || next >= q.pages) {
        finish(
          q,
          stopped !== undefined && q.pages !== undefined
            ? `stopped at page ${next} of ${q.pages}: ${stopped}`
            : undefined,
          lost,
        );
        return;
      }
      q.page = next;
      progress();
      await listingRun.start(q.appDir, { kind: "list-checkins", page: next });
      const r = listingRun.getState().request;
      if (r?.kind !== "list-checkins" || r.page !== next) {
        // The run refused to start (it cannot, with a Gateway and no run
        // going): end the sequence rather than wait for it.
        finish(
          q,
          `stopped at page ${next + 1} of ${q.pages}: the page run did not start`,
        );
        return;
      }
    }
  };
  const advance = (): Promise<void> => {
    advancing ??= step().finally(() => {
      advancing = undefined;
    });
    return advancing;
  };
  const checkinsRun: PinnedRun = {
    getState: listingRun.getState,
    subscribe: listingRun.subscribe,
    async start(appDir) {
      if (!opts.gateway || seq || running(listingRun.getState())) return;
      seq = { appDir, page: 0, parts: [], changedPages: 0 };
      progress();
      await listingRun.start(appDir, { kind: "list-checkins", page: 0 });
      await advance();
    },
    async refresh() {
      await listingRun.refresh();
      await advance();
    },
    async approve(key) {
      await listingRun.approve(key);
      await advance();
    },
    async reject(key) {
      await listingRun.reject(key);
      await advance();
    },
  };
  const runs = {
    checkins: checkinsRun,
    watch: mk(WATCH_SLOT_PREFIX),
    remove: mk(REMOVE_SLOT_PREFIX),
  };
  let state: BotWatchState = {
    ledger: [],
    rules: [],
    experiments: [],
    probes: [],
    reattached: false,
    watch: { loaded: false },
    registeredHere: [],
    dismissedOffers: [],
    listing: { active: false, page: 0 },
    checkins: runs.checkins.getState(),
    watchRun: runs.watch.getState(),
    removeRun: runs.remove.getState(),
  };
  const emit = () => {
    for (const fn of subs) fn();
  };
  const patch = (p: Partial<BotWatchState>) => {
    state = { ...state, ...p };
    emit();
  };
  runs.checkins.subscribe(() => patch({ checkins: runs.checkins.getState() }));
  runs.watch.subscribe(() => patch({ watchRun: runs.watch.getState() }));
  runs.remove.subscribe(() => patch({ removeRun: runs.remove.getState() }));
  return {
    getState: () => state,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    reattach() {
      if (state.reattached) return;
      // Entries adopted in this page before the cache was read stay.
      // Observations adopted in this page before the cache was read are newer.
      patch({
        ledger: adoptCheckins(store.load(), state.ledger).entries,
        rules: state.lastListing ? state.rules : rulesStore.load(),
        experiments: state.lastListing
          ? state.experiments
          : experimentsStore.load(),
        probes: state.lastListing ? state.probes : probesStore.load(),
        reattached: true,
      });
    },
    checkForResults: (appDir) =>
      runs.checkins.start(appDir, { kind: "list-checkins", page: 0 }),
    loadWatch: (appDir) => runs.watch.start(appDir, { kind: "watch-list" }),
    setWatched: (appDir, projectKey, watched) =>
      runs.watch.start(appDir, { kind: "watch-set", projectKey, watched }),
    register: (appDir, path, diagnosedAt) =>
      runs.watch.start(appDir, { kind: "watch-add", path, diagnosedAt }),
    dismissOffer(path) {
      const p = norm(path);
      if (!state.dismissedOffers.includes(p))
        patch({ dismissedOffers: [...state.dismissedOffers, p] });
    },
    remove: (appDir, path) =>
      runs.remove.start(appDir, { kind: "remove-import", path }),
    async refresh() {
      await Promise.all([
        runs.checkins.refresh(),
        runs.watch.refresh(),
        runs.remove.refresh(),
      ]);
    },
    runs,
  };
}

// --- Views -------------------------------------------------------------------

export type WatchStateKind =
  "not-loaded" | "watched" | "opted-out" | "not-registered";

export interface WatchStateView {
  kind: WatchStateKind;
  label: string;
  entry?: WatchEntry;
}

/** What the page says about a project's watch state: only from a result line adopted in this page. */
export function watchStateOf(
  w: WatchView,
  projectKey: string | undefined,
): WatchStateView {
  if (!w.loaded || !projectKey)
    return {
      kind: "not-loaded",
      label:
        "Bot watch state not loaded in this page. Load it to see it (a read-only listing that waits for your approval).",
    };
  const entry = w.registry?.projects.find((p) => p.projectKey === projectKey);
  if (!entry)
    return {
      kind: "not-registered",
      label: "Not registered for the Bot's weekly check-in.",
    };
  return entry.watched
    ? { kind: "watched", label: "Watched by the Bot (weekly check-in).", entry }
    : {
        kind: "opted-out",
        label: `Opted out of the Bot's weekly check-in${entry.optedOutAt ? ` (since ${entry.optedOutAt.slice(0, 10)})` : ""}. The project and its results stay.`,
        entry,
      };
}

export interface RegistrationOffer {
  path: string;
  projectKey: string;
  diagnosedAt: string;
}

/** An import diagnosis the pinned `watch add` would accept, or null. */
function offerCandidate(
  recorded: { path: string; diagnosis: { generatedAt: string } } | undefined,
): RegistrationOffer | null {
  if (!recorded) return null;
  const path = norm(recorded.path);
  const projectKey = importProjectKey(path);
  const diagnosedAt = recorded.diagnosis.generatedAt;
  if (
    !projectKey ||
    !pinnedArgs({ kind: "watch-add", path, diagnosedAt }, "0".repeat(32))
  )
    return null;
  return { path, projectKey, diagnosedAt };
}

/**
 * The "Register for Bot watch" offer for an adopted import diagnosis, or
 * null: not an import, a diagnosis time the pinned command does not accept,
 * watch state not loaded in this page (the project may already be
 * registered, so nothing is offered until a listing says it is not),
 * dismissed in this page session, already registered from this page, or
 * already in the registry this page loaded (watched or opted out: add never
 * undoes an opt-out, so it is not offered either).
 */
export function registrationOffer(
  s: Pick<BotWatchState, "watch" | "registeredHere" | "dismissedOffers">,
  recorded: { path: string; diagnosis: { generatedAt: string } } | undefined,
): RegistrationOffer | null {
  const c = offerCandidate(recorded);
  if (
    !c ||
    !s.watch.loaded ||
    s.dismissedOffers.includes(c.path) ||
    s.registeredHere.includes(c.path) ||
    watchStateOf(s.watch, c.projectKey).kind !== "not-registered"
  )
    return null;
  return c;
}

/**
 * What the offer's place on the Live entry and the recorded import view
 * shows: nothing for a project dismissed or registered from this page (in
 * every watch state), the offer (watch state loaded, project not in the
 * registry), the "not loaded + Load watch state" affordance (watch state
 * unknown in this page, for an import the offer could apply to), or nothing.
 */
export type RegistrationSlot =
  | { kind: "offer"; offer: RegistrationOffer }
  | { kind: "load-watch"; path: string; projectKey: string; label: string };

export function registrationSlot(
  s: Pick<BotWatchState, "watch" | "registeredHere" | "dismissedOffers">,
  recorded: { path: string; diagnosis: { generatedAt: string } } | undefined,
): RegistrationSlot | null {
  const c = offerCandidate(recorded);
  // Dismissed or registered from this page: nothing in the offer's place,
  // whatever the watch state.
  if (
    !c ||
    s.dismissedOffers.includes(c.path) ||
    s.registeredHere.includes(c.path)
  )
    return null;
  if (!s.watch.loaded)
    return {
      kind: "load-watch",
      path: c.path,
      projectKey: c.projectKey,
      label: watchStateOf(s.watch, c.projectKey).label,
    };
  const offer = registrationOffer(s, recorded);
  return offer ? { kind: "offer", offer } : null;
}

/** The Delete confirmation text: names the project and what will be removed. */
export function deleteConfirmation(
  name: string,
  path: string,
  checkins: number,
): string {
  return `Delete the imported project ${name}? On the Crew host this removes its clone at ${path}, its Bot check-in records in the check-in inbox and its Bot watch entry. On this dashboard it drops its recorded result${checkins > 0 ? ` and its ${checkins} Bot check-in entr${checkins === 1 ? "y" : "ies"}` : ""}. The original repository is not touched. This cannot be undone.`;
}

/**
 * What the page changes after a removal line was adopted: the import list
 * without the project (undefined when it did not hold it), and whether the
 * live entry (the recorded import) is that project and must be dropped.
 * Matched by project key (the import directory name, unique per import), so a
 * trailing slash or a differently spelled area does not keep a stale entry.
 */
export function afterRemoval<L extends { projects: { path: string }[] }>(
  r: Pick<RemovalNotice, "projectKey">,
  list: L | undefined,
  liveTarget: string | undefined,
): { list?: L; discardLive: boolean } {
  const gone = (p: string) => importProjectKey(p) === r.projectKey;
  return {
    ...(list && list.projects.some((p) => gone(p.path))
      ? {
          list: {
            ...list,
            projects: list.projects.filter((p) => !gone(p.path)),
          },
        }
      : {}),
    discardLive: liveTarget !== undefined && gone(liveTarget),
  };
}

/**
 * Why Delete is not offered for `path` right now, or null. While the live
 * entry's session works on that project (starting, still diagnosing, waiting
 * on an approval, or running an approved treatment whose result has not
 * landed), deleting the clone could pull it out from under that run. Once the
 * entry is diagnosed or treated, Delete is offered and discards the entry.
 */
export function liveDeleteBlock(
  s: {
    phase: string;
    config?: { target: string };
    pending: unknown[];
    deciding?: string;
    diagnosis?: unknown;
    live?: unknown;
    decisions: { kind: string; decision: string }[];
  },
  path: string,
): string | null {
  const key = importProjectKey(path);
  if (!key || s.phase === "idle" || !s.config) return null;
  if (importProjectKey(s.config.target) !== key) return null;
  if (s.phase === "starting")
    return "The Live session on this project is starting.";
  if (s.pending.length > 0 || s.deciding !== undefined)
    return "The Live session on this project is waiting for an approval.";
  if (!s.diagnosis)
    return "The Live session on this project is still diagnosing it: wait for its diagnosis, or Discard the live result first.";
  if (
    !s.live &&
    s.decisions.some((d) => d.kind === "apply" && d.decision === "approved")
  )
    return "An approved treatment on this project may still be running: wait for its result, or Discard the live result first.";
  return null;
}

/** What the page says after a removal line was adopted. */
export function removalMessage(r: RemovalNotice): {
  tone: "green" | "yellow";
  text: string;
} {
  if (r.watchError === null)
    return {
      tone: "green",
      text: `Deleted ${r.name}: the clone, its watch entry and ${r.checkins} check-in record(s) were removed.`,
    };
  return {
    tone: "yellow",
    text: `Deleted ${r.name}: the directory was removed, but its watch entry could not be dropped (${r.watchError}). The Bot still sees an entry whose path no longer exists. Fix the registry, then retry the Delete (or run npm run watch -- remove ${r.projectKey} on the host).`,
  };
}
