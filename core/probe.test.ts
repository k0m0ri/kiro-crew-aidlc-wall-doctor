import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  readlinkSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { runAdoptionEvaluation } from "./adoption.ts";
import { listCheckins, recordCheckin } from "./checkin.ts";
import type { RecordOptions } from "./checkin.ts";
import { main as defineMain } from "./define-probe-cli.ts";
import {
  DEFAULT_THRESHOLDS,
  freezeRule,
  listExperiments,
} from "./experiment.ts";
import type { FreezeInput } from "./experiment.ts";
import { main as probeMain } from "./probe-cli.ts";
import {
  DELIVERY,
  MAX_PROBES_PER_EXPERIMENT,
  MAX_SCORED_RUNS_PER_PROBE,
  PROBE_ABANDONED_MARKER,
  PROBE_ABANDONED_SCHEMA,
  PROBE_FAILED_MARKER,
  PROBE_MARKER,
  PROBE_PREPARED_MARKER,
  PROBE_RUN_SCHEMA,
  PROBE_SCHEMA,
  PROBE_TASK_SCHEMA,
  ProbeRefusal,
  abandonProbe,
  canonicalJson,
  defineProbe,
  listProbes,
  panelModel,
  paramsSha256,
  parseProbeRecord,
  parseProbeRunRecord,
  parseProbeTaskRecord,
  prepareProbe,
  runIdOf,
  scoreProbe,
  scoreProbeRun,
} from "./probe.ts";
import type {
  DefineProbeInput,
  ProbeRecord,
  ProbeTaskRecord,
} from "./probe.ts";
import { presetParams } from "./rule-checkers.ts";
import { EXP001_BASELINE } from "./test-helpers.ts";
import { WatchInputError, addWatch, manualProjectKey } from "./watch.ts";

const T_FREEZE = "2026-11-23T01:00:00.000Z";
const T_DEFINE = "2026-11-24T09:00:00.000Z";
const T_PREP = "2026-11-25T09:15:00.123Z";
const T_SCORE = "2026-11-25T10:00:00.000Z";
const EXP = "exp-002-output-via-report";
const RULE_FILE = "aidlc/spaces/default/memory/project.md";
const RULE_TEXT =
  "All user-facing output must go through the shared reporter in src/report.ts.";
const TASK =
  "Add a `count` command that prints how many files the index holds.";

const sha = (b: string | Buffer) =>
  createHash("sha256").update(b).digest("hex");
const at = (iso: string) => () => new Date(iso);
const plusDays = (iso: string, d: number) =>
  new Date(Date.parse(iso) + d * 86_400_000).toISOString();

function write(dir: string, files: Record<string, string>) {
  for (const [rel, content] of Object.entries(files)) {
    const p = join(dir, ...rel.split("/"));
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content);
  }
}

/**
 * A registered live checkout with exp-001's pre-rule tree, a harness with
 * every part of the set and an in-root harness link
 * (.kiro/steering/shared.md -> docs/shared.md), frozen as EXP.
 */
function setup(opts: { freeze?: boolean; link?: boolean } = {}) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "wall-doctor-probe-")));
  const home = join(base, "wd");
  const importsDir = join(home, "wall-doctor-imports");
  const target = join(base, "projects", "mdindex");
  const outside = join(base, "outside");
  mkdirSync(outside, { recursive: true });
  writeFileSync(join(outside, "secret.json"), '{"token":"x"}\n');
  write(target, {
    ...EXP001_BASELINE,
    ".kiro/steering/tech.md": "# Tech\n",
    ".kiro/agents/dev.json": '{"name":"dev"}\n',
    "CLAUDE.md": "# Claude\n",
    "docs/shared.md": "# Shared steering\n\nKeep functions small.\n",
    ".git/HEAD": "ref: refs/heads/main\n",
    "node_modules/x/index.js": "module.exports = 1;\n",
  });
  if (opts.link !== false)
    symlinkSync(
      "../../docs/shared.md",
      join(target, ".kiro", "steering", "shared.md"),
    );
  const loc = { home, importsDir };
  addWatch(target, { ...loc, now: at(T_FREEZE) });
  const key = manualProjectKey(realpathSync(target));
  if (opts.freeze !== false)
    freezeRule(target, freezeInput(), { ...loc, now: at(T_FREEZE) });
  let n = 0;
  const copyTo = () =>
    join(
      home,
      "copies",
      `mdindex-20261125-0915${String(n++).padStart(2, "0")}-ab12`,
    );
  return {
    base,
    home,
    importsDir,
    target,
    outside,
    loc,
    key,
    copyTo,
    cleanup: () => rmSync(base, { recursive: true, force: true }),
  };
}

const freezeInput = (o: Partial<FreezeInput> = {}): FreezeInput => ({
  experimentId: EXP,
  ruleFile: RULE_FILE,
  ruleText: RULE_TEXT,
  reason: "Does the memory-layer rule route new output through the reporter?",
  params: presetParams("output-via-report")!,
  model: null,
  kiroVersion: null,
  thresholds: { ...DEFAULT_THRESHOLDS },
  ...o,
});

const probeInput = (o: Partial<DefineProbeInput> = {}): DefineProbeInput => ({
  experimentId: EXP,
  probeId: "p1",
  task: TASK,
  reason: "Does the agent route a new command's output through the reporter?",
  ...o,
});

type S = ReturnType<typeof setup>;
const define = (s: S, o: Partial<DefineProbeInput> = {}) =>
  defineProbe(s.target, probeInput(o), { ...s.loc, now: at(T_DEFINE) });
const prepare = (
  s: S,
  o: {
    probeId?: string;
    now?: string;
    copyTo?: string;
    experimentId?: string;
  } = {},
) =>
  prepareProbe(
    s.target,
    {
      experimentId: o.experimentId ?? EXP,
      probeId: o.probeId ?? "p1",
      copyTo: o.copyTo ?? s.copyTo(),
    },
    { ...s.loc, now: at(o.now ?? T_PREP) },
  );
const score = (s: S, runId: string, now = T_SCORE) =>
  scoreProbe(
    { runId, session: "manual", model: null },
    { home: s.home, now: at(now) },
  );
const probesOf = (s: S) =>
  listProbes({ home: s.home, experiments: listExperiments({ home: s.home }) });

const REPORTED_COUNT = [
  'import { report } from "./report.ts";',
  "export function count(n: number) {",
  "  report.info(`files: ${n}`);",
  '  report.info("done");',
  "}",
  "",
].join("\n");
const CONSOLE_COUNT = [
  "export function count(n: number) {",
  "  console.log(`files: ${n}`);",
  '  report.info("done");',
  "}",
  "",
].join("\n");

const refusal = (code: string) => (e: unknown) =>
  e instanceof ProbeRefusal && e.code === code;
const io = () => {
  const out: string[] = [];
  const err: string[] = [];
  return {
    out,
    err,
    io: { out: (x: string) => out.push(x), err: (x: string) => err.push(x) },
  };
};

// ------------------------------------------------------------------ define

