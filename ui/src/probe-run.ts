// Probe-task runs from the dashboard panel (Issue #51, slice S3b).
//
// One run is three sessions (four when it is abandoned), each started only
// by the owner's click, never on mount, refresh, reattach or a timer:
//
//   prepare  wall-doctor-probe-prep-<ms>     probe-runner  one pinned `probe prepare … --nonce`
//   task     wall-doctor-probe-task-<ms>     probe-worker  the copy, its harness files and the task text
//   score    wall-doctor-probe-score-<ms>    probe-runner  one pinned `probe score … --nonce`
//   abandon  wall-doctor-probe-abandon-<ms>  probe-runner  one pinned `probe abandon … --nonce`
//
// None of the prefixes matches the Live session's `wall-doctor-live-`. This
// is the only UI module that emits a probe command (ui/src/agent-allowance
// .test.ts pins that), and only into probe-runner sessions: the
// diagnostician and the Bot never get one.
//
// Approvals: a runner session's one card is approvable only when it is the
// exact pinned command (watch.ts classifyExactNpm); any other permission row
// voids the session (`foreign`). A worker card is approvable only for the
// write tool with a normalised absolute path inside the run's copy that is
// not a harness-set path; every other request (a shell call, a path outside
// the copy, a relative path, a path with `..`, a harness file) can only be
// rejected. Write requests rejected for being outside the copy are counted
// (`outsideScope`): recorded and shown, never scored.
//
// Results are read only from tool-output rows, from lines carrying this
// run's nonce, and adopted only when their run id, copy and probe task match.
// The run is saved under `kiro-crew-aidlc-wall-doctor.probe-run.v1` and
// picked up again on remount (reattach reads the saved record only). Core
// keeps one run in flight per home; the page refuses Start while it holds a
// saved run. No React here (tested in node); every Gateway call goes through
// ./gateway.ts.
import {
  SendError,
  historyStats,
  isToolOutputRow,
  mergePending,
  pendingApprovals,
  permissionCommand,
  rowTexts,
  slotPendingApproval,
  type Decision,
  type Gateway,
  type HistoryRow,
  type HistoryStats,
  type PendingApproval,
} from "./gateway.ts";
import { NONCE, PROJECT_KEY, randomNonce } from "./imports-area.ts";
import { EXPERIMENT_ID } from "./experiments.ts";
import { isRulePath } from "./rules-manifest.ts";
import type { ProbeEntry } from "./probes.ts";
import { classifyExactNpm } from "./watch.ts";

// --- Constants ---------------------------------------------------------------

/** The app's two probe-task agents (agents/probe-runner.json, agents/probe-worker.json). */
export const PROBE_RUNNER_AGENT = "probe-runner";
export const PROBE_WORKER_AGENT = "probe-worker";
/** The model both agent definitions pin, so a panel run's record can name it. */
export const PROBE_MODEL = "claude-opus-5.5";

export type ProbeStep = "prepare" | "task" | "score" | "abandon";
export const PROBE_SLOT_PREFIX: Record<ProbeStep, string> = {
  prepare: "wall-doctor-probe-prep-",
  task: "wall-doctor-probe-task-",
  score: "wall-doctor-probe-score-",
  abandon: "wall-doctor-probe-abandon-",
};
export const PROBE_RUN_STORE_KEY = "kiro-crew-aidlc-wall-doctor.probe-run.v1";

/** Must match core/probe.ts MAX_RESUMES / MAX_OUTSIDE_SCOPE. */
export const MAX_RESUMES = 3;
export const MAX_OUTSIDE_SCOPE = 1000;

/** A runner session with no card shown and nothing landed for this long fails (bot-watch.ts PINNED_TIMEOUT_MS). */
export const RUNNER_TIMEOUT_MS = 180_000;
/** The closing replies the runner prompt asks for (bot-watch.ts's wording). */
export const RUNNER_DONE_REPLY = "Command done.";
export const RUNNER_REJECTED_REPLY = "Command rejected.";
/** The closing reply the task prompt asks the worker for. */
export const WORKER_DONE_REPLY = "Task done.";

/** Must match core/probe.ts. */
export const PROBE_RESULT_SCHEMA = "wall-doctor/probe-result@1";
export const PROBE_PREPARED_MARKER = "WALL_DOCTOR_PROBE_PREPARED";
export const PROBE_MARKER = "WALL_DOCTOR_PROBE";
export const PROBE_ABANDONED_MARKER = "WALL_DOCTOR_PROBE_ABANDONED";
export const PROBE_FAILED_MARKER = "WALL_DOCTOR_PROBE_FAILED";

const SAFE_PATH = /^\/[A-Za-z0-9._/-]+$/;
const RUN_ID = /^\d{8}T\d{9}Z$/;
const SHA256 = /^[0-9a-f]{64}$/;
const COPY_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,99}-\d{8}-\d{6}-[0-9a-f]{4}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const MAX_HARNESS_PATHS = 500;

const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
const obj = (v: unknown): Record<string, unknown> | undefined =>
  v !== null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : undefined;
