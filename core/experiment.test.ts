import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { runAdoptionEvaluation } from "./adoption.ts";
import { listCheckins, recordCheckin } from "./checkin.ts";
import type { RecordOptions } from "./checkin.ts";
import { listMain } from "./checkin-cli.ts";
import {
  DEFAULT_THRESHOLDS,
  FREEZE_SCHEMA,
  MAX_RULE_TEXT,
  OBSERVATION_SCHEMA,
  deriveExperiment,
  freezeRule,
  judge,
  observeExperiments,
  parseFreezeRecord,
  parseObservationRecord,
} from "./experiment.ts";
import type {
  FreezeInput,
  FreezeRecord,
  JudgeInput,
  ObservationRecord,
} from "./experiment.ts";
import { main as freezeMain } from "./freeze-cli.ts";
import { HARNESS_MANIFEST_SCHEMA } from "./harness-manifest.ts";
import { presetParams } from "./rule-checkers.ts";
import { EXP001_BASELINE, EXP001_POST } from "./test-helpers.ts";
import {
  CHECKINS_DIR_NAME,
  EXPERIMENTS_DIR_NAME,
  OBSERVATIONS_DIR_NAME,
} from "./wall-doctor-home.ts";
import { WatchInputError, addWatch, manualProjectKey } from "./watch.ts";

const T_FREEZE = "2026-11-23T01:00:00.000Z";
const T1 = "2026-11-30T00:00:05.123Z";
const T2 = "2026-12-07T00:00:05.123Z";
const RULE_FILE = "aidlc/spaces/default/memory/project.md";
const RULE_TEXT =
  "All user-facing output must go through the shared reporter in src/report.ts (report.info / report.error). Do not call console.* directly in any other source file.";

const sha = (b: string | Buffer) =>
  createHash("sha256").update(b).digest("hex");
const at = (iso: string) => () => new Date(iso);

/** Harness files on top of exp-001's tree: every part of the harness set. */
const HARNESS_EXTRA: Record<string, string> = {
  ".kiro/steering/tech.md": "# Tech\n",
  ".kiro/agents/dev.json": '{"name":"dev"}\n',
  ".kiro/hooks/lint.json": '{"version":"v1"}\n',
  ".kiro/settings/mcp.json": "{}\n",
  "CLAUDE.md": "# Claude\n",
  // Not in the harness set.
  ".kiro/specs/x/requirements.md": "# spec\n",
  "aidlc/spaces/default/intents/i.md": "# intent\n",
};

function write(dir: string, files: Record<string, string>) {
  for (const [rel, content] of Object.entries(files)) {
    const p = join(dir, ...rel.split("/"));
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content);
  }
}

function setup(opts: { register?: boolean } = {}) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "wall-doctor-exp-")));
  const home = join(base, "wd");
  const importsDir = join(home, "wall-doctor-imports");
  const target = join(base, "projects", "mdindex");
  const outside = join(base, "outside");
  mkdirSync(outside, { recursive: true });
  writeFileSync(join(outside, "secret.json"), '{"token":"x"}\n');
  write(target, { ...EXP001_BASELINE, ...HARNESS_EXTRA });
  // A link out of the target in .kiro/agents: listed, never hashed.
  symlinkSync(
    join(outside, "secret.json"),
    join(target, ".kiro", "agents", "leak.json"),
  );
  const loc = { home, importsDir };
  if (opts.register !== false) addWatch(target, { ...loc, now: at(T_FREEZE) });
  return {
    base,
    home,
    importsDir,
    target,
    loc,
    key: manualProjectKey(realpathSync(target)),
    cleanup: () => rmSync(base, { recursive: true, force: true }),
  };
}

const input = (o: Partial<FreezeInput> = {}): FreezeInput => ({
  experimentId: "exp-001-output-via-report",
  ruleFile: RULE_FILE,
  ruleText: RULE_TEXT,
  reason: "Does the memory-layer rule route output through the reporter?",
  params: presetParams("output-via-report")!,
  model: null,
  kiroVersion: null,
  thresholds: { ...DEFAULT_THRESHOLDS },
  ...o,
});