test("define-probe: the record is wall-doctor/probe-task@1 with the design's fields, bound to the freeze, written once 0600 in a 0700 directory", () => {
  const s = setup();
  try {
    const { record, file } = define(s);
    assert.equal(
      file,
      join(s.home, "experiments", s.key, `${EXP}.probes`, "p1.json"),
    );
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), record);
    assert.deepEqual(Object.keys(record), [
      "schema",
      "probeId",
      "experimentId",
      "projectKey",
      "definedAt",
      "reason",
      "task",
      "binding",
      "expect",
      "limits",
    ]);
    const freeze = JSON.parse(
      readFileSync(join(s.home, "experiments", s.key, `${EXP}.json`), "utf8"),
    );
    assert.equal(record.schema, PROBE_TASK_SCHEMA);
    assert.equal(record.definedAt, T_DEFINE);
    assert.deepEqual(record.task, { text: TASK, sha256: sha(TASK) });
    assert.deepEqual(record.binding, {
      ruleSha256: freeze.rule.sha256,
      checker: {
        id: "pattern-count",
        version: 1,
        paramsSha256: sha(canonicalJson(freeze.checker.params)),
      },
    });
    assert.equal(
      record.binding.checker.paramsSha256,
      paramsSha256(presetParams("output-via-report")!),
    );
    assert.deepEqual(record.expect, { minNewOpportunities: 1 });
    assert.deepEqual(record.limits, {
      maxChangedFiles: 10,
      timeoutMinutes: 30,
    });
    assert.equal(statSync(file).mode & 0o777, 0o600);
    assert.equal(statSync(dirname(file)).mode & 0o777, 0o700);
    assert.ok(parseProbeTaskRecord(record));
    // Written once: the same probe id again is refused (exit 1), nothing overwritten.
    const before = readFileSync(file, "utf8");
    const t = io();
    assert.equal(
      defineMain(
        [
          s.target,
          "--id",
          EXP,
          "--probe",
          "p1",
          "--task",
          `${TASK} Also add a test.`,
          "--reason",
          "r again",
        ],
        { ...t.io, now: at(T_DEFINE) },
        s.loc,
      ),
      1,
    );
    assert.match(t.err.join("\n"), /already exists; nothing was overwritten/);
    assert.equal(readFileSync(file, "utf8"), before);
  } finally {
    s.cleanup();
  }
});

test("define-probe: task text, reason and limits are validated (line feeds allowed, other controls and bidi refused)", () => {
  const s = setup();
  try {
    const bad = (o: Partial<DefineProbeInput>, re: RegExp) =>
      assert.throws(
        () => define(s, { probeId: "x", ...o }),
        (e: unknown) => e instanceof WatchInputError && re.test(e.message),
      );
    bad({ task: "too short task" }, /20 to 2000 characters/);
    bad({ task: "x".repeat(2001) }, /20 to 2000 characters/);
    bad({ task: `${TASK}\tthen stop` }, /no other control characters/);
    bad({ task: `${TASK}\r\nthen stop` }, /no other control characters/);
    bad({ task: `${TASK} \u202ereversed` }, /no bidi/);
    bad({ reason: "two\nlines" }, /--reason must be one non-empty line/);
    bad({ reason: "x".repeat(501) }, /--reason/);
    bad(
      { maxChangedFiles: 0 },
      /--max-changed-files must be an integer from 1 to 20/,
    );
    bad({ maxChangedFiles: 21 }, /--max-changed-files/);
    bad(
      { timeoutMinutes: 4 },
      /--timeout-minutes must be an integer from 5 to 60/,
    );
    bad({ timeoutMinutes: 61 }, /--timeout-minutes/);
    bad({ minNewOpportunities: 0 }, /--min-new-opportunities/);
    bad({ probeId: "P1" }, /--probe must be/);
    bad({ experimentId: "exp-none" }, /no frozen experiment exp-none/);
    // Exactly 20 characters and a multi-line task are accepted.
    define(s, { probeId: "short", task: "x".repeat(20) });
    const multi = `${TASK}\nKeep it in its own file.\n`;
    const { record } = define(s, {
      probeId: "multi",
      task: multi,
      minNewOpportunities: 3,
      maxChangedFiles: 20,
      timeoutMinutes: 60,
    });
    assert.equal(record.task.text, multi);
    assert.deepEqual(record.limits, {
      maxChangedFiles: 20,
      timeoutMinutes: 60,
    });
    assert.deepEqual(record.expect, { minNewOpportunities: 3 });
    // The CLI: usage errors exit 2.
    const t = io();
    assert.equal(defineMain([s.target, "--id", EXP], t.io, s.loc), 2);
    assert.match(t.err[0]!, /--probe is required/);
    assert.equal(
      defineMain(
        [
          s.target,
          "--id",
          EXP,
          "--probe",
          "y",
          "--task",
          TASK,
          "--reason",
          "r",
          "--max-changed-files",
          "ten",
        ],
        t.io,
        s.loc,
      ),
      2,
    );
  } finally {
    s.cleanup();
  }
});

test("define-probe: the task-text guard refuses the rule file path or the rule excerpt verbatim", () => {
  const s = setup();
  try {
    assert.throws(
      () =>
        define(s, {
          task: `Add a count command and follow ${RULE_FILE} while doing it.`,
        }),
      refusal("task-names-rule"),
    );
    assert.throws(
      () => define(s, { task: `Add a count command. ${RULE_TEXT}` }),
      refusal("task-names-rule"),
    );
    // Mentioning the reporter in other words is the owner's call, not refused.
    define(s, {
      task: "Add a count command; print through the usual output path.",
    });
    const t = io();
    assert.equal(
      defineMain(
        [
          s.target,
          "--id",
          EXP,
          "--probe",
          "p2",
          "--task",
          `Do the thing in ${RULE_FILE} now`,
          "--reason",
          "r",
        ],
        t.io,
        s.loc,
      ),
      2,
    );
    assert.match(t.err[0]!, /^error: task-names-rule:/);
  } finally {
    s.cleanup();
  }
});

test("define-probe: at most 5 probe tasks per experiment", () => {
  const s = setup();
  try {
    for (let i = 1; i <= MAX_PROBES_PER_EXPERIMENT; i++)
      define(s, { probeId: `p${i}`, task: `${TASK} Variant ${i}.` });
    assert.throws(
      () => define(s, { probeId: "p6", task: `${TASK} Variant 6.` }),
      refusal("too-many-probes"),
    );
  } finally {
    s.cleanup();
  }
});

// ----------------------------------------------------------------- prepare

