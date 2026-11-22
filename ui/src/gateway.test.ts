// Fixtures for the Gateway shapes the panel reads. Each one is built from the
// KiroCrew v0.13.0 sources named in gateway.ts (no captured device payload).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createGateway,
  GATEWAY_PATHS,
  historyRows,
  historyStats,
  mergePending,
  pendingApprovals,
  slotPendingApproval,
  slotRowOf,
  type ApiClient,
} from "./gateway.ts";
import {
  classifyCommand,
  treatCommand,
  type LiveConfig,
} from "./live-treatment.ts";

const CFG: LiveConfig = {
  appDir: "/work/wall-doctor",
  target: "/work/patients/dead-memo-cli",
  copyDir: "/tmp/wd-copy",
};
const DRY = treatCommand(CFG);

/** The fields permission_prompt.py writes into a pending row's `cls`. */
const clsFields = (over: Record<string, unknown> = {}) => ({
  request_id: "7",
  tool_call_id: "tooluse_1",
  tool_input: JSON.stringify({ command: DRY, summary: "dry run" }),
  is_read_only: "",
  tool_title: `Running: ${DRY}`,
  is_shell: "1",
  tool_kind: "execute",
  trust_grantable: "1",
  ...over,
});

/** As GET /api/chat/slots/{slot} emits it: `meta` = parsed cls + the row's mid, `cls` kept. */
const emittedRow = (over: Record<string, unknown> = {}) => {
  const f = clsFields(over);
  return {
    role: "permission",
    content: f.tool_title,
    ts: "2026-11-21T01:00:00",
    cls: JSON.stringify(f),
    meta: { ...f, mid: "m7" },
  };
};

const decide = (rows: unknown, slot = "s1") =>
  pendingApprovals(historyRows(rows), slot);

test("documented v0.13.0 shape: {messages}, title as content, request_id + mid, is_shell", () => {
  const p = decide({ key: "s1", messages: [emittedRow()], total: 1 });
  assert.equal(p.length, 1);
  const a = p[0]!;
  assert.equal(a.id, "7");
  assert.equal(a.mid, "m7");
  assert.equal(a.tool, "shell");
  assert.equal(a.title, `Running: ${DRY}`);
  assert.equal(a.input, DRY);
  assert.equal(a.decidable, true);
  assert.equal(a.origin, "native");
  // the title-as-content no longer hides the shell tool: the dry run is approvable
  assert.equal(classifyCommand(a.tool, a.input, CFG).approvable, true);
});

test("stored / live-frame shape: request fields only in cls, meta holds just mid", () => {
  const r = emittedRow();
  const p = decide({ messages: [{ ...r, meta: { mid: "m7" } }] });
  assert.equal(p.length, 1);
  assert.deepEqual([p[0]!.id, p[0]!.mid, p[0]!.input], ["7", "m7", DRY]);
});

test("stream-chunk shape: `type` instead of `role`", () => {
  const { content, ts, cls, meta } = emittedRow();
  const p = decide([{ type: "permission", content, ts, cls, meta }]);
  assert.equal(p.length, 1);
  assert.equal(p[0]!.id, "7");
});

test("client-store shape: approval_id, tool name in content (the PR #66 assumption)", () => {
  const p = decide([
    {
      role: "permission",
      content: "shell",
      meta: { approval_id: "1", mid: "m1", tool_input: DRY },
    },
  ]);
  assert.equal(p[0]!.tool, "shell");
  assert.equal(classifyCommand(p[0]!.tool, p[0]!.input, CFG).approvable, true);
});

test("the trusted tool_name wins over is_shell and the title", () => {
  const p = decide([emittedRow({ tool_name: "execute_bash" })]);
  assert.equal(p[0]!.tool, "execute_bash");
  // a non-shell tool stays unapprovable even when its input reads like the treat command
  const w = decide([emittedRow({ tool_name: "fs_write", is_shell: "" })]);
  assert.equal(w[0]!.tool, "fs_write");
  assert.equal(classifyCommand(w[0]!.tool, w[0]!.input, CFG).approvable, false);
  // no identity at all: the title is not a shell tool name, so not approvable
  const t = decide([emittedRow({ is_shell: "" })]);
  assert.equal(classifyCommand(t[0]!.tool, t[0]!.input, CFG).approvable, false);
});

test('Issue #94: tool_name "run_command" (KAS harness, device) keeps the exact dry run approvable', () => {
  const p = decide([emittedRow({ tool_name: "run_command" })]);
  assert.equal(p[0]!.tool, "run_command");
  assert.equal(classifyCommand(p[0]!.tool, p[0]!.input, CFG).approvable, true);
  // any other command under run_command is still refused
  const o = decide([
    emittedRow({
      tool_name: "run_command",
      tool_input: JSON.stringify({ command: "git push origin main" }),
    }),
  ]);
  assert.equal(classifyCommand(o[0]!.tool, o[0]!.input, CFG).approvable, false);
});

test("input variants: object tool_input, `input`, `full_command`", () => {
  assert.equal(
    decide([emittedRow({ tool_input: { command: DRY } })])[0]!.input,
    DRY,
  );
  assert.equal(
    decide([emittedRow({ tool_input: undefined, input: DRY })])[0]!.input,
    DRY,
  );
  assert.equal(
    decide([emittedRow({ tool_input: "", full_command: DRY })])[0]!.input,
    DRY,
  );
});

test("pending is `!resolved` (truthiness, as the Gateway decides)", () => {
  assert.equal(decide([emittedRow({ resolved: "approved" })]).length, 0);
  assert.equal(decide([emittedRow({ resolved: "rejected" })]).length, 0);
  assert.equal(decide([emittedRow({ resolved: "" })]).length, 1);
  assert.equal(decide([emittedRow({ resolved: null })]).length, 1);
});

