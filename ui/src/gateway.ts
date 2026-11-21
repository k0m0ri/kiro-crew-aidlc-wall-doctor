// Every Kiro Crew Gateway call the dashboard makes lives in this file, so the
// REST paths and response shapes can be adjusted on a real runtime in one place.
//
// Source of the paths: KiroCrew docs/app-kit/api-reference.md ("Required
// permissions" of the embedded chat, "Approvals") and the dashboard's own
// ChatEmbed. All of them sit under "/api/chat" (declared in app.json):
//   POST /api/chat/slots                  createSlot(name, agent)
//   POST /api/chat                        sendMessage(slot, message)
//   GET  /api/chat/slots/{slot}?limit=N   getSlotHistory(slot)
//   POST /api/chat/slots/{slot}/approve   approveAction / rejectAction(slot, task)
// A slot's own tool prompts are permission rows in its history; the global
// GET /api/approvals list carries background approvals only (empty for an app).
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
  send: "/api/chat",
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

/** A tool action waiting for a human decision (a permission row). */
export interface PendingApproval {
  slot: string;
  /** Request id (`meta.approval_id`), the `task` of approveAction(slot, task). */
  id: string;
  /** Delivery id of the permission row; binds the decision to this one request. */
  mid: string;
  /** Tool name (row content), e.g. "shell". */
  tool: string;
  /** The command or input the tool will run, as the Gateway shows it. */
  input: string;
  /** Row index in the history read. */
  index: number;
}

export type Decision = "approved" | "rejected";

export interface Gateway {
  /** Cheap reachability check; throws when the Gateway cannot be used. */
  probe(): Promise<void>;
  /** createSlot(name, agent) then sendMessage(slot, prompt); resolves to the slot key. */
  startSession(name: string, agent: string, prompt: string): Promise<string>;
  readHistory(slot: string): Promise<HistoryRow[]>;
  approveAction(a: PendingApproval): Promise<void>;
  rejectAction(a: PendingApproval): Promise<void>;
}

const str = (v: unknown): string => (typeof v === "string" ? v : "");

function record(v: unknown): Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

/** Slot key from the create response (`key`; older shapes `slot` / `name` / `id`). */
export function slotKeyOf(created: unknown, fallback: string): string {
  const c = record(created);
  return (
    str(c.key) || str(c.slot) || str(c.name) || str(c.id) || fallback || ""
  );
}

/** Rows from `GET /api/chat/slots/{slot}` (`{messages: [...]}` or a bare array). */
export function historyRows(body: unknown): HistoryRow[] {
  const list = Array.isArray(body) ? body : record(body).messages;
  if (!Array.isArray(list)) return [];
  return list.map((m, index) => {
    const r = record(m);
    let meta = record(r.meta);
    // A row whose meta is still the stored JSON string (`cls`).
    if (Object.keys(meta).length === 0 && typeof r.cls === "string") {
      try {
        meta = record(JSON.parse(r.cls));
      } catch {
        meta = {};
      }
    }
    return { index, role: str(r.role), content: str(r.content), meta };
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

/** Permission rows that are still waiting (no `resolved` decision recorded). */
export function pendingApprovals(
  rows: HistoryRow[],
  slot: string,
): PendingApproval[] {
  const out: PendingApproval[] = [];
  for (const r of rows) {
    if (r.role !== "permission") continue;
    if (r.meta.resolved !== undefined && r.meta.resolved !== null) continue;
    const id = str(r.meta.approval_id) || str(r.meta.request_id);
    const mid = str(r.meta.mid);
    // Without a delivery id the row has no live request behind it.
    if (!id || !mid) continue;
    out.push({
      slot,
      id,
      mid,
      tool: r.content,
      input: commandText(r.meta.tool_input ?? r.meta.input),
      index: r.index,
    });
  }
  return out;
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
  const decide = (a: PendingApproval, action: Decision) =>
    api
      .post(GATEWAY_PATHS.approve(a.slot), {
        action,
        origin: "native",
        request_id: a.id,
        request_mid: a.mid,
      })
      .then(() => undefined);
  return {
    async probe() {
      await api.get(GATEWAY_PATHS.slots);
    },
    async startSession(name, agent, prompt) {
      const created = await api.post(GATEWAY_PATHS.slots, { name, agent });
      const slot = slotKeyOf(created, name);
      await api.post(GATEWAY_PATHS.send, { slot, message: prompt, agent });
      return slot;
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
