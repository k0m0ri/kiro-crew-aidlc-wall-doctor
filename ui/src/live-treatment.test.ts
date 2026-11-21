import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createGateway,
  GATEWAY_PATHS,
  pendingApprovals,
  historyRows,
  commandText,
  type ApiClient,
} from "./gateway.ts";
import {
  RESULT_MARKER,
  RESULT_SCHEMA,
  bindResults,
  buildPrompt,
  classifyCommand,
  createLiveTreatment,
  parseResultLine,
  treatCommand,
  validateConfig,
  type LiveConfig,
} from "./live-treatment.ts";
import {
  RESULT_MARKER as CORE_MARKER,
  RESULT_SCHEMA as CORE_SCHEMA,
} from "../../core/treat-cli.ts";

const CFG: LiveConfig = {
  appDir: "/work/wall-doctor",
  target: "/work/patients/dead-memo-cli",
  copyDir: "/tmp/wd-copy",
};

const resultLine = (
  applied: string[],
  copyDir = CFG.copyDir,
  notApplied: string[] = [],
) =>
  `${RESULT_MARKER} ${JSON.stringify({
    schema: "wall-doctor/treatment-result@1",
    target: CFG.target,
    copyDir,
    applied,
    notApplied,
    before: { build: 2, test: 1 },
    after: { build: 0, test: 0 },
    revivalVerified: true,
    generatedAt: "2026-11-21T00:00:00.000Z",
  })}`;

type Row = {
  role: string;
  content: string;
  meta: Record<string, unknown>;
};

/**
 * Fake of the client `useAppApi()` returns, standing in for the Gateway: an
 * agent that asks for the dry run, then for the apply command, and runs a
 * command only after the slot approve route says "approved".
 */
function fakeGateway(opts: { firstCommand?: string } = {}) {
  const rows: Row[] = [];
  const calls: { method: string; path: string; body?: unknown }[] = [];
  const executed: string[] = [];
  let n = 0;
  const ask = (command: string) => {
    n++;
    rows.push({
      role: "permission",
      content: "shell",
      meta: {
        approval_id: String(n),
        mid: `m${n}`,
        tool_input: JSON.stringify({ command }),
      },
    });
  };
  const api: ApiClient = {
    async get<T>(path: string) {
      calls.push({ method: "GET", path });
      if (path === GATEWAY_PATHS.slots) return [] as T;
      if (path.startsWith(GATEWAY_PATHS.slot("s1")))
        return { key: "s1", messages: structuredClone(rows) } as T;
      throw new Error(`API 404: ${path}`);
    },
    async post<T>(path: string, body?: unknown) {
      calls.push({ method: "POST", path, body });
      const b = body as Record<string, unknown>;
      if (path === GATEWAY_PATHS.slots) return { key: "s1" } as T;
      if (path === GATEWAY_PATHS.send) {
        rows.push({ role: "user", content: String(b.message), meta: {} });
        ask(opts.firstCommand ?? treatCommand(CFG));
        return { status: "dispatched" } as T;
      }
      if (path === GATEWAY_PATHS.approve("s1")) {
        const row = rows.find(
          (r) =>
            r.role === "permission" &&
            r.meta.approval_id === b.request_id &&
            r.meta.mid === b.request_mid &&
            r.meta.resolved === undefined,
        );
        if (!row || b.origin !== "native") throw new Error("API 404");
        row.meta.resolved = b.action;
        if (b.action !== "approved") {
          rows.push({
            role: "assistant",
            content: "Treatment rejected; nothing was applied.",
            meta: {},
          });
          return undefined as T;
        }
        const command = JSON.parse(String(row.meta.tool_input)).command;
        executed.push(command);
        const apply = / --approve (\S+)$/.exec(command);
        if (!apply) {
          rows.push({
            role: "tool",
            content:
              "  t1 [fix-rename-miss] findings: R1\n  t2 [rewrite-steering-tech] findings: C2\nDry-run: nothing was applied",
            meta: {},
          });
          ask(treatCommand(CFG, ["t1", "t2"]));
        } else {
          rows.push({
            role: "tool",
            content: `Applied\n${resultLine(apply[1]!.split(","))}`,
            meta: {},
          });
        }
        return undefined as T;
      }
      throw new Error(`API 404: ${path}`);
    },
  };
  return { api, calls, executed, rows };
}

async function started(opts?: { firstCommand?: string }) {
  const f = fakeGateway(opts);
  const live = createLiveTreatment(createGateway(f.api));
  await live.connect();
  assert.equal(live.getState().connection, "connected");
  await live.start(CFG);
  return { ...f, live };
}

test("the dashboard reads the same result marker and schema the treat CLI prints", () => {
  assert.equal(RESULT_MARKER, CORE_MARKER);
  assert.equal(RESULT_SCHEMA, CORE_SCHEMA);
});