test("every history row is native: a `registry` field is not read; a row without mid is not decidable", () => {
  // v0.13.0 permission rows carry no origin; coordinator approvals write no row
  const c = decide([emittedRow({ registry: "coordinator" })]);
  assert.equal(c[0]!.origin, "native");
  assert.equal(c[0]!.decidable, true);
  const r = emittedRow();
  const n = decide([{ ...r, meta: {} }]);
  assert.equal(n[0]!.origin, "native");
  assert.equal(n[0]!.mid, "");
  assert.equal(n[0]!.decidable, false);
});

test("unknown body shapes and non-JSON cls read as nothing, not as an error", () => {
  assert.deepEqual(historyRows({ rows: [] }), []);
  assert.deepEqual(historyRows(null), []);
  const rows = historyRows([
    { role: "assistant", content: "hi", cls: "msg msg-a" },
  ]);
  assert.deepEqual(rows[0]!.meta, {});
});

test("slot list: pending_approval_info (native with mid, coordinator without)", () => {
  const body = [
    { key: "other", pending_approval_info: { request_id: "x" } },
    {
      key: "s1",
      pending_approval_info: {
        origin: "native",
        request_id: "7",
        request_mid: "m7",
        tool: `Running: ${DRY}`,
        tool_input: JSON.stringify({ command: DRY }),
        tool_kind: "execute",
      },
    },
  ];
  const a = slotPendingApproval(slotRowOf(body, "s1"), "s1")!;
  assert.deepEqual(
    [a.id, a.mid, a.input, a.source, a.decidable],
    ["7", "m7", DRY, "slot-list", true],
  );
  // the slot list's `tool` is a title: never approvable from here
  assert.equal(a.tool, "");
  assert.equal(classifyCommand(a.tool, a.input, CFG).approvable, false);
  const coord = slotPendingApproval(
    slotRowOf(
      {
        slots: [
          {
            key: "s1",
            pending_approval_info: {
              origin: "coordinator",
              request_id: "spawn:1",
              request_instance: "i1",
              tool: "spawn_run(x)",
              tool_input: "",
              tool_kind: "spawn",
            },
          },
        ],
      },
      "s1",
    ),
    "s1",
  )!;
  assert.equal(coord.origin, "coordinator");
  assert.equal(coord.decidable, false);
  assert.equal(slotPendingApproval(slotRowOf(body, "missing"), "s1"), null);
  assert.equal(
    slotPendingApproval({ key: "s1", pending_approval_info: null }, "s1"),
    null,
  );
});

test("the history row wins over the slot list for the same request", () => {
  const h = decide([emittedRow()]);
  const fromSlot = slotPendingApproval(
    {
      key: "s1",
      pending_approval_info: { request_id: "7", request_mid: "m7" },
    },
    "s1",
  );
  assert.deepEqual(mergePending(h, fromSlot), h);
  const other = slotPendingApproval(
    {
      key: "s1",
      pending_approval_info: { request_id: "8", request_mid: "m8" },
    },
    "s1",
  );
  assert.equal(mergePending(h, other).length, 2);
});

test("history stats count rows, approval rows and open ones", () => {
  const rows = historyRows([
    emittedRow(),
    emittedRow({ resolved: "approved" }),
    { role: "assistant", content: "x" },
  ]);
  assert.deepEqual(historyStats(rows), {
    rows: 3,
    permissionRows: 2,
    pendingRows: 1,
  });
});

test("the Gateway refuses to send a decision for an approval it cannot name", async () => {
  const posts: unknown[] = [];
  const api: ApiClient = {
    async get() {
      return [];
    },
    async post(path, body) {
      posts.push([path, body]);
      return undefined as never;
    },
  };
  const g = createGateway(api);
  const [a] = decide([{ ...emittedRow(), meta: {} }]);
  await assert.rejects(() => g.approveAction(a!), /Crew chat/);
  await assert.rejects(() => g.rejectAction(a!), /Crew chat/);
  assert.deepEqual(posts, []);
  const [ok] = decide([emittedRow()]);
  await g.approveAction(ok!);
  assert.deepEqual(posts, [
    [
      GATEWAY_PATHS.approve("s1"),
      {
        action: "approved",
        origin: "native",
        request_id: "7",
        request_mid: "m7",
      },
    ],
  ]);
});

test("a history row without mid takes the slot list's request_mid for the same request", () => {
  const r = emittedRow();
  const h = decide([{ ...r, meta: {} }]); // no mid on the row
  assert.equal(h[0]!.decidable, false);
  const slot = (info: Record<string, unknown>) =>
    slotPendingApproval({ key: "s1", pending_approval_info: info }, "s1");
  const merged = mergePending(
    h,
    slot({ origin: "native", request_id: "7", request_mid: "m7", tool: "t" }),
  );
  assert.equal(merged.length, 1);
  assert.deepEqual(
    [merged[0]!.mid, merged[0]!.decidable, merged[0]!.source],
    ["m7", true, "history"],
  );
  // the history row keeps its tool identity, so the dry run stays approvable
  assert.equal(merged[0]!.tool, "shell");
  assert.equal(
    classifyCommand(merged[0]!.tool, merged[0]!.input, CFG).approvable,
    true,
  );
  // a row with its own mid is not overwritten; a coordinator entry gives no mid
  const own = decide([emittedRow()]);
  assert.equal(
    mergePending(own, slot({ request_id: "7", request_mid: "other" }))[0]!.mid,
    "m7",
  );
  assert.equal(
    mergePending(h, slot({ origin: "coordinator", request_id: "7" }))[0]!
      .decidable,
    false,
  );
});
