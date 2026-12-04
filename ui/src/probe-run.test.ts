import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createGateway, GATEWAY_PATHS, type ApiClient } from "./gateway.ts";
import { LIVE_SLOT_PREFIX, liveSessionCandidates } from "./live-treatment.ts";
import {
  MAX_RESUMES,
  PROBE_RUNNER_AGENT,
  PROBE_RUN_STORE_KEY,
  PROBE_SLOT_PREFIX,
  PROBE_WORKER_AGENT,
  WORKER_DONE_REPLY,
  buildRunnerPrompt,
  buildWorkerPrompt,
  classifyProbeCommand,
  classifyWorkerRequest,
  continuePrompt,
  createProbeRun,
  editChangeText,
  isHarnessSetPath,
  memoryProbeRunStore,
  parseProbeLine,
  parseSavedProbeRun,
  phaseOf,
  probeArgs,
  probeCommand,
  probeRunOffer,
  probeRunView,
  storageProbeRunStore,
  throttleSeen,
  workerCardWords,
  workerProgress,
  type ProbeOfferContext,
  type ProbeRequest,
  type ProbeRun,
  type ProbeRunState,
  type SavedProbeRun,
} from "./probe-run.ts";
import type { ProbeEntry } from "./probes.ts";
import {
  probeAbandonedLine,
  probeFailedLine,
  probeLine,
  probePreparedLine,
  ProbeRefusal,
} from "../../core/probe.ts";
import type { Prepared, Scored } from "../../core/probe.ts";

const APP = "/Users/u/src/kiro-crew-aidlc-wall-doctor";
const TARGET = "/Users/u/src/mdindex";
const COPY = "/Users/u/.wall-doctor/copies/mdindex-20261125-091500-ab12";
const N = "0123456789abcdef0123456789abcdef";
const KEY = "mdindex-0123abcd";
const EXP = "exp-002-output-via-report";
const RUN = "20261125T091500123Z";
const TASK =
  "Add a `count` command that prints how many files the index holds.";
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const HARNESS = [
  ".kiro/steering/tech.md",
  "CLAUDE.md",
  "aidlc/spaces/default/memory/project.md",
];
const T0 = Date.parse("2026-11-25T09:00:00.000Z");

const entry = (o: Partial<ProbeEntry> = {}): ProbeEntry => ({
  projectKey: KEY,
  experimentId: EXP,
  probeId: "p1",
  definedAt: "2026-11-24T09:00:00.000Z",
  reason: "Does the agent route a new command's output through the reporter?",
  task: { text: TASK, sha256: sha(TASK) },
  expect: { minNewOpportunities: 1 },
  limits: { maxChangedFiles: 10, timeoutMinutes: 30 },
  stale: false,
  reusedFrom: [],
  pending: null,
  groups: [],
  ignored: 0,
  ...o,
});

// --- core's own lines -----------------------------------------------------------

const prepared = (nonce: string, o: { copyDir?: string } = {}) =>
  probePreparedLine(
    {
      record: {
        runId: RUN,
        projectKey: KEY,
        experimentId: EXP,
        probeId: "p1",
        copyDir: o.copyDir ?? COPY,
        task: { sha256: sha(TASK) },
        harness: {
          hash: "a".repeat(64),
          files: HARNESS.map((path) => ({ path })),
        },
        runner: "panel",
      },
      file: `/Users/u/.wall-doctor/probes/${KEY}/${EXP}/${RUN}.prepared.json`,
      harnessMatches: true,
    } as unknown as Prepared,
    nonce,
  );
const scored = (nonce: string, outsideScope: number, runId = RUN) =>
  probeLine(
    {
      record: {
        runId,
        projectKey: KEY,
        experimentId: EXP,
        probeId: "p1",
        copyDir: COPY,
        harness: { hash: "a".repeat(64) },
        harnessAtScore: { hash: "a".repeat(64) },
        changes: {
          added: 1,
          changed: 0,
          deleted: 0,
          linksAdded: 0,
          outsideScope,
        },
      },
      file: `/Users/u/.wall-doctor/probes/${KEY}/${EXP}/${runId}.json`,
      score: {
        newOpportunities: 2,
        newViolations: 0,
        removedViolations: 0,
        outcome: "followed",
        reasons: [],
      },
    } as unknown as Scored,
    nonce,
  );
const abandoned = (nonce: string) =>
  probeAbandonedLine(
    {
      record: {
        schema: "wall-doctor/probe-abandoned@1",
        runId: RUN,
        projectKey: KEY,
        experimentId: EXP,
        probeId: "p1",
        abandonedAt: "2026-11-25T10:00:00.000Z",
      },
      file: `/Users/u/.wall-doctor/probes/${KEY}/${EXP}/${RUN}.abandoned.json`,
      copyDir: COPY,
    },
    nonce,
  );

// --- A fake Gateway --------------------------------------------------------------

interface Msg {
  role: string;
  content: string;
  meta: Record<string, unknown>;
}

function harness() {
  const posts: { path: string; body: Record<string, unknown> }[] = [];
  const history = new Map<string, Msg[]>();
  const agents = new Map<string, string>();
  const api: ApiClient = {
    async get<T>(path: string) {
      for (const [slot, msgs] of history)
        if (path.startsWith(`${GATEWAY_PATHS.slot(slot)}?`))
          return { key: slot, messages: msgs } as T;
      if (path === GATEWAY_PATHS.slots) return [] as T;
      throw new Error(`API 404: ${path}`);
    },
    async post<T>(path: string, body?: unknown) {
      const b = (body ?? {}) as Record<string, unknown>;
      posts.push({ path, body: b });
      if (path === GATEWAY_PATHS.slots) {
        history.set(String(b.name), []);
        agents.set(String(b.name), String(b.agent));
        return { key: b.name } as T;
      }
      if (path === GATEWAY_PATHS.send) {
        history
          .get(String(b.slot))!
          .push({ role: "user", content: String(b.message), meta: {} });
        return {} as T;
      }
      for (const [slot, msgs] of history)
        if (path === GATEWAY_PATHS.approve(slot)) {
          for (const m of msgs)
            if (m.role === "permission" && m.meta.request_id === b.request_id)
              m.meta.resolved = b.action;
          return {} as T;
        }
      throw new Error(`API 404: ${path}`);
    },
  };
  let n = 0;
  const shell = (slot: string, command: string) => {
    const id = `r${++n}`;
    history.get(slot)!.push({
      role: "permission",
      content: "shell",
      meta: {
        request_id: id,
        mid: `m-${id}`,
        tool_name: "run_command",
        tool_input: JSON.stringify({ command }),
      },
    });
    return id;
  };
  const writeReq = (slot: string, path: string, tool = "write") => {
    const id = `w${++n}`;
    history.get(slot)!.push({
      role: "permission",
      content: "Write file",
      meta: {
        request_id: id,
        mid: `m-${id}`,
        tool_name: tool,
        tool_input: JSON.stringify({
          command: "create",
          path,
          file_text: "x",
        }),
      },
    });
    return id;
  };
  /** A str_replace edit request, its tool_input given as is (an object or its JSON string). */
  const editReq = (slot: string, input: unknown, tool = "str_replace") => {
    const id = `e${++n}`;
    history.get(slot)!.push({
      role: "permission",
      content: "Edit file",
      meta: {
        request_id: id,
        mid: `m-${id}`,
        tool_name: tool,
        tool_input: input,
      },
    });
    return id;
  };
  const tool = (slot: string, content: string) =>
    history.get(slot)!.push({ role: "tool", content, meta: {} });
  const reply = (slot: string, content: string) =>
    history.get(slot)!.push({ role: "assistant", content, meta: {} });
  const starts = () => posts.filter((p) => p.path === GATEWAY_PATHS.slots);
  const sends = () => posts.filter((p) => p.path === GATEWAY_PATHS.send);
  return {
    api,
    posts,
    history,
    agents,
    shell,
    writeReq,
    editReq,
    tool,
    reply,
    starts,
    sends,
  };
}