test("start creates a diagnostician slot and sends the prompt; the dry run shows as pending", async () => {
  const { live, calls } = await started();
  const create = calls[1]!;
  assert.equal(create.method, "POST");
  assert.equal(create.path, "/api/chat/slots");
  const body = create.body as { name: string; agent: string };
  assert.equal(body.agent, "diagnostician");
  assert.match(body.name, /^wall-doctor-live-\d+$/);
  const send = calls.find((c) => c.path === "/api/chat")!;
  assert.match(
    String((send.body as { message: string }).message),
    /--copy-to \/tmp\/wd-copy/,
  );
  const s = live.getState();
  assert.equal(s.phase, "active");
  assert.equal(s.pending.length, 1);
  assert.equal(s.pending[0]!.command.kind, "dry-run");
  assert.equal(s.pending[0]!.command.approvable, true);
  assert.equal(s.live, undefined);
});

test("approve sends approveAction on the slot route and only then runs; the measured result shows as live", async () => {
  const { live, calls, executed } = await started();
  assert.deepEqual(executed, []);
  await live.approve(live.getState().pending[0]!.key);
  const decide = calls.filter((c) => c.path === "/api/chat/slots/s1/approve");
  assert.deepEqual(decide[0]!.body, {
    action: "approved",
    origin: "native",
    request_id: "1",
    request_mid: "m1",
  });
  let s = live.getState();
  assert.deepEqual(s.proposals, [
    { id: "t1", kind: "fix-rename-miss" },
    { id: "t2", kind: "rewrite-steering-tech" },
  ]);
  assert.equal(s.pending.length, 1);
  assert.equal(s.pending[0]!.command.kind, "apply");
  assert.deepEqual(s.pending[0]!.command.ids, ["t1", "t2"]);
  // the apply command has not run yet: it waits for the decision
  assert.equal(executed.length, 1);
  assert.equal(s.live, undefined);

  await live.approve(s.pending[0]!.key);
  s = live.getState();
  assert.equal(executed.length, 2);
  assert.match(executed[1]!, /--approve t1,t2$/);
  assert.ok(s.live);
  assert.equal(s.live.fromTool, true);
  assert.deepEqual(s.live.result.after, { build: 0, test: 0 });
  assert.deepEqual(s.live.result.before, { build: 2, test: 1 });
  assert.equal(s.unboundResults, 0);
  assert.deepEqual(
    s.decisions.map((d) => [d.kind, d.decision]),
    [
      ["dry-run", "approved"],
      ["apply", "approved"],
    ],
  );
});

test("reject sends rejectAction, records the decision and runs nothing", async () => {
  const { live, calls, executed } = await started();
  await live.approve(live.getState().pending[0]!.key);
  await live.reject(live.getState().pending[0]!.key);
  const decide = calls.filter((c) => c.path === "/api/chat/slots/s1/approve");
  assert.equal((decide[1]!.body as { action: string }).action, "rejected");
  const s = live.getState();
  assert.equal(executed.length, 1); // only the dry run
  assert.ok(!executed.some((c) => c.includes("--approve")));
  assert.equal(s.live, undefined);
  assert.equal(s.pending.length, 0);
  assert.deepEqual(s.decisions.at(-1)!.decision, "rejected");
  assert.deepEqual(s.decisions.at(-1)!.ids, ["t1", "t2"]);
});

test("an unexpected command can be rejected but not approved; approve sends nothing", async () => {
  const { live, calls, executed } = await started({
    firstCommand: "git push origin main",
  });
  const p = live.getState().pending[0]!;
  assert.equal(p.command.approvable, false);
  const before = calls.length;
  await live.approve(p.key);
  assert.equal(calls.length, before);
  assert.match(live.getState().error ?? "", /Not approvable/);
  await live.reject(p.key);
  assert.deepEqual(executed, []);
  assert.equal(live.getState().decisions[0]!.decision, "rejected");
});

test("a result no dashboard approval explains is not shown as live", () => {
  const rows = historyRows({
    messages: [
      {
        role: "permission",
        content: "shell",
        meta: { approval_id: "1", mid: "m1" },
      },
      { role: "tool", content: resultLine(["t1"]), meta: {} },
    ],
  });
  // nothing decided here
  assert.deepEqual(bindResults(rows, [], CFG), {
    live: undefined,
    relayed: undefined,
    unbound: 1,
  });
  // rejected, or approved for other ids / another copy: still not live
  const d = {
    key: "1#m1",
    approvalId: "1",
    mid: "m1",
    command: "",
    kind: "apply" as const,
    ids: ["t1"],
    at: "",
  };
  assert.equal(
    bindResults(rows, [{ ...d, decision: "rejected" }], CFG).live,
    undefined,
  );
  assert.equal(
    bindResults(rows, [{ ...d, decision: "approved", ids: ["t2"] }], CFG).live,
    undefined,
  );
  assert.ok(bindResults(rows, [{ ...d, decision: "approved" }], CFG).live);
  // a result printed before the approved request's row does not count
  const early = historyRows([rows[1], rows[0]].map((r) => ({ ...r })));
  assert.equal(
    bindResults(early, [{ ...d, decision: "approved" }], CFG).live,
    undefined,
  );
});