// The real evaluation, once per target path (only the inbox handling is under test).
const evals = new Map<string, ReturnType<typeof runAdoptionEvaluation>>();
const fast: RecordOptions["evaluate"] = (t, now) => {
  let e = evals.get(t);
  if (!e) {
    e = runAdoptionEvaluation(t, now);
    evals.set(t, e);
  }
  return e;
};

const checkin = (
  s: ReturnType<typeof setup>,
  iso: string,
  extra: Partial<RecordOptions> = {},
) =>
  recordCheckin(s.target, { ...s.loc, now: at(iso), evaluate: fast, ...extra });

// ------------------------------------------------------------------ freeze

test("freeze-rule: the record is wall-doctor/experiment-freeze@1 with the design's fields, written once with 0600 in 0700 directories", () => {
  const s = setup();
  try {
    const { record, file } = freezeRule(s.target, input(), {
      ...s.loc,
      now: at(T_FREEZE),
    });
    assert.equal(
      file,
      join(
        s.home,
        EXPERIMENTS_DIR_NAME,
        s.key,
        "exp-001-output-via-report.json",
      ),
    );
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), record);
    assert.deepEqual(Object.keys(record), [
      "schema",
      "experimentId",
      "projectKey",
      "frozenAt",
      "reason",
      "rule",
      "checker",
      "harness",
      "model",
      "kiroVersion",
      "aidlcVersion",
      "thresholds",
      "baseline",
    ]);
    assert.equal(record.schema, FREEZE_SCHEMA);
    assert.equal(record.projectKey, s.key);
    assert.equal(record.frozenAt, T_FREEZE);
    assert.deepEqual(record.rule, {
      file: RULE_FILE,
      sha256: sha(EXP001_BASELINE[RULE_FILE]!),
      text: RULE_TEXT,
    });
    assert.deepEqual(record.checker, {
      id: "pattern-count",
      version: 1,
      params: presetParams("output-via-report"),
    });
    assert.deepEqual(record.model, {
      id: "auto",
      version: null,
      source: "unknown",
    });
    assert.equal(record.kiroVersion, null);
    assert.deepEqual(record.thresholds, { minOpportunities: 5, minDrop: 0.3 });
    assert.equal(record.harness.schema, HARNESS_MANIFEST_SCHEMA);
    assert.ok(parseFreezeRecord(record));
    assert.equal(statSync(file).mode & 0o777, 0o600);
    assert.equal(statSync(dirname(file)).mode & 0o777, 0o700);
    assert.equal(statSync(dirname(dirname(file))).mode & 0o777, 0o700);
  } finally {
    s.cleanup();
  }
});

test("freeze-rule: the baseline is the checker run at freeze, per file with sha256, not retrospective", () => {
  const s = setup();
  try {
    const { record } = freezeRule(s.target, input(), {
      ...s.loc,
      now: at(T_FREEZE),
    });
    const b = record.baseline;
    assert.equal(b.measuredRetrospectively, false);
    assert.equal(b.opportunities, 9);
    assert.equal(b.violations, 9);
    assert.equal(b.complianceRate, 0);
    assert.equal(b.complete, true);
    assert.equal(b.omitted, 0);
    assert.deepEqual(
      b.perFile.map((f) => [f.path, f.sha256, f.opportunities, f.violations]),
      ["src/cli.ts", "src/indexer.ts", "src/parser.ts", "src/searcher.ts"].map(
        (p) => [
          p,
          sha(EXP001_BASELINE[p]!),
          p === "src/cli.ts" ? 9 : 0,
          p === "src/cli.ts" ? 9 : 0,
        ],
      ),
    );
  } finally {
    s.cleanup();
  }
});

