// Live treatment through the Kiro Crew Gateway: start a diagnostician session,
// show the tool actions it waits on, send the human's Approve / Reject, and pick
// up the diagnosis and the measured result of an approved run. No React here
// (tested in node); every Gateway call goes through ./gateway.ts.
import {
  DIAGNOSTICIAN_AGENT,
  SendError,
  historyStats,
  isToolOutputRow,
  mergePending,
  pendingApprovals,
  rowTexts,
  slotPendingApproval,
  type Decision,
  type Gateway,
  type HistoryRow,
  type HistoryStats,
  type PendingApproval,
} from "./gateway.ts";
import type { AdoptionBarrier, AdoptionVerdictKey } from "./data/types.ts";

/** Who runs the session: the app's own agent (agents/diagnostician.json). */
export const OPERATOR_LABEL = "wall-doctor diagnostician";

/** Must match core/treat-cli.ts RESULT_MARKER / RESULT_SCHEMA. */
export const RESULT_MARKER = "WALL_DOCTOR_RESULT";
export const RESULT_SCHEMA = "wall-doctor/treatment-result@1";

/** Must match core/treat-cli.ts DIAGNOSIS_MARKER / DIAGNOSIS_SCHEMA. */
export const DIAGNOSIS_MARKER = "WALL_DOCTOR_DIAGNOSIS";
export const DIAGNOSIS_SCHEMA = "wall-doctor/diagnosis-result@1";

export interface LiveConfig {
  /** Wall Doctor checkout on the Crew host (where `npm run treat` runs). */
  appDir: string;
  /** Patient repository (read-only; never modified). */
  target: string;
  /** Empty or missing directory the treatment is applied in. */
  copyDir: string;
}

const SAFE_PATH = /^\/[A-Za-z0-9._/-]+$/;

function norm(p: string): string {
  return p.length > 1 ? p.replace(/\/+$/, "") : p;
}

function inside(parent: string, child: string): boolean {
  const a = norm(parent);
  const b = norm(child);
  return b === a || b.startsWith(a + "/");
}

/**
 * A fixture shipped inside the checkout (`<appDir>/fixtures/<name>`, for
 * example healthy-mini) may be the patient: it is only read, and the copy
 * directory must still be outside the checkout. Nothing else inside the
 * checkout, and nothing that contains it, may be.
 */
function isCheckoutFixture(appDir: string, target: string): boolean {
  const rest = norm(target).slice(norm(appDir).length);
  return (
    norm(target).startsWith(norm(appDir) + "/") &&
    /^\/fixtures\/[A-Za-z0-9_][A-Za-z0-9._-]*$/.test(rest)
  );
}

/** Problems with the paths; empty when the session may start. */
export function validateConfig(c: LiveConfig): string[] {
  const errors: string[] = [];
  for (const [label, v] of [
    ["Wall Doctor checkout", c.appDir],
    ["Patient repo", c.target],
    ["Copy directory", c.copyDir],
  ] as const) {
    if (!SAFE_PATH.test(v) || v.split("/").includes(".."))
      errors.push(
        `${label}: use an absolute path of letters, digits and . _ - / only`,
      );
  }
  if (errors.length > 0) return errors;
  if (inside(c.target, c.copyDir) || inside(c.copyDir, c.target))
    errors.push("Copy directory must be outside the patient repo");
  if (
    !isCheckoutFixture(c.appDir, c.target) &&
    (inside(c.target, c.appDir) || inside(c.appDir, c.target))
  )
    errors.push("Patient repo and Wall Doctor checkout must be separate");
  if (inside(c.appDir, c.copyDir))
    errors.push("Copy directory must be outside the Wall Doctor checkout");
  return errors;
}

export function treatCommand(c: LiveConfig, ids?: string[]): string {
  const base = `npm --prefix ${norm(c.appDir)} run treat -- ${norm(c.target)} --copy-to ${norm(c.copyDir)}`;
  return ids && ids.length > 0 ? `${base} --approve ${ids.join(",")}` : base;
}

/** Last path segment: how the patient is named in the dashboard. */
export function targetName(path: string): string {
  const parts = norm(path).split("/").filter(Boolean);
  return parts.at(-1) ?? path;
}

const PROMPT_HEAD = "Wall Doctor live treatment, started from the dashboard.";
const PATIENT_LINE = "- Patient repository (read-only, never modify it): ";
const COPY_LINE =
  "- Treatment copy directory (the only place a treatment is applied): ";

/** The instructions sent as the session's first message. */
export function buildPrompt(c: LiveConfig): string {
  return [
    `${PROMPT_HEAD} You are the ${OPERATOR_LABEL}. Follow these steps exactly.`,
    "",
    `${PATIENT_LINE}${norm(c.target)}`,
    `${COPY_LINE}${norm(c.copyDir)}`,
    "",
    "1. Run exactly this command. It is a dry run: it diagnoses the patient read-only, prints the adoption diagnosis, and lists the treatment proposals (t1, t2, ...). Nothing is copied or applied.",
    `   ${treatCommand(c)}`,
    `2. Before proposing anything, copy the line that starts with ${DIAGNOSIS_MARKER} from its output into your reply, verbatim, on a line of its own. Then summarize the proposals in a few lines.`,
    "3. Run exactly this command, with the ids of all proposals from step 1 (comma-separated, for example t1,t2). It applies them to the copy only, then measures build and test there. It waits for the human's approval in the dashboard.",
    `   ${treatCommand(c, ["<ids>"])}`,
    '   If it is rejected, do not retry and do not run any other command. Reply "Treatment rejected; nothing was applied." and stop.',
    `4. When it has run, copy the line that starts with ${RESULT_MARKER} from its output into your reply, verbatim.`,
    "",
    "Rules: run no shell command other than these two. Never modify the patient repository. Never push, open pull requests or issues, or send anything to an external service.",
  ].join("\n");
}