test("without a reachable Gateway the controller stays unavailable and starts nothing", async () => {
  const calls: string[] = [];
  const api: ApiClient = {
    async get() {
      calls.push("get");
      throw new Error("API 403: path not allowed");
    },
    async post() {
      calls.push("post");
      throw new Error("unexpected");
    },
  };
  const live = createLiveTreatment(createGateway(api));
  await live.connect();
  assert.equal(live.getState().connection, "unavailable");
  await live.start(CFG);
  assert.deepEqual(calls, ["get"]);
  assert.equal(live.getState().phase, "idle");
  const none = createLiveTreatment(null);
  assert.equal(none.getState().connection, "unavailable");
});

test("classifyCommand accepts only the two treat commands on the configured paths", () => {
  const ok = (cmd: string) => classifyCommand("shell", cmd, CFG);
  assert.equal(ok(treatCommand(CFG)).kind, "dry-run");
  assert.equal(ok(treatCommand(CFG)).approvable, true);
  assert.deepEqual(ok(treatCommand(CFG, ["t1"])).ids, ["t1"]);
  assert.equal(
    ok(
      `cd ${CFG.appDir} && npm run treat -- ${CFG.target} --copy-to ${CFG.copyDir} --approve t2`,
    ).approvable,
    true,
  );
  for (const bad of [
    `${treatCommand(CFG, ["t1"])}; rm -rf /`,
    `${treatCommand(CFG)} && git push`,
    `npm --prefix ${CFG.appDir} run treat -- /other --copy-to ${CFG.copyDir}`,
    `npm --prefix ${CFG.appDir} run treat -- ${CFG.target} --copy-to /elsewhere`,
    `npm --prefix /evil run treat -- ${CFG.target} --copy-to ${CFG.copyDir}`,
    `${treatCommand(CFG)} --approve $(id)`,
    `${treatCommand(CFG)} --approve fix-rename-miss:a->b`,
    "npm run build",
  ])
    assert.equal(ok(bad).approvable, false, bad);
  assert.equal(
    classifyCommand("write", treatCommand(CFG), CFG).approvable,
    false,
  );
});

test("validateConfig keeps the copy outside the patient repo and paths shell-safe", () => {
  assert.deepEqual(validateConfig(CFG), []);
  assert.equal(
    validateConfig({ ...CFG, copyDir: `${CFG.target}/copy` }).length,
    1,
  );
  assert.equal(validateConfig({ ...CFG, target: "relative/path" }).length, 1);
  assert.equal(validateConfig({ ...CFG, copyDir: "/tmp/a b" }).length, 1);
  assert.equal(validateConfig({ ...CFG, copyDir: "/tmp/../etc" }).length, 1);
});

test("the prompt names the paths and forbids anything external", () => {
  const p = buildPrompt(CFG);
  assert.ok(p.includes(treatCommand(CFG)));
  assert.match(p, /Never push, open pull requests or issues/);
  assert.match(p, /If it is rejected, do not retry/);
});

test("history parsing: pending rows, JSON tool input, malformed results", () => {
  const rows = historyRows({
    messages: [
      {
        role: "permission",
        content: "shell",
        meta: { approval_id: "1", mid: "a", tool_input: "ls" },
      },
      {
        role: "permission",
        content: "shell",
        meta: { approval_id: "2", mid: "b", resolved: "approved" },
      },
      { role: "permission", content: "shell", meta: { approval_id: "3" } },
      {
        role: "permission",
        content: "shell",
        cls: JSON.stringify({ request_id: "4", mid: "d" }),
      },
    ],
  });
  assert.deepEqual(
    pendingApprovals(rows, "s").map((p) => [p.id, p.input]),
    [
      ["1", "ls"],
      ["4", ""],
    ],
  );
  assert.equal(commandText('{"command":"npm test"}'), "npm test");
  assert.equal(parseResultLine(`${RESULT_MARKER} {not json`), null);
  assert.equal(parseResultLine(`${RESULT_MARKER} {"schema":"x"}`), null);
  assert.ok(parseResultLine(resultLine(["t1"])));
});

// --- Review fixes (PR #66) ---------------------------------------------------

const approvedApply = (mid: string, ids: string[]) => ({
  key: `${mid}-id#${mid}`,
  approvalId: `${mid}-id`,
  mid,
  command: "",
  kind: "apply" as const,
  ids,
  decision: "approved" as const,
  at: "",
});