test("freeze-rule: the harness hash recomputes from the documented definition; memory and .kiro/agents files are in it, an outside link is unhashed", () => {
  const s = setup();
  try {
    const { record } = freezeRule(s.target, input(), {
      ...s.loc,
      now: at(T_FREEZE),
    });
    const h = record.harness;
    const paths = h.files.map((f) => f.path);
    assert.deepEqual(paths, [
      ".kiro/agents/dev.json",
      ".kiro/agents/leak.json",
      ".kiro/hooks/lint.json",
      ".kiro/settings/mcp.json",
      ".kiro/steering/tech.md",
      "CLAUDE.md",
      RULE_FILE,
    ]);
    assert.deepEqual(h.files[1], {
      path: ".kiro/agents/leak.json",
      origin: "agents",
      unreadable: "outside-root",
    });
    // Independently: SHA-256 over "path\0sha256\n" (unreadable "path\0-\n"),
    // sorted by path, from the raw bytes on disk.
    const lines = [...paths]
      .sort()
      .map((p) =>
        p === ".kiro/agents/leak.json"
          ? `${p}\0-\n`
          : `${p}\0${sha(readFileSync(join(s.target, p)))}\n`,
      )
      .join("");
    assert.equal(h.hash, sha(Buffer.from(lines, "utf8")));
    assert.equal(h.complete, true);
    // The outside file's hash appears nowhere in the record.
    const text = JSON.stringify(record);
    assert.ok(
      !text.includes(sha(readFileSync(join(s.base, "outside", "secret.json")))),
    );
  } finally {
    s.cleanup();
  }
});

test("freeze-rule: an existing freeze is never overwritten (wx)", () => {
  const s = setup();
  try {
    const { file } = freezeRule(s.target, input(), {
      ...s.loc,
      now: at(T_FREEZE),
    });
    const before = readFileSync(file);
    assert.throws(
      () =>
        freezeRule(s.target, input({ reason: "again" }), {
          ...s.loc,
          now: at(T1),
        }),
      (e: Error) =>
        !(e instanceof WatchInputError) && /already exists/.test(e.message),
    );
    assert.deepEqual(readFileSync(file), before);
  } finally {
    s.cleanup();
  }
});

test("freeze-rule: refuses an unregistered project, a rule file outside the harness set, an over-long excerpt, and an import", () => {
  const s = setup({ register: false });
  try {
    const opts = { ...s.loc, now: at(T_FREEZE) };
    assert.throws(
      () => freezeRule(s.target, input(), opts),
      /npm run watch -- add/,
    );
    addWatch(s.target, { ...s.loc, now: at(T_FREEZE) });
    assert.throws(
      () => freezeRule(s.target, input({ ruleFile: "README.md" }), opts),
      (e: Error) =>
        e instanceof WatchInputError &&
        /not in the harness set/.test(e.message),
    );
    assert.throws(
      () =>
        freezeRule(
          s.target,
          input({ ruleText: "x".repeat(MAX_RULE_TEXT + 1) }),
          opts,
        ),
      WatchInputError,
    );
    assert.throws(
      () => freezeRule(s.target, input({ experimentId: "Bad/Id" }), opts),
      WatchInputError,
    );
    // An import: a directory directly in the imports area named <name>-<8 hex>.
    mkdirSync(s.importsDir, { recursive: true, mode: 0o700 });
    const imp = join(s.importsDir, "patient-1a2b3c4d");
    write(imp, { ...EXP001_BASELINE });
    assert.throws(
      () => freezeRule(imp, input(), opts),
      (e: Error) =>
        e instanceof WatchInputError && /is an import/.test(e.message),
    );
    assert.equal(readdirSync(s.home).includes(EXPERIMENTS_DIR_NAME), false);
  } finally {
    s.cleanup();
  }
});

