// Drift guard for the diagnostician's allowed commands (Issue #118).
//
// On device (2026-11-23, main 3774000) the agent refused two pinned commands
// the page asked it to run: "remove-import isn't one of the commands I'm
// allowed to run" and "list-checkins isn't one of the shell commands I'm
// allowed to run". The page's builders had gained the Bot-watch commands, but
// the agent's prompt (agents/diagnostician.json, where it reads its allowed
// commands from) still listed only treat, import-repo and list-imports.
//
// This test reads the real agent config and the real UI builder sources (no
// copies) and fails when a pinned npm script the page can emit, or a watch
// subcommand or flag it passes, is missing from the agent's allowed commands.
// It also fails when the allowance names anything that is not one of this
// repository's own Wall Doctor CLI scripts, or when shell stops needing
// approval.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  classifyPinnedCommand,
  pinnedCommand,
  type PinnedRequest,
} from "./watch.ts";
import { listCommand } from "./live-imports-list.ts";
import { importCommand } from "./live-import.ts";
import { treatCommand } from "./live-treatment.ts";
import {
  PROBE_MODEL,
  PROBE_RUNNER_AGENT,
  PROBE_WORKER_AGENT,
  probeCommand,
  type ProbeRequest,
} from "./probe-run.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const UI_SRC = import.meta.dirname;

const agent = JSON.parse(
  readFileSync(join(ROOT, "agents", "diagnostician.json"), "utf8"),
) as { prompt: string; tools: string[]; allowedTools: string[] };
const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
  scripts: Record<string, string>;
};

/** Each allowed command in the prompt: `npm run SCRIPT -- ARGS`. */
const allowed = [
  ...agent.prompt.matchAll(/`npm run ([a-z][a-z-]*) -- ([^`]*)`/g),
].map((m) => ({ script: m[1]!, args: m[2]!.split(/\s+/).filter(Boolean) }));
const allowedScripts = new Set(allowed.map((a) => a.script));

/** `npm --prefix APP run SCRIPT -- ARGS` → script and args. */
function parse(cmd: string): { script: string; args: string[] } {
  const m = /^npm --prefix \S+ run ([a-z][a-z-]*) -- (.+)$/.exec(cmd);
  assert.ok(m, `not a pinned npm command: ${cmd}`);
  return { script: m[1]!, args: m[2]!.split(" ") };
}

/** The flags (`--x`) and, for watch, the subcommand an emitted command needs allowed. */
function assertAllowed(cmd: string): void {
  const { script, args } = parse(cmd);
  assert.ok(
    allowedScripts.has(script),
    `the page emits "npm run ${script}" but agents/diagnostician.json does not allow it: ${cmd}`,
  );
  const forms = allowed.filter((a) => a.script === script);
  const sub = script === "watch" ? args[0] : undefined;
  const matching = sub ? forms.filter((f) => f.args[0] === sub) : forms;
  assert.ok(
    matching.length > 0,
    `the page emits "npm run watch -- ${sub}" but the agent does not allow that subcommand`,
  );
  for (const flag of args.filter((a) => a.startsWith("--"))) {
    assert.ok(
      matching.some((f) => f.args.includes(flag)),
      `the page passes ${flag} to "npm run ${script}${sub ? ` -- ${sub}` : ""}" but the agent's allowed form does not: ${cmd}`,
    );
  }
}

const APP = "/Users/u/src/kiro-crew-aidlc-wall-doctor";
const NONCE = "0123456789abcdef0123456789abcdef";

test("every pinned command the page builds is in the agent's allowed commands", () => {
  const requests: PinnedRequest[] = [
    {
      kind: "watch-add",
      path: "/Users/u/.wall-doctor/wall-doctor-imports/foo-1a2b3c4d",
      diagnosedAt: "2026-11-23T00:00:00.000Z",
    },
    { kind: "watch-set", projectKey: "foo-1a2b3c4d", watched: false },
    { kind: "watch-list" },
    { kind: "list-checkins", page: 0 },
    {
      kind: "remove-import",
      path: "/Users/u/.wall-doctor/wall-doctor-imports/foo-1a2b3c4d",
    },
  ];
  const cmds = [
    ...requests.map((r) => pinnedCommand(APP, r, NONCE)),
    listCommand(APP, NONCE),
    importCommand(APP, "https://github.com/o/foo", NONCE),
    treatCommand({ appDir: APP, target: "/Users/u/p", copyDir: "/tmp/c" }),
    treatCommand({ appDir: APP, target: "/Users/u/p", copyDir: "/tmp/c" }, [
      "t1",
      "t2",
    ]),
  ];
  for (const c of cmds) {
    assert.notEqual(c, "", "a builder refused the sample request");
    assertAllowed(c);
  }
});