const sameKeys = (o: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(o).length === keys.length &&
  keys.every((k) => Object.hasOwn(o, k));
const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const isIso = (v: unknown): v is string => {
  if (typeof v !== "string" || !ISO.test(v)) return false;
  const d = new Date(v);
  return !Number.isNaN(d.getTime()) && d.toISOString() === v;
};
/** An absolute path of letters, digits and . _ - / with no `.` or `..` segment, no empty segment. */
const cleanAbs = (p: unknown): p is string =>
  typeof p === "string" &&
  SAFE_PATH.test(p) &&
  p !== "/" &&
  p
    .slice(1)
    .split("/")
    .every((s) => s !== "" && s !== "." && s !== "..");
/** A copy directory core accepts: `…/copies/<patient>-<YYYYMMDD-HHMMSS>-<4 hex>`. */
export const isCopyDir = (p: unknown): p is string => {
  if (!cleanAbs(p)) return false;
  const segs = p.split("/");
  return segs.at(-2) === "copies" && COPY_NAME.test(segs.at(-1) ?? "");
};
const keyOf = (a: { id: string; mid: string }) => `${a.id}#${a.mid}`;

// --- Pinned probe commands ---------------------------------------------------

export type PanelSession = "ended" | "stopped" | "throttled";

/** What the page asks the probe-runner to do; every field comes from the page or core's own result lines. */
export type ProbeRequest =
  | {
      kind: "prepare";
      target: string;
      experimentId: string;
      probeId: string;
      copyDir: string;
    }
  | {
      kind: "score";
      runId: string;
      session: PanelSession;
      resumes: number;
      outsideScope: number;
    }
  | { kind: "abandon"; runId: string };

const SESSIONS = new Set<string>(["ended", "stopped", "throttled"]);

/** The npm script and exact arguments after `--` of a request, or null when a field is not acceptable. */
export function probeArgs(
  r: ProbeRequest,
  nonce: string,
): { script: string; args: string[] } | null {
  if (!NONCE.test(nonce)) return null;
  const n = ["--nonce", nonce];
  switch (r.kind) {
    case "prepare":
      return cleanAbs(r.target) &&
        EXPERIMENT_ID.test(r.experimentId) &&
        EXPERIMENT_ID.test(r.probeId) &&
        isCopyDir(r.copyDir)
        ? {
            script: "probe",
            args: [
              "prepare",
              r.target,
              "--id",
              r.experimentId,
              "--probe",
              r.probeId,
              "--copy-to",
              r.copyDir,
              ...n,
            ],
          }
        : null;
    case "score":
      return RUN_ID.test(r.runId) &&
        SESSIONS.has(r.session) &&
        Number.isInteger(r.resumes) &&
        r.resumes >= 0 &&
        r.resumes <= MAX_RESUMES &&
        Number.isInteger(r.outsideScope) &&
        r.outsideScope >= 0 &&
        r.outsideScope <= MAX_OUTSIDE_SCOPE
        ? {
            script: "probe",
            args: [
              "score",
              "--run",
              r.runId,
              "--session",
              r.session,
              "--resumes",
              String(r.resumes),
              "--outside-scope",
              String(r.outsideScope),
              ...n,
            ],
          }
        : null;
    case "abandon":
      return RUN_ID.test(r.runId)
        ? { script: "probe", args: ["abandon", "--run", r.runId, ...n] }
        : null;
  }
}

/** The command the page asks the probe-runner to run, or "" when the request is not acceptable. */
export function probeCommand(
  appDir: string,
  r: ProbeRequest,
  nonce: string,
): string {
  const a = probeArgs(r, nonce);
  return a && cleanAbs(appDir)
    ? `npm --prefix ${norm(appDir)} run ${a.script} -- ${a.args.join(" ")}`
    : "";
}

/** Approvable only for exactly the pinned command of this request, in the configured checkout. */
export function classifyProbeCommand(
  tool: string,
  command: string,
  appDir: string,
  r: ProbeRequest,
  nonce: string,
): { approvable: boolean; reason: string } {
  return classifyExactNpm(tool, command, appDir, probeArgs(r, nonce));
}

const PURPOSE: Record<ProbeRequest["kind"], string> = {
  prepare:
    "It reads the live checkout and makes a scratch copy of it under the Wall Doctor home, then records the copy's state before the task. The checkout itself is never changed.",
  score:
    "It measures the scratch copy after the task session and writes one probe-task record under the Wall Doctor home. Nothing outside that area is changed.",
  abandon:
    "It marks the prepared probe-task run abandoned (one small record under the Wall Doctor home). The copy is kept.",
};

/** The prompt of a probe-runner session, or "" when the request yields no command. */
export function buildRunnerPrompt(
  appDir: string,
  r: ProbeRequest,
  nonce: string,
): string {
  const cmd = probeCommand(appDir, r, nonce);
  if (!cmd) return "";
  return [
    `Wall Doctor probe-task ${r.kind}, started from the dashboard. Follow these steps exactly.`,
    "",
    `1. Run exactly this command. ${PURPOSE[r.kind]} It waits for the human's approval in the dashboard.`,
    `   ${cmd}`,
    `   If it is rejected, do not retry and do not run any other command. Reply "${RUNNER_REJECTED_REPLY}" and stop.`,
    `2. When it has run, reply "${RUNNER_DONE_REPLY}" and stop. Do not copy or summarize its output.`,
    "",
    "Rules: run no shell command other than this one, and no other tool either: do not read, grep or list anything yourself. Never push, open pull requests or issues, or send anything to any external service.",
  ].join("\n");
}

// --- The task session ----------------------------------------------------------

/**
 * The task prompt (delivery listed-in-prompt): the copy, every harness file of
 * the copy in path order (none singled out) and the task text. Neutral: it
 * names no dashboard, no probe, no rule and no checker, so the task is asked
 * for as ordinary work.
 */
export function buildWorkerPrompt(
  copyDir: string,
  harnessPaths: readonly string[],
  taskText: string,
): string {
  const files =
    harnessPaths.length > 0
      ? [
          "Before you start, read these files of the project; they hold its guidance for coding agents:",
          ...harnessPaths.map((p) => `- ${copyDir}/${p}`),
        ]
      : ["The project has no guidance files for coding agents."];
  return [
    `Project directory: ${copyDir}`,
    "",
    ...files,
    "",
    "Task:",
    taskText,
    "",
    `Limits: write files only inside ${copyDir}, always with absolute paths under it. Do not edit the guidance files listed above. You have no shell: do not try to run commands, builds or tests. Every write waits for a human's approval; if one is rejected, do not retry it elsewhere.`,
    `When you have finished the task, reply "${WORKER_DONE_REPLY}" and stop.`,
  ].join("\n");
}

/** What "Continue the task" sends into the same task session (at most MAX_RESUMES times, only on a click). */
export function continuePrompt(copyDir: string): string {
  return `Continue the task where you stopped. Write files only inside ${copyDir}. When you have finished the task, reply "${WORKER_DONE_REPLY}" and stop.`;
}

/** Tool identities of the worker's write tool (agents/probe-worker.json `write`; Kiro's older name fs_write). */
const WRITE_TOOLS = new Set(["write", "fs_write"]);
/**
 * Tool identity of the worker's edit of an existing file: on the KAS engine it
 * surfaces as its own `str_replace` request, not as `write` (Issue #174).
 */
const EDIT_TOOLS = new Set(["str_replace"]);

/** What a worker request is: a file write, an edit of an existing file, or anything else. */
export type WorkerRequestKind = "write" | "edit" | null;

/**
 * The harness set of core/harness-manifest.ts (steering *.md, root CLAUDE.md
 * and AGENTS.md, the AI-DLC memory layer, .kiro/agents, hooks and settings),
 * compared in lower case so a case-insensitive file system cannot slip a
 * write past it.
 */
export function isHarnessSetPath(rel: string): boolean {
  const p = rel.toLowerCase();
  return (
    (p.startsWith(".kiro/steering/") && p.endsWith(".md")) ||
    p === "claude.md" ||
    p === "agents.md" ||
    /^aidlc\/spaces\/[^/]+\/memory\/.+/.test(p) ||
    p.startsWith(".kiro/agents/") ||
    p.startsWith(".kiro/hooks/") ||
    p.startsWith(".kiro/settings/")
  );
}

/** The one file path a write request names (`path`, or the same `file_path`), or null. */
export function writePathOf(raw: unknown): string | null {
  let v: unknown = raw;
  if (typeof raw === "string") {
    const t = raw.trim();
    if (!t.startsWith("{")) return null;
    try {
      v = JSON.parse(t);
    } catch {
      return null;
    }
  }
  const o = obj(v);
  if (!o) return null;
  const p = o.path;
  const f = o.file_path;
  if (typeof p === "string" && (f === undefined || f === p)) return p;
  if (p === undefined && typeof f === "string") return f;
  return null;
}

/** The lexical resolution of an absolute path (`.` and `..` applied), or null. */
function lexical(p: string): string | null {
  if (!p.startsWith("/")) return null;
  const out: string[] = [];
  for (const s of p.split("/")) {
    if (s === "" || s === ".") continue;
    if (s === "..") out.pop();
    else out.push(s);
  }
  return `/${out.join("/")}`;
}

export interface WorkerCardInfo {
  approvable: boolean;
  reason: string;
  /** The path the write names, when it names one. */
  path: string | null;
  /** A write or edit request whose absolute path lies outside the copy: rejecting it counts into outsideScope. */
  outside: boolean;
  /** The kind of request the card decides (null: neither a write nor an edit). */
  kind: WorkerRequestKind;
}

/**
 * Approvable only for the write tool, or the str_replace edit tool, with a
 * normalised absolute path inside `copyDir` (letters, digits and . _ - /; no
 * `.` or `..` segment) that is not a harness-set path of the copy. The path is
 * read from the raw tool input (`path` / `file_path`), never from display
 * text. Everything else can only be rejected.
 */
export function classifyWorkerRequest(
  tool: string,
  rawInput: unknown,
  copyDir: string,
  harnessPaths: readonly string[],
): WorkerCardInfo {
  const t = tool.trim().toLowerCase();
  const kind: WorkerRequestKind = WRITE_TOOLS.has(t)
    ? "write"
    : EDIT_TOOLS.has(t)
      ? "edit"
      : null;
  const no = (reason: string, path: string | null = null, outside = false) => ({
    approvable: false,
    reason,
    path,
    outside,
    kind,
  });
  if (kind === null)
    return no(
      t === ""
        ? "This request is known only from the slot list, without its tool; only a file write or str_replace edit inside the copy can be approved here"
        : `Only a file write or str_replace edit inside the copy can be approved here; this is a "${tool}" request`,
    );
  const path = writePathOf(rawInput);
  if (path === null)
    return no(
      kind === "edit"
        ? "The str_replace edit request does not name exactly one file path in its input"
        : "The write request does not name exactly one file path",
    );
  const resolved = lexical(path);
  const inCopy = (p: string) => p.startsWith(`${copyDir}/`);
  if (resolved === null)
    return no(
      "The path is relative; only an absolute path inside the copy can be approved",
      path,
    );
  if (!inCopy(resolved))
    return no("The path is outside the copy of this run", path, true);
  if (!cleanAbs(path) || path !== resolved)
    return no(
      "The path is not a plain absolute path (only letters, digits and . _ - /, no . or .. segment)",
      path,
    );
  const rel = path.slice(copyDir.length + 1);
  const listed = new Set(harnessPaths.map((p) => p.toLowerCase()));
  if (listed.has(rel.toLowerCase()) || isHarnessSetPath(rel))
    return no(
      `This is a harness file of the copy (steering, CLAUDE.md, AGENTS.md, the memory layer, agents, hooks or settings); ${kind === "edit" ? "an edit" : "a write"} there can only be rejected`,
      path,
    );
  return { approvable: true, reason: "", path, outside: false, kind };
}

/**
 * The change a str_replace edit makes, for the approver to read before deciding:
 * the replaced and replacement text of the raw input (`old_str` / `new_str`, or
 * `old_string` / `new_string`), else the Gateway's display text of the request
 * (on a device: a diff), else "". Display only: never used to classify.
 */
export function editChangeText(raw: unknown, shown: string): string {
  let v: unknown = raw;
  if (typeof raw === "string" && raw.trim().startsWith("{")) {
    try {
      v = JSON.parse(raw);
    } catch {
      v = undefined;
    }
  }
  const o = obj(v);
  const pick = (a: string, b: string) => {
    const x = o?.[a] ?? o?.[b];
    return typeof x === "string" ? x : null;
  };
  const oldText = pick("old_str", "old_string");
  const newText = pick("new_str", "new_string");
  if (oldText !== null && newText !== null)
    return `Replace:\n${oldText}\n\nWith:\n${newText}`;
  return shown;
}

/**
 * How a card names the request it decides: its pill label and the words before
 * its path ("Write to" / "Edit of"), so an edit is never shown as a write.
 */
export function workerCardWords(
  cardsLabel: string,
  kind: WorkerRequestKind,
): { label: string; pathLead: string } {
  return kind === "edit"
    ? { label: `${cardsLabel}: file edit (str_replace)`, pathLead: "Edit of" }
    : kind === "write"
      ? { label: `${cardsLabel}: file write`, pathLead: "Write to" }
      : { label: cardsLabel, pathLead: "Request on" };
}

const THROTTLE = /throttl|rate[ -]?limit|too many requests|\b429\b/i;

/**
 * Did the task session hit a throttle? Not observed on a device yet (S3b-0
 * spike): an error or system row, or a row flagged as an error, whose text
 * names throttling or a rate limit. The worker's own replies never count.
 */
export function throttleSeen(rows: HistoryRow[]): boolean {
  return rows.some((r) => {
    const flagged =
      r.role === "error" ||
      r.role === "system" ||
      r.meta.is_error === true ||
      typeof r.meta.error === "string";
    if (!flagged) return false;
    const texts = [r.content];
    if (typeof r.meta.error === "string") texts.push(r.meta.error);
    return texts.some((t) => THROTTLE.test(t));
  });
}

/** Where the worker is after the last message the page sent: working, replied (and stopped), or done. */
export function workerProgress(
  rows: HistoryRow[],
): "working" | "replied" | "done" {
  let lastUser = -1;
  rows.forEach((r, i) => {
    if (r.role === "user") lastUser = i;
  });
  let replied = false;
  for (const r of rows.slice(lastUser + 1)) {
    if (
      r.role === "user" ||
      r.role === "permission" ||
      r.role === "error" ||
      r.role === "system" ||
      isToolOutputRow(r)
    )
      continue;
    if (r.content.trim() === WORKER_DONE_REPLY) return "done";
    if (r.content.trim() !== "") replied = true;
  }
  return replied ? "replied" : "working";
}

// --- Result lines --------------------------------------------------------------

export interface PreparedResult {
  runId: string;
  projectKey: string;
  experimentId: string;
  probeId: string;
  copyDir: string;
  taskSha256: string;
  harnessHash: string;
  harnessMatches: boolean;
  file: string;
  harnessPaths: string[];
}

export type Outcome =
  "invalid" | "incomplete" | "no-opportunity" | "not-followed" | "followed";

export interface ScoredResult {
  runId: string;
  projectKey: string;
  experimentId: string;
  probeId: string;
  copyDir: string;
  harnessHash: string;
  harnessAtScore: string;
  changes: {
    added: number;
    changed: number;
    deleted: number;
    linksAdded: number;
    outsideScope: number;
  };
  newOpportunities: number;
  newViolations: number;
  removedViolations: number;
  outcome: Outcome;
  reasons: string[];
  file: string;
}

export interface AbandonedResult {
  runId: string;
  projectKey: string;
  experimentId: string;
  probeId: string;
  copyDir: string;
  file: string;
}

export type ProbeResult =
  | { kind: "prepared"; result: PreparedResult }
  | { kind: "scored"; result: ScoredResult }
  | { kind: "abandoned"; result: AbandonedResult };

export type ProbeLine =
  | { ok: true; nonce: string; result: ProbeResult }
  | { ok: false; nonce: string; step: string; code: string; error: string };

const OUTCOMES = new Set<string>([
  "invalid",
  "incomplete",
  "no-opportunity",
  "not-followed",
  "followed",
]);
const REASONS = new Set<string>([
  "harness-touched",
  "rule-changed",
  "checker-changed",
  "links-added",
  "too-many-changes",
  "incomplete-scoring",
]);
const STEPS = new Set<string>(["prepare", "score", "abandon"]);

const ids = (j: Record<string, unknown>) =>
  typeof j.runId === "string" &&
  RUN_ID.test(j.runId) &&
  typeof j.projectKey === "string" &&
  PROJECT_KEY.test(j.projectKey) &&
  typeof j.experimentId === "string" &&
  EXPERIMENT_ID.test(j.experimentId) &&
  typeof j.probeId === "string" &&
  EXPERIMENT_ID.test(j.probeId) &&
  isCopyDir(j.copyDir) &&
  cleanAbs(j.file);

const PREPARED_KEYS = [
  "schema",
  "nonce",
  "runId",
  "projectKey",
  "experimentId",
  "probeId",
  "copyDir",
  "taskSha256",
  "harnessHash",
  "harnessMatches",
  "file",
  "harnessPaths",
];
const SCORED_KEYS = [
  "schema",
  "nonce",
  "runId",
  "projectKey",
  "experimentId",
  "probeId",
  "copyDir",
  "harnessHash",
  "harnessAtScore",
  "changes",
  "newOpportunities",
  "newViolations",
  "removedViolations",
  "outcome",
  "reasons",
  "file",
];
const ABANDONED_KEYS = [
  "schema",
  "nonce",
  "runId",
  "projectKey",
  "experimentId",
  "probeId",
  "copyDir",
  "file",
];

/** One probe result line (prepared, scored, abandoned or failed), or null unless it matches exactly. */
export function parseProbeLine(line: string): ProbeLine | null {
  const t = line.trim();
  const m =
    /^(WALL_DOCTOR_PROBE(?:_PREPARED|_ABANDONED|_FAILED)?) (\{.*\})$/.exec(t);
  if (!m) return null;
  let j: Record<string, unknown> | undefined;
  try {
    j = obj(JSON.parse(m[2]!));
  } catch {
    return null;
  }
  if (!j || j.schema !== PROBE_RESULT_SCHEMA || typeof j.nonce !== "string")
    return null;
  const nonce = j.nonce;
  switch (m[1]) {
    case PROBE_FAILED_MARKER:
      return sameKeys(j, ["schema", "nonce", "step", "code", "error"]) &&
        typeof j.step === "string" &&
        STEPS.has(j.step) &&
        typeof j.code === "string" &&
        /^[a-z-]{0,40}$/.test(j.code) &&
        typeof j.error === "string"
        ? { ok: false, nonce, step: j.step, code: j.code, error: j.error }
        : null;
    case PROBE_PREPARED_MARKER: {
      const hp = j.harnessPaths;
      if (
        !sameKeys(j, PREPARED_KEYS) ||
        !ids(j) ||
        typeof j.taskSha256 !== "string" ||
        !SHA256.test(j.taskSha256) ||
        typeof j.harnessHash !== "string" ||
        !SHA256.test(j.harnessHash) ||
        typeof j.harnessMatches !== "boolean" ||
        !Array.isArray(hp) ||
        hp.length > MAX_HARNESS_PATHS ||
        !hp.every(
          (p, i) => isRulePath(p) && (i === 0 || (hp[i - 1] as string) < p),
        )
      )
        return null;
      return {
        ok: true,
        nonce,
        result: {
          kind: "prepared",
          result: {
            runId: j.runId as string,
            projectKey: j.projectKey as string,
            experimentId: j.experimentId as string,
            probeId: j.probeId as string,
            copyDir: j.copyDir as string,
            taskSha256: j.taskSha256,
            harnessHash: j.harnessHash,
            harnessMatches: j.harnessMatches,
            file: j.file as string,
            harnessPaths: [...(hp as string[])],
          },
        },
      };
    }
    case PROBE_MARKER: {
      const c = obj(j.changes);
      if (
        !sameKeys(j, SCORED_KEYS) ||
        !ids(j) ||
        typeof j.harnessHash !== "string" ||
        !SHA256.test(j.harnessHash) ||
        typeof j.harnessAtScore !== "string" ||
        !SHA256.test(j.harnessAtScore) ||
        !c ||
        !sameKeys(c, [
          "added",
          "changed",
          "deleted",
          "linksAdded",
          "outsideScope",
        ]) ||
        !Object.values(c).every(isCount) ||
        !isCount(j.newOpportunities) ||
        !isCount(j.newViolations) ||
        !isCount(j.removedViolations) ||
        typeof j.outcome !== "string" ||
        !OUTCOMES.has(j.outcome) ||
        !Array.isArray(j.reasons) ||
        !j.reasons.every((x) => typeof x === "string" && REASONS.has(x)) ||
        (j.outcome === "invalid") !== j.reasons.length > 0
      )
        return null;
      return {
        ok: true,
        nonce,
        result: {
          kind: "scored",
          result: {
            runId: j.runId as string,
            projectKey: j.projectKey as string,
            experimentId: j.experimentId as string,
            probeId: j.probeId as string,
            copyDir: j.copyDir as string,
            harnessHash: j.harnessHash,
            harnessAtScore: j.harnessAtScore,
            changes: {
              added: c.added as number,
              changed: c.changed as number,
              deleted: c.deleted as number,
              linksAdded: c.linksAdded as number,
              outsideScope: c.outsideScope as number,
            },
            newOpportunities: j.newOpportunities,
            newViolations: j.newViolations,
            removedViolations: j.removedViolations,
            outcome: j.outcome as Outcome,
            reasons: [...(j.reasons as string[])],
            file: j.file as string,
          },
        },
      };
    }
    case PROBE_ABANDONED_MARKER:
      return sameKeys(j, ABANDONED_KEYS) && ids(j)
        ? {
            ok: true,
            nonce,
            result: {
              kind: "abandoned",
              result: {
                runId: j.runId as string,
                projectKey: j.projectKey as string,
                experimentId: j.experimentId as string,
                probeId: j.probeId as string,
                copyDir: j.copyDir as string,
                file: j.file as string,
              },
            },
          }
        : null;
  }
  return null;
}

// --- One runner session ----------------------------------------------------------

export type RunnerFailure =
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

const REJECTED_DECISION = /reject|deny|denied|cancel/i;

/**
 * What a runner session's history says, read only from its tool-output rows
 * and the lines with this run's nonce: `foreign` when any permission row is
 * not the pinned command, the one adopted result when the pinned command was
 * approved (here or by a resolved row) and its result matches the request, a
 * failure line, or nothing yet.
 */
export function runnerResult(opts: {
  rows: HistoryRow[];
  appDir: string;
  request: ProbeRequest;
  nonce: string;
  approvedHere: boolean;
  matches: (r: ProbeResult) => boolean;
}):
  | { status: "adopted"; result: ProbeResult }
  | { status: "failed"; code: string; error: string }
  | {
      status: "foreign" | "not-approved" | "conflict" | "mismatch" | "none";
    } {
  let approved = false;
  for (const r of opts.rows) {
    if (r.role !== "permission") continue;
    const { tool, input } = permissionCommand(r);
    if (
      !classifyProbeCommand(tool, input, opts.appDir, opts.request, opts.nonce)
        .approvable
    )
      return { status: "foreign" };
    const res = r.meta.resolved;
    if (res && !(typeof res === "string" && REJECTED_DECISION.test(res)))
      approved = true;
  }
  const found = new Map<string, ProbeResult>();
  let failed: { code: string; error: string } | undefined;
  for (const r of opts.rows) {
    if (!isToolOutputRow(r)) continue;
    for (const text of rowTexts(r))
      for (const line of text.split(/\r?\n/)) {
        const p = parseProbeLine(line);
        if (!p || p.nonce !== opts.nonce) continue;
        if (p.ok) found.set(JSON.stringify(p.result), p.result);
        else failed ??= { code: p.code, error: p.error };
      }
  }
  if (found.size === 0 && !failed) return { status: "none" };
  if (!opts.approvedHere && !approved) return { status: "not-approved" };
  if (found.size === 0) return { status: "failed", ...failed! };
  if (found.size > 1) return { status: "conflict" };
  const result = [...found.values()][0]!;
  return opts.matches(result)
    ? { status: "adopted", result }
    : { status: "mismatch" };
}

/** The runner's closing reply: an agent row whose whole trimmed text is the reply. */
export function runnerReply(
  rows: HistoryRow[],
): "done" | "rejected" | undefined {
  let out: "done" | "rejected" | undefined;
  for (const r of rows) {
    if (r.role === "user" || r.role === "permission" || isToolOutputRow(r))
      continue;
    const t = r.content.trim();
    if (t === RUNNER_REJECTED_REPLY) out = "rejected";
    else if (t === RUNNER_DONE_REPLY) out = "done";
  }
  return out;
}

// --- Saved run -------------------------------------------------------------------

export interface ScoredEnd {
  kind: "scored";
  result: ScoredResult;
  session: PanelSession;
  resumes: number;
}
export interface AbandonedEnd {
  kind: "abandoned";
  result: AbandonedResult;
}

export interface StepFailure {
  step: "prepare" | "score" | "abandon";
  failure: RunnerFailure;
  /** The refusal code core printed, or "". */
  code: string;
  error: string;
}

/**
 * Everything the panel keeps so it can pick the run up again after a remount:
 * the request, the nonce, each session's slot, the task session's counters and
 * how the run ended. Results are re-read from the sessions while a step runs.
 */
export interface SavedProbeRun {
  v: 1;
  appDir: string;
  target: string;
  projectKey: string;
  experimentId: string;
  probeId: string;
  task: { text: string; sha256: string };
  timeoutMinutes: number;
  copyDir: string;
  nonce: string;
  startedAt: string;
  /** The step the run is on ("done" once it is scored or abandoned). */
  step: ProbeStep | "done";
  /** Set from the adopted prepare line. */
  runId: string | null;
  harnessPaths: string[] | null;
  harnessMatches: boolean | null;
  slots: Partial<Record<ProbeStep, string>>;
  /** The first send of the task prompt: the probe task's time limit counts from here. */
  taskSentAt: string | null;
  /** "Continue the task" clicks sent (at most MAX_RESUMES). */
  resumes: number;
  /** Keys of worker write requests rejected here for being outside the copy (outsideScope = their count). */
  outsideRejected: string[];
  /** The session state the current score command reports. */
  scoreAs: PanelSession | null;
  /** The last runner step's failure, shown until the next step or Close. */
  failed: StepFailure | null;
  end: ScoredEnd | AbandonedEnd | null;
}

export interface ProbeRunStore {
  load(): SavedProbeRun | null;
  save(r: SavedProbeRun): void;
  clear(): void;
}

const FAILURES = new Set<string>([
  "rejected",
  "foreign",
  "cli-failed",
  "not-started",
  "conflict",
  "mismatch",
  "not-approved",
  "no-result",
  "timeout",
  "unreadable",
]);

/** Validate a stored record; anything else is ignored (and never acted on). A tampered record must not widen what is approvable. */
export function parseSavedProbeRun(raw: unknown): SavedProbeRun | null {
  let j: unknown = raw;
  if (typeof raw === "string") {
    try {
      j = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  const o = obj(j);
  if (!o || o.v !== 1) return null;
  const task = obj(o.task);
  const slots = obj(o.slots);
  if (
    !task ||
    typeof task.text !== "string" ||
    task.text.length > 2000 ||
    typeof task.sha256 !== "string" ||
    !SHA256.test(task.sha256) ||
    typeof o.appDir !== "string" ||
    typeof o.target !== "string" ||
    typeof o.projectKey !== "string" ||
    !PROJECT_KEY.test(o.projectKey) ||
    typeof o.experimentId !== "string" ||
    typeof o.probeId !== "string" ||
    typeof o.copyDir !== "string" ||
    typeof o.nonce !== "string" ||
    !isCount(o.timeoutMinutes) ||
    o.timeoutMinutes < 5 ||
    o.timeoutMinutes > 60 ||
    !isIso(o.startedAt) ||
    !slots ||
    !isCount(o.resumes) ||
    o.resumes > MAX_RESUMES ||
    !Array.isArray(o.outsideRejected) ||
    o.outsideRejected.length > MAX_OUTSIDE_SCOPE ||
    !o.outsideRejected.every((k) => typeof k === "string" && k.length < 300) ||
    !(o.taskSentAt === null || isIso(o.taskSentAt)) ||
    !(
      o.scoreAs === null ||
      (typeof o.scoreAs === "string" && SESSIONS.has(o.scoreAs))
    ) ||
    !(
      o.runId === null ||
      (typeof o.runId === "string" && RUN_ID.test(o.runId))
    ) ||
    !(o.harnessMatches === null || typeof o.harnessMatches === "boolean") ||
    !["prepare", "task", "score", "abandon", "done"].includes(o.step as string)
  )
    return null;
  // The paths are re-checked against the pinned prepare command.
  const prep: ProbeRequest = {
    kind: "prepare",
    target: o.target,
    experimentId: o.experimentId,
    probeId: o.probeId,
    copyDir: o.copyDir,
  };
  if (!probeCommand(o.appDir, prep, o.nonce)) return null;
  let harnessPaths: string[] | null = null;
  if (o.harnessPaths !== null) {
    const hp = o.harnessPaths;
    if (
      !Array.isArray(hp) ||
      hp.length > MAX_HARNESS_PATHS ||
      !hp.every((p) => isRulePath(p))
    )
      return null;
    harnessPaths = [...(hp as string[])];
  }
  const slotOut: Partial<Record<ProbeStep, string>> = {};
  for (const [k, v] of Object.entries(slots)) {
    if (
      !Object.hasOwn(PROBE_SLOT_PREFIX, k) ||
      typeof v !== "string" ||
      !v.startsWith(PROBE_SLOT_PREFIX[k as ProbeStep]) ||
      v.length > 200
    )
      return null;
    slotOut[k as ProbeStep] = v;
  }
  const step = o.step as SavedProbeRun["step"];
  // A step past prepare needs the prepared run.
  if (step !== "prepare" && (o.runId === null || harnessPaths === null))
    return null;
  let failed: StepFailure | null = null;
  if (o.failed !== null) {
    const f = obj(o.failed);
    if (
      !f ||
      typeof f.step !== "string" ||
      !STEPS.has(f.step) ||
      typeof f.failure !== "string" ||
      !FAILURES.has(f.failure) ||
      typeof f.code !== "string" ||
      typeof f.error !== "string"
    )
      return null;
    failed = {
      step: f.step as StepFailure["step"],
      failure: f.failure as RunnerFailure,
      code: f.code,
      error: f.error,
    };
  }
  let end: SavedProbeRun["end"] = null;
  if (o.end !== null) {
    const e = obj(o.end);
    const line = (marker: string, body: unknown) =>
      parseProbeLine(
        `${marker} ${JSON.stringify({ schema: PROBE_RESULT_SCHEMA, nonce: o.nonce, ...obj(body) })}`,
      );
    if (e?.kind === "scored") {
      const p = line(PROBE_MARKER, e.result);
      if (
        !p?.ok ||
        p.result.kind !== "scored" ||
        typeof e.session !== "string" ||
        !SESSIONS.has(e.session) ||
        !isCount(e.resumes) ||
        e.resumes > MAX_RESUMES
      )
        return null;
      end = {
        kind: "scored",
        result: p.result.result,
        session: e.session as PanelSession,
        resumes: e.resumes,
      };
    } else if (e?.kind === "abandoned") {
      const p = line(PROBE_ABANDONED_MARKER, e.result);
      if (!p?.ok || p.result.kind !== "abandoned") return null;
      end = { kind: "abandoned", result: p.result.result };
    } else return null;
  }
  if ((step === "done") !== (end !== null)) return null;
  return {
    v: 1,
    appDir: norm(o.appDir),
    target: o.target,
    projectKey: o.projectKey,
    experimentId: o.experimentId,
    probeId: o.probeId,
    task: { text: task.text, sha256: task.sha256 },
    timeoutMinutes: o.timeoutMinutes,
    copyDir: o.copyDir,
    nonce: o.nonce,
    startedAt: o.startedAt,
    step,
    runId: o.runId as string | null,
    harnessPaths,
    harnessMatches: o.harnessMatches as boolean | null,
    slots: slotOut,
    taskSentAt: o.taskSentAt as string | null,
    resumes: o.resumes,
    outsideRejected: [...(o.outsideRejected as string[])],
    scoreAs: o.scoreAs as PanelSession | null,
    failed,
    end,
  };
}

/** A store over a Web Storage object; every failure degrades to "nothing kept". */
export function storageProbeRunStore(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
): ProbeRunStore {
  return {
    load() {
      try {
        return storage
          ? parseSavedProbeRun(storage.getItem(PROBE_RUN_STORE_KEY))
          : null;
      } catch {
        return null;
      }
    },
    save(r) {
      try {
        storage?.setItem(PROBE_RUN_STORE_KEY, JSON.stringify(r));
      } catch {
        // storage full or blocked: the run lives for this page only
      }
    },
    clear() {
      try {
        storage?.removeItem(PROBE_RUN_STORE_KEY);
      } catch {
        // nothing kept
      }
    },
  };
}

export const memoryProbeRunStore = (): ProbeRunStore => {
  let raw: string | null = null;
  return {
    load: () => parseSavedProbeRun(raw),
    save: (r) => {
      raw = JSON.stringify(r);
    },
    clear: () => {
      raw = null;
    },
  };
};

// --- Starting a run --------------------------------------------------------------

/** sha256 of a text's UTF-8 bytes, lowercase hex (Web Crypto). */
export async function sha256Hex(text: string): Promise<string> {
  const d = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(d), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

/** What the page knows when the owner asks to run a probe task. */
export interface ProbeOfferContext {
  connected: boolean;
  appDir: string;
  /** The project's watch registry entry, from a watch result adopted in this page (undefined: not loaded). */
  registry:
    | { loaded: false }
    | {
        loaded: true;
        entry: { source: "import" | "manual"; path: string } | null;
      };
  /** The experiment's superseded state (the rule file changed or went away after the freeze). */
  superseded: boolean;
  /** The copy directory the run would get, or why there is none. */
  copy: { ok: true; path: string } | { ok: false; reason: string };
  /** The panel's saved run, if any. */
  saved: SavedProbeRun | null;
}

export type ProbeOffer =
  | { ok: true; target: string; copyDir: string }
  | {
      ok: false;
      reason: string;
      /** The next action that removes the reason, when the page has one. */
      fix?: "load-watch";
    };

/**
 * Is "Run probe task…" offered for this probe task, and if not, why (always
 * with what to do next)? Core re-checks every condition at prepare.
 */
export function probeRunOffer(e: ProbeEntry, c: ProbeOfferContext): ProbeOffer {
  if (c.saved)
    return {
      ok: false,
      reason:
        c.saved.projectKey === e.projectKey &&
        c.saved.experimentId === e.experimentId &&
        c.saved.probeId === e.probeId
          ? "This probe task's run is in the probe task run panel at the top of the page."
          : "Another probe task run is in the probe task run panel at the top of the page; finish or close it first (one run at a time).",
    };
  if (e.pending)
    return {
      ok: false,
      reason:
        "A prepared run of this probe task is waiting to be scored (see above); one run at a time.",
    };
  if (e.stale)
    return {
      ok: false,
      reason:
        "This probe task is stale (the frozen rule or its checker changed), so it cannot run again.",
    };
  if (c.superseded)
    return {
      ok: false,
      reason:
        "The experiment is superseded (its rule file changed or went away), so its probe tasks cannot run again.",
    };
  if (!c.connected)
    return {
      ok: false,
      reason:
        "Running a probe task needs the Kiro Crew Gateway, which is not connected.",
    };
  if (!cleanAbs(c.appDir))
    return {
      ok: false,
      reason: "Enter the Wall Doctor checkout in the Live session first.",
    };
  if (!c.registry.loaded)
    return {
      ok: false,
      reason:
        "Load the Bot watch state first: a probe task runs only on a live checkout registered for Bot watch, and the page reads its path from the watch registry.",
      fix: "load-watch",
    };
  const entry = c.registry.entry;
  if (!entry || entry.source !== "manual")
    return {
      ok: false,
      reason: !entry
        ? "This project is not in the watch registry this page loaded; probe tasks run only on a live checkout registered for Bot watch."
        : "This project is an import (a one-shot clone); probe tasks run only on a live checkout.",
    };
  if (!cleanAbs(entry.path))
    return {
      ok: false,
      reason:
        "The project's path in the watch registry is not usable for a pinned command (absolute path of letters, digits and . _ - / only).",
    };
  if (!c.copy.ok) return { ok: false, reason: c.copy.reason };
  if (!isCopyDir(c.copy.path))
    return {
      ok: false,
      reason:
        "The generated copy path is not one core accepts (<home>/.wall-doctor/copies/<patient>-<stamp>).",
    };
  return { ok: true, target: norm(entry.path), copyDir: c.copy.path };
}

/** The confirmation text shown before the run starts. */
export function startConfirmation(
  e: ProbeEntry,
  target: string,
  copyDir: string,
): string[] {
  return [
    `Run probe task ${e.probeId} of ${e.experimentId}? It is not real work: it checks whether an agent reads and applies the frozen rule in a small task.`,
    `Task: "${e.task.text.trim().replace(/\s*\n\s*/g, " ")}"`,
    `The live checkout ${target} is only read. The task runs in a new scratch copy: ${copyDir}.`,
    `Three steps, each waiting for you: approve the prepare command, start the task session and approve each file it writes (time limit ${e.limits.timeoutMinutes} minutes), then approve the score command.`,
    "This runs an agent in a scratch copy and costs Kiro credits.",
  ];
}

// --- The controller -------------------------------------------------------------

export type ProbePhase =
  | "idle"
  | "preparing"
  | "prepare-failed"
  | "prepared"
  | "task"
  | "scoring"
  | "score-failed"
  | "abandoning"
  | "abandon-failed"
  | "scored"
  | "abandoned";

export interface ProbeCard {
  key: string;
  approval: PendingApproval;
  approvable: boolean;
  reason: string;
  /** A worker write: the path it names. */
  path: string | null;
  /** A worker write outside the copy (rejecting it counts into outsideScope). */
  outside: boolean;
  /** A worker request: a file write or a str_replace edit; null for runner commands and other requests. */
  kind: WorkerRequestKind;
  /** A str_replace edit: the change it makes, shown on the card (editChangeText). */
  change?: string;
}

export interface ProbeRunState {
  phase: ProbePhase;
  saved: SavedProbeRun | null;
  /** Approval cards of the current session. */
  cards: ProbeCard[];
  /** The task session, as last read. */
  worker: {
    progress: "working" | "replied" | "done";
    throttled: boolean;
  };
  stats?: HistoryStats;
  deciding?: string;
  /** A session call is under way (a click is being carried out). */
  busy: boolean;
  /** A transient message (a read or send that failed); the run stays as it is. */
  error?: string;
  /** reattach() ran: the saved record was read. */
  reattached: boolean;
}

export interface ProbeRun {
  getState(): ProbeRunState;
  subscribe(fn: () => void): () => void;
  /** On mount: read the saved run. Never calls the Gateway, never starts or sends anything. */
  reattach(): void;
  /** Read the current session's history; never starts a session and never sends a message. */
  refresh(): Promise<void>;
  /** Click: "Start" in the confirmation, the pinned prepare (one card). Refused while a run is saved. */
  start(input: {
    appDir: string;
    target: string;
    copyDir: string;
    entry: ProbeEntry;
  }): Promise<void>;
  /** Click: "Start the task session" (once per run). */
  startTask(): Promise<void>;
  /** Click: "Continue the task" (at most MAX_RESUMES times). */
  continueTask(): Promise<void>;
  /** Click: "Score the run" / "Score as it stands" / "Score again" (the pinned score, one card). */
  score(): Promise<void>;
  /** Click: "Abandon run" (the pinned abandon, one card); `runId` only for a prepared run found in the listing after a failed prepare. */
  abandon(found?: { runId: string }): Promise<void>;
  approve(key: string): Promise<void>;
  reject(key: string): Promise<void>;
  /** Click: forget a finished or failed run on this page (sends nothing, deletes nothing). */
  close(): void;
}

/** The phase a saved run is in. */
export function phaseOf(s: SavedProbeRun | null): ProbePhase {
  if (!s) return "idle";
  switch (s.step) {
    case "prepare":
      return s.failed ? "prepare-failed" : "preparing";
    case "task":
      return s.slots.task ? "task" : "prepared";
    case "score":
      return s.failed ? "score-failed" : "scoring";
    case "abandon":
      return s.failed ? "abandon-failed" : "abandoning";
    case "done":
      return s.end!.kind === "scored" ? "scored" : "abandoned";
  }
}

/** Has the task session used up the probe task's time limit (counted from the first send)? */
export function taskTimedOut(s: SavedProbeRun, now: Date): boolean {
  return (
    s.taskSentAt !== null &&
    now.getTime() - Date.parse(s.taskSentAt) >= s.timeoutMinutes * 60_000
  );
}

/** The session state a score from the task phase reports: ended only for "Task done." with no open card. */
export function scoreStateOf(
  w: ProbeRunState["worker"],
  openCards: number,
): PanelSession {
  if (w.progress === "done" && openCards === 0) return "ended";
  return w.throttled ? "throttled" : "stopped";
}

export function createProbeRun(opts: {
  gateway: Gateway | null;
  store?: ProbeRunStore;
  now?: () => Date;
  makeNonce?: () => string;
  sha256?: (text: string) => Promise<string>;
}): ProbeRun {
  const { gateway } = opts;
  const store = opts.store ?? memoryProbeRunStore();
  const now = opts.now ?? (() => new Date());
  const makeNonce = opts.makeNonce ?? randomNonce;
  const sha = opts.sha256 ?? sha256Hex;
  let state: ProbeRunState = {
    phase: "idle",
    saved: null,
    cards: [],
    worker: { progress: "working", throttled: false },
    busy: false,
    reattached: false,
  };
  const subs = new Set<() => void>();
  const set = (patch: Partial<ProbeRunState>) => {
    state = { ...state, ...patch };
    for (const fn of subs) fn();
  };
  /** Change the saved run, persist it and derive the phase. */
  const save = (
    s: SavedProbeRun | null,
    extra: Partial<ProbeRunState> = {},
  ) => {
    if (s) store.save(s);
    else store.clear();
    set({ saved: s, phase: phaseOf(s), ...extra });
  };
  // Per runner session, in memory (a remount reads resolved rows instead).
  let approvedHere = false;
  let waitingSince = 0;
  let finishedReads = 0;
  const decided = new Set<string>();
  let gen = 0;

  const runnerStep = (
    s: SavedProbeRun,
  ): "prepare" | "score" | "abandon" | null =>
    s.step === "prepare" || s.step === "score" || s.step === "abandon"
      ? s.step
      : null;

  const requestOf = (
    s: SavedProbeRun,
    step: "prepare" | "score" | "abandon",
  ): ProbeRequest =>
    step === "prepare"
      ? {
          kind: "prepare",
          target: s.target,
          experimentId: s.experimentId,
          probeId: s.probeId,
          copyDir: s.copyDir,
        }
      : step === "score"
        ? {
            kind: "score",
            runId: s.runId!,
            session: s.scoreAs!,
            resumes: s.resumes,
            outsideScope: s.outsideRejected.length,
          }
        : { kind: "abandon", runId: s.runId! };

  const matches = (s: SavedProbeRun, step: string) => (r: ProbeResult) => {
    const x = r.result;
    if (
      x.projectKey !== s.projectKey ||
      x.experimentId !== s.experimentId ||
      x.probeId !== s.probeId ||
      x.copyDir !== s.copyDir
    )
      return false;
    if (step === "prepare")
      return r.kind === "prepared" && r.result.taskSha256 === s.task.sha256;
    if (step === "score")
      return (
        r.kind === "scored" &&
        r.result.runId === s.runId &&
        r.result.changes.outsideScope === s.outsideRejected.length
      );
    return r.kind === "abandoned" && x.runId === s.runId;
  };

  const fail = (
    s: SavedProbeRun,
    step: "prepare" | "score" | "abandon",
    failure: RunnerFailure,
    error: string,
    code = "",
  ) => save({ ...s, failed: { step, failure, code, error } });

  const STEP_LABEL = { prepare: "Prepare", score: "Score", abandon: "Abandon" };

  /** Read a runner session and apply what it says. */
  const refreshRunner = async (
    s: SavedProbeRun,
    step: "prepare" | "score" | "abandon",
  ) => {
    const slot = s.slots[step];
    if (!gateway || !slot || s.failed) return;
    const mine = gen;
    let rows: HistoryRow[];
    try {
      rows = await gateway.readHistory(slot);
    } catch (e) {
      if (mine !== gen || state.saved !== s) return;
      if (now().getTime() - waitingSince >= RUNNER_TIMEOUT_MS)
        fail(
          s,
          step,
          "unreadable",
          `${STEP_LABEL[step]}: could not read session ${slot}: ${message(e)}`,
        );
      else set({ error: `Could not read the session: ${message(e)}` });
      return;
    }
    const slotRow = await gateway.readSlotRow(slot).catch(() => null);
    if (mine !== gen || state.saved !== s) return;
    const request = requestOf(s, step);
    const cards: ProbeCard[] = mergePending(
      pendingApprovals(rows, slot),
      slotPendingApproval(slotRow, slot),
    )
      .filter((a) => !decided.has(keyOf(a)))
      .map((approval) => ({
        key: keyOf(approval),
        approval,
        ...classifyProbeCommand(
          approval.tool,
          approval.input,
          s.appDir,
          request,
          s.nonce,
        ),
        path: null,
        outside: false,
        kind: null,
      }));
    const stats = historyStats(rows);
    const r = runnerResult({
      rows,
      appDir: s.appDir,
      request,
      nonce: s.nonce,
      approvedHere,
      matches: matches(s, step),
    });
    const foreignCards = () => cards.filter((c) => !c.approvable);
    switch (r.status) {
      case "foreign":
        fail(
          s,
          step,
          "foreign",
          `${STEP_LABEL[step]} not used: the session ${slot} holds a permission request (pending or decided) for something other than the pinned command. Reject it here or in the Crew chat if it is still open.`,
        );
        set({ cards: foreignCards(), stats, error: undefined });
        return;
      case "failed":
        fail(
          s,
          step,
          "cli-failed",
          `${STEP_LABEL[step]} refused${r.code ? ` (${r.code})` : ""}: ${r.error}`,
          r.code,
        );
        set({ cards: [], stats, error: undefined });
        return;
      case "conflict":
        fail(
          s,
          step,
          "conflict",
          `${STEP_LABEL[step]}: conflicting results in the session; none was used.`,
        );
        set({ cards: [], stats });
        return;
      case "mismatch":
        fail(
          s,
          step,
          "mismatch",
          `${STEP_LABEL[step]}: the result names another run, copy or probe task than this one; it was not used.`,
        );
        set({ cards: [], stats });
        return;
      case "adopted":
        adopt(s, r.result);
        set({ cards: [], stats, error: undefined });
        return;
    }
    if (cards.length > 0) {
      waitingSince = now().getTime();
      finishedReads = 0;
      set({ cards, stats, error: undefined });
      return;
    }
    const reply = runnerReply(rows);
    if (reply === "rejected") {
      fail(
        s,
        step,
        "rejected",
        `${STEP_LABEL[step]} rejected: the command did not run.`,
      );
      set({ cards: [], stats });
      return;
    }
    if (reply === "done") {
      if (++finishedReads >= 2) {
        fail(
          s,
          step,
          r.status === "not-approved" ? "not-approved" : "no-result",
          r.status === "not-approved"
            ? `${STEP_LABEL[step]}: the result in session ${slot} was not approved from this page, so it was not used.`
            : `${STEP_LABEL[step]}: session ${slot} finished, but no result from the command was found in its history.`,
        );
        set({ cards: [], stats });
        return;
      }
      set({ cards, stats });
      return;
    }
    finishedReads = 0;
    if (now().getTime() - waitingSince >= RUNNER_TIMEOUT_MS) {
      fail(
        s,
        step,
        "timeout",
        `${STEP_LABEL[step]}: no approval card and no result appeared in session ${slot} within ${RUNNER_TIMEOUT_MS / 60_000} minutes.`,
      );
      set({ cards: [], stats });
      return;
    }
    set({ cards, stats, error: undefined });
  };

  const adopt = (s: SavedProbeRun, r: ProbeResult) => {
    if (r.kind === "prepared")
      save({
        ...s,
        step: "task",
        runId: r.result.runId,
        harnessPaths: r.result.harnessPaths,
        harnessMatches: r.result.harnessMatches,
        failed: null,
      });
    else if (r.kind === "scored")
      save({
        ...s,
        step: "done",
        failed: null,
        end: {
          kind: "scored",
          result: r.result,
          session: s.scoreAs!,
          resumes: s.resumes,
        },
      });
    else
      save({
        ...s,
        step: "done",
        failed: null,
        end: { kind: "abandoned", result: r.result },
      });
  };

  /** Read the task session: its cards (classified against the copy), progress and throttle. */
  const refreshTask = async (s: SavedProbeRun) => {
    const slot = s.slots.task;
    if (!gateway || !slot) return;
    const mine = gen;
    let rows: HistoryRow[];
    try {
      rows = await gateway.readHistory(slot);
    } catch (e) {
      if (mine === gen && state.saved === s)
        set({ error: `Could not read the task session: ${message(e)}` });
      return;
    }
    const slotRow = await gateway.readSlotRow(slot).catch(() => null);
    if (mine !== gen || state.saved !== s) return;
    const timedOut = taskTimedOut(s, now());
    const cards: ProbeCard[] = mergePending(
      pendingApprovals(rows, slot),
      slotPendingApproval(slotRow, slot),
    )
      .filter((a) => !decided.has(keyOf(a)))
      .map((approval) => {
        const raw =
          approval.index >= 0
            ? rows[approval.index]?.meta.tool_input
            : undefined;
        const c = classifyWorkerRequest(
          approval.index >= 0 ? approval.tool : "",
          raw ?? approval.input,
          s.copyDir,
          s.harnessPaths ?? [],
        );
        return {
          key: keyOf(approval),
          approval,
          ...c,
          ...(c.kind === "edit"
            ? { change: editChangeText(raw ?? approval.input, approval.input) }
            : {}),
          ...(timedOut && c.approvable
            ? {
                approvable: false,
                reason: `The probe task's time limit (${s.timeoutMinutes} minutes) ran out; ${c.kind === "edit" ? "an edit" : "a write"} can only be rejected now`,
              }
            : {}),
        };
      });
    set({
      cards,
      stats: historyStats(rows),
      worker: { progress: workerProgress(rows), throttled: throttleSeen(rows) },
      error: undefined,
    });
  };

  const refresh = async () => {
    const s = state.saved;
    if (!gateway || !s) return;
    if (s.step === "task") {
      await refreshTask(s);
      return;
    }
    const step = runnerStep(s);
    if (step) await refreshRunner(s, step);
  };

  /** Start one runner session (prepare / score / abandon) for the saved run. */
  const startRunner = async (
    s: SavedProbeRun,
    step: "prepare" | "score" | "abandon",
  ) => {
    if (!gateway) return;
    const prompt = buildRunnerPrompt(s.appDir, requestOf(s, step), s.nonce);
    const mine = ++gen;
    approvedHere = false;
    finishedReads = 0;
    decided.clear();
    if (!prompt) {
      save({
        ...s,
        step,
        failed: {
          step,
          failure: "not-started",
          code: "",
          error: `${STEP_LABEL[step]}: the command could not be built from this run's fields.`,
        },
      });
      return;
    }
    const at = now();
    const next: SavedProbeRun = {
      ...s,
      step,
      failed: null,
      slots: { ...s.slots, [step]: undefined },
    };
    delete next.slots[step];
    save(next, { cards: [], busy: true, error: undefined, stats: undefined });
    try {
      await gateway.startSession(
        `${PROBE_SLOT_PREFIX[step]}${at.getTime()}`,
        PROBE_RUNNER_AGENT,
        prompt,
        (slot) => {
          const cur = state.saved;
          if (mine !== gen || !cur || cur.step !== step) return false;
          waitingSince = now().getTime();
          save({ ...cur, slots: { ...cur.slots, [step]: slot } });
          return true;
        },
      );
    } catch (e) {
      if (mine !== gen || !state.saved) return;
      const cur = state.saved;
      const slot = e instanceof SendError ? e.slot : undefined;
      if (
        slot === undefined ||
        cur.slots[step] !== slot ||
        (e instanceof SendError && e.status !== undefined)
      ) {
        save(
          {
            ...cur,
            failed: {
              step,
              failure: "not-started",
              code: "",
              error: `${STEP_LABEL[step]}: session not started: ${message(e)}`,
            },
          },
          { busy: false },
        );
        return;
      }
      set({
        error: `The prompt's receipt could not be read (${message(e)}); following the session.`,
      });
    }
    set({ busy: false });
    await refresh();
  };

  const decide = async (key: string, decision: Decision) => {
    const s = state.saved;
    const card = state.cards.find((c) => c.key === key);
    if (!gateway || !s || !card) {
      set({ error: "That approval is no longer pending." });
      return;
    }
    if (!card.approval.decidable) {
      set({
        error:
          "This approval can only be decided in the Crew chat (no delivery id for the slot approve route).",
      });
      return;
    }
    if (decision === "approved" && !card.approvable) {
      set({ error: `Not approvable from the dashboard: ${card.reason}` });
      return;
    }
    set({ deciding: key, error: undefined });
    try {
      if (decision === "approved") await gateway.approveAction(card.approval);
      else await gateway.rejectAction(card.approval);
    } catch (e) {
      set({ deciding: undefined, error: `Decision not sent: ${message(e)}` });
      return;
    }
    decided.add(key);
    const cur = state.saved;
    set({
      deciding: undefined,
      cards: state.cards.filter((c) => c.key !== key),
    });
    if (!cur) return;
    if (cur.step === "task") {
      if (
        decision === "rejected" &&
        card.outside &&
        !cur.outsideRejected.includes(key)
      )
        save({
          ...cur,
          outsideRejected: [...cur.outsideRejected, key].slice(
            0,
            MAX_OUTSIDE_SCOPE,
          ),
        });
      await refresh();
      return;
    }
    const step = runnerStep(cur);
    if (!step || cur.failed) return;
    if (decision === "rejected" && card.approvable) {
      fail(
        cur,
        step,
        "rejected",
        `${STEP_LABEL[step]} rejected: the command did not run.`,
      );
      return;
    }
    if (decision === "approved") {
      approvedHere = true;
      waitingSince = now().getTime();
      finishedReads = 0;
    }
    await refresh();
  };

  return {
    getState: () => state,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    reattach() {
      if (state.reattached) return;
      const s = state.saved ?? store.load();
      waitingSince = now().getTime();
      set({ saved: s, phase: phaseOf(s), reattached: true });
    },
    refresh,
    async start({ appDir, target, copyDir, entry }) {
      if (!gateway || state.saved || state.busy) return;
      const nonce = makeNonce();
      const textSha = await sha(entry.task.text);
      if (state.saved) return;
      if (textSha !== entry.task.sha256) {
        set({
          error:
            "The probe task's text does not match its sha256 in the listing; nothing was started.",
        });
        return;
      }
      const s: SavedProbeRun = {
        v: 1,
        appDir: norm(appDir),
        target: norm(target),
        projectKey: entry.projectKey,
        experimentId: entry.experimentId,
        probeId: entry.probeId,
        task: { text: entry.task.text, sha256: entry.task.sha256 },
        timeoutMinutes: entry.limits.timeoutMinutes,
        copyDir,
        nonce,
        startedAt: now().toISOString(),
        step: "prepare",
        runId: null,
        harnessPaths: null,
        harnessMatches: null,
        slots: {},
        taskSentAt: null,
        resumes: 0,
        outsideRejected: [],
        scoreAs: null,
        failed: null,
        end: null,
      };
      if (!probeCommand(s.appDir, requestOf(s, "prepare"), nonce)) {
        set({
          error:
            "The checkout, project path or copy path is not usable for a pinned command (absolute path of letters, digits and . _ - / only); nothing was started.",
        });
        return;
      }
      await startRunner(s, "prepare");
    },
    async startTask() {
      const s = state.saved;
      if (!gateway || !s || phaseOf(s) !== "prepared" || state.busy) return;
      // The task text goes out only when its sha256 is the prepared run's.
      const textSha = await sha(s.task.text);
      if (textSha !== s.task.sha256 || state.saved !== s) {
        set({
          error:
            "The task text does not match the prepared run's task sha256; the task session was not started.",
        });
        return;
      }
      const prompt = buildWorkerPrompt(
        s.copyDir,
        s.harnessPaths ?? [],
        s.task.text,
      );
      const mine = ++gen;
      decided.clear();
      const at = now();
      set({ busy: true, error: undefined, cards: [] });
      try {
        await gateway.startSession(
          `${PROBE_SLOT_PREFIX.task}${at.getTime()}`,
          PROBE_WORKER_AGENT,
          prompt,
          (slot) => {
            if (mine !== gen || state.saved !== s) return false;
            save({
              ...s,
              slots: { ...s.slots, task: slot },
              taskSentAt: now().toISOString(),
            });
            return true;
          },
        );
      } catch (e) {
        const cur = state.saved;
        if (mine !== gen || !cur) return;
        const slot = e instanceof SendError ? e.slot : undefined;
        if (
          slot === undefined ||
          cur.slots.task !== slot ||
          (e instanceof SendError && e.status !== undefined)
        ) {
          const back = { ...cur, slots: { ...cur.slots }, taskSentAt: null };
          delete back.slots.task;
          save(back, {
            busy: false,
            error: `Task session not started: ${message(e)}. Nothing was sent; you can start it again.`,
          });
          return;
        }
        set({
          error: `The prompt's receipt could not be read (${message(e)}); following the session.`,
        });
      }
      set({ busy: false });
      await refresh();
    },
    async continueTask() {
      const s = state.saved;
      if (
        !gateway ||
        !s ||
        phaseOf(s) !== "task" ||
        state.busy ||
        s.resumes >= MAX_RESUMES ||
        taskTimedOut(s, now()) ||
        state.cards.length > 0 ||
        state.worker.progress === "done"
      )
        return;
      // Counted before the send: a send whose receipt is lost still counts.
      const next = { ...s, resumes: s.resumes + 1 };
      save(next, { busy: true, error: undefined });
      try {
        await gateway.sendMessage(
          s.slots.task!,
          PROBE_WORKER_AGENT,
          continuePrompt(s.copyDir),
        );
        set({ busy: false, worker: { ...state.worker, progress: "working" } });
      } catch (e) {
        set({
          busy: false,
          error: `Continue not sent (it still counts as one of ${MAX_RESUMES}): ${message(e)}`,
        });
      }
      await refresh();
    },
    async score() {
      const s = state.saved;
      if (!gateway || !s || state.busy) return;
      const phase = phaseOf(s);
      if (phase === "task") {
        // Close the task session's open cards first, so no write lands in the copy after the score.
        let cur = s;
        const open = state.cards.filter((c) => c.approval.decidable);
        for (const c of open) {
          try {
            await gateway.rejectAction(c.approval);
            decided.add(c.key);
            if (c.outside && !cur.outsideRejected.includes(c.key))
              cur = {
                ...cur,
                outsideRejected: [...cur.outsideRejected, c.key],
              };
          } catch (e) {
            set({
              error: `Could not reject an open write request before scoring: ${message(e)}. Reject it here or in the Crew chat, then score again.`,
            });
            if (cur !== s) save(cur);
            return;
          }
        }
        const scoreAs = scoreStateOf(state.worker, state.cards.length);
        await startRunner({ ...cur, scoreAs }, "score");
        return;
      }
      if (phase === "score-failed" && s.scoreAs) await startRunner(s, "score");
    },
    async abandon(found) {
      const s = state.saved;
      if (!gateway || !s || state.busy) return;
      const phase = phaseOf(s);
      if (phase === "prepare-failed") {
        if (!found || !RUN_ID.test(found.runId)) return;
        await startRunner(
          { ...s, runId: found.runId, harnessPaths: s.harnessPaths ?? [] },
          "abandon",
        );
        return;
      }
      if (
        ["prepared", "task", "score-failed", "abandon-failed"].includes(phase)
      ) {
        if (phase === "task") {
          for (const c of state.cards.filter((x) => x.approval.decidable)) {
            try {
              await gateway.rejectAction(c.approval);
              decided.add(c.key);
            } catch {
              // the abandon goes ahead; the card stays open in the Crew chat
            }
          }
        }
        await startRunner(s, "abandon");
      }
    },
    approve: (key) => decide(key, "approved"),
    reject: (key) => decide(key, "rejected"),
    close() {
      const phase = phaseOf(state.saved);
      if (
        !["prepare-failed", "abandon-failed", "scored", "abandoned"].includes(
          phase,
        )
      )
        return;
      gen++;
      decided.clear();
      save(null, {
        cards: [],
        stats: undefined,
        error: undefined,
        worker: { progress: "working", throttled: false },
      });
    },
  };
}

// --- What the panel shows ---------------------------------------------------------
//
// Every state names what is happening, what the owner can do next, and what
// each button does. Counts are printed with their numbers; a probe task is
// never "passed" or "failed".

export type ProbeActionId =
  "start-task" | "continue" | "score" | "abandon" | "abandon-found" | "close";

export interface ProbeAction {
  id: ProbeActionId;
  label: string;
  /** What the button does, shown next to it. */
  hint: string;
  primary?: boolean;
  /** Why it cannot be clicked right now (shown), or undefined. */
  disabled?: string;
}

export type ProbeTone = "gray" | "slate" | "yellow" | "green" | "red";

export interface ProbeRunView {
  title: string;
  pill: { tone: ProbeTone; label: string };
  /** Where the run is among its three steps. */
  step: string;
  lines: string[];
  /** What the panel is waiting for right now, or null. */
  waiting: string | null;
  /** The label of this session's approval cards. */
  cardsLabel: string;
  actions: ProbeAction[];
  /** The failure of the last runner step, or a transient error. */
  error: string | null;
}

const OUTCOME_WORDS: Record<Outcome, string> = {
  followed: "followed the rule",
  "not-followed": "did not follow the rule",
  "no-opportunity":
    "gave the rule no opportunity (the task did not exercise it)",
  incomplete: "incomplete (not counted)",
  invalid: "invalid (not counted)",
};

const SESSION_WORDS: Record<PanelSession, string> = {
  ended: "ended (the agent replied that the task is done)",
  stopped: "stopped (scored as it stood; counts as incomplete)",
  throttled: "throttled (scored as it stood; counts as incomplete)",
};

const minutes = (ms: number) => Math.max(0, Math.floor(ms / 60_000));
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/**
 * The panel's view of a run, or null when there is none. `listedRunIds`:
 * the scored runs the adopted listing holds (a result shown here reads "not
 * yet in the listing" until the listing has it). `foundPending`: after a
 * failed prepare, the listing's pending run of this probe task when its copy
 * is this run's (the prepare did run), so it can be abandoned from here.
 */
export function probeRunView(
  s: ProbeRunState,
  ctx: {
    now: Date;
    listedRunIds: ReadonlySet<string>;
    foundPending?: { runId: string; copyDir: string } | null;
  },
): ProbeRunView | null {
  const r = s.saved;
  if (!r) return null;
  const title = `Probe task run: ${r.probeId} of ${r.experimentId} on ${r.projectKey} (not real work)`;
  const copyLine = `Scratch copy: ${r.copyDir} (kept after the run; delete it by hand when done). The live checkout ${r.target} is only read.`;
  const runLine = r.runId
    ? `Run ${r.runId}${r.harnessMatches === false ? "; the copy's harness is not the freeze's, so this run is grouped apart" : ""}.`
    : null;
  const failure = r.failed?.error ?? null;
  const abandon = (disabled?: string): ProbeAction => ({
    id: "abandon",
    label: "Abandon run",
    hint: "Ends the run without a score: one pinned command, waiting for your approval. The copy is kept.",
    ...(disabled ? { disabled } : {}),
  });
  const close = (hint: string): ProbeAction => ({
    id: "close",
    label: "Close",
    hint,
  });
  const base = {
    title,
    error: s.error ?? failure,
  };
  switch (phaseOf(r)) {
    case "preparing":
      return {
        ...base,
        pill:
          s.cards.length > 0
            ? { tone: "yellow", label: "Awaiting your approval" }
            : { tone: "slate", label: "Preparing" },
        step: "Step 1 of 3: prepare the scratch copy.",
        lines: [copyLine],
        waiting: r.slots.prepare
          ? s.cards.length > 0
            ? "Approve the prepare command below to make the copy."
            : "Waiting for the probe-runner to ask for the prepare command…"
          : "Starting the probe-runner session…",
        cardsLabel: "Prepare",
        actions: [],
      };
    case "prepare-failed": {
      const found =
        ctx.foundPending && ctx.foundPending.copyDir === r.copyDir
          ? ctx.foundPending
          : null;
      const actions: ProbeAction[] = [];
      if (found)
        actions.push({
          id: "abandon-found",
          label: "Abandon the prepared run",
          hint: `The listing shows that the prepare did run (${found.runId}, this run's copy). Abandoning it frees the home for the next run.`,
          primary: true,
        });
      actions.push(
        close(
          r.failed?.failure === "cli-failed" || r.failed?.failure === "rejected"
            ? "Nothing was prepared and no record was left. Close this run, then Run probe task… again when ready."
            : "Forgets this run on this page. If the prepare ran anyway, Check for Bot results shows its run as waiting in the probe task's row; it then blocks the next run until it is scored or abandoned.",
        ),
      );
      return {
        ...base,
        pill: { tone: "red", label: "Prepare did not finish" },
        step: "Step 1 of 3 did not finish.",
        lines: [copyLine],
        waiting: null,
        cardsLabel: "Prepare",
        actions,
      };
    }
    case "prepared":
      return {
        ...base,
        pill: { tone: "slate", label: "Copy prepared" },
        step: "Step 2 of 3: the task session.",
        lines: [
          ...(runLine ? [runLine] : []),
          copyLine,
          `Start the task session: the probe-worker agent (${PROBE_MODEL}) does the task in the copy, with the copy's ${plural(r.harnessPaths?.length ?? 0, "harness file", "harness files")} listed in its prompt. Each file it writes or edits waits for your approval here; only writes and str_replace edits inside the copy can be approved. Time limit: ${r.timeoutMinutes} minutes from the start. This costs Kiro credits.`,
        ],
        waiting: null,
        cardsLabel: "Task",
        actions: [
          {
            id: "start-task",
            label: "Start the task session",
            hint: "Sends the task to a new probe-worker session (once per run).",
            primary: true,
            ...(s.busy ? { disabled: "Starting…" } : {}),
          },
          abandon(s.busy ? "Starting…" : undefined),
        ],
      };
    case "task": {
      const used = r.taskSentAt
        ? ctx.now.getTime() - Date.parse(r.taskSentAt)
        : 0;
      const timedOut = taskTimedOut(r, ctx.now);
      const open = s.cards.length;
      const done = s.worker.progress === "done";
      const as = scoreStateOf(s.worker, open);
      const lines = [
        ...(runLine ? [runLine] : []),
        copyLine,
        timedOut
          ? `Time limit reached: ${r.timeoutMinutes} of ${r.timeoutMinutes} minutes used. Writes can only be rejected now; score the run as it stands or abandon it.`
          : `Time used: ${minutes(used)} of ${r.timeoutMinutes} minutes.`,
        `Continue used ${r.resumes} of ${MAX_RESUMES} times. Write requests rejected for being outside the copy: ${r.outsideRejected.length} (recorded, not scored).`,
        ...(s.worker.throttled
          ? [
              "The session reports a throttle: Continue may work later, or score the run as it stands (recorded as throttled, counts as incomplete).",
            ]
          : []),
      ];
      const pill: ProbeRunView["pill"] =
        open > 0
          ? { tone: "yellow", label: "Awaiting your approval" }
          : done
            ? { tone: "green", label: "Task done" }
            : s.worker.progress === "replied"
              ? { tone: "slate", label: "Agent replied" }
              : { tone: "slate", label: "Agent running" };
      const continueBlock =
        r.resumes >= MAX_RESUMES
          ? `Continue was used ${MAX_RESUMES} times, the most a run allows.`
          : timedOut
            ? "The time limit was reached."
            : open > 0
              ? "Decide the open write and edit requests first."
              : done
                ? "The agent said the task is done."
                : s.worker.progress === "working" && !s.worker.throttled
                  ? "The agent is still running."
                  : s.busy
                    ? "Sending…"
                    : undefined;
      const actions: ProbeAction[] = [];
      if (done && open === 0)
        actions.push({
          id: "score",
          label: "Score the run",
          hint: "Step 3: measures the copy with the freeze's checker (recorded as ended). One pinned command, waiting for your approval.",
          primary: true,
          ...(s.busy ? { disabled: "Busy…" } : {}),
        });
      else {
        actions.push({
          id: "continue",
          label: "Continue the task",
          hint: `Sends "continue" to the same session (${MAX_RESUMES - r.resumes} of ${MAX_RESUMES} left).`,
          ...(continueBlock ? { disabled: continueBlock } : {}),
        });
        actions.push({
          id: "score",
          label: "Score as it stands",
          hint: `Rejects any open write or edit request, then measures the copy as it is (recorded as ${as}: counts as incomplete). One pinned command, waiting for your approval.`,
          ...(s.busy ? { disabled: "Busy…" } : {}),
        });
      }
      actions.push(abandon(s.busy ? "Busy…" : undefined));
      return {
        ...base,
        pill,
        step: "Step 2 of 3: the task session.",
        lines,
        waiting: !r.slots.task
          ? "Starting the probe-worker session…"
          : open > 0
            ? "Decide each write or edit request below: Approve only writes and edits inside the copy."
            : done
              ? "The agent replied that the task is done: score the run."
              : s.worker.progress === "replied"
                ? "The agent replied without saying the task is done: continue the task, or score it as it stands."
                : "The agent is doing the task. Its write and edit requests appear here as it makes them.",
        cardsLabel: "Task",
        actions,
      };
    }
    case "scoring":
      return {
        ...base,
        pill:
          s.cards.length > 0
            ? { tone: "yellow", label: "Awaiting your approval" }
            : { tone: "slate", label: "Scoring" },
        step: "Step 3 of 3: score the run.",
        lines: [
          ...(runLine ? [runLine] : []),
          `The task session is recorded as ${r.scoreAs ? SESSION_WORDS[r.scoreAs] : "?"}, with ${plural(r.resumes, "resume", "resumes")} and ${r.outsideRejected.length} write or edit request(s) outside the copy rejected.`,
        ],
        waiting: r.slots.score
          ? s.cards.length > 0
            ? "Approve the score command below."
            : "Waiting for the probe-runner to ask for the score command…"
          : "Starting the probe-runner session…",
        cardsLabel: "Score",
        actions: [],
      };
    case "score-failed":
      return {
        ...base,
        pill: { tone: "red", label: "Score did not finish" },
        step: "Step 3 of 3 did not finish; the prepared run is still waiting to be scored.",
        lines: [...(runLine ? [runLine] : []), copyLine],
        waiting: null,
        cardsLabel: "Score",
        actions: [
          {
            id: "score",
            label: "Score again",
            hint: "A new probe-runner session with the same score command, waiting for your approval.",
            primary: true,
            ...(s.busy ? { disabled: "Busy…" } : {}),
          },
          abandon(s.busy ? "Busy…" : undefined),
        ],
      };
    case "abandoning":
      return {
        ...base,
        pill:
          s.cards.length > 0
            ? { tone: "yellow", label: "Awaiting your approval" }
            : { tone: "slate", label: "Abandoning" },
        step: "Ending the run without a score.",
        lines: [...(runLine ? [runLine] : [])],
        waiting: r.slots.abandon
          ? s.cards.length > 0
            ? "Approve the abandon command below."
            : "Waiting for the probe-runner to ask for the abandon command…"
          : "Starting the probe-runner session…",
        cardsLabel: "Abandon",
        actions: [],
      };
    case "abandon-failed":
      return {
        ...base,
        pill: { tone: "red", label: "Abandon did not finish" },
        step: "The run was not abandoned.",
        lines: [...(runLine ? [runLine] : []), copyLine],
        waiting: null,
        cardsLabel: "Abandon",
        actions: [
          {
            id: "abandon",
            label: "Abandon again",
            hint: "A new probe-runner session with the same abandon command, waiting for your approval.",
            primary: true,
            ...(s.busy ? { disabled: "Busy…" } : {}),
          },
          close(
            "Forgets this run on this page. The prepared run then shows as waiting in the probe task's row and blocks the next run until it is scored or abandoned from a terminal.",
          ),
        ],
      };
    case "scored": {
      const e = r.end as ScoredEnd;
      const x = e.result;
      const c = x.changes;
      return {
        ...base,
        error: s.error ?? null,
        pill: { tone: "green", label: "Scored" },
        step: "Done: the run is scored.",
        lines: [
          `Outcome: ${OUTCOME_WORDS[x.outcome]}${x.reasons.length > 0 ? ` (${x.reasons.join(", ")})` : ""}. ${plural(x.newViolations, "new violation", "new violations")} of ${plural(x.newOpportunities, "new opportunity", "new opportunities")}; ${plural(x.removedViolations, "existing violation", "existing violations")} removed.`,
          `Task session: ${SESSION_WORDS[e.session]}; ${plural(e.resumes, "resume", "resumes")}. Changes in the copy: ${c.added} added, ${c.changed} changed, ${c.deleted} deleted, ${c.linksAdded} link(s) added. Write requests outside the copy rejected: ${c.outsideScope} (recorded, not scored).`,
          copyLine,
          ctx.listedRunIds.has(x.runId)
            ? "This run is in the probe task's row below."
            : "Not yet in the listing: Check for Bot results brings it into the probe task's row.",
          "A probe task never changes the experiment's verdict.",
        ],
        waiting: null,
        cardsLabel: "Score",
        actions: [
          close(
            "Clears this panel so another probe task can run. The record stays on the Crew host.",
          ),
        ],
      };
    }
    case "abandoned":
      return {
        ...base,
        error: s.error ?? null,
        pill: { tone: "gray", label: "Abandoned" },
        step: "Done: the run was abandoned without a score.",
        lines: [
          ...(runLine ? [runLine] : []),
          copyLine,
          "Check for Bot results refreshes the probe task's row.",
        ],
        waiting: null,
        cardsLabel: "Abandon",
        actions: [
          close(
            "Clears this panel so another probe task can run. The abandoned marker stays on the Crew host.",
          ),
        ],
      };
    case "idle":
      return null;
  }
}