/**
 * The paths of a prompt this panel sent (buildPrompt), or null for any other
 * text. Only the `user` row the panel itself wrote is read: a command the agent
 * proposes never supplies the paths, so it cannot widen what is approvable.
 */
export function configFromPrompt(text: string): LiveConfig | null {
  if (!text.includes(PROMPT_HEAD)) return null;
  const m =
    /^\s*npm --prefix (\S+) run treat -- (\S+) --copy-to (\S+)\s*$/m.exec(text);
  if (!m) return null;
  const c: LiveConfig = { appDir: m[1]!, target: m[2]!, copyDir: m[3]! };
  if (validateConfig(c).length > 0) return null;
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  if (
    !lines.includes(`${PATIENT_LINE}${c.target}`) ||
    !lines.includes(`${COPY_LINE}${c.copyDir}`)
  )
    return null;
  return c;
}

/** The paths of the newest panel prompt among a slot's `user` rows. */
export function configFromRows(rows: HistoryRow[]): LiveConfig | null {
  for (let k = rows.length - 1; k >= 0; k--) {
    const r = rows[k]!;
    if (r.role !== "user") continue;
    const c = configFromPrompt(r.content);
    if (c) return c;
  }
  return null;
}

/** Slot name prefix of a session this panel starts (`wall-doctor-live-<ms>`). */
export const LIVE_SLOT_PREFIX = "wall-doctor-live-";

const strOf = (v: unknown): string => (typeof v === "string" ? v : "");

/**
 * Sessions in the slot list that this panel may have started, newest first:
 * a `wall-doctor-live-<ms>` key, an agent that is the diagnostician (when the
 * row names one), and not discarded here. Each candidate is still checked
 * against its history (configFromRows) before the panel binds to it.
 */
export function liveSessionCandidates(
  slots: Record<string, unknown>[],
  dismissed: ReadonlySet<string> = new Set(),
): { slot: string; ms: number }[] {
  const out: { slot: string; ms: number }[] = [];
  for (const r of slots) {
    const slot = strOf(r.key) || strOf(r.slot);
    if (!slot.startsWith(LIVE_SLOT_PREFIX) || dismissed.has(slot)) continue;
    const agent = strOf(r.agent);
    if (agent && !agent.includes(DIAGNOSTICIAN_AGENT)) continue;
    const ms = Number(slot.slice(LIVE_SLOT_PREFIX.length));
    out.push({ slot, ms: Number.isFinite(ms) ? ms : 0 });
  }
  return out.sort((a, b) => b.ms - a.ms);
}

// --- Commands the agent asks to run -----------------------------------------

export type CommandKind = "dry-run" | "apply" | "other";

export interface CommandInfo {
  kind: CommandKind;
  ids: string[];
  /** Approve is offered only for the two expected treat commands on the configured paths. */
  approvable: boolean;
  reason: string;
}