test("freeze-rule CLI: usage errors exit 2, a freeze exits 0 and says what was frozen", () => {
  const s = setup();
  try {
    const run = (argv: string[]) => {
      const o: string[] = [];
      const e: string[] = [];
      const code = freezeMain(
        argv,
        { out: (x) => o.push(x), err: (x) => e.push(x), now: at(T_FREEZE) },
        s.loc,
      );
      return { code, o: o.join("\n"), e: e.join("\n") };
    };
    const req = [
      "--id",
      "exp-cli",
      "--rule-file",
      RULE_FILE,
      "--rule-text",
      "Use report.*",
      "--reason",
      "test",
    ];
    assert.equal(run([s.target, ...req]).code, 2);
    assert.equal(
      run([s.target, ...req, "--preset", "output-via-report", "--scope", "x"])
        .code,
      2,
    );
    assert.equal(run([s.target, ...req, "--preset", "nope"]).code, 2);
    assert.equal(
      run([
        s.target,
        ...req,
        "--preset",
        "output-via-report",
        "--min-drop",
        "0",
      ]).code,
      2,
    );
    assert.equal(
      run([
        s.target,
        ...req,
        "--preset",
        "output-via-report",
        "--model-version",
        "1",
      ]).code,
      2,
    );
    const ok = run([
      s.target,
      ...req,
      "--preset",
      "output-via-report",
      "--model",
      "claude-sonnet-4.5",
      "--min-opportunities",
      "8",
    ]);
    assert.equal(ok.code, 0, ok.e);
    assert.match(ok.o, /rule frozen: exp-cli/);
    assert.match(
      ok.o,
      /baseline \(at freeze\): 9 violation\(s\) of 9 opportunit/,
    );
    assert.match(ok.o, /model: claude-sonnet-4\.5 \(declared\)/);
    assert.match(ok.o, /at least 8 post-change opportunities/);
    // Custom params, not a preset.
    const custom = run([
      s.target,
      "--id",
      "exp-custom",
      "--rule-file",
      ".kiro/steering/tech.md",
      "--rule-text",
      "No debug",
      "--reason",
      "test",
      "--scope",
      "src/**/*.ts",
      "--opportunity",
      "console\\.\\w+\\(",
      "--violation",
      "debug",
    ]);
    assert.equal(custom.code, 0, custom.e);
    assert.equal(
      run([s.target, ...req, "--preset", "output-via-report"]).code,
      1,
    );
  } finally {
    s.cleanup();
  }
});

// ----------------------------------------------------------------- observe

test("record-checkin writes one observation per freeze next to the check-in: the changed scope files and their totals", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    write(s.target, EXP001_POST);
    const r = checkin(s, T1);
    assert.equal(r.observations.error, undefined);
    assert.equal(r.observations.outcomes.length, 1);
    const out = r.observations.outcomes[0]!;
    assert.ok(out.ok);
    assert.equal(
      out.file,
      join(
        s.home,
        OBSERVATIONS_DIR_NAME,
        s.key,
        "exp-001-output-via-report",
        "20261130T000005Z.json",
      ),
    );
    const o = JSON.parse(readFileSync(out.file, "utf8"));
    assert.deepEqual(o, out.observation);
    assert.ok(parseObservationRecord(o));
    assert.deepEqual(Object.keys(o), [
      "schema",
      "experimentId",
      "projectKey",
      "generatedAt",
      "harnessHash",
      "checker",
      "changed",
      "totals",
      "complete",
      "omitted",
    ]);
    assert.equal(o.schema, OBSERVATION_SCHEMA);
    assert.equal(o.generatedAt, T1);
    assert.deepEqual(o.checker, { id: "pattern-count", version: 1 });
    assert.deepEqual(
      o.changed.map(
        (f: { path: string; opportunities: number; violations: number }) => [
          f.path,
          f.opportunities,
          f.violations,
        ],
      ),
      [
        ["src/cli.ts", 16, 0],
        ["src/stats.ts", 0, 0],
      ],
    );
    assert.deepEqual(o.totals, { opportunities: 16, violations: 0 });
    assert.equal(o.complete, true);
    assert.equal(statSync(out.file).mode & 0o777, 0o600);
    // The check-in itself landed in the inbox as before.
    assert.ok(statSync(r.file).isFile());
    assert.equal(dirname(dirname(r.file)), join(s.home, CHECKINS_DIR_NAME));
  } finally {
    s.cleanup();
  }
});

test("record-checkin: a broken freeze record degrades its observation; the check-in and the other experiments still land", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    const dir = join(s.home, EXPERIMENTS_DIR_NAME, s.key);
    writeFileSync(join(dir, "broken.json"), "{ not json", { mode: 0o600 });
    writeFileSync(
      join(dir, "tampered.json"),
      JSON.stringify({ schema: FREEZE_SCHEMA, experimentId: "tampered" }),
      { mode: 0o600 },
    );
    const r = checkin(s, T1);
    assert.ok(statSync(r.file).isFile());
    const by = new Map(r.observations.outcomes.map((o) => [o.experimentId, o]));
    assert.equal(by.get("broken")!.ok, false);
    assert.equal(by.get("tampered")!.ok, false);
    assert.equal(by.get("exp-001-output-via-report")!.ok, true);
    assert.equal(
      readdirSync(join(s.home, OBSERVATIONS_DIR_NAME, s.key))
        .sort()
        .join(","),
      "exp-001-output-via-report",
    );
  } finally {
    s.cleanup();
  }
});

