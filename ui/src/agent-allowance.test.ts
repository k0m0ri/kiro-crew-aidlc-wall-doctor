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

test("every npm script the UI sources can emit is allowed (catches new builders)", () => {
  const sources = readdirSync(UI_SRC, { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".test.ts"))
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
// declared-unrelated marks and model-change declarations), `npm run
// define-probe` and `npm run probe -- prepare|score|abandon` (S3a: probe
// tasks) are owner-run from a terminal. They must not become
// page-approvable or Bot-runnable: the agent's prompt does not list them, no
// UI source emits or names them, no agent config names them (the Bot's
// abilities are agents from agents/), and no pinned request kind approves
// them. `mentions` finds the script as a command: "probe" alone is an
// ordinary word (gateway.ts probe(), probes.ts), so it is matched as `run
// probe`, `probe --`, a probe subcommand or a `script: "probe"` table entry.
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
  [
    "probe",
    /^node core\/probe-run\.ts$/,
    "prepare /Users/u/p --id x --probe p1 --copy-to /Users/u/.wall-doctor/copies/p-20261125-091500-ab12",
    PROBE_COMMAND,
  ],
  [
    "probe",
    /^node core\/probe-run\.ts$/,
    "score --run 20261125T091500123Z --session manual",
    PROBE_COMMAND,
  ],
  [
    "probe",
    /^node core\/probe-run\.ts$/,
    "abandon --run 20261125T091500123Z",
    PROBE_COMMAND,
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

// Per agent (Issue #51, S3a): the app's agents are exactly the ones in
// agents/, S3a adds none, and the diagnostician (the only agent the page
// starts and the one the Bot is given) never names a probe-task command.
test("the app ships only the diagnostician, and it names no probe-task command", () => {
  const app = JSON.parse(readFileSync(join(ROOT, "app.json"), "utf8")) as {
    agents: string[];
  };
  assert.deepEqual(app.agents, ["agents/diagnostician.json"]);
  assert.deepEqual(
    agentConfigs().map(([f]) => f),
    ["diagnostician.json"],
  );
  assert.ok(!PROBE_COMMAND.test(agent.prompt));
  assert.ok(!/define-probe/.test(agent.prompt));
  assert.ok(
    !/probe/i.test(agent.prompt),
    "the diagnostician's prompt mentions probe tasks",
  );
});