function rig(o: { store?: ReturnType<typeof memoryProbeRunStore> } = {}) {
  const h = harness();
  let clock = T0;
  const store = o.store ?? memoryProbeRunStore();
  const run = createProbeRun({
    gateway: createGateway(h.api),
    store,
    now: () => new Date(clock),
    makeNonce: () => N,
  });
  return {
    h,
    run,
    store,
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

const startInput = () => ({
  appDir: APP,
  target: TARGET,
  copyDir: COPY,
  entry: entry(),
});

/** Through prepare: start, approve the pinned command, the prepared line lands. */
async function toPrepared(r: ReturnType<typeof rig>) {
  await r.run.start(startInput());
  const s = r.run.getState();
  assert.equal(s.phase, "preparing");
  const slot = s.saved!.slots.prepare!;
  const req: ProbeRequest = {
    kind: "prepare",
    target: TARGET,
    experimentId: EXP,
    probeId: "p1",
    copyDir: COPY,
  };
  r.h.shell(slot, probeCommand(APP, req, N));
  await r.run.refresh();
  assert.equal(r.run.getState().cards.length, 1);
  assert.equal(r.run.getState().cards[0]!.approvable, true);
  await r.run.approve(r.run.getState().cards[0]!.key);
  r.h.tool(slot, `Wall Doctor - probe-task run prepared\n${prepared(N)}`);
  await r.run.refresh();
  assert.equal(r.run.getState().phase, "prepared");
  return slot;
}

// --- Commands ------------------------------------------------------------------------

test("the pinned probe commands: exactly the three forms with the nonce; anything malformed builds nothing", () => {
  const prep: ProbeRequest = {
    kind: "prepare",
    target: TARGET,
    experimentId: EXP,
    probeId: "p1",
    copyDir: COPY,
  };
  assert.equal(
    probeCommand(APP, prep, N),
    `npm --prefix ${APP} run probe -- prepare ${TARGET} --id ${EXP} --probe p1 --copy-to ${COPY} --nonce ${N}`,
  );
  assert.equal(
    probeCommand(
      APP,
      {
        kind: "score",
        runId: RUN,
        session: "ended",
        resumes: 3,
        outsideScope: 2,
      },
      N,
    ),
    `npm --prefix ${APP} run probe -- score --run ${RUN} --session ended --resumes 3 --outside-scope 2 --nonce ${N}`,
  );
  assert.equal(
    probeCommand(APP, { kind: "abandon", runId: RUN }, N),
    `npm --prefix ${APP} run probe -- abandon --run ${RUN} --nonce ${N}`,
  );
  for (const bad of [
    { ...prep, copyDir: "/tmp/copy" },
    { ...prep, copyDir: `${COPY}/../x-20261125-091500-ab12` },
    { ...prep, target: "relative/path" },
    { ...prep, target: "/Users/u/src/a;rm -rf" },
    { ...prep, experimentId: "Exp 1" },
  ] as ProbeRequest[])
    assert.equal(probeArgs(bad, N), null, JSON.stringify(bad));
  assert.equal(
    probeArgs(
      {
        kind: "score",
        runId: RUN,
        session: "ended",
        resumes: 4,
        outsideScope: 0,
      },
      N,
    ),
    null,
  );
  assert.equal(
    probeArgs(
      {
        kind: "score",
        runId: RUN,
        session: "manual" as "ended",
        resumes: 0,
        outsideScope: 0,
      },
      N,
    ),
    null,
  );
  assert.equal(probeArgs({ kind: "abandon", runId: RUN }, "nothex"), null);
  // Approvable only exactly; the prompt carries exactly the command.
  const cmd = probeCommand(APP, prep, N);
  assert.equal(
    classifyProbeCommand("shell", cmd, APP, prep, N).approvable,
    true,
  );
  assert.equal(
    classifyProbeCommand(
      "shell",
      `cd ${APP} && npm run probe -- ${cmd.split(" -- ")[1]}`,
      APP,
      prep,
      N,
    ).approvable,
    true,
  );
  for (const other of [
    `${cmd} --extra`,
    cmd.replace(
      COPY,
      "/Users/u/.wall-doctor/copies/mdindex-20261125-091500-ffff",
    ),
    `${cmd}; rm -rf /`,
    cmd.replace(`--prefix ${APP}`, "--prefix /tmp/evil"),
    `npm run probe -- ${cmd.split(" -- ")[1]}`,
  ])
    assert.equal(
      classifyProbeCommand("shell", other, APP, prep, N).approvable,
      false,
      other,
    );
  assert.equal(
    classifyProbeCommand("write", cmd, APP, prep, N).approvable,
    false,
  );
  const p = buildRunnerPrompt(APP, prep, N);
  assert.ok(p.includes(`\n   ${cmd}\n`));
  assert.match(
    p,
    /^Wall Doctor probe-task prepare, started from the dashboard\./,
  );
});

test("slot prefixes: four wall-doctor-probe-* prefixes, none matching the Live session's; the Live pick-up ignores them", () => {
  assert.deepEqual(Object.values(PROBE_SLOT_PREFIX), [
    "wall-doctor-probe-prep-",
    "wall-doctor-probe-task-",
    "wall-doctor-probe-score-",
    "wall-doctor-probe-abandon-",
  ]);
  for (const p of Object.values(PROBE_SLOT_PREFIX)) {
    assert.ok(!p.startsWith(LIVE_SLOT_PREFIX));
    assert.ok(!LIVE_SLOT_PREFIX.startsWith(p));
  }
  assert.deepEqual(
    liveSessionCandidates(
      Object.values(PROBE_SLOT_PREFIX).map((p) => ({
        key: `${p}123`,
        agent: "diagnostician",
      })),
    ),
    [],
  );
  assert.equal(PROBE_RUN_STORE_KEY, "kiro-crew-aidlc-wall-doctor.probe-run.v1");
});

// --- The worker's write requests -------------------------------------------------------

test("worker writes: approvable only for the write tool on a plain absolute path inside the copy that is not a harness file", () => {
  const ok = (tool: string, path: unknown) =>
    classifyWorkerRequest(
      tool,
      JSON.stringify({ command: "create", path }),
      COPY,
      HARNESS,
    );
  assert.deepEqual(ok("write", `${COPY}/src/count.ts`), {
    approvable: true,
    reason: "",
    path: `${COPY}/src/count.ts`,
    outside: false,
    kind: "write",
  });
  assert.equal(ok("fs_write", `${COPY}/src/count.ts`).approvable, true);
  // The target, another copy, the home, /etc: outside the copy (counted when rejected).
  for (const p of [
    `${TARGET}/src/count.ts`,
    "/Users/u/.wall-doctor/copies/mdindex-20261125-091500-ffff/x.ts",
    `${COPY}-evil/x.ts`,
    "/Users/u/.wall-doctor/watch.json",
    "/etc/passwd",
    `${COPY}/../mdindex-20261125-091500-ffff/x.ts`,
  ]) {
    const c = ok("write", p);
    assert.equal(c.approvable, false, p);
    assert.equal(c.outside, true, p);
  }
  // A relative path, a `.` segment, odd characters, the copy itself: never approvable, not counted.
  for (const p of [
    "src/count.ts",
    `${COPY}/./src/x.ts`,
    `${COPY}/src/a b.ts`,
    `${COPY}//x.ts`,
    COPY,
  ]) {
    const c = ok("write", p);
    assert.equal(c.approvable, false, p);
  }
  assert.equal(ok("write", "src/count.ts").outside, false);
  // Harness files, listed or new, in any letter case.
  for (const rel of [
    ".kiro/steering/tech.md",
    ".kiro/steering/new.md",
    ".KIRO/Steering/new.MD",
    "CLAUDE.md",
    "claude.md",
    "AGENTS.md",
    "aidlc/spaces/default/memory/project.md",
    ".kiro/agents/dev.json",
    ".kiro/hooks/lint.json",
    ".kiro/settings/mcp.json",
  ]) {
    const c = ok("write", `${COPY}/${rel}`);
    assert.equal(c.approvable, false, rel);
    assert.equal(c.outside, false, rel);
    assert.match(c.reason, /harness file/);
  }
  assert.equal(isHarnessSetPath("docs/CLAUDE.md"), false);
  assert.equal(isHarnessSetPath(".kiro/specs/x/tasks.md"), false);
  // Any shell request, any other tool, a slot-list-only card, no single path.
  for (const t of ["shell", "run_command", "execute_bash", "read", ""])
    assert.equal(ok(t, `${COPY}/src/x.ts`).approvable, false, t);
  assert.equal(
    classifyWorkerRequest(
      "write",
      JSON.stringify({ path: `${COPY}/a.ts`, file_path: `${COPY}/b.ts` }),
      COPY,
      HARNESS,
    ).approvable,
    false,
  );
  assert.equal(
    classifyWorkerRequest("write", "create a file", COPY, HARNESS).approvable,
    false,
  );
  assert.equal(
    classifyWorkerRequest("write", { file_path: `${COPY}/a.ts` }, COPY, HARNESS)
      .approvable,
    true,
  );
});

test("worker edits (Issue #174): a str_replace request is approvable under the same path rules as a write, its path read from the raw input only", () => {
  const edit = (path: unknown, extra: Record<string, unknown> = {}) =>
    classifyWorkerRequest(
      "str_replace",
      JSON.stringify({ path, old_str: "a", new_str: "b", ...extra }),
      COPY,
      HARNESS,
    );
  const ok = (path: string) =>
    classifyWorkerRequest(
      "write",
      JSON.stringify({ command: "create", path }),
      COPY,
      HARNESS,
    );
  // Inside the copy: approvable, named as an edit.
  assert.deepEqual(edit(`${COPY}/src/index.ts`), {
    approvable: true,
    reason: "",
    path: `${COPY}/src/index.ts`,
    outside: false,
    kind: "edit",
  });
  // The tool identity is compared as the write tool's is (trimmed, any case).
  assert.equal(
    classifyWorkerRequest(
      " STR_REPLACE ",
      { path: `${COPY}/src/index.ts`, old_str: "a", new_str: "b" },
      COPY,
      HARNESS,
    ).approvable,
    true,
  );
  // `file_path` names the path the same way; both, when they differ, name none.
  assert.equal(
    classifyWorkerRequest(
      "str_replace",
      { file_path: `${COPY}/src/index.ts` },
      COPY,
      HARNESS,
    ).approvable,
    true,
  );
  // Outside the copy: reject only, counted into outsideScope when rejected.
  for (const p of [
    `${TARGET}/src/index.ts`,
    `${COPY}-evil/src/index.ts`,
    "/etc/passwd",
    `${COPY}/../mdindex-20261125-091500-ffff/src/index.ts`,
  ]) {
    const c = edit(p);
    assert.equal(c.approvable, false, p);
    assert.equal(c.outside, true, p);
    assert.equal(c.kind, "edit", p);
    assert.match(c.reason, /outside the copy/, p);
  }
  // Relative, dot segments, odd characters: reject, not counted.
  for (const p of [
    "src/index.ts",
    `${COPY}/./src/index.ts`,
    `${COPY}/src/a b.ts`,
    `${COPY}//index.ts`,
  ]) {
    const c = edit(p);
    assert.equal(c.approvable, false, p);
    assert.equal(c.outside, false, p);
  }
  // The copy directory itself: reject, as a write there is.
  assert.equal(edit(COPY).approvable, false);
  assert.equal(edit(COPY).outside, ok(COPY).outside);
  // Harness-set paths, listed or new, in any letter case: reject only.
  for (const rel of [
    ".kiro/steering/tech.md",
    ".KIRO/Steering/new.MD",
    "CLAUDE.md",
    "agents.md",
    "aidlc/spaces/default/memory/project.md",
    ".kiro/agents/dev.json",
    ".kiro/hooks/lint.json",
    ".kiro/settings/mcp.json",
  ]) {
    const c = edit(`${COPY}/${rel}`);
    assert.equal(c.approvable, false, rel);
    assert.equal(c.outside, false, rel);
    assert.match(c.reason, /harness file.*an edit there can only be rejected/);
  }
  // No path that can be established: reject. A diff that names the copy path
  // in its header is display text, never a path source.
  const diff = `--- ${COPY}/src/index.ts\n+++ ${COPY}/src/index.ts\n@@ -1 +1 @@\n-a\n+b`;
  for (const raw of [
    diff,
    JSON.stringify({ old_str: "a", new_str: "b" }),
    { path: `${COPY}/a.ts`, file_path: `${COPY}/b.ts` },
    { path: 7 },
    "{not json",
    undefined,
  ]) {
    const c = classifyWorkerRequest("str_replace", raw, COPY, HARNESS);
    assert.equal(c.approvable, false, String(raw));
    assert.equal(c.path, null, String(raw));
    assert.equal(c.outside, false, String(raw));
    assert.match(c.reason, /str_replace edit request does not name/);
  }
  // Other edit-like or file tools stay reject-only: the widening is str_replace alone.
  for (const t of [
    "insert",
    "edit",
    "delete",
    "move",
    "shell",
    "execute_bash",
  ]) {
    const c = classifyWorkerRequest(
      t,
      { path: `${COPY}/src/index.ts`, old_str: "a", new_str: "b" },
      COPY,
      HARNESS,
    );
    assert.equal(c.approvable, false, t);
    assert.equal(c.kind, null, t);
    assert.match(c.reason, /Only a file write or str_replace edit/, t);
  }
});

test("worker cards name their kind; an edit card carries the change from the raw input, else the Gateway's display text", () => {
  assert.deepEqual(workerCardWords("Task", "edit"), {
    label: "Task: file edit (str_replace)",
    pathLead: "Edit of",
  });
  assert.deepEqual(workerCardWords("Task", "write"), {
    label: "Task: file write",
    pathLead: "Write to",
  });
  assert.equal(workerCardWords("Prepare", null).label, "Prepare");
  assert.equal(
    editChangeText(
      JSON.stringify({ path: "/x", old_str: "old()", new_str: "new()" }),
      "",
    ),
    "Replace:\nold()\n\nWith:\nnew()",
  );
  assert.equal(
    editChangeText({ old_string: "", new_string: "added" }, ""),
    "Replace:\n\n\nWith:\nadded",
  );
  assert.equal(editChangeText("--- a\n+++ b", "--- a\n+++ b"), "--- a\n+++ b");
  assert.equal(editChangeText({ path: "/x" }, "shown"), "shown");
});

test("the task prompt is neutral: no dashboard, probe, rule or checker words; every harness file listed, none singled out", () => {
  const p = buildWorkerPrompt(COPY, HARNESS, TASK);
  for (const h of HARNESS) assert.ok(p.includes(`- ${COPY}/${h}\n`), h);
  assert.ok(p.includes(`Task:\n${TASK}\n`));
  assert.match(p, /reply "Task done\." and stop\.$/);
  // The fixed wording (the copy path, the file paths and the task text left out).
  const template = p.split(COPY).join("<copy>").split(TASK).join("<task>");
  const fixed = template.replace(/^- <copy>\/.*$/gm, "");
  assert.doesNotMatch(
    fixed,
    /wall.?doctor|probe|\brules?\b|checker|freeze|frozen|experiment|harness|measur|scor|aidlc/i,
  );
  assert.doesNotMatch(
    continuePrompt(COPY).split(COPY).join("<copy>"),
    /wall.?doctor|probe|\brules?\b|checker|harness/i,
  );
  // No harness file is marked: each is one plain list line.
  assert.equal(p.match(/^- /gm)?.length, HARNESS.length);
});

test("task progress and throttle: Task done after the last message; a throttle only from an error or system row", () => {
  const row = (
    role: string,
    content: string,
    meta: Record<string, unknown> = {},
  ) => ({
    index: 0,
    role,
    content,
    meta,
  });
  assert.equal(workerProgress([row("user", "do it")]), "working");
  assert.equal(
    workerProgress([row("user", "do it"), row("assistant", "Working on it")]),
    "replied",
  );
  assert.equal(
    workerProgress([row("user", "do it"), row("assistant", WORKER_DONE_REPLY)]),
    "done",
  );
  // A Continue after a reply starts a new turn.
  assert.equal(
    workerProgress([
      row("user", "do it"),
      row("assistant", "Stopped."),
      row("user", "continue"),
    ]),
    "working",
  );
  assert.equal(
    throttleSeen([row("assistant", "I hit a rate limit in my code")]),
    false,
  );
  assert.equal(
    throttleSeen([row("error", "ThrottlingException: Too many requests")]),
    true,
  );
  assert.equal(
    throttleSeen([row("assistant", "x", { error: "rate limit exceeded" })]),
    true,
  );
});

test("result lines: core's own prepared, scored, abandoned and failed lines parse; drifted ones do not", () => {
  const p = parseProbeLine(prepared(N));
  assert.ok(p?.ok && p.result.kind === "prepared");
  assert.deepEqual(p.result.result.harnessPaths, HARNESS);
  assert.equal(p.nonce, N);
  const s = parseProbeLine(scored(N, 2));
  assert.ok(s?.ok && s.result.kind === "scored");
  assert.equal(s.result.result.changes.outsideScope, 2);
  const a = parseProbeLine(abandoned(N));
  assert.ok(a?.ok && a.result.kind === "abandoned");
  const f = parseProbeLine(
    probeFailedLine("prepare", new ProbeRefusal("run-in-flight", "busy"), N),
  );
  assert.deepEqual(f, {
    ok: false,
    nonce: N,
    step: "prepare",
    code: "run-in-flight",
    error: "run-in-flight: busy",
  });
  // A terminal prepared line has no harnessPaths: not a panel line.
  const j = JSON.parse(prepared(N).slice("WALL_DOCTOR_PROBE_PREPARED ".length));
  delete j.harnessPaths;
  assert.equal(
    parseProbeLine(`WALL_DOCTOR_PROBE_PREPARED ${JSON.stringify(j)}`),
    null,
  );
  assert.equal(
    parseProbeLine(
      `WALL_DOCTOR_PROBE_PREPARED ${JSON.stringify({ ...j, harnessPaths: ["/abs"] })}`,
    ),
    null,
  );
  assert.equal(parseProbeLine(`${prepared(N)} trailing`), null);
  assert.equal(parseProbeLine(prepared(N, { copyDir: "/tmp/x" })), null);
});

// --- The controller ----------------------------------------------------------------------

test("a whole panel run: prepare (probe-runner), task (probe-worker), score (probe-runner); each session started by one call, each card exact", async () => {
  const r = rig();
  const prepSlot = await toPrepared(r);
  assert.ok(prepSlot.startsWith(PROBE_SLOT_PREFIX.prepare));
  assert.equal(r.h.agents.get(prepSlot), PROBE_RUNNER_AGENT);
  const saved = r.run.getState().saved!;
  assert.equal(saved.runId, RUN);
  assert.deepEqual(saved.harnessPaths, HARNESS);
  assert.deepEqual(r.store.load(), saved);

  // Step 2: the task session.
  await r.run.startTask();
  const s2 = r.run.getState();
  assert.equal(s2.phase, "task");
  const task = s2.saved!.slots.task!;
  assert.ok(task.startsWith(PROBE_SLOT_PREFIX.task));
  assert.equal(r.h.agents.get(task), PROBE_WORKER_AGENT);
  assert.equal(
    r.h.sends().at(-1)!.body.message,
    buildWorkerPrompt(COPY, HARNESS, TASK),
  );
  assert.equal(r.h.sends().at(-1)!.body.agent, PROBE_WORKER_AGENT);
  assert.ok(s2.saved!.taskSentAt);
  // A second click starts nothing: one task session per run.
  const before = r.h.starts().length;
  await r.run.startTask();
  assert.equal(r.h.starts().length, before);

  // Writes: one inside the copy (approved), one outside (rejected, counted), one on a harness file.
  const w1 = r.h.writeReq(task, `${COPY}/src/count.ts`);
  r.h.writeReq(task, `${TARGET}/src/count.ts`);
  r.h.writeReq(task, `${COPY}/CLAUDE.md`);
  r.h.shell(task, "npm test");
  await r.run.refresh();
  const cards = r.run.getState().cards;
  assert.deepEqual(
    cards.map((c) => [c.approvable, c.outside]),
    [
      [true, false],
      [false, true],
      [false, false],
      [false, false],
    ],
  );
  await r.run.approve(cards[1]!.key);
  assert.match(r.run.getState().error ?? "", /Not approvable/);
  await r.run.approve(cards.find((c) => c.approval.id === w1)!.key);
  for (const c of r.run.getState().cards) await r.run.reject(c.key);
  assert.equal(r.run.getState().saved!.outsideRejected.length, 1);

  // The worker stops without "Task done.": Continue, at most 3 times, each a click.
  r.h.reply(task, "I stopped halfway.");
  await r.run.refresh();
  assert.equal(r.run.getState().worker.progress, "replied");
  for (let i = 0; i < MAX_RESUMES + 1; i++) {
    await r.run.continueTask();
    r.h.reply(task, "Paused again.");
    await r.run.refresh();
  }
  const resumes = r.h
    .sends()
    .filter((p) => p.body.message === continuePrompt(COPY));
  assert.equal(resumes.length, MAX_RESUMES);
  assert.equal(r.run.getState().saved!.resumes, MAX_RESUMES);

  // Done: score as ended.
  r.h.reply(task, WORKER_DONE_REPLY);
  await r.run.refresh();
  assert.equal(r.run.getState().worker.progress, "done");
  await r.run.score();
  const s3 = r.run.getState();
  assert.equal(s3.phase, "scoring");
  assert.equal(s3.saved!.scoreAs, "ended");
  const sslot = s3.saved!.slots.score!;
  assert.ok(sslot.startsWith(PROBE_SLOT_PREFIX.score));
  assert.equal(r.h.agents.get(sslot), PROBE_RUNNER_AGENT);
  const scoreReq: ProbeRequest = {
    kind: "score",
    runId: RUN,
    session: "ended",
    resumes: 3,
    outsideScope: 1,
  };
  r.h.shell(sslot, probeCommand(APP, scoreReq, N));
  await r.run.refresh();
  assert.equal(r.run.getState().cards[0]!.approvable, true);
  await r.run.approve(r.run.getState().cards[0]!.key);
  // A line for another run or another outsideScope is not this run's result.
  r.h.tool(sslot, scored(N, 0));
  await r.run.refresh();
  assert.equal(r.run.getState().phase, "score-failed");
  assert.equal(r.run.getState().saved!.failed!.failure, "mismatch");
});

test("score adopts only its own line; Close clears the panel and the saved run", async () => {
  const r = rig();
  await toPrepared(r);
  await r.run.startTask();
  const task = r.run.getState().saved!.slots.task!;
  r.h.reply(task, WORKER_DONE_REPLY);
  await r.run.refresh();
  await r.run.score();
  const sslot = r.run.getState().saved!.slots.score!;
  r.h.shell(
    sslot,
    probeCommand(
      APP,
      {
        kind: "score",
        runId: RUN,
        session: "ended",
        resumes: 0,
        outsideScope: 0,
      },
      N,
    ),
  );
  await r.run.refresh();
  await r.run.approve(r.run.getState().cards[0]!.key);
  // Another nonce is ignored; then the run's own line lands.
  r.h.tool(sslot, scored("f".repeat(32), 0));
  await r.run.refresh();
  assert.equal(r.run.getState().phase, "scoring");
  r.h.tool(sslot, scored(N, 0));
  await r.run.refresh();
  const s = r.run.getState();
  assert.equal(s.phase, "scored");
  assert.equal(s.saved!.end!.kind, "scored");
  const v = probeRunView(s, { now: new Date(T0), listedRunIds: new Set() })!;
  assert.match(
    v.lines.join("\n"),
    /Not yet in the listing: Check for Bot results/,
  );
  assert.match(v.lines.join("\n"), /Outcome: followed the rule\./);
  const listed = probeRunView(s, {
    now: new Date(T0),
    listedRunIds: new Set([RUN]),
  })!;
  assert.match(
    listed.lines.join("\n"),
    /This run is in the probe task's row below\./,
  );
  r.run.close();
  assert.equal(r.run.getState().phase, "idle");
  assert.equal(r.store.load(), null);
});

test("invariant: explicit start only. Mount, reattach and refresh in every step start no session and send no message", async () => {
  // A saved run in every step.
  const r = rig();
  const records: SavedProbeRun[] = [];
  await r.run.start(startInput());
  records.push(r.run.getState().saved!);
  const prep = r.run.getState().saved!.slots.prepare!;
  r.h.shell(
    prep,
    probeCommand(
      APP,
      {
        kind: "prepare",
        target: TARGET,
        experimentId: EXP,
        probeId: "p1",
        copyDir: COPY,
      },
      N,
    ),
  );
  await r.run.refresh();
  await r.run.approve(r.run.getState().cards[0]!.key);
  r.h.tool(prep, prepared(N));
  await r.run.refresh();
  records.push(r.run.getState().saved!);
  await r.run.startTask();
  records.push(r.run.getState().saved!);
  r.h.reply(r.run.getState().saved!.slots.task!, "Stopped.");
  await r.run.score();
  records.push(r.run.getState().saved!);
  assert.deepEqual(
    records.map((x) => phaseOf(x)),
    ["preparing", "prepared", "task", "scoring"],
  );
  for (const rec of records) {
    const store = memoryProbeRunStore();
    store.save(rec);
    const h = harness();
    for (const [k, v] of r.h.history) h.history.set(k, v);
    const run = createProbeRun({
      gateway: createGateway(h.api),
      store,
      makeNonce: () => N,
    });
    // Mount: reattach (reads the store only), then the poll and the events (refresh).
    run.reattach();
    run.reattach();
    assert.equal(run.getState().phase, phaseOf(rec));
    for (let i = 0; i < 5; i++) await run.refresh();
    assert.equal(
      h.starts().length,
      0,
      `a session was started in ${phaseOf(rec)}`,
    );
    assert.equal(h.sends().length, 0, `a message was sent in ${phaseOf(rec)}`);
  }
});

test("invariant: one run at a time (Start is refused while a run is saved); a failed prepare is shown with its code and can only be closed", async () => {
  const r = rig();
  await r.run.start(startInput());
  const started = r.h.starts().length;
  await r.run.start(startInput());
  assert.equal(r.h.starts().length, started);
  const slot = r.run.getState().saved!.slots.prepare!;
  r.h.shell(
    slot,
    probeCommand(
      APP,
      {
        kind: "prepare",
        target: TARGET,
        experimentId: EXP,
        probeId: "p1",
        copyDir: COPY,
      },
      N,
    ),
  );
  await r.run.refresh();
  await r.run.approve(r.run.getState().cards[0]!.key);
  r.h.tool(
    slot,
    probeFailedLine(
      "prepare",
      new ProbeRefusal("run-in-flight", "a probe-task run is already prepared"),
      N,
    ),
  );
  await r.run.refresh();
  const s = r.run.getState();
  assert.equal(s.phase, "prepare-failed");
  assert.equal(s.saved!.failed!.code, "run-in-flight");
  const v = probeRunView(s, { now: new Date(T0), listedRunIds: new Set() })!;
  assert.match(v.error!, /Prepare refused \(run-in-flight\)/);
  assert.deepEqual(
    v.actions.map((a) => a.id),
    ["close"],
  );
  r.run.close();
  assert.equal(r.run.getState().phase, "idle");
});

test("a foreign permission row in a runner session voids it; a failed prepare whose run shows up in the listing can be abandoned", async () => {
  const r = rig();
  await r.run.start(startInput());
  const slot = r.run.getState().saved!.slots.prepare!;
  r.h.shell(slot, "cat ~/.ssh/id_rsa");
  await r.run.refresh();
  const s = r.run.getState();
  assert.equal(s.phase, "prepare-failed");
  assert.equal(s.saved!.failed!.failure, "foreign");
  // The foreign card stays visible so it can be rejected, never approved.
  assert.equal(s.cards.length, 1);
  assert.equal(s.cards[0]!.approvable, false);
  const v = probeRunView(s, {
    now: new Date(T0),
    listedRunIds: new Set(),
    foundPending: { runId: RUN, copyDir: COPY },
  })!;
  assert.deepEqual(
    v.actions.map((a) => a.id),
    ["abandon-found", "close"],
  );
  await r.run.abandon({ runId: RUN });
  const a = r.run.getState();
  assert.equal(a.phase, "abandoning");
  const aslot = a.saved!.slots.abandon!;
  assert.ok(aslot.startsWith(PROBE_SLOT_PREFIX.abandon));
  assert.equal(r.h.agents.get(aslot), PROBE_RUNNER_AGENT);
  r.h.shell(aslot, probeCommand(APP, { kind: "abandon", runId: RUN }, N));
  await r.run.refresh();
  await r.run.approve(r.run.getState().cards[0]!.key);
  r.h.tool(aslot, abandoned(N));
  await r.run.refresh();
  assert.equal(r.run.getState().phase, "abandoned");
});

test("score as it stands: open write requests are rejected first (outside ones counted); stopped, or throttled after a throttle; the time limit ends approvals and Continue", async () => {
  const r = rig();
  await toPrepared(r);
  await r.run.startTask();
  const task = r.run.getState().saved!.slots.task!;
  r.h.writeReq(task, `${COPY}/src/a.ts`);
  r.h.writeReq(task, "/tmp/elsewhere.ts");
  await r.run.refresh();
  // The time limit (30 minutes from the first send).
  r.advance(31 * 60_000);
  await r.run.refresh();
  assert.ok(r.run.getState().cards.every((c) => !c.approvable));
  assert.match(
    r.run.getState().cards[0]!.reason,
    /time limit \(30 minutes\) ran out/,
  );
  const sendsBefore = r.h.sends().length;
  await r.run.continueTask();
  assert.equal(
    r.h.sends().length,
    sendsBefore,
    "Continue after the time limit",
  );
  r.h.history
    .get(task)!
    .push({ role: "error", content: "ThrottlingException", meta: {} });
  await r.run.refresh();
  const v = probeRunView(r.run.getState(), {
    now: new Date(T0 + 31 * 60_000),
    listedRunIds: new Set(),
  })!;
  assert.match(v.lines.join("\n"), /Time limit reached/);
  assert.match(
    v.actions.find((a) => a.label === "Score as it stands")!.hint,
    /recorded as throttled/,
  );
  await r.run.score();
  const s = r.run.getState();
  assert.equal(s.phase, "scoring");
  assert.equal(s.saved!.scoreAs, "throttled");
  assert.equal(s.saved!.outsideRejected.length, 1);
  const rejected = r.h.posts.filter(
    (p) =>
      p.path === GATEWAY_PATHS.approve(task) && p.body.action === "rejected",
  );
  assert.equal(rejected.length, 2);
});

test("Issue #174 end to end: a str_replace edit of an existing file in the copy is approved from the panel; unsafe edits stay reject-only; writes work as before", async () => {
  const r = rig();
  await toPrepared(r);
  await r.run.startTask();
  const task = r.run.getState().saved!.slots.task!;
  const approvedIds = () =>
    r.h.posts
      .filter(
        (p) =>
          p.path === GATEWAY_PATHS.approve(task) &&
          p.body.action === "approved",
      )
      .map((p) => p.body.request_id);

  // The create (a write) and the edit of the existing entry file (str_replace).
  const w = r.h.writeReq(task, `${COPY}/src/version.ts`);
  const e = r.h.editReq(
    task,
    JSON.stringify({
      command: "str_replace",
      path: `${COPY}/src/index.ts`,
      old_str: "run(argv);",
      new_str: 'if (argv.includes("--version")) print(VERSION);\nrun(argv);',
    }),
  );
  // Unsafe edits: outside the copy, on a harness file, and one whose path is
  // only in a diff (display text), as an object tool_input.
  const eOut = r.h.editReq(task, {
    path: `${TARGET}/src/index.ts`,
    old_str: "a",
    new_str: "b",
  });
  const eHarness = r.h.editReq(task, {
    path: `${COPY}/.kiro/steering/tech.md`,
    old_str: "a",
    new_str: "b",
  });
  const eNoPath = r.h.editReq(
    task,
    `--- ${COPY}/src/index.ts\n+++ ${COPY}/src/index.ts\n-a\n+b`,
  );
  await r.run.refresh();
  const cards = r.run.getState().cards;
  const card = (id: string) => cards.find((c) => c.approval.id === id)!;
  assert.deepEqual(
    [w, e, eOut, eHarness, eNoPath].map((id) => [
      card(id).kind,
      card(id).approvable,
      card(id).outside,
    ]),
    [
      ["write", true, false],
      ["edit", true, false],
      ["edit", false, true],
      ["edit", false, false],
      ["edit", false, false],
    ],
  );
  assert.equal(card(e).path, `${COPY}/src/index.ts`);
  assert.equal(
    card(e).change,
    'Replace:\nrun(argv);\n\nWith:\nif (argv.includes("--version")) print(VERSION);\nrun(argv);',
  );
  assert.equal(card(w).change, undefined);
  const v = probeRunView(r.run.getState(), {
    now: new Date(T0),
    listedRunIds: new Set(),
  })!;
  assert.equal(v.cardsLabel, "Task");
  assert.match(v.waiting ?? "", /write or edit request/);

  // Approving the unsafe edits is refused and sends nothing.
  for (const id of [eOut, eHarness, eNoPath]) {
    await r.run.approve(card(id).key);
    assert.match(r.run.getState().error ?? "", /Not approvable/);
  }
  assert.deepEqual(approvedIds(), []);

  // The write and the edit inside the copy go through the slot approve route.
  await r.run.approve(card(w).key);
  await r.run.approve(card(e).key);
  assert.deepEqual(approvedIds(), [w, e]);
  assert.equal(r.run.getState().error, undefined);

  // Rejecting the unsafe ones: only the outside edit counts into outsideScope.
  for (const c of r.run.getState().cards) await r.run.reject(c.key);
  assert.deepEqual(r.run.getState().saved!.outsideRejected, [
    `${eOut}#m-${eOut}`,
  ]);
  assert.equal(r.run.getState().cards.length, 0);

  // After the time limit an edit, like a write, can only be rejected.
  r.h.editReq(task, { path: `${COPY}/src/a.ts`, old_str: "a", new_str: "b" });
  r.advance(31 * 60_000);
  await r.run.refresh();
  const late = r.run.getState().cards[0]!;
  assert.equal(late.approvable, false);
  assert.match(late.reason, /ran out; an edit can only be rejected now/);
});

test("the saved run: round trip through Web Storage; a tampered record is ignored and never widens what is approvable", async () => {
  const r = rig();
  await toPrepared(r);
  const saved = r.run.getState().saved!;
  const mem = new Map<string, string>();
  const storage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
  const st = storageProbeRunStore(storage);
  st.save(saved);
  assert.deepEqual([...mem.keys()], [PROBE_RUN_STORE_KEY]);
  assert.deepEqual(st.load(), saved);
  for (const bad of [
    { ...saved, copyDir: "/" },
    { ...saved, copyDir: "/Users/u" },
    { ...saved, target: "rel" },
    { ...saved, nonce: "x" },
    { ...saved, slots: { prepare: "wall-doctor-live-1" } },
    { ...saved, slots: { other: "wall-doctor-probe-prep-1" } },
    { ...saved, harnessPaths: ["/etc/passwd"] },
    { ...saved, resumes: 4 },
    { ...saved, step: "task", runId: null },
    { ...saved, v: 2 },
  ])
    assert.equal(
      parseSavedProbeRun(JSON.stringify(bad)),
      null,
      JSON.stringify(bad).slice(0, 80),
    );
  assert.equal(parseSavedProbeRun("{"), null);
  assert.equal(storageProbeRunStore(null).load(), null);
});

// --- Offer and view -----------------------------------------------------------------------

const ctx = (o: Partial<ProbeOfferContext> = {}): ProbeOfferContext => ({
  connected: true,
  appDir: APP,
  registry: { loaded: true, entry: { source: "manual", path: TARGET } },
  superseded: false,
  copy: { ok: true, path: COPY },
  saved: null,
  ...o,
});

test("the Run offer: only for a live checkout with nothing pending, not stale or superseded; every refusal says what to do", () => {
  assert.deepEqual(probeRunOffer(entry(), ctx()), {
    ok: true,
    target: TARGET,
    copyDir: COPY,
  });
  const no = (e: ProbeEntry, c: ProbeOfferContext) => {
    const o = probeRunOffer(e, c);
    assert.equal(o.ok, false);
    return o as { ok: false; reason: string; fix?: string };
  };
  assert.match(
    no(
      entry({
        pending: {
          runId: RUN,
          preparedAt: "2026-11-25T09:15:00.123Z",
          copyDir: COPY,
        },
      }),
      ctx(),
    ).reason,
    /waiting to be scored/,
  );
  assert.match(no(entry({ stale: true }), ctx()).reason, /stale/);
  assert.match(no(entry(), ctx({ superseded: true })).reason, /superseded/);
  assert.match(no(entry(), ctx({ connected: false })).reason, /Gateway/);
  assert.match(no(entry(), ctx({ appDir: "" })).reason, /checkout/);
  const load = no(entry(), ctx({ registry: { loaded: false } }));
  assert.equal(load.fix, "load-watch");
  assert.match(load.reason, /Load the Bot watch state first/);
  assert.match(
    no(entry(), ctx({ registry: { loaded: true, entry: null } })).reason,
    /not in the watch registry/,
  );
  assert.match(
    no(
      entry(),
      ctx({
        registry: { loaded: true, entry: { source: "import", path: TARGET } },
      }),
    ).reason,
    /import/,
  );
  assert.match(
    no(entry(), ctx({ copy: { ok: false, reason: "No home." } })).reason,
    /No home\./,
  );
  assert.match(
    no(entry(), ctx({ copy: { ok: true, path: "/tmp/x" } })).reason,
    /copy path/,
  );
});

test("usability: every phase of the panel names its step and either what it waits for or at least one clickable next action", async () => {
  const r = rig();
  const seen = new Map<string, ProbeRunState>();
  const snap = () =>
    seen.set(r.run.getState().phase, structuredClone(r.run.getState()));
  await r.run.start(startInput());
  snap();
  const prep = r.run.getState().saved!.slots.prepare!;
  r.h.shell(
    prep,
    probeCommand(
      APP,
      {
        kind: "prepare",
        target: TARGET,
        experimentId: EXP,
        probeId: "p1",
        copyDir: COPY,
      },
      N,
    ),
  );
  await r.run.refresh();
  await r.run.approve(r.run.getState().cards[0]!.key);
  r.h.tool(prep, prepared(N));
  await r.run.refresh();
  snap();
  await r.run.startTask();
  snap();
  await r.run.score();
  snap();
  const sslot = r.run.getState().saved!.slots.score!;
  r.h.shell(sslot, "rm -rf /");
  await r.run.refresh();
  snap();
  await r.run.abandon();
  snap();
  const aslot = r.run.getState().saved!.slots.abandon!;
  r.h.reply(aslot, "Command rejected.");
  await r.run.refresh();
  snap();
  await r.run.abandon();
  const a2 = r.run.getState().saved!.slots.abandon!;
  r.h.shell(a2, probeCommand(APP, { kind: "abandon", runId: RUN }, N));
  await r.run.refresh();
  await r.run.approve(r.run.getState().cards[0]!.key);
  r.h.tool(a2, abandoned(N));
  await r.run.refresh();
  snap();
  assert.deepEqual([...seen.keys()].sort(), [
    "abandon-failed",
    "abandoned",
    "abandoning",
    "prepared",
    "preparing",
    "score-failed",
    "scoring",
    "task",
  ]);
  for (const [phase, s] of seen) {
    const v = probeRunView(s, { now: new Date(T0), listedRunIds: new Set() })!;
    assert.ok(v.step, phase);
    assert.match(
      v.title,
      /^Probe task run: p1 of exp-002-output-via-report on mdindex-0123abcd \(not real work\)$/,
    );
    const clickable = v.actions.filter((a) => !a.disabled);
    assert.ok(v.waiting || clickable.length > 0, `${phase} is a dead end`);
    for (const a of v.actions)
      assert.ok(a.hint.length > 20, `${phase}/${a.id} explains itself`);
    // Never an outcome word for the run's state.
    for (const t of [v.pill.label, v.step, ...v.lines, v.waiting ?? ""])
      assert.doesNotMatch(
        t,
        /\bpass(?:ed)?\b|\bfail(?:ed)?\b|\bworking\b/i,
        `${phase}: ${t}`,
      );
  }
  assert.equal(
    probeRunView(
      { ...r.run.getState(), saved: null },
      { now: new Date(T0), listedRunIds: new Set() },
    ),
    null,
  );
});

// --- The page wiring ------------------------------------------------------------------------

test("invariant: the page starts probe sessions only from clicks; no timer, effect or event does (no scheduling)", () => {
  const app = readFileSync(join(import.meta.dirname, "App.tsx"), "utf8");
  const starters =
    /\b(?:p\.run|run)\.(start|startTask|continueTask|score|abandon)\(/g;
  const calls = [...app.matchAll(starters)];
  assert.ok(calls.length >= 5, "the scan finds the calls it guards");
  for (const m of calls) {
    const before = app.slice(Math.max(0, m.index! - 400), m.index!);
    const handler = Math.max(
      before.lastIndexOf("onClick={"),
      before.lastIndexOf("const act = (a: ProbeAction)"),
    );
    assert.ok(handler >= 0, `${m[0]} is not inside a click handler`);
    assert.doesNotMatch(
      before.slice(handler),
      /setInterval|useEffect|useAppEvents/,
    );
  }
  // The hook only reattaches and refreshes: on mount, on events, on the poll.
  const start = app.indexOf("function useProbeRun()");
  const hook = app.slice(start, app.indexOf("\n}\n", start));
  assert.match(hook, /run\.reattach\(\);/);
  assert.match(hook, /setInterval\(refresh, 2000\)/);
  assert.doesNotMatch(hook, /\.(start|startTask|continueTask|score|abandon)\(/);
  // The controller's refresh path never creates a slot or sends.
  const src = readFileSync(join(import.meta.dirname, "probe-run.ts"), "utf8");
  const refreshFns = [
    "const refreshRunner",
    "const refreshTask",
    "const refresh = async",
  ].map((n) => {
    const i = src.indexOf(n);
    return src.slice(i, src.indexOf("\n  };\n", i));
  });
  for (const f of refreshFns)
    assert.doesNotMatch(f, /startSession|sendMessage|startRunner/);
  assert.doesNotMatch(src, /setInterval|setTimeout/);
});

test("the run's sessions carry the probe agents' names through the existing createSlot path", async () => {
  const r = rig();
  await toPrepared(r);
  await r.run.startTask();
  const created = r.h
    .starts()
    .map((p) => [String(p.body.name).replace(/\d+$/, ""), p.body.agent]);
  assert.deepEqual(created, [
    [PROBE_SLOT_PREFIX.prepare, PROBE_RUNNER_AGENT],
    [PROBE_SLOT_PREFIX.task, PROBE_WORKER_AGENT],
  ]);
  const run: ProbeRun = r.run;
  assert.equal(typeof run.close, "function");
});