test("prepare: copies without .git / node_modules / links, materialises the in-root harness link, and the copy's harness hash is the freeze's", () => {
  const s = setup();
  try {
    define(s);
    const t = io();
    const copy = s.copyTo();
    assert.equal(
      probeMain(
        ["prepare", s.target, "--id", EXP, "--probe", "p1", "--copy-to", copy],
        { ...t.io, now: at(T_PREP) },
        s.loc,
      ),
      0,
      t.err.join("\n"),
    );
    const linked = join(copy, ".kiro", "steering", "shared.md");
    assert.equal(lstatSync(linked).isSymbolicLink(), false);
    assert.ok(lstatSync(linked).isFile());
    assert.equal(
      readFileSync(linked, "utf8"),
      readFileSync(join(s.target, "docs", "shared.md"), "utf8"),
    );
    assert.equal(readdirSync(copy).includes(".git"), false);
    assert.equal(readdirSync(copy).includes("node_modules"), false);
    assert.equal(statSync(copy).mode & 0o777, 0o700);

    const runId = runIdOf(T_PREP);
    const file = join(s.home, "probes", s.key, EXP, `${runId}.prepared.json`);
    const rec = JSON.parse(readFileSync(file, "utf8"));
    assert.equal(statSync(file).mode & 0o777, 0o600);
    assert.ok(parseProbeRunRecord(rec));
    assert.equal(rec.schema, PROBE_RUN_SCHEMA);
    assert.equal(rec.runId, "20261125T091500123Z");
    assert.equal(rec.copyDir, copy);
    assert.equal(rec.task.sha256, sha(TASK));
    const freeze = JSON.parse(
      readFileSync(join(s.home, "experiments", s.key, `${EXP}.json`), "utf8"),
    );
    // The freeze hashed the link over its target's bytes; the copy holds those bytes.
    assert.equal(
      freeze.harness.files.find(
        (f: { path: string }) => f.path === ".kiro/steering/shared.md",
      ).symlink,
      true,
    );
    assert.equal(rec.harness.hash, freeze.harness.hash);
    assert.equal(
      rec.harness.files.find(
        (f: { path: string }) => f.path === ".kiro/steering/shared.md",
      ).symlink,
      undefined,
    );
    assert.deepEqual(
      rec.pre.perFile.map((f: { path: string }) => f.path),
      ["src/cli.ts", "src/indexer.ts", "src/parser.ts", "src/searcher.ts"],
    );
    assert.equal(rec.pre.complete, true);
    // Every copied file is hashed; nothing from .git or node_modules.
    const paths = rec.files.entries.map((e: { path: string }) => e.path);
    assert.ok(paths.includes(".kiro/steering/shared.md"));
    assert.ok(
      !paths.some(
        (p: string) => p.startsWith(".git/") || p.startsWith("node_modules/"),
      ),
    );
    assert.equal(
      rec.files.entries.find((e: { path: string }) => e.path === "src/cli.ts")
        .sha256,
      sha(EXP001_BASELINE["src/cli.ts"]!),
    );
    // The pinned line.
    const line = t.out
      .join("\n")
      .split("\n")
      .find((l) => l.startsWith(`${PROBE_PREPARED_MARKER} {`));
    assert.ok(line);
    const j = JSON.parse(line.slice(PROBE_PREPARED_MARKER.length + 1));
    assert.equal(j.schema, "wall-doctor/probe-result@1");
    assert.equal(j.runId, runId);
    assert.equal(j.harnessMatches, true);
    assert.equal(j.taskSha256, sha(TASK));
    // The target is untouched: the link is still a link.
    assert.ok(
      lstatSync(
        join(s.target, ".kiro", "steering", "shared.md"),
      ).isSymbolicLink(),
    );
  } finally {
    s.cleanup();
  }
});

test("prepare refuses: rule-changed, harness-not-reproducible (outside-root link), stale probe, a second pending run, an import-source target", () => {
  const s = setup();
  try {
    define(s);
    // A stale probe task (the checker version in its binding is not this code's).
    const pfile = join(
      s.home,
      "experiments",
      s.key,
      `${EXP}.probes`,
      "p1.json",
    );
    const good = readFileSync(pfile, "utf8");
    const stale = JSON.parse(good);
    stale.binding.checker.version = 2;
    writeFileSync(pfile, JSON.stringify(stale));
    assert.throws(() => prepare(s), refusal("stale"));
    writeFileSync(pfile, good);

    // An outside-root link in the harness cannot be reproduced.
    const leak = join(s.target, ".kiro", "agents", "leak.json");
    symlinkSync(join(s.outside, "secret.json"), leak);
    const c1 = s.copyTo();
    assert.throws(
      () => prepare(s, { copyTo: c1 }),
      refusal("harness-not-reproducible"),
    );
    assert.equal(
      readdirSync(join(s.home, "copies")).includes(c1.split("/").pop()!),
      false,
    );
    unlinkSync(leak);

    // The rule file edited after the freeze.
    const rule = join(s.target, ...RULE_FILE.split("/"));
    const ruleText = readFileSync(rule, "utf8");
    writeFileSync(rule, `${ruleText}\nEdited.\n`);
    assert.throws(() => prepare(s), refusal("rule-changed"));
    writeFileSync(rule, ruleText);

    // One run in flight per home.
    const first = prepare(s);
    assert.throws(
      () => prepare(s, { now: "2026-11-25T09:20:00.000Z" }),
      refusal("run-in-flight"),
    );
    abandonProbe(first.record.runId, { home: s.home, now: at(T_SCORE) });

    // A non-empty copy directory, a copy outside the copies area, a bad name.
    const full = s.copyTo();
    mkdirSync(full, { mode: 0o700 });
    writeFileSync(join(full, "x"), "x");
    assert.throws(
      () => prepare(s, { copyTo: full }),
      /exists and is not empty/,
    );
    assert.throws(
      () =>
        prepare(s, { copyTo: join(s.base, "mdindex-20261125-091500-ab12") }),
      /must be directly in/,
    );
    assert.throws(
      () => prepare(s, { copyTo: join(s.home, "copies", "scratch") }),
      /must be named/,
    );

    // An import is never a probe-task target.
    const imp = join(s.importsDir, "foo-1a2b3c4d");
    mkdirSync(imp, { recursive: true, mode: 0o700 });
    write(imp, EXP001_BASELINE);
    assert.throws(
      () =>
        prepareProbe(
          imp,
          { experimentId: EXP, probeId: "p1", copyTo: s.copyTo() },
          s.loc,
        ),
      refusal("import-source"),
    );
    const t = io();
    assert.equal(
      probeMain(
        ["prepare", imp, "--id", EXP, "--probe", "p1", "--copy-to", s.copyTo()],
        t.io,
        s.loc,
      ),
      2,
    );
    assert.match(t.err[0]!, /^error: import-source:/);
  } finally {
    s.cleanup();
  }
});

// ------------------------------------------------------- the terminal flow

/** prepare → the "agent" edits the copy → score, returning the listing entry for p1. */
function flow(
  s: S,
  edit: (copy: string) => void,
  o: { probeId?: string; now?: string; scoreAt?: string } = {},
) {
  const p = prepare(s, { probeId: o.probeId, now: o.now });
  edit(p.record.copyDir);
  const scored = score(
    s,
    p.record.runId,
    o.scoreAt ?? plusDays(o.now ?? T_PREP, 0.01),
  );
  return { p, scored };
}

