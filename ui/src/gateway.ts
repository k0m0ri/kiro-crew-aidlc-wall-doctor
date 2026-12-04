// Every Kiro Crew Gateway call the dashboard makes lives in this file, so the
// REST paths and response shapes can be adjusted on a real runtime in one place.
//
// Sources (KiroCrew v0.13.0, tag commit b8a44bd): docs/app-kit/api-reference.md
// ("Required permissions and limitations", "Host Sessions", "Approvals") and,
// where the docs name a shape without spelling it out, the Gateway and SDK code
// the docs point to (paths below). All calls sit under "/api/chat" (app.json):
//   GET  /api/chat/slots                  listSlots(): array of slot rows
//   POST /api/chat/slots                  createSlot(name, agent): a slot row with `key`
//   POST /api/chat?ws=1                   sendMessage(slot, message): a JSON receipt
//                                         (the first message, and a later one
//                                         into the same slot: Continue, S3b)
//   GET  /api/chat/slots/{slot}?limit=N   getSlotHistory(slot): `{messages, total}`
// The bare `POST /api/chat` answers with an SSE stream that ends only when the
// turn ends (dashboard/chat_api/chat_send.py api_chat), and the scoped client's
// `post` reads the whole body before it resolves (app-sdk/scopedApi.ts
// jsonFetch). A turn that waits on an approval therefore kept that promise open
// for the whole session: the panel never learned its slot (Issues #72, #71).
// `?ws=1` selects the JSON receipt instead (chat_send.py `ws_mode`; the SDK's
// own embed send uses it, app-sdk/appSendWire.ts). The scoped path check reads
// only the pathname, so `/api/chat` in app.json still covers it.
//   POST /api/chat/slots/{slot}/approve   approveAction / rejectAction(slot, task)
// The docs say an app reads a slot's pending requests from its history (the
// global GET /api/approvals list carries background approvals only, empty for an
// app). Shapes, as the v0.13.0 code builds them:
// - History row of a tool prompt: `role: "permission"`, `content` = the tool
//   TITLE (not the tool name), `cls` = the row's JSON fields as a string, and
//   `meta` = those fields parsed plus the row's delivery id `mid`
//   (dashboard/chat_utils_display.py _prepare_messages, _carry_row_mid). The
//   fields are written by dashboard/chat_turn/permission_prompt.py: `request_id`,
//   `tool_input`, `tool_title`, `tool_kind`, `is_shell` ("1"), `tool_name` when
//   known, and `resolved` once decided. A row is pending while `resolved` is
//   falsy (the client's own `!meta.resolved`, store/chat/selectors.ts).
// - Slot row (GET /api/chat/slots): `pending_approval_info` = `{origin:
//   "native" | "coordinator", request_id, request_mid?, request_instance?, tool,
//   tool_input, tool_kind}` (dashboard/slot_projection.py; typed in
//   website/src/types/index.chat.ts). A coordinator approval writes no history
//   row, so this is the only place it shows.
// - Approve body: `{action, origin: "native", request_id, request_mid}`; an app
//   token also needs `permissions.sessionApproval` (api-reference.md).
//
// This module does no React work: it takes the client `useAppApi()` returns,
// so tests can pass a fake.

/** The subset of `useAppApi()` this module uses. */
export interface ApiClient {
  get<T = unknown>(path: string): Promise<T>;
  post<T = unknown>(path: string, body?: unknown): Promise<T>;
}

/** Agent name the session is created with (app.json `agents`). May need the installed name on a real runtime. */
export const DIAGNOSTICIAN_AGENT = "diagnostician";

/** How many of the newest history rows are read on each refresh. */
export const HISTORY_LIMIT = 200;

export const GATEWAY_PATHS = {
  slots: "/api/chat/slots",
  /** JSON receipt, not the SSE stream (see the header). */
  send: "/api/chat?ws=1",
  slot: (slot: string) => `/api/chat/slots/${encodeURIComponent(slot)}`,
  approve: (slot: string) =>
    `/api/chat/slots/${encodeURIComponent(slot)}/approve`,
} as const;