const permissionRow = (mid: string) => ({
  role: "permission",
  content: "shell",
  meta: { approval_id: `${mid}-id`, mid, resolved: "approved" },
});

test("a treat command whose working directory is not pinned to the checkout is not approvable", () => {
  const PIN = "Working directory not pinned to the Wall Doctor checkout";
  const args = `run treat -- ${CFG.target} --copy-to ${CFG.copyDir} --approve t1`;
  const check = (cmd: string) => classifyCommand("shell", cmd, CFG);
  // bare: could run another package.json's "treat" in the slot's cwd
  assert.equal(check(`npm ${args}`).approvable, false);
  assert.equal(check(`npm ${args}`).reason, PIN);
  // cd somewhere else
  assert.equal(check(`cd /work/other && npm ${args}`).approvable, false);
  assert.equal(check(`cd /work/other && npm ${args}`).reason, PIN);
  // --prefix somewhere else
  assert.equal(check(`npm --prefix /work/other ${args}`).reason, PIN);
  // both given: both must match
  assert.equal(
    check(`cd /work/other && npm --prefix ${CFG.appDir} ${args}`).approvable,
    false,
  );
  assert.equal(
    check(`cd ${CFG.appDir} && npm --prefix /work/other ${args}`).approvable,
    false,
  );
  // still approvable: --prefix form, cd form, both matching, trailing slash
  for (const ok of [
    `npm --prefix ${CFG.appDir} ${args}`,
    `cd ${CFG.appDir} && npm ${args}`,
    `cd ${CFG.appDir} && npm --prefix ${CFG.appDir} ${args}`,
    `npm --prefix ${CFG.appDir}/ ${args}`,
    treatCommand(CFG),
  ])
    assert.equal(check(ok).approvable, true, ok);
});

test("only a result from the command's own tool output is live; one relayed by the agent is not", () => {
  const d = approvedApply("m1", ["t1"]);
  const relayedOnly = historyRows([
    permissionRow("m1"),
    { role: "assistant", content: `Done.\n${resultLine(["t1"])}`, meta: {} },
  ]);
  const r1 = bindResults(relayedOnly, [d], CFG);
  assert.equal(r1.live, undefined);
  assert.ok(r1.relayed);
  assert.equal(r1.relayed.fromTool, false);
  assert.equal(r1.unbound, 0);

  const fromTool = historyRows([
    permissionRow("m1"),
    { role: "tool", content: resultLine(["t1"]), meta: {} },
    { role: "assistant", content: resultLine(["t1"]), meta: {} },
  ]);
  const r2 = bindResults(fromTool, [d], CFG);
  assert.ok(r2.live);
  assert.equal(r2.live.fromTool, true);
});

test("an approved id the run left in notApplied still binds; an unapproved applied id does not", () => {
  const rows = historyRows([
    permissionRow("m1"),
    {
      role: "tool",
      content: resultLine(["t1"], CFG.copyDir, ["t2"]),
      meta: {},
    },
  ]);
  assert.ok(bindResults(rows, [approvedApply("m1", ["t1", "t2"])], CFG).live);
  // applied t1 although only t2 was approved: never live
  const r = bindResults(rows, [approvedApply("m1", ["t2"])], CFG);
  assert.equal(r.live, undefined);
  assert.equal(r.unbound, 1);
  // an approved id missing from the run entirely does not bind either
  assert.equal(
    bindResults(rows, [approvedApply("m1", ["t1", "t3"])], CFG).live,
    undefined,
  );
});

test("with several matching approvals the result binds to the newest one before it", () => {
  const rows = historyRows([
    permissionRow("m1"),
    {
      role: "tool",
      content: "first run failed before printing a result",
      meta: {},
    },
    permissionRow("m2"),
    { role: "tool", content: resultLine(["t1"]), meta: {} },
    permissionRow("m3"), // approved after the result: never its owner
  ]);
  const ds = [
    approvedApply("m1", ["t1"]),
    approvedApply("m3", ["t1"]),
    approvedApply("m2", ["t1"]),
  ];
  assert.equal(bindResults(rows, ds, CFG).live?.decisionKey, "m2-id#m2");
  // only the one after the result matches: unbound
  assert.equal(
    bindResults(rows, [approvedApply("m3", ["t1"])], CFG).unbound,
    1,
  );
});

test("the fake Gateway flow shows the relayed result as unverified when no tool output carries it", async () => {
  const { live, rows } = await started();
  await live.approve(live.getState().pending[0]!.key);
  // the runtime keeps no tool output for the apply run: only the agent's reply has the line
  await live.approve(live.getState().pending[0]!.key);
  const last = rows.at(-1)!;
  assert.equal(last.role, "tool");
  last.role = "assistant";
  await live.refresh();
  const s = live.getState();
  assert.equal(s.live, undefined);
  assert.ok(s.relayed);
});