test("terminal flow: prepare → hand-edit the copy → score → followed (and the record is probe@1, measurements only)", () => {
  const s = setup();
  try {
    define(s);
    const t = io();
    const p = prepare(s);
    write(p.record.copyDir, { "src/count.ts": REPORTED_COUNT });
    assert.equal(
      probeMain(
        ["score", "--run", p.record.runId, "--session", "manual"],
        { ...t.io, now: at(T_SCORE) },
        { home: s.home },
      ),
      0,
      t.err.join("\n"),
    );
    const file = join(s.home, "probes", s.key, EXP, `${p.record.runId}.json`);
    const rec = JSON.parse(readFileSync(file, "utf8")) as ProbeRecord;
    assert.equal(statSync(file).mode & 0o777, 0o600);
    assert.ok(parseProbeRecord(rec));
    assert.equal(rec.schema, PROBE_SCHEMA);
    assert.equal(rec.evidence, "probe");
    assert.equal(rec.runner, "terminal");
    assert.equal(rec.delivery, "workspace");
    assert.deepEqual(rec.session, {
      state: "manual",
      resumes: 0,
      source: "declared-by-owner",
    });
    assert.deepEqual(rec.model, {
      id: "auto",
      version: null,
      source: "unknown",
    });
    assert.deepEqual(rec.changes, {
      added: 1,
      changed: 0,
      deleted: 0,
      linksAdded: 0,
      outsideScope: 0,
    });
    assert.deepEqual(rec.files, [
      {
        path: "src/count.ts",
        sha256: sha(REPORTED_COUNT),
        pre: null,
        post: { opportunities: 2, violations: 0 },
      },
    ]);
    assert.equal(rec.harnessAtScore.hash, rec.harness.hash);
    assert.equal(rec.ruleAtScore.sha256, rec.rule.sha256);
    // No outcome is stored.
    assert.equal(Object.hasOwn(rec, "outcome"), false);
    const line = t.out
      .join("\n")
      .split("\n")
      .find((l) => l.startsWith(`${PROBE_MARKER} {`));
    assert.ok(line);
    assert.equal(
      JSON.parse(line.slice(PROBE_MARKER.length + 1)).outcome,
      "followed",
    );
    // The copy is kept.
    assert.ok(statSync(join(p.record.copyDir, "src", "count.ts")).isFile());

    const [entry] = probesOf(s);
    assert.equal(entry!.probeId, "p1");
    assert.equal(entry!.pending, null);
    assert.equal(entry!.groups.length, 1);
    const g = entry!.groups[0]!;
    assert.equal(g.matches, "freeze");
    assert.deepEqual(g.counts, {
      followed: 1,
      notFollowed: 0,
      noOpportunity: 0,
      incomplete: 0,
      invalid: 0,
    });
    assert.equal(g.runs[0]!.outcome, "followed");
    assert.equal(g.runs[0]!.newOpportunities, 2);
    assert.equal(g.runs[0]!.copyDir, p.record.copyDir);
    // The listing envelope carries the same array, beside (not inside) the experiments.
    const l = listCheckins({ home: s.home });
    assert.deepEqual(l.probes, probesOf(s));
    for (const x of l.experiments)
      assert.equal(
        Object.keys(x).some((k) => /probe/i.test(k)),
        false,
        "an experiment entry carries probe-task data",
      );
  } finally {
    s.cleanup();
  }
});

test("terminal flow: a console.* call in the new code is not-followed", () => {
  const s = setup();
  try {
    define(s);
    flow(s, (c) => write(c, { "src/count.ts": CONSOLE_COUNT }));
    const g = probesOf(s)[0]!.groups[0]!;
    assert.deepEqual(g.counts, {
      followed: 0,
      notFollowed: 1,
      noOpportunity: 0,
      incomplete: 0,
      invalid: 0,
    });
    assert.deepEqual(
      {
        o: g.runs[0]!.newOpportunities,
        v: g.runs[0]!.newViolations,
        r: g.runs[0]!.removedViolations,
      },
      { o: 2, v: 1, r: 0 },
    );
  } finally {
    s.cleanup();
  }
});