// Tool identities that carry a shell command. "run_command" is what the KAS
// harness reports for the diagnostician's shell actions (device, Crew 0.13.0,
// Issue #94); the others come from the SDK docs. The tool name alone never
// makes an action approvable: the command below must still be one of the two
// treat commands on the configured paths.
const SHELL_TOOLS = new Set([
  "shell",
  "execute_bash",
  "bash",
  "run_shell",
  "run_command",
]);
const UNSAFE_CHARS = /[;|&$`<>(){}*?!~'"\\\n\r]/;
const IDS = /^t\d+(,t\d+)*$/;

function other(reason: string): CommandInfo {
  return { kind: "other", ids: [], approvable: false, reason };
}

/**
 * Recognize `[cd APP &&] npm [--prefix APP] run treat -- TARGET --copy-to COPY [--approve IDS]`.
 * Anything else (another tool, shell metacharacters, other paths) is "other" and
 * can only be rejected here.
 */
export function classifyCommand(
  tool: string,
  command: string,
  c: LiveConfig,
): CommandInfo {
  if (!SHELL_TOOLS.has(tool.trim().toLowerCase()))
    return other(`Tool "${tool}" is not the treatment command`);
  let cmd = command.trim();
  let cdDir: string | undefined;
  const cd = /^cd\s+(\S+)\s+&&\s+(.*)$/s.exec(cmd);
  if (cd) {
    cdDir = cd[1];
    cmd = cd[2]!;
  }
  if (UNSAFE_CHARS.test(cmd) || (cdDir && UNSAFE_CHARS.test(cdDir)))
    return other("Command contains shell metacharacters");
  const t = cmd.split(/\s+/);
  let i = 0;
  if (t[i++] !== "npm") return other("Not the treatment command");
  let prefix: string | undefined;
  if (t[i] === "--prefix") {
    prefix = t[i + 1];
    i += 2;
  }
  if (t[i] !== "run" || t[i + 1] !== "treat" || t[i + 2] !== "--")
    return other("Not the treatment command");
  i += 3;
  const target = t[i++];
  if (t[i++] !== "--copy-to") return other("Missing --copy-to");
  const copy = t[i++];
  let ids: string[] = [];
  if (t[i] === "--approve") {
    const v = t[i + 1] ?? "";
    if (!IDS.test(v)) return other("Treatment ids must look like t1,t2");
    ids = v.split(",");
    i += 2;
  }
  if (i !== t.length) return other("Unexpected extra arguments");
  const kind: CommandKind = ids.length > 0 ? "apply" : "dry-run";
  const mismatch = (label: string, got: string | undefined, want: string) =>
    got === undefined || norm(got) !== norm(want)
      ? `${label} is not the configured one`
      : "";
  // The script must come from the configured checkout: `npm run treat` in an
  // unknown cwd could run another package.json's "treat". Every given
  // directory must match, and at least one must be given.
  const pinned =
    (prefix !== undefined || cdDir !== undefined) &&
    (prefix === undefined || norm(prefix) === norm(c.appDir)) &&
    (cdDir === undefined || norm(cdDir) === norm(c.appDir));
  const reason =
    mismatch("Patient repo", target, c.target) ||
    mismatch("Copy directory", copy, c.copyDir) ||
    (pinned ? "" : "Working directory not pinned to the Wall Doctor checkout");
  return { kind, ids, approvable: reason === "", reason };
}

// --- Results ----------------------------------------------------------------

export interface TreatmentResult {
  target: string;
  copyDir: string;
  applied: string[];
  notApplied: string[];
  before: { build: number; test: number };
  after: { build: number; test: number };
  revivalVerified: boolean;
  generatedAt: string;
}

export interface FoundResult {
  index: number;
  /** true: read from the command's own tool output; false: relayed in the agent's reply. */
  fromTool: boolean;
  result: TreatmentResult;
}

const isExit = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v);

export function parseResultLine(line: string): TreatmentResult | null {
  const at = line.indexOf(`${RESULT_MARKER} {`);
  if (at < 0) return null;
  let j: Record<string, unknown>;
  try {
    j = JSON.parse(line.slice(at + RESULT_MARKER.length + 1).trim());
  } catch {
    return null;
  }
  const b = j.before as Record<string, unknown> | undefined;
  const a = j.after as Record<string, unknown> | undefined;
  const strs = (v: unknown) =>
    Array.isArray(v) && v.every((x) => typeof x === "string");
  if (
    j.schema !== RESULT_SCHEMA ||
    typeof j.target !== "string" ||
    typeof j.copyDir !== "string" ||
    !strs(j.applied) ||
    !strs(j.notApplied) ||
    !b ||
    !a ||
    !isExit(b.build) ||
    !isExit(b.test) ||
    !isExit(a.build) ||
    !isExit(a.test)
  )
    return null;
  return {
    target: j.target,
    copyDir: j.copyDir,
    applied: j.applied as string[],
    notApplied: j.notApplied as string[],
    before: { build: b.build, test: b.test },
    after: { build: a.build, test: a.test },
    revivalVerified: a.build === 0 && a.test === 0,
    generatedAt: typeof j.generatedAt === "string" ? j.generatedAt : "",
  };
}

export function findResults(rows: HistoryRow[]): FoundResult[] {
  const out: FoundResult[] = [];
  for (const r of rows)
    for (const text of rowTexts(r))
      for (const line of text.split(/\r?\n/)) {
        const result = parseResultLine(line);
        if (result)
          out.push({ index: r.index, fromTool: isToolOutputRow(r), result });
      }
  return out;
}

// --- Diagnosis line ---------------------------------------------------------

/** The adoption diagnosis a session printed (schema wall-doctor/diagnosis-result@1). */
export interface LiveDiagnosis {
  target: string;
  targetName: string;
  verdictKey: AdoptionVerdictKey;
  provisional: true;
  evaluation: "static";
  baseline: { version: string; harness: string };
  counts: {
    total: number;
    auto: number;
    human: number;
    unconfirmedTarget: number;
    unconfirmedTool: number;
  };
  barriersByKind: Record<string, number>;
  barriers: AdoptionBarrier[];
  unconfirmedTarget: { message: string; assets: string[] }[];
  verdictReasons: string[];
  aidlc: { present: boolean; versions: string[] };
  generatedAt: string;
}

export interface FoundDiagnosis {
  index: number;
  /** true: read from the command's own tool output; false: relayed in the agent's reply. */
  fromTool: boolean;
  diagnosis: LiveDiagnosis;
}

const VERDICT_KEYS = new Set<string>([
  "adoptable",
  "conditional",
  "not-feasible",
  "undeterminable",
]);
const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0;
const isStrs = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string");
const obj = (v: unknown): Record<string, unknown> | undefined =>
  v !== null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : undefined;

function barrierOf(v: unknown): AdoptionBarrier | null {
  const b = obj(v);
  if (
    !b ||
    typeof b.key !== "string" ||
    typeof b.id !== "string" ||
    typeof b.title !== "string" ||
    (b.asset !== undefined && typeof b.asset !== "string") ||
    (b.remediation !== "auto" && b.remediation !== "human")
  )
    return null;
  return {
    key: b.key,
    id: b.id,
    title: b.title,
    ...(typeof b.asset === "string" ? { asset: b.asset } : {}),
    remediation: b.remediation,
  };
}

/** Does the line carry the diagnosis marker at all (valid or not)? */
export function hasDiagnosisMarker(line: string): boolean {
  return line.includes(`${DIAGNOSIS_MARKER} {`);
}

/**
 * The diagnosis on one line, or null when the line has none or it does not
 * match the schema exactly (another schema version, a missing or mistyped
 * field, labels other than provisional/static).
 */
export function parseDiagnosisLine(line: string): LiveDiagnosis | null {
  // Anchored: the CLI prints the marker at the start of its own line.
  const t = line.trim();
  if (!t.startsWith(`${DIAGNOSIS_MARKER} {`)) return null;
  let j: Record<string, unknown>;
  try {
    j = JSON.parse(t.slice(DIAGNOSIS_MARKER.length + 1));
  } catch {
    return null;
  }
  const base = obj(j.baseline);
  const c = obj(j.counts);
  const byKind = obj(j.barriersByKind);
  const aidlc = obj(j.aidlc);
  if (
    j.schema !== DIAGNOSIS_SCHEMA ||
    typeof j.target !== "string" ||
    typeof j.targetName !== "string" ||
    typeof j.verdictKey !== "string" ||
    !VERDICT_KEYS.has(j.verdictKey) ||
    j.provisional !== true ||
    j.evaluation !== "static" ||
    !base ||
    typeof base.version !== "string" ||
    typeof base.harness !== "string" ||
    !c ||
    !["total", "auto", "human", "unconfirmedTarget", "unconfirmedTool"].every(
      (k) => isCount(c[k]),
    ) ||
    !byKind ||
    !Object.values(byKind).every(isCount) ||
    !Array.isArray(j.barriers) ||
    !Array.isArray(j.unconfirmedTarget) ||
    !isStrs(j.verdictReasons) ||
    !aidlc ||
    typeof aidlc.present !== "boolean" ||
    !isStrs(aidlc.versions) ||
    typeof j.generatedAt !== "string"
  )
    return null;
  const barriers = j.barriers.map(barrierOf);
  if (barriers.some((b) => b === null)) return null;
  const unconfirmed: { message: string; assets: string[] }[] = [];
  for (const u of j.unconfirmedTarget) {
    const o = obj(u);
    if (!o || typeof o.message !== "string" || !isStrs(o.assets)) return null;
    unconfirmed.push({ message: o.message, assets: o.assets });
  }
  return {
    target: j.target,
    targetName: j.targetName,
    verdictKey: j.verdictKey as AdoptionVerdictKey,
    provisional: true,
    evaluation: "static",
    baseline: { version: base.version, harness: base.harness },
    counts: {
      total: c.total as number,
      auto: c.auto as number,
      human: c.human as number,
      unconfirmedTarget: c.unconfirmedTarget as number,
      unconfirmedTool: c.unconfirmedTool as number,
    },
    barriersByKind: byKind as Record<string, number>,
    barriers: barriers as AdoptionBarrier[],
    unconfirmedTarget: unconfirmed,
    verdictReasons: j.verdictReasons,
    aidlc: { present: aidlc.present, versions: aidlc.versions },
    generatedAt: j.generatedAt,
  };
}

/**
 * The diagnosis lines of a session for the configured patient: the newest one
 * from the command's own output (`live`), the newest one only the agent's
 * reply carries (`relayed`), and how many marker lines were ignored because
 * they did not parse or named another patient (`ignored`).
 */
export function findDiagnosis(
  rows: HistoryRow[],
  c: LiveConfig,
): { live?: FoundDiagnosis; relayed?: FoundDiagnosis; ignored: number } {
  let live: FoundDiagnosis | undefined;
  let relayed: FoundDiagnosis | undefined;
  let ignored = 0;
  for (const r of rows)
    for (const text of rowTexts(r))
      for (const line of text.split(/\r?\n/)) {
        if (!hasDiagnosisMarker(line)) continue;
        const d = parseDiagnosisLine(line);
        if (!d || norm(d.target) !== norm(c.target)) {
          ignored++;
          continue;
        }
        const f = {
          index: r.index,
          fromTool: isToolOutputRow(r),
          diagnosis: d,
        };
        if (f.fromTool) live = f;
        else relayed = f;
      }
  return { live, relayed, ignored };
}

/** Proposal ids and kinds from the newest dry-run output in the history. */
export function proposalsFromRows(
  rows: HistoryRow[],
): { id: string; kind: string }[] {
  for (let k = rows.length - 1; k >= 0; k--) {
    const found: { id: string; kind: string }[] = [];
    for (const text of rowTexts(rows[k]!))
      for (const m of text.matchAll(/^\s*(t\d+) \[([a-z-]+)\]/gm))
        if (!found.some((f) => f.id === m[1]))
          found.push({ id: m[1]!, kind: m[2]! });
    if (found.length > 0) return found;
  }
  return [];
}

// --- Controller -------------------------------------------------------------

export interface PendingView {
  key: string;
  approval: PendingApproval;
  command: CommandInfo;
}

export interface LiveDecision {
  key: string;
  approvalId: string;
  mid: string;
  command: string;
  kind: CommandKind;
  ids: string[];
  decision: Decision;
  at: string;
}

export interface LiveResult {
  result: TreatmentResult;
  fromTool: boolean;
  decisionKey: string;
}

export interface LiveState {
  connection: "checking" | "connected" | "unavailable";
  connectionError?: string;
  phase: "idle" | "starting" | "active";
  slot?: string;
  config?: LiveConfig;
  pending: PendingView[];
  proposals: { id: string; kind: string }[];
  decisions: LiveDecision[];
  /** The measured result of an approved apply command, read from the command's own output. */
  live?: LiveResult;
  /** A result bound to an approval but only relayed in the agent's reply (not a measured value). */
  relayed?: LiveResult;
  /** Results in the history that no approved apply decision explains (not shown as live). */
  unboundResults: number;
  /** The newest diagnosis for the configured patient, read from the command's own output. */
  diagnosis?: FoundDiagnosis;
  /** A diagnosis only the agent's reply carries (unverified; its values are not shown). */
  relayedDiagnosis?: FoundDiagnosis;
  /** Diagnosis marker lines ignored (schema drift, or another patient). */
  ignoredDiagnoses: number;
  /** When this page started the session (ISO). */
  startedAt?: string;
  /** True when the session was picked up again on mount (not started by this page instance). */
  reattached: boolean;
  /** Where it was picked up from: the saved record, or the Gateway's slot list and history. */
  reattachSource?: "saved" | "gateway";
  /** What the last history read held (for device checks). */
  stats?: HistoryStats;
  deciding?: string;
  error?: string;
}

/** Five states of the panel, from the newest facts first. */
export type PanelStatus =
  "no-session" | "running" | "diagnosed" | "awaiting-approval" | "treated";

export function panelStatus(s: LiveState): PanelStatus {
  if (s.phase === "idle" || !s.slot) return "no-session";
  if (s.pending.length > 0) return "awaiting-approval";
  if (s.live) return "treated";
  if (s.diagnosis) return "diagnosed";
  return "running";
}

export const PANEL_STATUS_VIEW: Record<
  PanelStatus,
  { label: string; tone: "gray" | "slate" | "yellow" | "green" }
> = {
  "no-session": { label: "No session", tone: "gray" },
  running: { label: "Running", tone: "slate" },
  diagnosed: { label: "Diagnosed", tone: "slate" },
  "awaiting-approval": { label: "Awaiting your approval", tone: "yellow" },
  treated: { label: "Treated (measured)", tone: "green" },
};

// --- Saved session record ----------------------------------------------------

/**
 * What is kept so the panel can pick its session up again after the page
 * remounts: the slot, the three paths and the decisions sent here. The
 * diagnosis and results are not stored; they are re-read from the slot history.
 */
export interface SavedSession {
  v: 1;
  slot: string;
  config: LiveConfig;
  startedAt: string;
  decisions: LiveDecision[];
}

export interface SessionStore {
  load(): SavedSession | null;
  save(s: SavedSession): void;
  clear(): void;
  /** Slots discarded here: never picked up again from the Gateway's slot list. */
  dismissed(): string[];
  dismiss(slot: string): void;
}

export const SESSION_STORE_KEY = "kiro-crew-aidlc-wall-doctor.live-session.v1";
export const DISMISSED_STORE_KEY =
  "kiro-crew-aidlc-wall-doctor.live-dismissed.v1";
export const DRAFT_STORE_KEY = "kiro-crew-aidlc-wall-doctor.live-form.v1";
/** How many discarded slot keys are kept (oldest dropped first). */
const DISMISSED_MAX = 50;

function parseDismissed(raw: unknown): string[] {
  if (typeof raw !== "string") return [];
  try {
    const j: unknown = JSON.parse(raw);
    return isStrs(j) ? j.filter((s) => s.startsWith(LIVE_SLOT_PREFIX)) : [];
  } catch {
    return [];
  }
}

const withDismissed = (list: string[], slot: string) =>
  [...list.filter((s) => s !== slot), slot].slice(-DISMISSED_MAX);

/** Validate a stored record; anything else is ignored (and never acted on). */
export function parseSavedSession(raw: unknown): SavedSession | null {
  let j: unknown = raw;
  if (typeof raw === "string") {
    try {
      j = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  const o = obj(j);
  const c = obj(o?.config);
  if (
    !o ||
    o.v !== 1 ||
    typeof o.slot !== "string" ||
    !o.slot ||
    typeof o.startedAt !== "string" ||
    !c ||
    typeof c.appDir !== "string" ||
    typeof c.target !== "string" ||
    typeof c.copyDir !== "string" ||
    !Array.isArray(o.decisions)
  )
    return null;
  const config = { appDir: c.appDir, target: c.target, copyDir: c.copyDir };
  // The paths are re-checked: a tampered record must not widen what is approvable.
  if (validateConfig(config).length > 0) return null;
  const decisions: LiveDecision[] = [];
  for (const d of o.decisions) {
    const x = obj(d);
    if (
      !x ||
      typeof x.key !== "string" ||
      typeof x.approvalId !== "string" ||
      typeof x.mid !== "string" ||
      typeof x.command !== "string" ||
      (x.kind !== "dry-run" && x.kind !== "apply" && x.kind !== "other") ||
      !isStrs(x.ids) ||
      (x.decision !== "approved" && x.decision !== "rejected") ||
      typeof x.at !== "string"
    )
      return null;
    decisions.push({
      key: x.key,
      approvalId: x.approvalId,
      mid: x.mid,
      command: x.command,
      kind: x.kind,
      ids: x.ids,
      decision: x.decision,
      at: x.at,
    });
  }
  return { v: 1, slot: o.slot, config, startedAt: o.startedAt, decisions };
}

/** A store over a Web Storage object; every failure degrades to "nothing kept". */
export function storageSessionStore(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
  key = SESSION_STORE_KEY,
  dismissedKey = DISMISSED_STORE_KEY,
): SessionStore {
  return {
    load() {
      try {
        return storage ? parseSavedSession(storage.getItem(key)) : null;
      } catch {
        return null;
      }
    },
    save(v) {
      try {
        storage?.setItem(key, JSON.stringify(v));
      } catch {
        // storage full or blocked: the session lives for this page only
      }
    },
    clear() {
      try {
        storage?.removeItem(key);
      } catch {
        // nothing kept
      }
    },
    dismissed() {
      try {
        return storage ? parseDismissed(storage.getItem(dismissedKey)) : [];
      } catch {
        return [];
      }
    },
    dismiss(slot) {
      try {
        if (!storage) return;
        const list = parseDismissed(storage.getItem(dismissedKey));
        storage.setItem(
          dismissedKey,
          JSON.stringify(withDismissed(list, slot)),
        );
      } catch {
        // storage blocked: a later mount may find the session again
      }
    },
  };
}

export const memorySessionStore = (): SessionStore => {
  let v: SavedSession | null = null;
  let gone: string[] = [];
  return {
    load: () => v,
    save: (x) => {
      v = structuredClone(x);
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

// --- Form draft ---------------------------------------------------------------

/** The three path fields as typed, kept so a remount does not empty the form. */
export interface DraftStore {
  load(): LiveConfig | null;
  save(c: LiveConfig): void;
}

/** A draft over Web Storage; every failure degrades to "nothing kept". */
export function storageDraftStore(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
  key = DRAFT_STORE_KEY,
): DraftStore {
  return {
    load() {
      try {
        const raw = storage?.getItem(key);
        if (typeof raw !== "string") return null;
        const o = obj(JSON.parse(raw));
        const ok = (v: unknown): v is string =>
          typeof v === "string" && v.length <= 4096;
        if (!o || !ok(o.appDir) || !ok(o.target) || !ok(o.copyDir)) return null;
        return { appDir: o.appDir, target: o.target, copyDir: o.copyDir };
      } catch {
        return null;
      }
    },
    save(c) {
      try {
        storage?.setItem(
          key,
          JSON.stringify({
            appDir: c.appDir,
            target: c.target,
            copyDir: c.copyDir,
          }),
        );
      } catch {
        // storage full or blocked: the form lives for this mount only
      }
    },
  };
}

export const approvalKey = (a: { id: string; mid: string }) =>
  `${a.id}#${a.mid}`;

/**
 * Does a result fit what was approved? Nothing may be applied that was not
 * approved, and every approved id must appear in the run (applied, or listed as
 * not applied), so an approved id the run left unapplied still binds.
 */
function idsFit(approved: string[], r: TreatmentResult): boolean {
  const ok = new Set(approved);
  const seen = new Set([...r.applied, ...r.notApplied]);
  return (
    r.applied.every((id) => ok.has(id)) && approved.every((id) => seen.has(id))
  );
}

/**
 * The approved apply decision a result belongs to: among matching decisions
 * whose permission row comes before the result row, the newest one. A matching
 * decision whose row is no longer in the (size-limited) history read is the
 * fallback; one whose row comes after the result never binds.
 */
function decisionFor(
  f: FoundResult,
  rows: HistoryRow[],
  decisions: LiveDecision[],
  c: LiveConfig,
): LiveDecision | undefined {
  if (
    norm(f.result.copyDir) !== norm(c.copyDir) ||
    norm(f.result.target) !== norm(c.target)
  )
    return undefined;
  let best: { d: LiveDecision; at: number } | undefined;
  let outOfView: LiveDecision | undefined;
  for (const d of decisions) {
    if (d.decision !== "approved" || d.kind !== "apply") continue;
    if (!idsFit(d.ids, f.result)) continue;
    const row = rows.find(
      (r) => r.role === "permission" && r.meta.mid === d.mid,
    );
    if (!row) outOfView = d;
    else if (row.index < f.index && (!best || row.index > best.at))
      best = { d, at: row.index };
  }
  return best?.d ?? outOfView;
}

/**
 * Bind result lines to approvals made here. Only a bound result read from the
 * command's own tool output is `live` (measured). A bound result that only
 * appears in the agent's reply is `relayed` (unverified). Unbound results are
 * counted and never shown as values.
 */
export function bindResults(
  rows: HistoryRow[],
  decisions: LiveDecision[],
  c: LiveConfig,
): { live?: LiveResult; relayed?: LiveResult; unbound: number } {
  let live: LiveResult | undefined;
  let relayed: LiveResult | undefined;
  let unbound = 0;
  for (const f of findResults(rows)) {
    const d = decisionFor(f, rows, decisions, c);
    if (!d) {
      unbound++;
      continue;
    }
    const r = { result: f.result, fromTool: f.fromTool, decisionKey: d.key };
    if (f.fromTool) live = r;
    else relayed = r;
  }
  return { live, relayed, unbound };
}

export interface LiveTreatment {
  getState(): LiveState;
  subscribe(fn: () => void): () => void;
  /** Probe the Gateway; when connected, pick up a saved session (no new one is created). */
  connect(): Promise<void>;
  start(c: LiveConfig): Promise<void>;
  refresh(): Promise<void>;
  approve(key: string): Promise<void>;
  reject(key: string): Promise<void>;
  /**
   * Forget the live entry: clear this page's state and the saved record. Sends
   * nothing to the Gateway and touches no file: the patient repo, the copy
   * directory and the static datasets stay as they are.
   */
  discard(): void;
}

function message(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

const SESSION_RESET = {
  phase: "idle",
  slot: undefined,
  config: undefined,
  pending: [],
  proposals: [],
  decisions: [],
  live: undefined,
  relayed: undefined,
  unboundResults: 0,
  diagnosis: undefined,
  relayedDiagnosis: undefined,
  ignoredDiagnoses: 0,
  startedAt: undefined,
  reattached: false,
  reattachSource: undefined,
  stats: undefined,
  deciding: undefined,
  error: undefined,
} as const satisfies Partial<LiveState>;

export function createLiveTreatment(
  gateway: Gateway | null,
  now: () => Date = () => new Date(),
  store: SessionStore = memorySessionStore(),
): LiveTreatment {
  let state: LiveState = {
    connection: gateway ? "checking" : "unavailable",
    connectionError: gateway ? undefined : "App SDK client not available",
    ...SESSION_RESET,
    pending: [],
    proposals: [],
    decisions: [],
  };
  const subs = new Set<() => void>();
  const set = (patch: Partial<LiveState>) => {
    state = { ...state, ...patch };
    for (const fn of subs) fn();
  };
  const phaseNow = (): LiveState["phase"] => state.phase;
  /** Bumped by every start and every discard, so a late `onCreated` can tell it was abandoned. */
  let startGen = 0;
  /** Keys of decisions read back from the saved record (not sent from this page instance). */
  let restored = new Set<string>();
  const persist = () => {
    if (!state.slot || !state.config || !state.startedAt) return;
    store.save({
      v: 1,
      slot: state.slot,
      config: state.config,
      startedAt: state.startedAt,
      decisions: state.decisions,
    });
  };

  const refresh = async () => {
    if (!gateway || !state.slot || !state.config) return;
    const slot = state.slot;
    const config = state.config;
    try {
      const rows = await gateway.readHistory(slot);
      // The slot list names an approval the history may not carry (a
      // coordinator approval writes no row). Its failure is not fatal.
      const slotRow = await gateway.readSlotRow(slot).catch(() => null);
      // discarded or replaced while reading
      if (state.slot !== slot) return;
      const merged = mergePending(
        pendingApprovals(rows, slot),
        slotPendingApproval(slotRow, slot),
      );
      // A saved decision whose request (same id + mid) is still pending in a
      // fresh read (history or slot list) never reached the Gateway, or the
      // request was re-issued: it is stale. Drop it so the card shows again.
      const stale = state.decisions.filter(
        (d) =>
          restored.has(d.key) && merged.some((a) => approvalKey(a) === d.key),
      );
      if (stale.length > 0) {
        for (const d of stale) restored.delete(d.key);
        set({ decisions: state.decisions.filter((d) => !stale.includes(d)) });
        persist();
      }
      const pending = merged
        // a request decided here stays hidden until the Gateway marks it resolved
        .filter((a) => !state.decisions.some((d) => d.key === approvalKey(a)))
        .map((approval) => ({
          key: approvalKey(approval),
          approval,
          command: classifyCommand(approval.tool, approval.input, config),
        }));
      const { live, relayed, unbound } = bindResults(
        rows,
        state.decisions,
        config,
      );
      const dx = findDiagnosis(rows, config);
      set({
        pending,
        proposals: proposalsFromRows(rows),
        live,
        relayed,
        unboundResults: unbound,
        diagnosis: dx.live,
        relayedDiagnosis: dx.live ? undefined : dx.relayed,
        ignoredDiagnoses: dx.ignored,
        stats: historyStats(rows),
        error: undefined,
      });
    } catch (e) {
      set({ error: `Could not read the session: ${message(e)}` });
    }
  };

  const decide = async (key: string, decision: Decision) => {
    const p = state.pending.find((x) => x.key === key);
    if (!gateway || !p) {
      set({ error: "That approval is no longer pending." });
      return;
    }
    if (!p.approval.decidable) {
      set({
        error:
          "This approval can only be decided in the Crew chat (no delivery id for the slot approve route).",
      });
      return;
    }
    if (decision === "approved" && !p.command.approvable) {
      set({
        error: `Not approvable from the dashboard: ${p.command.reason}`,
      });
      return;
    }
    set({ deciding: key, error: undefined });
    try {
      if (decision === "approved") await gateway.approveAction(p.approval);
      else await gateway.rejectAction(p.approval);
      set({
        deciding: undefined,
        decisions: [
          ...state.decisions,
          {
            key,
            approvalId: p.approval.id,
            mid: p.approval.mid,
            command: p.approval.input,
            kind: p.command.kind,
            ids: p.command.ids,
            decision,
            at: now().toISOString(),
          },
        ],
        pending: state.pending.filter((x) => x.key !== key),
      });
      persist();
    } catch (e) {
      set({ deciding: undefined, error: `Decision not sent: ${message(e)}` });
      return;
    }
    await refresh();
  };

  /**
   * On mount, bind to the session this panel started earlier: the saved
   * record when the slot list still has it (or names no other candidate),
   * else the newest `wall-doctor-live-*` slot whose history holds a prompt
   * this panel sent, with the paths read back from that prompt. Never creates
   * a session.
   */
  const reattach = async (slots: Record<string, unknown>[]) => {
    if (!gateway) return;
    const saved = store.load();
    const dismissed = new Set(store.dismissed());
    const listed = new Set(slots.map((r) => strOf(r.key) || strOf(r.slot)));
    const candidates = liveSessionCandidates(slots, dismissed);
    const bindSaved = (s: SavedSession) => {
      restored = new Set(s.decisions.map((d) => d.key));
      set({
        phase: "active",
        slot: s.slot,
        config: s.config,
        startedAt: s.startedAt,
        decisions: s.decisions,
        reattached: true,
        reattachSource: "saved",
      });
    };
    // A saved slot the Gateway no longer lists is dead: binding it would only
    // make every poll fail, so it is never bound (the list was read: connect()
    // reached here only after a successful listSlots()).
    if (saved && listed.has(saved.slot)) {
      bindSaved(saved);
      return;
    }
    for (const c of candidates.slice(0, 3)) {
      const rows = await gateway.readHistory(c.slot).catch(() => null);
      const config = rows ? configFromRows(rows) : null;
      if (!config) continue;
      // something else bound the panel meanwhile
      if (state.phase !== "idle") return;
      restored = new Set();
      set({
        phase: "active",
        slot: c.slot,
        config,
        startedAt: new Date(c.ms > 0 ? c.ms : now().getTime()).toISOString(),
        decisions: [],
        reattached: true,
        reattachSource: "gateway",
      });
      persist();
      return;
    }
    // Nothing to pick up: the panel stays unbound.
  };

  return {
    getState: () => state,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    async connect() {
      if (!gateway) return;
      let slots: Record<string, unknown>[];
      try {
        // The slot list doubles as the reachability check.
        slots = await gateway.listSlots();
      } catch (e) {
        set({ connection: "unavailable", connectionError: message(e) });
        return;
      }
      // "connected" (which enables Start) only after the pick-up below, so a
      // remount can never start a second session beside the one it finds.
      if (state.phase === "idle") await reattach(slots);
      set({ connection: "connected", connectionError: undefined });
      if (state.phase === "active") await refresh();
    },
    async start(c) {
      if (!gateway || state.connection !== "connected") return;
      // One session per live entry: Discard it first.
      if (state.phase !== "idle") return;
      const errors = validateConfig(c);
      if (errors.length > 0) {
        set({ error: errors.join("; ") });
        return;
      }
      restored = new Set();
      set({ ...SESSION_RESET, phase: "starting", config: c });
      const gen = ++startGen;
      /** This start is still the panel's current one (no Discard, no newer start). */
      const current = () => gen === startGen && phaseNow() === "starting";
      const at = now();
      try {
        await gateway.startSession(
          `${LIVE_SLOT_PREFIX}${at.getTime()}`,
          DIAGNOSTICIAN_AGENT,
          buildPrompt(c),
          (slot) => {
            if (!current()) {
              // Discarded while the slot was being created: send nothing,
              // keep no record, and never pick this slot up again.
              store.dismiss(slot);
              return false;
            }
            // Bound before the prompt is sent, so the panel follows the
            // session (status, approvals, saved record) from its first row.
            set({ phase: "active", slot, startedAt: at.toISOString() });
            persist();
            return true;
          },
        );
      } catch (e) {
        const slot = e instanceof SendError ? e.slot : undefined;
        // A send that failed after the panel left this session: it is not
        // followed, so it must not be picked up later either.
        if (slot !== undefined && state.slot !== slot && gen !== startGen)
          store.dismiss(slot);
        if (slot === undefined || state.slot !== slot) {
          // (read through a call: `set` changed the phase since the guard above)
          if (phaseNow() === "starting")
            set({ phase: "idle", error: `Session not started: ${message(e)}` });
          return;
        }
        if (e instanceof SendError && e.status !== undefined) {
          // The Gateway refused the prompt: the session holds nothing to follow.
          store.clear();
          store.dismiss(slot);
          set({
            ...SESSION_RESET,
            pending: [],
            proposals: [],
            decisions: [],
            error: `Session not started: ${message(e)}`,
          });
          return;
        }
        // No readable answer: the prompt may have been delivered. Stay bound;
        // the history read below tells.
        set({
          error: `The prompt's receipt could not be read (${message(e)}); following the session.`,
        });
      }
      await refresh();
    },
    refresh,
    approve: (key) => decide(key, "approved"),
    reject: (key) => decide(key, "rejected"),
    discard() {
      restored = new Set();
      // A start still creating its slot is abandoned (see `current` in start).
      startGen++;
      if (state.slot) store.dismiss(state.slot);
      store.clear();
      set({ ...SESSION_RESET, pending: [], proposals: [], decisions: [] });
    },
  };
}