/** One transcript row, as read from the slot history. */
export interface HistoryRow {
  index: number;
  role: string;
  content: string;
  meta: Record<string, unknown>;
}

/** Where a pending approval was read from. */
export type ApprovalSource = "history" | "slot-list";

/** A tool action waiting for a human decision. */
export interface PendingApproval {
  slot: string;
  /** Request id (`request_id`, or `approval_id` in the client-store shape), the `task` of approveAction(slot, task). */
  id: string;
  /** Delivery id of the permission row (`mid` / `request_mid`); binds the decision to this one request. Empty when unknown. */
  mid: string;
  /** Tool identity used to classify the action (`tool_name`, "shell" for `is_shell`, else the row content). */
  tool: string;
  /** What the Gateway shows as the tool (the row content: a title). */
  title: string;
  /** The command or input the tool will run, as the Gateway shows it. */
  input: string;
  /** Row index in the history read; -1 for an approval read from the slot list only. */
  index: number;
  source: ApprovalSource;
  origin: "native" | "coordinator";
  /**
   * The slot approve route can decide it from here: a native request with its
   * delivery id. Anything else is shown but decided in the Crew chat.
   */
  decidable: boolean;
}

export type Decision = "approved" | "rejected";

export interface Gateway {
  /** Cheap reachability check; throws when the Gateway cannot be used. */
  probe(): Promise<void>;
  /**
   * createSlot(name, agent) then sendMessage(slot, prompt); resolves to the
   * slot key once the send is accepted. `onCreated` runs with the key as soon
   * as the slot exists, before the send, so a caller can bind to the session
   * even when the send fails or its receipt is late. A send failure rejects
   * with a SendError that carries the slot.
   */
  startSession(
    name: string,
    agent: string,
    prompt: string,
    /** Returning `false` abandons the session: the prompt is not sent. */
    onCreated?: (slot: string) => boolean | void,
  ): Promise<string>;
  /**
   * sendMessage(slot, message) into a slot this page already started, with
   * the slot's agent (the probe-task run's "Continue the task", Issue #51
   * S3b). Same JSON-receipt route as the first message.
   */
  sendMessage(slot: string, agent: string, message: string): Promise<void>;
  /** The slot rows `GET /api/chat/slots` returns (for an app: its own slots). */
  listSlots(): Promise<Record<string, unknown>[]>;
  readHistory(slot: string): Promise<HistoryRow[]>;
  /** This slot's row from the slot list (null when it is not listed). */
  readSlotRow(slot: string): Promise<Record<string, unknown> | null>;
  approveAction(a: PendingApproval): Promise<void>;
  rejectAction(a: PendingApproval): Promise<void>;
}

const str = (v: unknown): string => (typeof v === "string" ? v : "");

function record(v: unknown): Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

/** A JSON object given as an object or as its string form; {} otherwise. */
function jsonRecord(v: unknown): Record<string, unknown> {
  if (typeof v !== "string") return record(v);
  const t = v.trim();
  if (!t.startsWith("{")) return {};
  try {
    return record(JSON.parse(t));
  } catch {
    return {};
  }
}

/** Slot key from the create response (`key`; older shapes `slot` / `name` / `id`). */
export function slotKeyOf(created: unknown, fallback: string): string {
  const c = record(created);
  return (
    str(c.key) || str(c.slot) || str(c.name) || str(c.id) || fallback || ""
  );
}

/**
 * Rows from `GET /api/chat/slots/{slot}`: `{messages: [...]}` (documented) or a
 * bare array (older). A row's `role` may come as `type` (the stream-chunk shape,
 * chat_utils.py _build_stream_chunk). Its fields are `meta` merged over the
 * parsed `cls` JSON: the emitted row has both merged already, while a stored or
 * live-frame row keeps the request fields in `cls` and only `mid` in `meta`.
 */