test("record-checkin: an unsafe experiments area writes no observation and never fails the check-in", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    chmodSync(join(s.home, EXPERIMENTS_DIR_NAME), 0o777);
    const r = checkin(s, T1);
    assert.ok(statSync(r.file).isFile());
    assert.match(r.observations.error!, /group- or world-writable/);
    assert.deepEqual(r.observations.outcomes, []);
  } finally {
    s.cleanup();
  }
});

test("record-checkin: the checkin@1 record bytes are the same with and without a frozen experiment", () => {
  const a = setup();
  try {
    // The same target and clock, two homes; only the first has a freeze.
    freezeRule(a.target, input(), { ...a.loc, now: at(T_FREEZE) });
    const ra = checkin(a, T1);
    const homeB = join(a.base, "wd-b");
    const rb = checkin(a, T1, {
      home: homeB,
      importsDir: join(homeB, "wall-doctor-imports"),
    });
    assert.equal(ra.observations.outcomes.length, 1);
    assert.equal(rb.observations.outcomes.length, 0);
    assert.notEqual(ra.file, rb.file);
    assert.deepEqual(readFileSync(ra.file), readFileSync(rb.file));
    const rec = JSON.parse(readFileSync(ra.file, "utf8"));
    assert.deepEqual(Object.keys(rec), [
      "schema",
      "source",
      "projectKey",
      "recordedAt",
      "diagnosis",
      "rules",
    ]);
    assert.equal(rec.schema, "wall-doctor/checkin@1");
  } finally {
    a.cleanup();
  }
});

test("observeExperiments never observes an import", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    const r = observeExperiments(
      {
        projectKey: s.key,
        path: s.target,
        name: "mdindex",
        source: "import",
        repoUrl: null,
      },
      T1,
      { home: s.home },
    );
    assert.deepEqual(r, { outcomes: [] });
  } finally {
    s.cleanup();
  }
});

// ------------------------------------------------------------ derive/judge

const J = (o: Partial<JudgeInput> = {}): JudgeInput => ({
  thresholds: { minOpportunities: 5, minDrop: 0.3 },
  baseline: { opportunities: 9, violations: 9 },
  post: { opportunities: 16, violations: 0 },
  harnessChanged: false,
  checkerChanged: false,
  latestComplete: true,
  ...o,
});

test("judge: working, not-working and small-effect from the pre-registered thresholds", () => {
  assert.deepEqual(judge(J()), {
    value: "working",
    reasons: [],
    baselineRate: 1,
    postRate: 0,
    drop: 1,
  });
  // A drop of exactly minDrop is working (both float paths).
  assert.equal(
    judge(
      J({
        baseline: { opportunities: 10, violations: 5 },
        post: { opportunities: 10, violations: 2 },
      }),
    ).value,
    "working",
  );
  assert.equal(
    judge(
      J({
        baseline: { opportunities: 10, violations: 10 },
        post: { opportunities: 10, violations: 7 },
      }),
    ).value,
    "working",
  );
  // No drop, and a rise, are not-working.
  for (const v of [5, 6])
    assert.deepEqual(
      judge(
        J({
          baseline: { opportunities: 10, violations: 5 },
          post: { opportunities: 10, violations: v },
        }),
      ),
      {
        value: "not-working",
        reasons: [],
        baselineRate: 0.5,
        postRate: v / 10,
        drop: 0.5 - v / 10,
      },
    );
  const small = judge(
    J({
      baseline: { opportunities: 10, violations: 10 },
      post: { opportunities: 10, violations: 8 },
    }),
  );
  assert.equal(small.value, "undetermined");
  assert.deepEqual(small.reasons, ["small-effect"]);
});