/** The one UI module that emits probe-task commands, into probe-runner sessions only (Issue #51, S3b). */
const PROBE_MODULE = "probe-run.ts";

test("every npm script the UI sources can emit is allowed (catches new builders)", () => {
  // The probe module's commands go to the probe-runner, never the
  // diagnostician; they are checked against the probe-runner below.
  const sources = readdirSync(UI_SRC, { recursive: true, encoding: "utf8" })
    .filter(
      (f) => /\.tsx?$/.test(f) && !f.endsWith(".test.ts") && f !== PROBE_MODULE,
    )
    .map((f) => [f, readFileSync(join(UI_SRC, f), "utf8")] as const);
  const emitted = new Map<string, string>();
  for (const [file, text] of sources) {
    // Template-literal builders: `npm --prefix ${...} run SCRIPT`.
    for (const m of text.matchAll(
      /npm --prefix \$\{[^}]*\} run ([a-z][a-z-]*)/g,
    ))
      emitted.set(m[1]!, file);
    // Table builders (watch.ts pinnedArgs): `script: "SCRIPT"`.
    for (const m of text.matchAll(/\bscript: "([a-z][a-z-]*)"/g))
      emitted.set(m[1]!, file);
  }
  // Non-vacuous: the scan must find the builders it guards.
  for (const s of [
    "treat",
    "import-repo",
    "list-imports",
    "list-checkins",
    "watch",
    "remove-import",
  ])
    assert.ok(emitted.has(s), `scan no longer finds the ${s} builder`);
  for (const [script, file] of emitted)
    assert.ok(
      allowedScripts.has(script),
      `${file} emits "npm run ${script}" but agents/diagnostician.json does not allow it`,
    );
});

test("the allowance is exactly this repository's Wall Doctor CLI scripts", () => {
  assert.deepEqual([...allowedScripts].sort(), [
    "evaluate",
    "import-repo",
    "list-checkins",
    "list-imports",
    "record-checkin",
    "remove-import",
    "treat",
    "watch",
  ]);
  for (const s of allowedScripts)
    assert.match(
      pkg.scripts[s] ?? "",
      /^node core\/[a-z-]+\.ts$/,
      `"${s}" is not a Wall Doctor core CLI script in package.json`,
    );
  const watchSubs = allowed
    .filter((a) => a.script === "watch")
    .map((a) => a.args[0])
    .sort();
  assert.deepEqual(watchSubs, ["add", "list", "remove", "set"]);
});

test("shell still needs a human approval and no tool was added", () => {
  assert.deepEqual(agent.tools, ["read", "grep", "glob", "shell"]);
  assert.deepEqual(agent.allowedTools, ["read", "grep", "glob"]);
});

// Issue #51: `npm run freeze-rule` (S1), `npm run declare-change` (S2:
// declared-unrelated marks and model-change declarations) and `npm run
// define-probe` (S3a) are owner-run from a terminal. They must not become
// page-approvable or Bot-runnable: the agent's prompt does not list them, no
// UI source emits or names them, no agent config names them (the Bot's
// abilities are agents from agents/), and no pinned request kind approves
// them. `npm run probe -- prepare|score|abandon` is per agent since S3b
// (below): only the probe-runner lists it and only probe-run.ts emits it.
// PROBE_COMMAND finds the script as a command: "probe" alone is an ordinary
// word (gateway.ts probe(), probes.ts), so it is matched as `run probe`,
// `probe --`, a probe subcommand or a `script: "probe"` table entry.
const PROBE_COMMAND =
  /\brun probe\b|\bprobe --|\bprobe (?:prepare|score|abandon)\b|script: "probe"/;