export function historyRows(body: unknown): HistoryRow[] {
  const list = Array.isArray(body) ? body : record(body).messages;
  if (!Array.isArray(list)) return [];
  return list.map((m, index) => {
    const r = record(m);
    const meta = { ...jsonRecord(r.cls), ...record(r.meta) };
    return {
      index,
      role: str(r.role) || str(r.type),
      content: str(r.content),
      meta,
    };
  });
}

/** The command text of a tool input: the `command` of a JSON input, or the input itself. */
export function commandText(input: unknown): string {
  if (typeof input !== "string") {
    const c = record(input).command;
    return typeof c === "string" ? c : "";
  }
  const t = input.trim();
  if (t.startsWith("{")) {
    try {
      const c = record(JSON.parse(t)).command;
      if (typeof c === "string") return c;
    } catch {
      // not JSON: the input is the command
    }
  }
  return t;
}

const truthy = (v: unknown) => v === true || v === 1 || v === "1";

/** Tool identity of a permission row: the trusted `tool_name`, "shell" for a shell call, else the row content. */
function toolOf(meta: Record<string, unknown>, content: string): string {
  return (
    str(meta.tool_name) ||
    (truthy(meta.is_shell) ? "shell" : "") ||
    str(meta.tool) ||
    content
  );
}

function inputOf(meta: Record<string, unknown>): string {
  for (const k of ["tool_input", "input", "full_command"]) {
    const v = meta[k];
    if (v === undefined || v === null || v === "") continue;
    const c = commandText(v);
    if (c) return c;
  }
  return "";
}

/** Tool identity and command of any permission row, pending or resolved. */
export function permissionCommand(r: HistoryRow): {
  tool: string;
  input: string;
} {
  return { tool: toolOf(r.meta, r.content), input: inputOf(r.meta) };
}

/** Permission rows still waiting: `resolved` is falsy (the Gateway's own rule). */
export function pendingApprovals(
  rows: HistoryRow[],
  slot: string,
): PendingApproval[] {
  const out: PendingApproval[] = [];
  for (const r of rows) {
    if (r.role !== "permission") continue;
    const m = r.meta;
    if (m.resolved) continue;
    const id = str(m.approval_id) || str(m.request_id);
    // Without a request id nothing can name the request.
    if (!id) continue;
    const mid = str(m.mid) || str(m.request_mid);
    // Every history row is the slot's own (native) request: the v0.13.0 row
    // fields carry no origin, and a coordinator approval writes no row (it
    // shows only in the slot list, see slotPendingApproval).
    out.push({
      slot,
      id,
      mid,
      tool: toolOf(m, r.content),
      title: str(m.tool_title) || r.content,
      input: inputOf(m),
      index: r.index,
      source: "history",
      origin: "native",
      decidable: mid !== "",
    });
  }
  return out;
}

/** The rows of a `GET /api/chat/slots` body (an array; `{slots: [...]}` tolerated). */
export function slotRows(body: unknown): Record<string, unknown>[] {
  const list = Array.isArray(body) ? body : record(body).slots;
  return Array.isArray(list) ? list.map(record) : [];
}

/** This slot's row in a `GET /api/chat/slots` body. */
export function slotRowOf(
  body: unknown,
  slot: string,
): Record<string, unknown> | null {
  for (const r of slotRows(body))
    if (str(r.key) === slot || str(r.slot) === slot) return r;
  return null;
}

/** The send of a session's first message failed after its slot was created. */
export class SendError extends Error {
  readonly slot: string;
  /** The Gateway answered with this HTTP status (it refused the send); undefined when no answer was read. */
  readonly status?: number;
  constructor(slot: string, cause: unknown) {
    super(cause instanceof Error ? cause.message : String(cause));
    this.name = "SendError";
    this.slot = slot;
    const s = record(cause).status;
    if (typeof s === "number") this.status = s;
  }
}

/**
 * The approval a slot row says it waits on (`pending_approval_info`). Its
 * `tool` is the row title, so the tool identity is left empty: an approval
 * known only from here is never approvable from the dashboard.
 */
