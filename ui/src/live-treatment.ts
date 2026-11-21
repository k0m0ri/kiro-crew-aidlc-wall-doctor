// Live treatment through the Kiro Crew Gateway: start a diagnostician session,
// show the tool actions it waits on, send the human's Approve / Reject, and pick
// up the measured result of an approved run. No React here (tested in node);
// every Gateway call goes through ./gateway.ts.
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

/** The only dataset the live run is wired for (our own demo fixture). */
export const LIVE_DATASET_ID = "dead-memo-cli";

/** Must match core/treat-cli.ts RESULT_MARKER / RESULT_SCHEMA. */
export const RESULT_MARKER = "WALL_DOCTOR_RESULT";
export const RESULT_SCHEMA = "wall-doctor/treatment-result@1";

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
  if (inside(c.target, c.appDir) || inside(c.appDir, c.target))
    errors.push("Patient repo and Wall Doctor checkout must be separate");
  if (inside(c.appDir, c.copyDir))
    errors.push("Copy directory must be outside the Wall Doctor checkout");
  return errors;
}

export function treatCommand(c: LiveConfig, ids?: string[]): string {
  const base = `npm --prefix ${norm(c.appDir)} run treat -- ${norm(c.target)} --copy-to ${norm(c.copyDir)}`;
  return ids && ids.length > 0 ? `${base} --approve ${ids.join(",")}` : base;
}

/** The instructions sent as the session's first message. */
export function buildPrompt(c: LiveConfig): string {
  return [
    "Wall Doctor live treatment, started from the dashboard. Follow these steps exactly.",
    "",
    `- Patient repository (read-only, never modify it): ${norm(c.target)}`,
    `- Treatment copy directory (the only place a treatment is applied): ${norm(c.copyDir)}`,
    "",
    "1. Run exactly this command. It is a dry run: it diagnoses the patient read-only and lists the treatment proposals (t1, t2, ...). Nothing is copied or applied.",
    `   ${treatCommand(c)}`,
    "2. Summarize the proposals in a few lines.",
    "3. Run exactly this command, with the ids of all proposals from step 1 (comma-separated, for example t1,t2). It applies them to the copy only, then measures build and test there. It waits for the human's approval in the dashboard.",
    `   ${treatCommand(c, ["<ids>"])}`,
    '   If it is rejected, do not retry and do not run any other command. Reply "Treatment rejected; nothing was applied." and stop.',
    `4. When it has run, copy the line that starts with ${RESULT_MARKER} from its output into your reply, verbatim.`,
    "",
    "Rules: run no shell command other than these two. Never modify the patient repository. Never push, open pull requests or issues, or send anything to an external service.",
  ].join("\n");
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

const SHELL_TOOLS = new Set(["shell", "execute_bash", "bash", "run_shell"]);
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
  deciding?: string;
  error?: string;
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
  connect(): Promise<void>;
  start(c: LiveConfig): Promise<void>;
  refresh(): Promise<void>;
  approve(key: string): Promise<void>;
  reject(key: string): Promise<void>;
}

function message(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export function createLiveTreatment(
  gateway: Gateway | null,
  now: () => Date = () => new Date(),
): LiveTreatment {
  let state: LiveState = {
    connection: gateway ? "checking" : "unavailable",
    connectionError: gateway ? undefined : "App SDK client not available",
    phase: "idle",
    pending: [],
    proposals: [],
    decisions: [],
    unboundResults: 0,
  };
  const subs = new Set<() => void>();
  const set = (patch: Partial<LiveState>) => {
    state = { ...state, ...patch };
    for (const fn of subs) fn();
  };

  const refresh = async () => {
    if (!gateway || !state.slot || !state.config) return;
    try {
      const rows = await gateway.readHistory(state.slot);
      const config = state.config;
      const pending = pendingApprovals(rows, state.slot)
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
      set({
        pending,
        proposals: proposalsFromRows(rows),
        live,
        relayed,
        unboundResults: unbound,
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
    } catch (e) {
      set({ deciding: undefined, error: `Decision not sent: ${message(e)}` });
      return;
    }
    await refresh();
  };

  return {
    getState: () => state,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    async connect() {
      if (!gateway) return;
      try {
        await gateway.probe();
        set({ connection: "connected", connectionError: undefined });
      } catch (e) {
        set({ connection: "unavailable", connectionError: message(e) });
      }
    },
    async start(c) {
      if (!gateway || state.connection !== "connected") return;
      const errors = validateConfig(c);
      if (errors.length > 0) {
        set({ error: errors.join("; ") });
        return;
      }
      set({
        phase: "starting",
        config: c,
        slot: undefined,
        pending: [],
        proposals: [],
        decisions: [],
        live: undefined,
        relayed: undefined,
        unboundResults: 0,
        error: undefined,
      });
      try {
        const slot = await gateway.startSession(
          `wall-doctor-live-${now().getTime()}`,
          DIAGNOSTICIAN_AGENT,
          buildPrompt(c),
        );
        set({ phase: "active", slot });
      } catch (e) {
        set({ phase: "idle", error: `Session not started: ${message(e)}` });
        return;
      }
      await refresh();
    },
    refresh,
    approve: (key) => decide(key, "approved"),
    reject: (key) => decide(key, "rejected"),
  };
}