const OWNER_ONLY: [
  script: string,
  entry: RegExp,
  sample: string,
  mentions: RegExp,
][] = [
  [
    "freeze-rule",
    /^node core\/freeze-rule-run\.ts$/,
    "/Users/u/p --id x --rule-file CLAUDE.md --rule-text t --reason r --preset output-via-report",
    /freeze-rule/,
  ],
  [
    "declare-change",
    /^node core\/declare-change-run\.ts$/,
    "unrelated /Users/u/p --id x --at 2026-12-07 --reason r",
    /declare-change/,
  ],
  [
    "declare-change",
    /^node core\/declare-change-run\.ts$/,
    "model /Users/u/p --id x --model gpt-5 --reason r",
    /declare-change/,
  ],
  [
    "define-probe",
    /^node core\/define-probe-run\.ts$/,
    "/Users/u/p --id x --probe p1 --task t --reason r",
    /define-probe/,
  ],
];

const agentConfigs = () =>
  readdirSync(join(ROOT, "agents")).map(
    (f) => [f, readFileSync(join(ROOT, "agents", f), "utf8")] as const,
  );

for (const [script, entry, sample, mentions] of OWNER_ONLY)
  test(`${script} stays owner-run: not allowed for the agent, never emitted or approved by the page (${sample.split(" ")[0]})`, () => {
    assert.match(pkg.scripts[script] ?? "", entry);
    assert.ok(!mentions.test(agent.prompt), `the agent prompt lists ${script}`);
    assert.ok(!allowedScripts.has(script));
    for (const [f, text] of agentConfigs())
      assert.ok(!mentions.test(text), `agents/${f} mentions ${script}`);
    const sources = readdirSync(UI_SRC, { recursive: true, encoding: "utf8" })
      .filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".test.ts"))
      .map((f) => [f, readFileSync(join(UI_SRC, f), "utf8")] as const);
    for (const [file, text] of sources)
      assert.ok(!mentions.test(text), `${file} mentions ${script}`);
    const cmd = `npm --prefix ${APP} run ${script} -- ${sample}`;
    // The matcher is not vacuous: it finds the command it guards.
    assert.match(cmd, mentions);
    const requests: PinnedRequest[] = [
      { kind: "watch-list" },
      { kind: "list-checkins", page: 0 },
      { kind: "watch-set", projectKey: "foo-1a2b3c4d", watched: true },
      {
        kind: "watch-add",
        path: "/Users/u/.wall-doctor/wall-doctor-imports/foo-1a2b3c4d",
        diagnosedAt: "2026-11-23T00:00:00.000Z",
      },
      {
        kind: "remove-import",
        path: "/Users/u/.wall-doctor/wall-doctor-imports/foo-1a2b3c4d",
      },
    ];
    for (const r of requests)
      assert.equal(
        classifyPinnedCommand("shell", cmd, APP, r, NONCE).approvable,
        false,
      );
  });

// Per agent (Issue #51, S3b). The app ships the diagnostician (the agent the
// Bot is given) and the two probe-task agents. Probe-task commands are
// allowed for the probe-runner only, emitted by probe-run.ts only, and never
// approvable in a diagnostician session; the probe-worker has no shell.
const readAgent = (f: string) =>
  JSON.parse(readFileSync(join(ROOT, "agents", f), "utf8")) as {
    name: string;
    model: string;
    description: string;
    prompt: string;
    tools: string[];
    allowedTools: string[];
    resources: string[];
  };