export function slotPendingApproval(
  row: Record<string, unknown> | null,
  slot: string,
): PendingApproval | null {
  if (!row) return null;
  const info = record(row.pending_approval_info);
  const id = str(info.request_id) || str(info.approval_id);
  if (!id) return null;
  const origin = info.origin === "coordinator" ? "coordinator" : "native";
  const mid = origin === "native" ? str(info.request_mid) : "";
  return {
    slot,
    id,
    mid,
    tool: "",
    title: str(info.tool),
    input: commandText(info.tool_input),
    index: -1,
    source: "slot-list",
    origin,
    decidable: origin === "native" && mid !== "",
  };
}

/**
 * Pending approvals from the history, plus the one the slot list names when no
 * history row carries its request id. When the history row for that id has no
 * delivery id but the slot list gives a native `request_mid` (the Gateway's own
 * live instance of that request), the row takes it, so the card is decidable.
 * The history row keeps its tool identity: the slot list never supplies one.
 */
export function mergePending(
  fromHistory: PendingApproval[],
  fromSlot: PendingApproval | null,
): PendingApproval[] {
  if (!fromSlot) return fromHistory;
  if (!fromHistory.some((a) => a.id === fromSlot.id))
    return [...fromHistory, fromSlot];
  const slotMid =
    fromSlot.origin === "native" && fromSlot.mid ? fromSlot.mid : "";
  if (!slotMid) return fromHistory;
  return fromHistory.map((a) =>
    a.id === fromSlot.id && !a.mid
      ? { ...a, mid: slotMid, decidable: true }
      : a,
  );
}

/** What a history read held, shown in the panel so a device re-test can tell "no rows" from "no match". */
export interface HistoryStats {
  rows: number;
  permissionRows: number;
  pendingRows: number;
}

export function historyStats(rows: HistoryRow[]): HistoryStats {
  const perms = rows.filter((r) => r.role === "permission");
  return {
    rows: rows.length,
    permissionRows: perms.length,
    pendingRows: perms.filter((r) => !r.meta.resolved).length,
  };
}

/** Text a row carries that a command's output can appear in (content, meta.output). */
export function rowTexts(r: HistoryRow): string[] {
  const t = [r.content];
  for (const k of ["output", "tool_output", "result"]) {
    const v = r.meta[k];
    if (typeof v === "string") t.push(v);
  }
  return t;
}

/** Tool rows hold the command's own output; anything else is relayed by the agent. */
export function isToolOutputRow(r: HistoryRow): boolean {
  return r.role === "tool" || r.role === "tool_result";
}

export function createGateway(api: ApiClient): Gateway {
  const decide = async (a: PendingApproval, action: Decision) => {
    // Only a native request with its delivery id names one live card.
    if (!a.decidable || a.origin !== "native" || !a.mid)
      throw new Error("this approval can only be decided in the Crew chat");
    await api.post(GATEWAY_PATHS.approve(a.slot), {
      action,
      origin: "native",
      request_id: a.id,
      request_mid: a.mid,
    });
  };
  return {
    async probe() {
      await api.get(GATEWAY_PATHS.slots);
    },
    async startSession(name, agent, prompt, onCreated) {
      const created = await api.post(GATEWAY_PATHS.slots, { name, agent });
      const slot = slotKeyOf(created, name);
      if (onCreated?.(slot) === false) return slot;
      try {
        await api.post(GATEWAY_PATHS.send, { slot, message: prompt, agent });
      } catch (e) {
        throw new SendError(slot, e);
      }
      return slot;
    },
    async sendMessage(slot, agent, message) {
      await api.post(GATEWAY_PATHS.send, { slot, message, agent });
    },
    async listSlots() {
      return slotRows(await api.get(GATEWAY_PATHS.slots));
    },
    async readSlotRow(slot) {
      return slotRowOf(await api.get(GATEWAY_PATHS.slots), slot);
    },
    async readHistory(slot) {
      const body = await api.get(
        `${GATEWAY_PATHS.slot(slot)}?limit=${HISTORY_LIMIT}`,
      );
      return historyRows(body);
    },
    approveAction: (a) => decide(a, "approved"),
    rejectAction: (a) => decide(a, "rejected"),
  };
}
