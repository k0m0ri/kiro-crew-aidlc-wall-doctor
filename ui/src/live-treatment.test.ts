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
  DIAGNOSIS_MARKER,
  DIAGNOSIS_SCHEMA,
  OPERATOR_LABEL,
  RESULT_MARKER,
  RESULT_SCHEMA,
  SESSION_STORE_KEY,
  findDiagnosis,
  memorySessionStore,
  panelStatus,
  parseDiagnosisLine,
  parseSavedSession,
  storageSessionStore,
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
  DIAGNOSIS_MARKER as CORE_DIAGNOSIS_MARKER,
  DIAGNOSIS_SCHEMA as CORE_DIAGNOSIS_SCHEMA,
  RESULT_MARKER as CORE_MARKER,
  RESULT_SCHEMA as CORE_SCHEMA,
  diagnosisResultLine,
} from "../../core/treat-cli.ts";
import { runAdoptionEvaluation } from "../../core/adoption.ts";
import { barrierKindRows, liveEntryView } from "./view.ts";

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

const diagnosisLine = (over: Record<string, unknown> = {}) =>
  `${DIAGNOSIS_MARKER} ${JSON.stringify({
    schema: "wall-doctor/diagnosis-result@1",
    target: CFG.target,
    targetName: "dead-memo-cli",
    verdictKey: "conditional",
    provisional: true,
    evaluation: "static",
    baseline: { version: "2.11.4", harness: "kiro" },
    counts: {
      total: 3,
      auto: 2,
      human: 1,
      unconfirmedTarget: 1,
      unconfirmedTool: 2,
    },
    barriersByKind: { C2: 2, R3: 1 },
    barriers: [
      {
        key: "C2:a",
        id: "C2",
        title: "Node 16",
        asset: "tech.md",
        remediation: "auto",
      },
      {
        key: "C2:b",
        id: "C2",
        title: "CommonJS",
        asset: "tech.md",
        remediation: "auto",
      },
      { key: "R3:x", id: "R3", title: "TBD left", remediation: "human" },
    ],
    unconfirmedTarget: [{ message: "spec unread", assets: ["spec.md"] }],
    verdictReasons: ["provisional"],
    aidlc: { present: false, versions: [] },
    generatedAt: "2026-11-21T01:00:00.000Z",
    ...over,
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
function fakeGateway(
  opts: {
    firstCommand?: string;
    /** The agent asks for nothing after the prompt (a session still working). */
    silent?: boolean;
    /** Text the dry run prints before its proposals. */
    dryRunHead?: string;
    /** `tool_name` on every permission row (as the Gateway writes it when known). */
    toolName?: string;
  } = {},
) {
  const rows: Row[] = [];
  const calls: { method: string; path: string; body?: unknown }[] = [];
  const executed: string[] = [];
  let n = 0;
  // The Gateway lists a slot once it exists (a saved record binds only then).
  let created = false;
  const ask = (command: string) => {
    n++;
    rows.push({
      role: "permission",
      content: "shell",
      meta: {
        approval_id: String(n),
        mid: `m${n}`,
        tool_input: JSON.stringify({ command }),
        ...(opts.toolName === undefined ? {} : { tool_name: opts.toolName }),
      },
    });
  };
  const api: ApiClient = {
    async get<T>(path: string) {
      calls.push({ method: "GET", path });
      if (path === GATEWAY_PATHS.slots)
        return (created ? [{ key: "s1", agent: "diagnostician" }] : []) as T;
      if (path.startsWith(GATEWAY_PATHS.slot("s1")))
        return { key: "s1", messages: structuredClone(rows) } as T;
      throw new Error(`API 404: ${path}`);
    },
    async post<T>(path: string, body?: unknown) {
      calls.push({ method: "POST", path, body });
      const b = body as Record<string, unknown>;
      if (path === GATEWAY_PATHS.slots) {
        created = true;
        return { key: "s1" } as T;
      }
      if (path === GATEWAY_PATHS.send) {
        rows.push({ role: "user", content: String(b.message), meta: {} });
        if (!opts.silent) ask(opts.firstCommand ?? treatCommand(CFG));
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
            content: `${opts.dryRunHead ?? diagnosisLine()}\n  t1 [fix-rename-miss] findings: R1\n  t2 [rewrite-steering-tech] findings: C2\nDry-run: nothing was applied`,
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

async function started(opts?: Parameters<typeof fakeGateway>[0]) {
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
  // the JSON receipt, never the bare SSE send (see live-binding.test.ts)
  const send = calls.find((c) => c.path === "/api/chat?ws=1")!;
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

// --- Issue #94: the KAS harness reports shell actions as "run_command" --------

test('Issue #94: the exact dry run under tool "run_command" offers Approve and resolves through the Gateway', async () => {
  const { live, calls, executed } = await started({
    toolName: "run_command",
  });
  let p = live.getState().pending[0]!;
  assert.equal(p.approval.tool, "run_command");
  assert.equal(p.approval.input, treatCommand(CFG));
  assert.equal(p.command.kind, "dry-run");
  assert.equal(p.command.approvable, true);
  assert.equal(p.command.reason, "");

  await live.approve(p.key);
  const decide = calls.filter((c) => c.path === "/api/chat/slots/s1/approve");
  assert.deepEqual(decide[0]!.body, {
    action: "approved",
    origin: "native",
    request_id: "1",
    request_mid: "m1",
  });
  assert.deepEqual(executed, [treatCommand(CFG)]);

  // the apply command arrives under the same tool and is approvable too
  p = live.getState().pending[0]!;
  assert.equal(p.approval.tool, "run_command");
  assert.equal(p.command.kind, "apply");
  assert.equal(p.command.approvable, true);
  await live.approve(p.key);
  const s = live.getState();
  assert.equal(executed.length, 2);
  assert.ok(s.live);
  assert.equal(s.unboundResults, 0);
});

test('Issue #94: "run_command" with any other command does not offer Approve; approve sends nothing', async () => {
  for (const firstCommand of [
    "git push origin main",
    "npm run build",
    `${treatCommand(CFG)} && git push`,
    `npm --prefix ${CFG.appDir} run treat -- /other --copy-to ${CFG.copyDir}`,
    `npm --prefix ${CFG.appDir} run treat -- ${CFG.target} --copy-to /elsewhere`,
    `npm --prefix /evil run treat -- ${CFG.target} --copy-to ${CFG.copyDir}`,
    `npm run treat -- ${CFG.target} --copy-to ${CFG.copyDir}`,
  ]) {
    const { live, calls, executed } = await started({
      toolName: "run_command",
      firstCommand,
    });
    const p = live.getState().pending[0]!;
    assert.equal(p.approval.tool, "run_command");
    assert.equal(p.command.approvable, false, firstCommand);
    const before = calls.length;
    await live.approve(p.key);
    assert.equal(calls.length, before, firstCommand);
    assert.match(live.getState().error ?? "", /Not approvable/);
    assert.deepEqual(executed, []);
  }
});

test("Issue #94: the exact pinned command under an unknown tool does not offer Approve", async () => {
  for (const toolName of ["fs_write", "run_commands", "command", "unknown"]) {
    const { live, calls, executed } = await started({ toolName });
    const p = live.getState().pending[0]!;
    assert.equal(p.approval.tool, toolName);
    assert.equal(p.approval.input, treatCommand(CFG));
    assert.equal(p.command.approvable, false, toolName);
    assert.equal(
      p.command.reason,
      `Tool "${toolName}" is not the treatment command`,
    );
    const before = calls.length;
    await live.approve(p.key);
    assert.equal(calls.length, before, toolName);
    assert.deepEqual(executed, []);
  }
  for (const cmd of [treatCommand(CFG), treatCommand(CFG, ["t1", "t2"])])
    assert.equal(classifyCommand("run_commands", cmd, CFG).approvable, false);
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
      { role: "permission", content: "shell", meta: { mid: "x" } },
      {
        role: "permission",
        content: "shell",
        cls: JSON.stringify({ request_id: "4", mid: "d" }),
      },
    ],
  });
  // a row without a delivery id is shown but cannot be decided here; a row
  // without a request id names nothing and is left out
  assert.deepEqual(
    pendingApprovals(rows, "s").map((p) => [p.id, p.input, p.decidable]),
    [
      ["1", "ls", true],
      ["3", "", false],
      ["4", "", true],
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

// --- Live diagnosis line (wall-doctor/diagnosis-result@1) ---------------------

test("the dashboard reads the same diagnosis marker and schema the treat CLI prints", () => {
  assert.equal(DIAGNOSIS_MARKER, CORE_DIAGNOSIS_MARKER);
  assert.equal(DIAGNOSIS_SCHEMA, CORE_DIAGNOSIS_SCHEMA);
});

test("a line the core prints for a real repo parses back field for field", () => {
  const target = new URL("../../fixtures/healthy-mini", import.meta.url)
    .pathname;
  const adoption = runAdoptionEvaluation(target).adoption;
  const line = diagnosisResultLine({
    target,
    targetName: "healthy-mini",
    adoption,
    generatedAt: "2026-11-21T00:00:00.000Z",
  });
  const d = parseDiagnosisLine(line);
  assert.ok(d, "valid line parses");
  assert.equal(d.target, target);
  assert.equal(d.verdictKey, adoption.verdict.key);
  assert.deepEqual(d.counts, adoption.counts);
  assert.equal(d.barriers.length, adoption.barriers.length);
  assert.equal(d.provisional, true);
  assert.equal(d.evaluation, "static");
});

test("drifted diagnosis lines are refused, a missing one is just absent", () => {
  assert.ok(parseDiagnosisLine(diagnosisLine()));
  for (const over of [
    { schema: "wall-doctor/diagnosis-result@2" },
    { verdictKey: "adopt" },
    { provisional: false },
    { evaluation: "measured" },
    { counts: { total: 1 } },
    { barriersByKind: { C2: "2" } },
    { barriers: [{ key: "k", id: "C2", title: "t", remediation: "maybe" }] },
    { unconfirmedTarget: [{ message: 1, assets: [] }] },
    { aidlc: { present: "no", versions: [] } },
    { generatedAt: 7 },
  ])
    assert.equal(
      parseDiagnosisLine(diagnosisLine(over)),
      null,
      JSON.stringify(over),
    );
  assert.equal(parseDiagnosisLine(`${DIAGNOSIS_MARKER} {broken`), null);
  assert.equal(parseDiagnosisLine("no marker here"), null);
  // anchored to the start of the (trimmed) line, as the CLI prints it
  assert.ok(parseDiagnosisLine(`  ${diagnosisLine()}  `));
  assert.equal(parseDiagnosisLine(`Here it is: ${diagnosisLine()}`), null);
  assert.equal(
    findDiagnosis(
      historyRows([
        { role: "tool", content: `> ${diagnosisLine()}`, meta: {} },
      ]),
      CFG,
    ).ignored,
    1,
  );

  const rows = historyRows([
    { role: "tool", content: diagnosisLine({ schema: "x@9" }), meta: {} },
    {
      role: "tool",
      content: diagnosisLine({ target: "/elsewhere" }),
      meta: {},
    },
    { role: "assistant", content: "nothing to see", meta: {} },
  ]);
  const none = findDiagnosis(rows, CFG);
  assert.equal(none.live, undefined);
  assert.equal(none.relayed, undefined);
  assert.equal(none.ignored, 2);
  assert.deepEqual(findDiagnosis(historyRows([]), CFG), {
    live: undefined,
    relayed: undefined,
    ignored: 0,
  });
});

test("only the command's own output is a live diagnosis; the agent's copy is relayed", () => {
  const relayed = findDiagnosis(
    historyRows([{ role: "assistant", content: diagnosisLine(), meta: {} }]),
    CFG,
  );
  assert.equal(relayed.live, undefined);
  assert.ok(relayed.relayed);
  const tool = findDiagnosis(
    historyRows([
      { role: "tool", content: "x", meta: { output: diagnosisLine() } },
      { role: "assistant", content: diagnosisLine(), meta: {} },
    ]),
    CFG,
  );
  assert.equal(tool.live?.fromTool, true);
});

test("the prompt asks for the diagnosis line first and names the operator", () => {
  const p = buildPrompt(CFG);
  assert.match(
    p,
    new RegExp(
      `Before proposing anything, copy the line that starts with ${DIAGNOSIS_MARKER}`,
    ),
  );
  assert.ok(p.includes(OPERATOR_LABEL));
  assert.ok(
    p.indexOf(DIAGNOSIS_MARKER) < p.indexOf(treatCommand(CFG, ["<ids>"])),
  );
});

// --- Panel states ---------------------------------------------------------------

test("panel states: no session, running, awaiting approval, diagnosed, treated", async () => {
  const idle = createLiveTreatment(createGateway(fakeGateway().api));
  assert.equal(panelStatus(idle.getState()), "no-session");

  const quiet = await started({ silent: true });
  assert.equal(panelStatus(quiet.live.getState()), "running");

  const { live } = await started();
  assert.equal(panelStatus(live.getState()), "awaiting-approval");
  await live.approve(live.getState().pending[0]!.key);
  // the dry run printed the diagnosis; the apply command waits
  assert.ok(live.getState().diagnosis);
  assert.equal(panelStatus(live.getState()), "awaiting-approval");
  const rejectFlow = await started();
  await rejectFlow.live.approve(rejectFlow.live.getState().pending[0]!.key);
  await rejectFlow.live.reject(rejectFlow.live.getState().pending[0]!.key);
  assert.equal(panelStatus(rejectFlow.live.getState()), "diagnosed");

  await live.approve(live.getState().pending[0]!.key);
  assert.equal(panelStatus(live.getState()), "treated");
});

test("the live entry follows the patient typed into the panel, not a built-in dataset", async () => {
  const other: LiveConfig = { ...CFG, target: "/work/patients/other-app" };
  const f = fakeGateway({
    dryRunHead: diagnosisLine({
      target: other.target,
      targetName: "other-app",
    }),
  });
  // the fake asks for the configured dry run of CFG; point it at `other`
  const live = createLiveTreatment(createGateway(f.api));
  await live.connect();
  await live.start(other);
  assert.equal(
    liveEntryView(live.getState()).tabLabel,
    "Live session: other-app",
  );
  const row = f.rows.find((r) => r.role === "permission")!;
  row.meta.tool_input = JSON.stringify({ command: treatCommand(other) });
  await live.refresh();
  await live.approve(live.getState().pending[0]!.key);
  const v = liveEntryView(live.getState());
  assert.equal(v.tabLabel, "Live diagnosis: other-app");
  assert.equal(v.targetPath, other.target);
  assert.equal(v.diagnosis?.verdictKey, "conditional");
  assert.equal(v.timestamp, "2026-11-21T01:00:00.000Z");
  assert.equal(v.operator, "wall-doctor diagnostician");
  // a diagnosis printed for another patient than the configured one is not shown
  const g = await started({
    dryRunHead: diagnosisLine({ target: other.target }),
  });
  await g.live.approve(g.live.getState().pending[0]!.key);
  assert.equal(g.live.getState().diagnosis, undefined);
  assert.equal(g.live.getState().ignoredDiagnoses, 1);
  assert.equal(
    liveEntryView(g.live.getState()).tabLabel,
    "Live session: dead-memo-cli",
  );
});

test("barrier breakdown by kind, split by who can fix them", () => {
  const d = parseDiagnosisLine(diagnosisLine())!;
  assert.deepEqual(barrierKindRows(d), [
    { id: "C2", count: 2, auto: 2, human: 0 },
    { id: "R3", count: 1, auto: 0, human: 1 },
  ]);
  const view = liveEntryView({
    ...createLiveTreatment(null).getState(),
  });
  assert.equal(view.tabLabel, "Live session");
  assert.equal(view.discardable, false);
});

// --- Reattach after a remount (Issue #71) and Discard ------------------------------

test("a remounted page picks the session up again from the saved record, without a new session", async () => {
  const store = memorySessionStore();
  const f = fakeGateway();
  const first = createLiveTreatment(createGateway(f.api), undefined, store);
  await first.connect();
  await first.start(CFG);
  await first.approve(first.getState().pending[0]!.key);
  await first.approve(first.getState().pending[0]!.key);
  assert.equal(panelStatus(first.getState()), "treated");
  const creates = () =>
    f.calls.filter((c) => c.method === "POST" && c.path === GATEWAY_PATHS.slots)
      .length;
  assert.equal(creates(), 1);

  const second = createLiveTreatment(createGateway(f.api), undefined, store);
  await second.connect();
  const s = second.getState();
  assert.equal(s.reattached, true);
  assert.equal(s.slot, "s1");
  assert.deepEqual(s.config, CFG);
  assert.equal(s.decisions.length, 2);
  assert.ok(s.diagnosis, "diagnosis rebuilt from the slot history");
  assert.ok(s.live, "the measured result still binds to the saved decision");
  assert.equal(creates(), 1, "no second session");
});

test("discard removes the live entry and its saved record, and sends nothing", async () => {
  const store = memorySessionStore();
  const f = fakeGateway();
  const live = createLiveTreatment(createGateway(f.api), undefined, store);
  await live.connect();
  await live.start(CFG);
  await live.approve(live.getState().pending[0]!.key);
  assert.ok(store.load());
  assert.equal(liveEntryView(live.getState()).discardable, true);
  const calls = f.calls.length;
  const rows = structuredClone(f.rows);
  live.discard();
  assert.equal(f.calls.length, calls, "no Gateway call");
  assert.deepEqual(f.rows, rows, "the session itself is untouched");
  assert.equal(store.load(), null);
  const s = live.getState();
  assert.equal(panelStatus(s), "no-session");
  assert.equal(s.diagnosis, undefined);
  assert.equal(s.config, undefined);
  assert.equal(s.connection, "connected");
  assert.equal(liveEntryView(s).tabLabel, "Live session");
  // a page loaded after the discard has nothing to pick up
  const next = createLiveTreatment(createGateway(f.api), undefined, store);
  await next.connect();
  assert.equal(panelStatus(next.getState()), "no-session");
  // a refresh after the discard does not bring the entry back
  await live.refresh();
  assert.equal(live.getState().slot, undefined);
});

test("saved records are validated; a tampered one is ignored", () => {
  const ok = {
    v: 1,
    slot: "s1",
    config: CFG,
    startedAt: "2026-11-21T00:00:00.000Z",
    decisions: [],
  };
  assert.deepEqual(parseSavedSession(JSON.stringify(ok)), ok);
  assert.equal(parseSavedSession("{"), null);
  assert.equal(parseSavedSession({ ...ok, v: 2 }), null);
  assert.equal(
    parseSavedSession({
      ...ok,
      config: { ...CFG, copyDir: `${CFG.target}/c` },
    }),
    null,
  );
  assert.equal(
    parseSavedSession({ ...ok, config: { ...CFG, target: "/a;rm -rf /" } }),
    null,
  );
  assert.equal(
    parseSavedSession({ ...ok, decisions: [{ key: "x", decision: "maybe" }] }),
    null,
  );
});

test("the Web Storage store keeps one key and degrades to nothing when storage fails", () => {
  const m = new Map<string, string>();
  const storage = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
  const st = storageSessionStore(storage);
  const rec = {
    v: 1 as const,
    slot: "s1",
    config: CFG,
    startedAt: "t",
    decisions: [],
  };
  st.save(rec);
  assert.deepEqual([...m.keys()], [SESSION_STORE_KEY]);
  assert.deepEqual(st.load(), rec);
  st.clear();
  assert.equal(m.size, 0);
  const broken = storageSessionStore({
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
    removeItem: () => {
      throw new Error("blocked");
    },
  });
  assert.equal(broken.load(), null);
  broken.save(rec);
  broken.clear();
  assert.equal(storageSessionStore(null).load(), null);
});

test("after reattach, a saved decision whose request is still pending is dropped and the card shows", async () => {
  const store = memorySessionStore();
  const f = fakeGateway();
  const first = createLiveTreatment(createGateway(f.api), undefined, store);
  await first.connect();
  await first.start(CFG);
  const dry = first.getState().pending[0]!;
  await first.approve(dry.key);
  assert.equal(store.load()!.decisions.length, 1);

  // The same request (id + mid) is pending again: the decision never took
  // effect, or the Gateway re-issued it after a restart.
  const row = f.rows.find(
    (r) => r.role === "permission" && r.meta.mid === dry.approval.mid,
  )!;
  delete row.meta.resolved;

  const second = createLiveTreatment(createGateway(f.api), undefined, store);
  await second.connect();
  const s = second.getState();
  assert.equal(s.reattached, true);
  assert.ok(
    s.pending.some((p) => p.key === dry.key),
    "the re-issued card is shown",
  );
  assert.ok(
    !s.decisions.some((d) => d.key === dry.key),
    "stale decision dropped",
  );
  assert.ok(!store.load()!.decisions.some((d) => d.key === dry.key));
  // it can be decided again from the page
  await second.approve(dry.key);
  assert.ok(second.getState().decisions.some((d) => d.key === dry.key));
});

test("a decision sent from this page still hides its card until the Gateway marks it resolved", async () => {
  const f = fakeGateway();
  const live = createLiveTreatment(createGateway(f.api));
  await live.connect();
  await live.start(CFG);
  const dry = live.getState().pending[0]!;
  await live.approve(dry.key);
  const row = f.rows.find(
    (r) => r.role === "permission" && r.meta.mid === dry.approval.mid,
  )!;
  delete row.meta.resolved; // the Gateway has not caught up yet
  await live.refresh();
  assert.ok(!live.getState().pending.some((p) => p.key === dry.key));
  assert.ok(live.getState().decisions.some((d) => d.key === dry.key));
});

test("after reattach, a restored decision on a slot-list-only approval that is still pending shows its card again", async () => {
  const store = memorySessionStore();
  const posts: { path: string; body: unknown }[] = [];
  // The approval is visible only in the slot list (no history row), and the
  // Gateway never processes the decision: it stays pending.
  const slotRows = [
    {
      key: "s1",
      pending_approval_info: {
        origin: "native",
        request_id: "9",
        request_mid: "m9",
        tool: `Running: ${treatCommand(CFG)}`,
        tool_input: JSON.stringify({ command: treatCommand(CFG) }),
        tool_kind: "execute",
      },
    },
  ];
  const api: ApiClient = {
    async get<T>(path: string) {
      if (path === GATEWAY_PATHS.slots) return structuredClone(slotRows) as T;
      if (path.startsWith(GATEWAY_PATHS.slot("s1")))
        return { messages: [{ role: "user", content: "go" }] } as T;
      throw new Error(`API 404: ${path}`);
    },
    async post<T>(path: string, body?: unknown) {
      posts.push({ path, body });
      if (path === GATEWAY_PATHS.slots) return { key: "s1" } as T;
      return undefined as T;
    },
  };
  const first = createLiveTreatment(createGateway(api), undefined, store);
  await first.connect();
  await first.start(CFG);
  const card = first.getState().pending[0]!;
  assert.equal(card.approval.source, "slot-list");
  assert.equal(card.approval.decidable, true);
  // never approvable (no tool identity), but it can be rejected
  assert.equal(card.command.approvable, false);
  await first.reject(card.key);
  assert.equal(first.getState().pending.length, 0, "hidden on this page");
  assert.equal(store.load()!.decisions.length, 1);

  const second = createLiveTreatment(createGateway(api), undefined, store);
  await second.connect();
  const s = second.getState();
  assert.equal(s.reattached, true);
  assert.ok(
    s.pending.some((p) => p.key === card.key),
    "card shows again",
  );
  assert.equal(s.decisions.length, 0);
  assert.equal(store.load()!.decisions.length, 0);
});