const runner = readAgent("probe-runner.json");
const worker = readAgent("probe-worker.json");
/** The probe-runner's allowed forms: `npm run probe -- SUB ARGS`. */
const runnerForms = [
  ...runner.prompt.matchAll(/`npm run ([a-z][a-z-]*) -- ([^`]*)`/g),
].map((m) => ({ script: m[1]!, args: m[2]!.split(/\s+/).filter(Boolean) }));
const RUN_ID = "20261125T091500123Z";
const PROBE_REQUESTS: ProbeRequest[] = [
  {
    kind: "prepare",
    target: "/Users/u/src/mdindex",
    experimentId: "exp-002",
    probeId: "p1",
    copyDir: "/Users/u/.wall-doctor/copies/mdindex-20261125-091500-ab12",
  },
  {
    kind: "score",
    runId: RUN_ID,
    session: "stopped",
    resumes: 2,
    outsideScope: 1,
  },
  { kind: "abandon", runId: RUN_ID },
];
const probeCmds = PROBE_REQUESTS.map((r) => probeCommand(APP, r, NONCE));
const uiSources = () =>
  readdirSync(UI_SRC, { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".test.ts"))
    .map((f) => [f, readFileSync(join(UI_SRC, f), "utf8")] as const);

test("the app ships the diagnostician and the two probe-task agents, exactly the files in agents/", () => {
  const app = JSON.parse(readFileSync(join(ROOT, "app.json"), "utf8")) as {
    agents: string[];
  };
  assert.deepEqual(app.agents, [
    "agents/diagnostician.json",
    "agents/probe-runner.json",
    "agents/probe-worker.json",
  ]);
  assert.deepEqual(
    agentConfigs()
      .map(([f]) => f)
      .sort(),
    ["diagnostician.json", "probe-runner.json", "probe-worker.json"],
  );
  assert.equal(runner.name, PROBE_RUNNER_AGENT);
  assert.equal(worker.name, PROBE_WORKER_AGENT);
});

test("the diagnostician (the Bot's ability) names no probe-task command and never mentions probe tasks", () => {
  assert.ok(!PROBE_COMMAND.test(agent.prompt));
  assert.ok(!/define-probe/.test(agent.prompt));
  assert.ok(
    !/probe/i.test(agent.prompt),
    "the diagnostician's prompt mentions probe tasks",
  );
  assert.ok(!allowedScripts.has("probe"));
  // No diagnostician pinned request approves a probe command.
  const requests: PinnedRequest[] = [
    { kind: "watch-list" },
    { kind: "list-checkins", page: 0 },
    { kind: "watch-set", projectKey: "foo-1a2b3c4d", watched: true },
    {
      kind: "watch-add",
      path: "/Users/u/.wall-doctor/wall-doctor-imports/foo-1a2b3c4d",
      diagnosedAt: "2026-11-23T00:00:00.000Z",
    },
    {
      kind: "remove-import",
      path: "/Users/u/.wall-doctor/wall-doctor-imports/foo-1a2b3c4d",
    },
  ];
  for (const cmd of probeCmds) {
    assert.notEqual(cmd, "");
    assert.match(cmd, PROBE_COMMAND, "the matcher finds the command it guards");
    for (const r of requests)
      assert.equal(
        classifyPinnedCommand("shell", cmd, APP, r, NONCE).approvable,
        false,
      );
  }
});

test("the probe-runner: shell only, nothing auto-approved, exactly the three pinned probe forms, the pinned model", () => {
  assert.deepEqual(runner.tools, ["shell"]);
  assert.deepEqual(runner.allowedTools, []);
  assert.equal(runner.model, PROBE_MODEL);
  assert.equal(PROBE_MODEL, "claude-opus-5.5");
  assert.deepEqual(runner.resources, ["file://.kiro/steering/**/*.md"]);
  assert.match(pkg.scripts.probe ?? "", /^node core\/probe-run\.ts$/);
  assert.deepEqual(
    runnerForms.map((f) => [f.script, f.args[0]]),
    [
      ["probe", "prepare"],
      ["probe", "score"],
      ["probe", "abandon"],
    ],
  );
  // No other npm script and no other subcommand is named.
  assert.deepEqual(
    [...runner.prompt.matchAll(/npm run ([a-z][a-z-]*)/g)].map((m) => m[1]),
    ["probe", "probe", "probe"],
  );
  // Every command the page builds is one of the forms, flag for flag, with the nonce.
  for (const cmd of probeCmds) {
    const m = /^npm --prefix \S+ run probe -- (\S+) (.+)$/.exec(cmd);
    assert.ok(m, cmd);
    const form = runnerForms.find((f) => f.args[0] === m[1]);
    assert.ok(form, `no allowed form for ${m[1]}`);
    const flags = m[2]!.split(" ").filter((a) => a.startsWith("--"));
    assert.deepEqual(
      flags,
      form.args.filter((a) => a.startsWith("--")),
      `the page's ${m[1]} flags are the allowed form's`,
    );
    assert.ok(flags.includes("--nonce"));
  }
});

test("the probe-worker: read / grep / glob and write, no shell, every write asks; its prompt is neutral", () => {
  assert.deepEqual(worker.tools, ["read", "grep", "glob", "write"]);
  assert.ok(!worker.tools.includes("shell"));
  assert.deepEqual(worker.allowedTools, ["read", "grep", "glob"]);
  assert.equal(worker.model, PROBE_MODEL);
  // No Wall Doctor steering: it would tell the agent what is being measured.
  assert.deepEqual(worker.resources, []);
  for (const text of [worker.prompt, worker.description])
    assert.doesNotMatch(
      text,
      /wall.?doctor|probe|\brules?\b|checker|freeze|frozen|experiment|harness|aidlc|ai-dlc|measur|scor/i,
    );
  assert.ok(!PROBE_COMMAND.test(JSON.stringify(worker)));
});

test("only probe-run.ts emits or names a probe-task command, and only the probe-runner config lists one", () => {
  const hits = uiSources()
    .filter(([, text]) => PROBE_COMMAND.test(text))
    .map(([f]) => f);
  assert.deepEqual(hits, [PROBE_MODULE]);
  const agents = agentConfigs()
    .filter(([, text]) => PROBE_COMMAND.test(text))
    .map(([f]) => f);
  assert.deepEqual(agents, ["probe-runner.json"]);
  // probe-run.ts emits the probe script and nothing else.
  const text = readFileSync(join(UI_SRC, PROBE_MODULE), "utf8");
  const scripts = new Set([
    ...[...text.matchAll(/\bscript: "([a-z][a-z-]*)"/g)].map((m) => m[1]),
    ...[...text.matchAll(/npm --prefix \$\{[^}]*\} run ([a-z][a-z-]*)/g)].map(
      (m) => m[1],
    ),
  ]);
  assert.deepEqual([...scripts], ["probe"]);
  // Its sessions are started with the probe agents only, never the diagnostician.
  assert.doesNotMatch(text, /DIAGNOSTICIAN_AGENT|"diagnostician"/);
});

// docs/bot-setup.md is the Bot's configuration guide; the Bot-exclusion guard
// of S3b is configuration + documentation + approvals (decision 2).
test("docs/bot-setup.md: the diagnostician is the only ability, never the probe-task agents; the schedule names only record-checkin", () => {
  const doc = readFileSync(join(ROOT, "docs", "bot-setup.md"), "utf8");
  const steps = doc.split(/\n(?=\d+\. \*\*)/);
  const step3 = steps.find((x) => x.startsWith("3. **"));
  assert.ok(step3, "step 3 exists");
  assert.match(step3, /^3\. \*\*Add the agent's abilities\.\*\*/);
  assert.match(step3, /choose `diagnostician` as the only ability/);
  assert.match(
    step3,
    /Never add `probe-runner` or `probe-worker`/,
    "step 3 says never to add the probe-task agents",
  );
  // The only ability step 3 tells you to choose.
  assert.deepEqual(
    [...step3.matchAll(/choose `([a-z-]+)`/g)].map((m) => m[1]),
    ["diagnostician"],
  );
  const step4 = steps.find((x) => x.startsWith("4. **"));
  assert.ok(step4);
  const prompt = /\*\*Prompt:\*\*[\s\S]*?```text\n([\s\S]*?)```/.exec(step4);
  assert.ok(prompt, "the schedule prompt block");
  const named = [
    ...prompt[1]!.matchAll(
      /\b(record-checkin|list-checkins|list-imports|import-repo|remove-import|evaluate|treat|probe|freeze-rule|declare-change|define-probe)\b/g,
    ),
  ].map((m) => m[1]);
  assert.deepEqual(
    named,
    ["record-checkin"],
    "the schedule prompt names a command other than record-checkin",
  );
  // "watch registry" / "watched projects" name the registry, never the watch command.
  assert.doesNotMatch(
    prompt[1]!,
    /npm run|\bwatch (?:--|list|add|set|remove)\b/,
  );
  assert.doesNotMatch(prompt[1]!, /probe/i);
});