test("judge: every undetermined reason, alone and together, in the design's order", () => {
  const r = (o: Partial<JudgeInput>) => judge(J(o)).reasons;
  assert.deepEqual(r({ post: { opportunities: 3, violations: 0 } }), [
    "insufficient-opportunities",
  ]);
  assert.deepEqual(r({ harnessChanged: true }), ["harness-changed"]);
  assert.deepEqual(r({ checkerChanged: true }), ["checker-changed"]);
  assert.deepEqual(r({ latestComplete: false }), ["incomplete-observation"]);
  // Ceiling: a baseline violation rate below minDrop (0.2 < 0.3), or no baseline opportunities.
  assert.deepEqual(r({ baseline: { opportunities: 10, violations: 2 } }), [
    "ceiling",
  ]);
  assert.deepEqual(r({ baseline: { opportunities: 0, violations: 0 } }), [
    "ceiling",
  ]);
  // Exactly minDrop is not a ceiling.
  assert.deepEqual(
    r({
      baseline: { opportunities: 10, violations: 3 },
      post: { opportunities: 10, violations: 0 },
    }),
    [],
  );
  assert.deepEqual(
    r({
      post: { opportunities: 0, violations: 0 },
      harnessChanged: true,
      checkerChanged: true,
      baseline: { opportunities: 0, violations: 0 },
      latestComplete: false,
    }),
    [
      "insufficient-opportunities",
      "harness-changed",
      "checker-changed",
      "ceiling",
      "incomplete-observation",
    ],
  );
  for (const o of [{ harnessChanged: true }, { checkerChanged: true }])
    assert.equal(judge(J(o)).value, "undetermined");
});

function freezeStub(): FreezeRecord {
  const s = setup();
  try {
    return freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) })
      .record;
  } finally {
    s.cleanup();
  }
}

const obs = (
  f: FreezeRecord,
  generatedAt: string,
  changed: [string, number, number][],
  o: Partial<ObservationRecord> = {},
): ObservationRecord => {
  const files = changed.map(([path, opportunities, violations]) => ({
    path,
    sha256: sha(path + generatedAt),
    opportunities,
    violations,
  }));
  return {
    schema: OBSERVATION_SCHEMA,
    experimentId: f.experimentId,
    projectKey: f.projectKey,
    generatedAt,
    harnessHash: f.harness.hash,
    checker: { id: "pattern-count", version: 1 },
    changed: files,
    totals: {
      opportunities: files.reduce((n, x) => n + x.opportunities, 0),
      violations: files.reduce((n, x) => n + x.violations, 0),
    },
    complete: true,
    omitted: 0,
    ...o,
  };
};

test("deriveExperiment: the latest observation's totals are cumulative since the freeze; counts toward the threshold", () => {
  const f = freezeStub();
  const none = deriveExperiment(f, []);
  assert.deepEqual(none.post, { opportunities: 0, violations: 0 });
  assert.equal(none.checkins, 0);
  assert.equal(none.lastAt, null);
  assert.deepEqual(none.verdict.reasons, ["insufficient-opportunities"]);
  // Check-in 1: cli.ts changed with 3 opportunities ("3 of 5 needed").
  const o1 = obs(f, T1, [["src/cli.ts", 3, 0]]);
  const d1 = deriveExperiment(f, [o1]);
  assert.deepEqual(d1.post, { opportunities: 3, violations: 0 });
  assert.equal(d1.thresholds.minOpportunities, 5);
  assert.deepEqual(d1.verdict.reasons, ["insufficient-opportunities"]);
  // Check-in 2: cli.ts still differs from the baseline, stats.ts is new.
  const o2 = obs(f, T2, [
    ["src/cli.ts", 16, 0],
    ["src/stats.ts", 2, 0],
  ]);
  const d2 = deriveExperiment(f, [o1, o2]);
  assert.deepEqual(d2.post, { opportunities: 18, violations: 0 });
  assert.equal(d2.checkins, 2);
  assert.equal(d2.lastAt, T2);
  assert.deepEqual(d2.baseline, { opportunities: 9, violations: 9 });
  assert.equal(d2.verdict.value, "working");
  assert.equal(d2.harnessChangedAt, null);
  assert.deepEqual(d2.model, { id: "auto", version: null, source: "unknown" });
});