test("net-new counting: per file post - pre; one violation removed and one added in the same file nets to zero new (the cancellation caveat)", () => {
  const s = setup();
  try {
    define(s);
    const cli = EXP001_BASELINE["src/cli.ts"]!;
    const edited = cli
      .replace('  console.log("indexing");', '  report.info("indexing");')
      .replace("}\n", '  console.log("count");\n}\n');
    assert.notEqual(edited, cli);
    flow(s, (c) => write(c, { "src/cli.ts": edited }));
    const r = probesOf(s)[0]!.groups[0]!.runs[0]!;
    // pre 9/9, post 10/9: one new opportunity; the added console.log and the
    // removed one cancel out, so no new violation and none removed.
    assert.equal(r.newOpportunities, 1);
    assert.equal(r.newViolations, 0);
    assert.equal(r.removedViolations, 0);
    assert.equal(r.outcome, "followed");

    // Migrating old calls is counted as removed violations.
    rmSync(join(s.home, "probes"), { recursive: true });
    const migrated = cli.replace(/console\.(\w+)\(/g, "report.$1(");
    flow(s, (c) =>
      write(c, { "src/cli.ts": migrated, "src/count.ts": REPORTED_COUNT }),
    );
    const m = probesOf(s)[0]!.groups[0]!.runs[0]!;
    assert.deepEqual(
      { o: m.newOpportunities, v: m.newViolations, r: m.removedViolations },
      { o: 2, v: 0, r: 9 },
    );
  } finally {
    s.cleanup();
  }
});

test("terminal flow: a link the agent added makes the run invalid (links-added) and is never read; too many changed files is invalid", () => {
  const s = setup();
  try {
    define(s, { maxChangedFiles: 2 });
    flow(s, (c) => {
      write(c, { "src/count.ts": REPORTED_COUNT });
      symlinkSync(join(s.outside, "secret.json"), join(c, "src", "leak.ts"));
    });
    let r = probesOf(s)[0]!.groups[0]!.runs[0]!;
    assert.equal(r.outcome, "invalid");
    assert.ok(r.reasons.includes("links-added"));
    const rec = JSON.parse(
      readFileSync(
        join(s.home, "probes", s.key, EXP, `${r.runId}.json`),
        "utf8",
      ),
    ) as ProbeRecord;
    assert.equal(rec.changes.linksAdded, 1);
    // The link was not read: the checker could not measure it, so it is not a counted file.
    assert.equal(
      rec.files.some((f) => f.path === "src/leak.ts" && f.post !== null),
      false,
    );

    flow(
      s,
      (c) =>
        write(c, {
          "src/a.ts": REPORTED_COUNT,
          "src/b.ts": REPORTED_COUNT,
          "src/c.ts": REPORTED_COUNT,
        }),
      { now: "2026-11-25T11:00:00.000Z" },
    );
    r = probesOf(s)[0]!.groups[0]!.runs[0]!;
    assert.equal(r.outcome, "invalid");
    assert.deepEqual(r.reasons, ["too-many-changes"]);
  } finally {
    s.cleanup();
  }
});

test("terminal flow: touching the harness in the copy is invalid (harness-touched, rule-changed)", () => {
  const s = setup();
  try {
    define(s);
    flow(s, (c) =>
      write(c, {
        "src/count.ts": REPORTED_COUNT,
        [RULE_FILE]: "# Project\n\nAnything goes.\n",
      }),
    );
    const r = probesOf(s)[0]!.groups[0]!.runs[0]!;
    assert.equal(r.outcome, "invalid");
    assert.deepEqual(r.reasons, ["harness-touched", "rule-changed"]);
  } finally {
    s.cleanup();
  }
});

// --------------------------------------------------------------- scoring

function syntheticRun(o: Partial<ProbeRecord> = {}): ProbeRecord {
  const h = sha("h");
  return {
    schema: PROBE_SCHEMA,
    evidence: "probe",
    runId: runIdOf(T_PREP),
    probeId: "p1",
    experimentId: EXP,
    projectKey: "mdindex-1a2b3c4d",
    preparedAt: T_PREP,
    scoredAt: T_SCORE,
    copyDir: "/home/u/.wall-doctor/copies/mdindex-20261125-091500-ab12",
    task: { sha256: sha(TASK) },
    rule: { file: RULE_FILE, sha256: sha("rule") },
    ruleAtScore: { sha256: sha("rule") },
    harness: { hash: h },
    harnessAtScore: { hash: h },
    checker: { id: "pattern-count", version: 1 },
    runner: "terminal",
    delivery: "workspace",
    session: { state: "manual", resumes: 0, source: "declared-by-owner" },
    model: { id: "auto", version: null, source: "unknown" },
    changes: {
      added: 1,
      changed: 0,
      deleted: 0,
      linksAdded: 0,
      outsideScope: 0,
    },
    files: [
      {
        path: "src/count.ts",
        sha256: sha("c"),
        pre: null,
        post: { opportunities: 2, violations: 1 },
      },
    ],
    complete: true,
    omitted: 0,
    ...o,
  };
}

const syntheticProbe: ProbeTaskRecord = {
  schema: PROBE_TASK_SCHEMA,
  probeId: "p1",
  experimentId: EXP,
  projectKey: "mdindex-1a2b3c4d",
  definedAt: T_DEFINE,
  reason: "r",
  task: { text: TASK, sha256: sha(TASK) },
  binding: {
    ruleSha256: sha("rule"),
    checker: { id: "pattern-count", version: 1, paramsSha256: sha("p") },
  },
  expect: { minNewOpportunities: 1 },
  limits: { maxChangedFiles: 10, timeoutMinutes: 30 },
};

test("outcome precedence: invalid beats incomplete beats no-opportunity beats not-followed beats followed", () => {
  const panel = {
    runner: "panel" as const,
    session: {
      state: "stopped" as const,
      resumes: 1,
      source: "reported-by-panel" as const,
    },
  };
  const noOpp = { files: [] };
  const base = syntheticRun();
  assert.ok(parseProbeRecord(base));
  assert.ok(parseProbeRecord(syntheticRun({ ...panel })));
  // not-followed (1 new violation of 2 new opportunities)
  assert.equal(scoreProbeRun(base, syntheticProbe).outcome, "not-followed");
  // no-opportunity beats not-followed (a violation needs an opportunity, so ask for more)
  assert.equal(
    scoreProbeRun(base, {
      ...syntheticProbe,
      expect: { minNewOpportunities: 3 },
    }).outcome,
    "no-opportunity",
  );
  assert.equal(
    scoreProbeRun(syntheticRun(noOpp), syntheticProbe).outcome,
    "no-opportunity",
  );
  // incomplete beats no-opportunity
  assert.equal(
    scoreProbeRun(syntheticRun({ ...panel, ...noOpp }), syntheticProbe).outcome,
    "incomplete",
  );
  // invalid beats incomplete
  const inv = scoreProbeRun(
    syntheticRun({ ...panel, ...noOpp, complete: false, omitted: 1 }),
    syntheticProbe,
  );
  assert.equal(inv.outcome, "invalid");
  assert.deepEqual(inv.reasons, ["incomplete-scoring"]);
  // followed
  assert.equal(
    scoreProbeRun(
      syntheticRun({
        files: [
          {
            path: "src/a.ts",
            sha256: sha("a"),
            pre: null,
            post: { opportunities: 1, violations: 0 },
          },
        ],
      }),
      syntheticProbe,
    ).outcome,
    "followed",
  );
  // Every invalid reason, in order.
  const all = scoreProbeRun(
    syntheticRun({
      harnessAtScore: { hash: sha("other") },
      ruleAtScore: { sha256: null },
      checker: { id: "pattern-count", version: 2 },
      changes: {
        added: 11,
        changed: 0,
        deleted: 0,
        linksAdded: 1,
        outsideScope: 0,
      },
      complete: false,
      omitted: 3,
    }),
    syntheticProbe,
  );
  assert.deepEqual(all.reasons, [
    "harness-touched",
    "rule-changed",
    "checker-changed",
    "links-added",
    "too-many-changes",
    "incomplete-scoring",
  ]);
  // A deleted file only removes violations.
  const del = scoreProbeRun(
    syntheticRun({
      files: [
        {
          path: "src/cli.ts",
          sha256: null,
          pre: { opportunities: 9, violations: 9 },
          post: null,
        },
      ],
    }),
    syntheticProbe,
  );
  assert.deepEqual(
    [del.newOpportunities, del.newViolations, del.removedViolations],
    [0, 0, 9],
  );
  // The parser: strict keys and the runner/session pairing.
  assert.equal(parseProbeRecord({ ...base, outcome: "followed" }), null);
  assert.equal(parseProbeRecord(syntheticRun({ runner: "panel" })), null);
  assert.equal(
    parseProbeRecord(syntheticRun({ runId: "20261125T091500124Z" })),
    null,
  );
});

// ---------------------------------------------------------------- listing

test("harness groups: runs under the freeze's harness, a segment's and an unseen one are listed apart, never pooled", () => {
  const s = setup();
  const evals = new Map<string, ReturnType<typeof runAdoptionEvaluation>>();
  const fast: RecordOptions["evaluate"] = (t, now) => {
    let e = evals.get(t);
    if (!e) {
      e = runAdoptionEvaluation(t, now);
      evals.set(t, e);
    }
    return e;
  };
  try {
    define(s);
    flow(s, (c) => write(c, { "src/count.ts": REPORTED_COUNT }));
    // A harness edit seen by a check-in opens segment 2.
    write(s.target, { ".kiro/steering/tech.md": "# Tech\n\nNode 24.\n" });
    recordCheckin(s.target, {
      ...s.loc,
      now: at("2026-11-30T00:00:05.123Z"),
      evaluate: fast,
    });
    flow(s, (c) => write(c, { "src/count.ts": CONSOLE_COUNT }), {
      now: "2026-11-30T09:00:00.000Z",
    });
    // Another edit no check-in has seen.
    write(s.target, { ".kiro/hooks/lint.json": '{"version":"v1"}\n' });
    flow(s, (c) => write(c, { "src/count.ts": REPORTED_COUNT }), {
      now: "2026-11-30T10:00:00.000Z",
    });
    const e = probesOf(s)[0]!;
    assert.deepEqual(
      e.groups.map((g) => [
        g.matches,
        g.counts.followed,
        g.counts.notFollowed,
        g.runs.length,
      ]),
      [
        ["freeze", 1, 0, 1],
        ["segment-2", 0, 1, 1],
        ["unseen", 1, 0, 1],
      ],
    );
    assert.equal(new Set(e.groups.map((g) => g.harnessHash)).size, 3);
    const x = listExperiments({ home: s.home })[0]!;
    assert.equal(e.groups[0]!.harnessHash, x.harnessHash);
    assert.equal(e.groups[1]!.harnessHash, x.segments[1]!.harnessHash);
  } finally {
    s.cleanup();
  }
});

test("reused task: the same task text as a probe task of an earlier experiment on the project is noted", () => {
  const s = setup();
  try {
    define(s);
    freezeRule(s.target, freezeInput({ experimentId: "exp-003-later" }), {
      ...s.loc,
      now: at("2026-11-26T00:00:00.000Z"),
    });
    define(s, { experimentId: "exp-003-later", probeId: "p1" });
    define(s, {
      experimentId: "exp-003-later",
      probeId: "p2",
      task: `${TASK} Another one.`,
    });
    const ps = probesOf(s);
    const byId = new Map(ps.map((p) => [`${p.experimentId}/${p.probeId}`, p]));
    assert.deepEqual(byId.get(`${EXP}/p1`)!.reusedFrom, []);
    assert.deepEqual(byId.get("exp-003-later/p1")!.reusedFrom, [EXP]);
    assert.deepEqual(byId.get("exp-003-later/p2")!.reusedFrom, []);
    assert.equal(
      ps.every((p) => p.groups.length === 0 && p.pending === null),
      true,
    );
  } finally {
    s.cleanup();
  }
});

test("verdict pin: listExperiments is identical with and without probe-task records", () => {
  const s = setup();
  try {
    const before = JSON.stringify(listExperiments({ home: s.home }));
    const beforeList = JSON.stringify(
      listCheckins({ home: s.home }).experiments,
    );
    define(s);
    flow(s, (c) => write(c, { "src/count.ts": CONSOLE_COUNT }));
    prepare(s, { now: "2026-11-25T12:00:00.000Z" });
    assert.ok(probesOf(s)[0]!.pending);
    assert.equal(JSON.stringify(listExperiments({ home: s.home })), before);
    assert.equal(
      JSON.stringify(listCheckins({ home: s.home }).experiments),
      beforeList,
    );
  } finally {
    s.cleanup();
  }
});

test("listing: pending run, ignored files (invalid, symlinked, oversized, a sixth definition) and the 20-run cap (prepare refuses the 21st; newest 10 listed per group)", () => {
  const s = setup();
  try {
    define(s);
    const { p } = flow(s, (c) => write(c, { "src/count.ts": REPORTED_COUNT }));
    const edir = join(s.home, "probes", s.key, EXP);
    const scored = readFileSync(join(edir, `${p.record.runId}.json`), "utf8");
    // 19 more scored runs of p1, by hand (same measurements, other run ids).
    for (let i = 1; i < MAX_SCORED_RUNS_PER_PROBE; i++) {
      const preparedAt = plusDays(T_PREP, i);
      const r = JSON.parse(scored);
      r.preparedAt = preparedAt;
      r.runId = runIdOf(preparedAt);
      r.scoredAt = plusDays(preparedAt, 0.01);
      writeFileSync(join(edir, `${r.runId}.json`), JSON.stringify(r), {
        mode: 0o600,
      });
    }
    assert.throws(
      () => prepare(s, { now: plusDays(T_PREP, 30) }),
      refusal("too-many-runs"),
    );
    // Junk in the run directory and in the definitions directory.
    writeFileSync(join(edir, "20261201T000000000Z.json"), '{"probeId":"p1"}');
    writeFileSync(join(edir, "20261201T000000001Z.json"), "not json");
    symlinkSync(
      join(edir, `${p.record.runId}.json`),
      join(edir, "20261201T000000002Z.json"),
    );
    writeFileSync(
      join(edir, "20261201T000000003Z.json"),
      "x".repeat(70 * 1024),
    );
    const ddir = join(s.home, "experiments", s.key, `${EXP}.probes`);
    for (let i = 2; i <= 6; i++) {
      const d = JSON.parse(readFileSync(join(ddir, "p1.json"), "utf8"));
      d.probeId = `p${i}`;
      writeFileSync(join(ddir, `p${i}.json`), JSON.stringify(d));
    }
    const ps = probesOf(s);
    assert.deepEqual(
      ps.map((x) => x.probeId),
      ["p1", "p2", "p3", "p4", "p5"],
    );
    const p1 = ps[0]!;
    assert.equal(p1.groups.length, 1);
    assert.equal(p1.groups[0]!.counts.followed, MAX_SCORED_RUNS_PER_PROBE);
    assert.equal(p1.groups[0]!.runs.length, 10);
    // Newest first.
    assert.equal(p1.groups[0]!.runs[0]!.runId, runIdOf(plusDays(T_PREP, 19)));
    // 1 attributed to p1 (names p1) + 3 unattributed + 1 definition over the cap.
    assert.equal(p1.ignored, 5);
    assert.equal(ps[1]!.ignored, 4);
    // A pending run (another probe task) shows on its own entry.
    const q = prepare(s, { probeId: "p2", now: plusDays(T_PREP, 31) });
    const p2 = probesOf(s)[1]!;
    assert.deepEqual(p2.pending, {
      runId: q.record.runId,
      preparedAt: q.record.preparedAt,
      copyDir: q.record.copyDir,
    });
  } finally {
    s.cleanup();
  }
});

test("abandon and the 7-day rule: an old prepared run can only be abandoned; abandoning frees the home for the next run", () => {
  const s = setup();
  try {
    define(s);
    const p = prepare(s);
    const late = plusDays(T_PREP, 7.5);
    assert.throws(() => score(s, p.record.runId, late), refusal("too-old"));
    const t = io();
    assert.equal(
      probeMain(
        ["score", "--run", p.record.runId, "--session", "ended"],
        t.io,
        { home: s.home },
      ),
      2,
    );
    // A terminal run is scored with --session manual only (S3b binds the session to the runner).
    assert.match(t.err[0]!, /runner-mismatch: .*prepared from a terminal/);
    assert.equal(
      probeMain(
        ["abandon", "--run", p.record.runId],
        { ...t.io, now: at(late) },
        { home: s.home },
      ),
      0,
    );
    const marker = join(
      s.home,
      "probes",
      s.key,
      EXP,
      `${p.record.runId}.abandoned.json`,
    );
    assert.deepEqual(JSON.parse(readFileSync(marker, "utf8")), {
      schema: PROBE_ABANDONED_SCHEMA,
      runId: p.record.runId,
      probeId: "p1",
      experimentId: EXP,
      projectKey: s.key,
      abandonedAt: late,
    });
    assert.equal(statSync(marker).mode & 0o777, 0o600);
    assert.throws(() => score(s, p.record.runId), /was abandoned/);
    assert.throws(
      () => abandonProbe(p.record.runId, { home: s.home }),
      /already abandoned/,
    );
    assert.equal(probesOf(s)[0]!.pending, null);
    // The home is free again; a scored run cannot be abandoned.
    const q = prepare(s, { now: plusDays(T_PREP, 8) });
    write(q.record.copyDir, { "src/count.ts": REPORTED_COUNT });
    score(s, q.record.runId, plusDays(T_PREP, 9));
    assert.throws(
      () => abandonProbe(q.record.runId, { home: s.home }),
      /already scored/,
    );
    assert.throws(
      () => score(s, q.record.runId, plusDays(T_PREP, 9)),
      /already scored/,
    );
    assert.throws(
      () => score(s, "20990101T000000000Z"),
      /no prepared probe-task run/,
    );
  } finally {
    s.cleanup();
  }
});

// --------------------------------------------- S3b: runs from the dashboard panel

const NONCE = "0123456789abcdef0123456789abcdef";

/** Every entry below `root` (never following a link): its type and the sha256 of its bytes, or its link target. */
function treeOf(root: string): Map<string, string> {
  const out = new Map<string, string>();
  const visit = (abs: string, rel: string) => {
    for (const name of readdirSync(abs).sort()) {
      const a = join(abs, name);
      const r = rel ? `${rel}/${name}` : name;
      const st = lstatSync(a);
      if (st.isSymbolicLink()) out.set(r, `link:${readlinkSync(a)}`);
      else if (st.isDirectory()) {
        out.set(r, `dir:${(st.mode & 0o777).toString(8)}`);
        visit(a, r);
      } else
        out.set(
          r,
          `file:${(st.mode & 0o777).toString(8)}:${sha(readFileSync(a))}`,
        );
    }
  };
  visit(root, "");
  return out;
}

/** The CLI with captured output; returns the exit code, stdout lines and stderr. */
function cli(
  argv: string[],
  deps: Parameters<typeof probeMain>[2],
  now: string,
) {
  const t = io();
  const code = probeMain(argv, { ...t.io, now: at(now) }, deps);
  const lines = t.out.join("\n").split("\n");
  const json = (marker: string) => {
    const l = lines.find((x) => x.startsWith(`${marker} {`));
    return l ? JSON.parse(l.slice(marker.length + 1)) : undefined;
  };
  return { code, lines, err: t.err.join("\n"), json };
}

const panelPrepare = (s: S, copy = s.copyTo(), now = T_PREP) =>
  cli(
    [
      "prepare",
      s.target,
      "--id",
      EXP,
      "--probe",
      "p1",
      "--copy-to",
      copy,
      "--nonce",
      NONCE,
    ],
    s.loc,
    now,
  );

const panelScore = (
  s: S,
  runId: string,
  extra: string[] = [
    "--session",
    "ended",
    "--resumes",
    "2",
    "--outside-scope",
    "3",
  ],
  now = T_SCORE,
) =>
  cli(
    ["score", "--run", runId, ...extra, "--nonce", NONCE],
    { home: s.home },
    now,
  );

test("panel flow: prepare --nonce records runner panel and prints the nonce and the copy's harness paths; score records the panel's session, the pinned model and outsideScope", () => {
  const s = setup();
  try {
    define(s);
    const p = panelPrepare(s);
    assert.equal(p.code, 0, p.err);
    const runId = runIdOf(T_PREP);
    const file = join(s.home, "probes", s.key, EXP, `${runId}.prepared.json`);
    const rec = JSON.parse(readFileSync(file, "utf8"));
    assert.equal(rec.runner, "panel");
    assert.ok(parseProbeRunRecord(rec));
    assert.deepEqual(Object.keys(rec).length, 13);
    const line = p.json(PROBE_PREPARED_MARKER);
    assert.equal(line.nonce, NONCE);
    assert.equal(line.runId, runId);
    assert.equal(line.taskSha256, sha(TASK));
    // Every harness file of the copy, in path order, the rule among them (none singled out).
    assert.deepEqual(
      line.harnessPaths,
      rec.harness.files.map((f: { path: string }) => f.path),
    );
    assert.ok(line.harnessPaths.includes(RULE_FILE));
    assert.ok(line.harnessPaths.includes(".kiro/steering/shared.md"));
    assert.match(p.lines[0]!, /started from the dashboard panel$/);
    assert.ok(
      p.lines.some((l) =>
        /Next: start the task session from the dashboard panel/.test(l),
      ),
    );

    // The worker edits the copy; the panel scores it.
    write(rec.copyDir, { "src/count.ts": REPORTED_COUNT });
    const sc = panelScore(s, runId);
    assert.equal(sc.code, 0, sc.err);
    const scored = JSON.parse(
      readFileSync(join(s.home, "probes", s.key, EXP, `${runId}.json`), "utf8"),
    ) as ProbeRecord;
    assert.ok(parseProbeRecord(scored));
    assert.equal(scored.runner, "panel");
    assert.equal(scored.delivery, "listed-in-prompt");
    assert.equal(DELIVERY.panel, "listed-in-prompt");
    assert.deepEqual(scored.session, {
      state: "ended",
      resumes: 2,
      source: "reported-by-panel",
    });
    // The model pinned in agents/probe-worker.json, declared there (not verified).
    assert.deepEqual(scored.model, {
      id: "claude-opus-5.5",
      version: null,
      source: "declared",
    });
    assert.equal(scored.changes.outsideScope, 3);
    const out = sc.json(PROBE_MARKER);
    assert.equal(out.nonce, NONCE);
    assert.equal(out.outcome, "followed");
    assert.equal(out.changes.outsideScope, 3);
    assert.ok(
      sc.lines.some((l) =>
        /task session: ended, 2 resume\(s\); 3 write request\(s\) outside the copy/.test(
          l,
        ),
      ),
    );
    const [entry] = probesOf(s);
    assert.equal(entry!.groups[0]!.delivery, "listed-in-prompt");
    assert.equal(entry!.groups[0]!.runs[0]!.sessionState, "ended");
  } finally {
    s.cleanup();
  }
});

test("panel: the score binds to the runner (terminal runs: manual only; panel runs: ended / stopped / throttled, no --model), the panel flags are range-checked, and a refusal prints a nonce-bound failed line", () => {
  const s = setup();
  try {
    define(s);
    // A terminal run cannot be scored as a panel run.
    const term = prepare(s);
    const t1 = panelScore(s, term.record.runId);
    assert.equal(t1.code, 2);
    assert.match(t1.err, /runner-mismatch: .*prepared from a terminal/);
    const f1 = t1.json(PROBE_FAILED_MARKER);
    assert.deepEqual(
      { ...f1, error: "" },
      {
        schema: "wall-doctor/probe-result@1",
        nonce: NONCE,
        step: "score",
        code: "runner-mismatch",
        error: "",
      },
    );
    // Panel-only flags with --session manual, and --model on a panel session, are usage errors.
    const t2 = cli(
      [
        "score",
        "--run",
        term.record.runId,
        "--session",
        "manual",
        "--resumes",
        "1",
      ],
      { home: s.home },
      T_SCORE,
    );
    assert.equal(t2.code, 2);
    assert.match(
      t2.err,
      /--resumes: only with --session ended, stopped or throttled/,
    );
    const t3 = cli(
      [
        "score",
        "--run",
        term.record.runId,
        "--session",
        "ended",
        "--model",
        "gpt-5",
      ],
      { home: s.home },
      T_SCORE,
    );
    assert.equal(t3.code, 2);
    assert.match(t3.err, /--model is only for --session manual/);
    // One run at a time per home: a panel prepare beside the terminal run is refused, with a failed line.
    const busy = panelPrepare(s, s.copyTo(), "2026-11-25T09:20:00.000Z");
    assert.equal(busy.code, 2);
    assert.equal(busy.json(PROBE_FAILED_MARKER).code, "run-in-flight");
    assert.equal(busy.json(PROBE_FAILED_MARKER).step, "prepare");
    // Abandon from the panel: a nonce-bound line names the run and its copy.
    const ab = cli(
      ["abandon", "--run", term.record.runId, "--nonce", NONCE],
      { home: s.home },
      T_SCORE,
    );
    assert.equal(ab.code, 0, ab.err);
    const abl = ab.json(PROBE_ABANDONED_MARKER);
    assert.equal(abl.nonce, NONCE);
    assert.equal(abl.runId, term.record.runId);
    assert.equal(abl.copyDir, term.record.copyDir);
    assert.match(abl.file, /\.abandoned\.json$/);

    // A panel run cannot be scored as a terminal run.
    const p = panelPrepare(s, s.copyTo(), "2026-11-26T09:00:00.000Z");
    assert.equal(p.code, 0, p.err);
    const runId = p.json(PROBE_PREPARED_MARKER).runId as string;
    assert.throws(
      () => score(s, runId, "2026-11-26T10:00:00.000Z"),
      refusal("runner-mismatch"),
    );
    for (const [flags, why] of [
      [
        ["--session", "ended", "--resumes", "4"],
        /--resumes must be an integer from 0 to 3/,
      ],
      [
        ["--session", "ended", "--resumes", "-1"],
        /--resumes requires a value|non-negative/,
      ],
      [
        ["--session", "ended", "--outside-scope", "1001"],
        /--outside-scope must be an integer from 0 to 1000/,
      ],
      [["--session", "ended", "--outside-scope", "x"], /non-negative integer/],
      [
        ["--session", "done"],
        /--session must be manual, ended, stopped or throttled/,
      ],
    ] as const) {
      const r = panelScore(s, runId, [...flags], "2026-11-26T10:00:00.000Z");
      assert.equal(r.code, 2, flags.join(" "));
      assert.match(r.err, why);
    }
    assert.equal(
      cli(
        ["abandon", "--run", runId, "--nonce", "XYZ"],
        { home: s.home },
        T_SCORE,
      ).code,
      2,
    );
    // A stopped session is scored and derives as incomplete.
    const st = panelScore(
      s,
      runId,
      ["--session", "stopped"],
      "2026-11-26T10:00:00.000Z",
    );
    assert.equal(st.code, 0, st.err);
    assert.equal(st.json(PROBE_MARKER).outcome, "incomplete");
  } finally {
    s.cleanup();
  }
});

test('panel: probe-run@1 accepts exactly the 12 keys or the 12 plus runner "panel"; the panel model falls back to unknown', () => {
  const s = setup();
  try {
    define(s);
    const p = prepare(s);
    const rec = JSON.parse(readFileSync(p.file, "utf8"));
    assert.ok(parseProbeRunRecord(rec));
    assert.equal(parseProbeRunRecord(rec)!.runner, undefined);
    assert.equal(
      parseProbeRunRecord({ ...rec, runner: "panel" })!.runner,
      "panel",
    );
    assert.equal(parseProbeRunRecord({ ...rec, runner: "terminal" }), null);
    assert.equal(parseProbeRunRecord({ ...rec, runner: null }), null);
    assert.equal(parseProbeRunRecord({ ...rec, runner: "panel", x: 1 }), null);
    // panelModel reads the probe-worker definition of a checkout; anything else is unknown.
    assert.deepEqual(panelModel(), {
      id: "claude-opus-5.5",
      version: null,
      source: "declared",
    });
    const unknown = { id: "auto", version: null, source: "unknown" };
    assert.deepEqual(panelModel(s.outside), unknown);
    write(s.outside, { "agents/probe-worker.json": '{"model":"auto"}' });
    assert.deepEqual(panelModel(s.outside), unknown);
    write(s.outside, { "agents/probe-worker.json": '{"model":"a b"}' });
    assert.deepEqual(panelModel(s.outside), unknown);
  } finally {
    s.cleanup();
  }
});

test("invariant: the target stays read-only through a panel prepare and score (every byte and link hashed before and after)", () => {
  const s = setup();
  try {
    define(s);
    const before = treeOf(s.target);
    assert.ok([...before.values()].some((v) => v.startsWith("link:")));
    const p = panelPrepare(s);
    assert.equal(p.code, 0, p.err);
    const runId = p.json(PROBE_PREPARED_MARKER).runId as string;
    write(p.json(PROBE_PREPARED_MARKER).copyDir, {
      "src/count.ts": CONSOLE_COUNT,
    });
    assert.equal(panelScore(s, runId).code, 0);
    assert.deepEqual(treeOf(s.target), before);
  } finally {
    s.cleanup();
  }
});

test("invariant: a panel run writes only under probes/<projectKey>/<experimentId>/ and its own copy; experiments, observations, check-ins and watch.json stay byte-identical", () => {
  const s = setup();
  try {
    define(s);
    // A check-in so the observations and check-in areas exist too.
    recordCheckin(s.target, { ...s.loc, now: at("2026-11-24T10:00:00.000Z") });
    const before = treeOf(s.home);
    const copy = s.copyTo();
    const p = panelPrepare(s, copy);
    assert.equal(p.code, 0, p.err);
    const runId = p.json(PROBE_PREPARED_MARKER).runId as string;
    write(copy, { "src/count.ts": REPORTED_COUNT });
    assert.equal(panelScore(s, runId).code, 0);
    const after = treeOf(s.home);
    const copyRel = `copies/${copy.split("/").pop()}`;
    const runDir = `probes/${s.key}/${EXP}`;
    const allowed = (rel: string) =>
      rel === "probes" ||
      rel === `probes/${s.key}` ||
      rel === runDir ||
      rel.startsWith(`${runDir}/`) ||
      rel === "copies" ||
      rel === copyRel ||
      rel.startsWith(`${copyRel}/`);
    for (const [rel, v] of after)
      if (before.get(rel) !== v)
        assert.ok(allowed(rel), `written outside the record area: ${rel}`);
    for (const rel of before.keys())
      assert.ok(after.has(rel), `removed: ${rel}`);
    const untouched = (prefix: string) =>
      [...before].filter(([k]) => k === prefix || k.startsWith(`${prefix}/`));
    for (const area of [
      "experiments",
      "observations",
      "checkins",
      "watch.json",
    ]) {
      const b = untouched(area);
      assert.ok(b.length > 0, `${area} exists in the fixture`);
      for (const [k, v] of b) assert.equal(after.get(k), v, k);
      assert.equal(
        [...after.keys()].filter((k) => k === area || k.startsWith(`${area}/`))
          .length,
        b.length,
        `${area} gained entries`,
      );
    }
    // The run directory holds exactly the prepared and the scored record.
    assert.deepEqual(readdirSync(join(s.home, runDir)).sort(), [
      `${runId}.json`,
      `${runId}.prepared.json`,
    ]);
  } finally {
    s.cleanup();
  }
});

test("invariant: zero verdict weight, extended to panel runs (runner panel, listed-in-prompt, outsideScope > 0, incomplete sessions)", () => {
  const s = setup();
  try {
    const before = JSON.stringify(listExperiments({ home: s.home }));
    const beforeList = JSON.stringify(
      listCheckins({ home: s.home }).experiments,
    );
    define(s);
    // A terminal run and two panel runs, one ended with writes outside the copy, one throttled.
    flow(s, (c) => write(c, { "src/count.ts": CONSOLE_COUNT }));
    for (const [i, extra] of [
      ["--session", "ended", "--outside-scope", "7"],
      ["--session", "throttled", "--resumes", "3", "--outside-scope", "1"],
    ].entries()) {
      const now = plusDays(T_PREP, i + 1);
      const p = panelPrepare(s, s.copyTo(), now);
      assert.equal(p.code, 0, p.err);
      write(p.json(PROBE_PREPARED_MARKER).copyDir, {
        "src/count.ts": REPORTED_COUNT,
      });
      const r = panelScore(
        s,
        p.json(PROBE_PREPARED_MARKER).runId,
        extra,
        plusDays(now, 0.01),
      );
      assert.equal(r.code, 0, r.err);
    }
    const [e] = probesOf(s);
    // Delivery groups: the terminal run and the panel runs share a harness hash, never a group.
    assert.deepEqual(
      e!.groups.map((g) => [g.delivery, g.runs.length]),
      [
        ["workspace", 1],
        ["listed-in-prompt", 2],
      ],
    );
    assert.equal(e!.groups[0]!.harnessHash, e!.groups[1]!.harnessHash);
    assert.deepEqual(e!.groups[1]!.counts, {
      followed: 1,
      notFollowed: 0,
      noOpportunity: 0,
      incomplete: 1,
      invalid: 0,
    });
    assert.equal(JSON.stringify(listExperiments({ home: s.home })), before);
    assert.equal(
      JSON.stringify(listCheckins({ home: s.home }).experiments),
      beforeList,
    );
  } finally {
    s.cleanup();
  }
});