test("deriveExperiment: a harness change or another checker version in any observation is named with the check-in that showed it", () => {
  const f = freezeStub();
  const o1 = obs(f, T1, [["src/cli.ts", 16, 0]], {
    harnessHash: "0".repeat(64),
  });
  const o2 = obs(f, T2, [["src/cli.ts", 16, 0]]);
  const h = deriveExperiment(f, [o1, o2]);
  assert.equal(h.harnessChangedAt, T1);
  assert.deepEqual(h.verdict.reasons, ["harness-changed"]);
  const c = deriveExperiment(f, [
    obs(f, T1, [["src/cli.ts", 16, 0]], {
      checker: { id: "pattern-count", version: 2 },
    }),
  ]);
  assert.equal(c.checkerChangedAt, T1);
  assert.deepEqual(c.verdict.reasons, ["checker-changed"]);
  const inc = deriveExperiment(f, [
    obs(f, T1, [["src/cli.ts", 16, 0]], { complete: false, omitted: 1 }),
  ]);
  assert.deepEqual(inc.verdict.reasons, ["incomplete-observation"]);
});

test("list-checkins: the envelope carries one experiment per freeze, judged in core across check-ins", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    // Before any check-in (no inbox yet): listed, undetermined.
    const l0 = listCheckins({ home: s.home });
    assert.equal(l0.exists, false);
    assert.equal(l0.experiments.length, 1);
    assert.deepEqual(l0.experiments[0]!.verdict.reasons, [
      "insufficient-opportunities",
    ]);
    // Check-in 1: only part of the feature (3 report.* calls).
    write(s.target, {
      "src/cli.ts":
        'report.info("a");\nreport.info("b");\nreport.error("c");\n',
    });
    checkin(s, T1);
    let x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.checkins, 1);
    assert.deepEqual(x.post, { opportunities: 3, violations: 0 });
    assert.deepEqual(x.verdict.reasons, ["insufficient-opportunities"]);
    // Check-in 2: the full feature. cli.ts still differs from the baseline,
    // so it counts again with its current content; stats.ts is new.
    write(s.target, EXP001_POST);
    checkin(s, T2);
    x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.checkins, 2);
    assert.equal(x.lastAt, T2);
    assert.deepEqual(x.post, { opportunities: 16, violations: 0 });
    assert.equal(x.verdict.value, "working");
    assert.deepEqual(x.verdict.reasons, []);
    assert.equal(x.rule.text, RULE_TEXT);
    assert.equal(x.checker.preset, "output-via-report");
    // The listing line carries it.
    const o: string[] = [];
    assert.equal(
      listMain(
        ["--nonce", "0123456789abcdef"],
        { out: (l) => o.push(l), err: () => {} },
        { home: s.home },
      ),
      0,
    );
    const line = o
      .join("\n")
      .split("\n")
      .find((l) => l.startsWith("WALL_DOCTOR_CHECKIN_LIST "))!;
    const env = JSON.parse(line.slice("WALL_DOCTOR_CHECKIN_LIST ".length));
    assert.equal(env.experiments.length, 1);
    assert.equal(env.experiments[0].verdict.value, "working");
    // The listed check-in entries stay checkin@1 records with five keys.
    for (const e of env.entries) assert.equal(Object.keys(e).length, 5);
  } finally {
    s.cleanup();
  }
});

test("list-checkins: an edit to the rule's own file after the freeze makes the verdict harness-changed", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    write(s.target, {
      ...EXP001_POST,
      [RULE_FILE]: `${EXP001_BASELINE[RULE_FILE]}\nAlso: no emoji.\n`,
    });
    checkin(s, T1);
    const x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.harnessChangedAt, T1);
    assert.equal(x.verdict.value, "undetermined");
    assert.deepEqual(x.verdict.reasons, ["harness-changed"]);
  } finally {
    s.cleanup();
  }
});

test("list-checkins: tampered observation files are left out of the derivation", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    write(s.target, EXP001_POST);
    const r = checkin(s, T1);
    const out = r.observations.outcomes[0]!;
    assert.ok(out.ok);
    // A forged later observation claiming more opportunities, with bad totals.
    const forged = {
      ...out.observation,
      generatedAt: T2,
      totals: { opportunities: 99, violations: 0 },
    };
    writeFileSync(
      join(dirname(out.file), "20261207T000005Z.json"),
      JSON.stringify(forged),
      {
        mode: 0o600,
      },
    );
    const x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.checkins, 1);
    assert.deepEqual(x.post, { opportunities: 16, violations: 0 });
  } finally {
    s.cleanup();
  }
});
