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
  DECLARATION_SCHEMA,
  DEFAULT_THRESHOLDS,
  FREEZE_SCHEMA,
  MAX_RULE_TEXT,
  OBSERVATION_SCHEMA,
  deriveExperiment,
  freezeRule,
  judge,
  observeExperiments,
  parseDeclarationRecord,
  parseFreezeRecord,
  parseObservationRecord,
} from "./experiment.ts";
import type {
  DeclarationRecord,
  FreezeInput,
  FreezeRecord,
  JudgeInput,
  ObservationRecord,
} from "./experiment.ts";
import { main as declareMain } from "./declare-cli.ts";
import { main as freezeMain } from "./freeze-cli.ts";
import { HARNESS_MANIFEST_SCHEMA, harnessHash } from "./harness-manifest.ts";
import type { HarnessFileEntry, HarnessManifest } from "./harness-manifest.ts";
import { presetParams } from "./rule-checkers.ts";
import type { RulesRecord } from "./rules-manifest.ts";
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
      "harness",
    ]);
    assert.equal(o.schema, OBSERVATION_SCHEMA);
    assert.equal(o.generatedAt, T1);
    // Issue #138: the harness manifest behind harnessHash, per file.
    assert.ok(o.harness);
    assert.equal(o.harness.schema, HARNESS_MANIFEST_SCHEMA);
    assert.equal(o.harness.hash, o.harnessHash);
    assert.ok(
      o.harness.files.some(
        (f: { path: string; sha256?: string }) =>
          f.path === RULE_FILE && f.sha256 === sha(EXP001_BASELINE[RULE_FILE]!),
      ),
    );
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

const T3 = "2026-12-14T00:00:05.123Z";
const T4 = "2026-12-21T00:00:05.123Z";
const H1 = "1".repeat(64);
const H2 = "2".repeat(64);
const STEERING_RULE = ".kiro/steering/tech.md";

const J = (o: Partial<JudgeInput> = {}): JudgeInput => ({
  thresholds: { minOpportunities: 5, minDrop: 0.3 },
  baseline: { opportunities: 9, violations: 9 },
  post: { opportunities: 16, violations: 0 },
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
      checkerChanged: true,
      baseline: { opportunities: 0, violations: 0 },
      latestComplete: false,
    }),
    [
      "insufficient-opportunities",
      "checker-changed",
      "ceiling",
      "incomplete-observation",
    ],
  );
  assert.equal(judge(J({ checkerChanged: true })).value, "undetermined");
});

function freezeStub(o: Partial<FreezeInput> = {}): FreezeRecord {
  const s = setup();
  try {
    return freezeRule(s.target, input(o), { ...s.loc, now: at(T_FREEZE) })
      .record;
  } finally {
    s.cleanup();
  }
}

/** An observation; each changed file is [path, opportunities, violations, content version]. */
const obs = (
  f: FreezeRecord,
  generatedAt: string,
  changed: [string, number, number, string?][],
  o: Partial<ObservationRecord> = {},
): ObservationRecord => {
  const files = changed.map(([path, opportunities, violations, v]) => ({
    path,
    sha256: sha(path + (v ?? generatedAt)),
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

/**
 * A check-in's rules manifest: the freeze's rules-set entries with `edit`
 * applied (a string is the new content, null removes the file; an unknown
 * path is added as steering).
 */
function rulesAt(
  f: FreezeRecord,
  generatedAt: string,
  edit: Record<string, string | null> = {},
  o: { complete?: boolean } = {},
): RulesRecord {
  const files: Record<string, unknown>[] = [];
  for (const x of f.harness.files) {
    if (!["steering", "CLAUDE.md", "AGENTS.md"].includes(x.origin)) continue;
    if (!(x.path in edit)) files.push({ ...x });
    else if (edit[x.path] !== null)
      files.push({
        ...x,
        bytes: edit[x.path]!.length,
        sha256: sha(edit[x.path]!),
      });
  }
  for (const [p, v] of Object.entries(edit))
    if (v !== null && !files.some((x) => x.path === p))
      files.push({
        path: p,
        origin: "steering",
        bytes: v.length,
        sha256: sha(v),
      });
  files.sort((a, b) => ((a.path as string) < (b.path as string) ? -1 : 1));
  const complete = o.complete ?? true;
  return {
    projectKey: f.projectKey,
    diagnosis: { generatedAt },
    rules: {
      schema: "wall-doctor/rules-manifest@1",
      algorithm: "sha256",
      complete,
      omitted: complete ? 0 : 1,
      files: files as never,
    },
  };
}

const chainOf = (records: RulesRecord[], truncated = false) => ({
  checkins: { records, truncated },
});

const mark = (
  f: FreezeRecord,
  change: { at: string; fromHash: string; toHash: string },
  reason = "Reformatted the hooks file; no rule text changed.",
  declaredAt = "2026-12-22T09:00:00.000Z",
): DeclarationRecord => ({
  schema: DECLARATION_SCHEMA,
  experimentId: f.experimentId,
  projectKey: f.projectKey,
  declaredAt,
  kind: "unrelated-harness-change",
  reason,
  change,
});

const modelDecl = (
  f: FreezeRecord,
  from: string,
  id: string,
  declaredAt = "2026-12-22T09:00:00.000Z",
): DeclarationRecord => ({
  schema: DECLARATION_SCHEMA,
  experimentId: f.experimentId,
  projectKey: f.projectKey,
  declaredAt,
  kind: "model-change",
  reason: "Switched the workspace model.",
  from,
  model: { id, version: null, source: "declared" },
});

test("segments: no harness change is one open segment with S1's numbers (cumulative since the freeze)", () => {
  const f = freezeStub();
  const none = deriveExperiment(f, []);
  assert.equal(none.segments.length, 1);
  assert.deepEqual(none.segments[0]!.post, { opportunities: 0, violations: 0 });
  assert.equal(none.segments[0]!.checkins, 0);
  assert.equal(none.segments[0]!.lastAt, null);
  assert.equal(none.segments[0]!.since, T_FREEZE);
  assert.equal(none.segments[0]!.closed, false);
  assert.deepEqual(none.segments[0]!.verdict.reasons, [
    "insufficient-opportunities",
  ]);
  assert.equal(none.superseded, null);
  // Check-in 1: cli.ts changed with 3 opportunities ("3 of 5 needed").
  const o1 = obs(f, T1, [["src/cli.ts", 3, 0]]);
  const d1 = deriveExperiment(f, [o1]);
  assert.deepEqual(d1.segments[0]!.post, { opportunities: 3, violations: 0 });
  assert.deepEqual(d1.segments[0]!.verdict.reasons, [
    "insufficient-opportunities",
  ]);
  // Check-in 2: cli.ts still differs from the baseline, stats.ts is new.
  const o2 = obs(f, T2, [
    ["src/cli.ts", 16, 0],
    ["src/stats.ts", 2, 0],
  ]);
  const d2 = deriveExperiment(f, [o1, o2]);
  assert.equal(d2.segments.length, 1);
  const s = d2.segments[0]!;
  assert.deepEqual(s.post, { opportunities: 18, violations: 0 });
  assert.equal(s.checkins, 2);
  assert.equal(s.lastAt, T2);
  assert.equal(s.harnessHash, f.harness.hash);
  assert.deepEqual(s.openedBy, { harnessChange: null, modelChanges: [] });
  assert.deepEqual(s.merged, []);
  assert.deepEqual(s.model, { id: "auto", version: null, source: "unknown" });
  assert.equal(s.verdict.value, "working");
  assert.equal(d2.checkins, 2);
  assert.equal(d2.lastAt, T2);
  assert.deepEqual(d2.baseline, { opportunities: 9, violations: 9 });
  assert.deepEqual(d2.confounds.harnessChanges, []);
  assert.deepEqual(d2.modelChanges, []);
  assert.equal(d2.declarationsIgnored, 0);
});

test("segments: one harness change closes segment 1 at the last old-hash check-in and opens segment 2; verdicts are never pooled", () => {
  const f = freezeStub();
  const o1 = obs(f, T1, [["src/cli.ts", 16, 0, "v1"]]);
  // The harness changed; cli.ts is unchanged since T1, stats.ts is new.
  const o2 = obs(
    f,
    T2,
    [
      ["src/cli.ts", 16, 0, "v1"],
      ["src/stats.ts", 3, 0, "v1"],
    ],
    { harnessHash: H1 },
  );
  const d = deriveExperiment(f, [o1, o2]);
  assert.equal(d.segments.length, 2);
  const [s1, s2] = d.segments;
  assert.equal(s1!.closed, true);
  assert.equal(s1!.checkins, 1);
  assert.equal(s1!.lastAt, T1);
  assert.deepEqual(s1!.post, { opportunities: 16, violations: 0 });
  assert.equal(s1!.verdict.value, "working");
  assert.equal(s2!.index, 2);
  assert.equal(s2!.since, T2);
  assert.equal(s2!.harnessHash, H1);
  assert.equal(s2!.closed, false);
  assert.deepEqual(s2!.openedBy.harnessChange, {
    at: T2,
    fromHash: f.harness.hash,
    toHash: H1,
    unrelated: null,
  });
  // Only the work attributed to segment 2: stats.ts, not cli.ts from segment 1.
  assert.deepEqual(s2!.post, { opportunities: 3, violations: 0 });
  assert.deepEqual(s2!.verdict.reasons, ["insufficient-opportunities"]);
  // Pooled, the latest observation would read 19 opportunities and "working".
  assert.deepEqual(o2.totals, { opportunities: 19, violations: 0 });
  assert.notEqual(s2!.verdict.value, "working");
  // A file edited again in segment 2 counts there with its new content.
  const o3 = obs(
    f,
    T3,
    [
      ["src/cli.ts", 20, 4, "v2"],
      ["src/stats.ts", 3, 0, "v1"],
    ],
    { harnessHash: H1 },
  );
  const e = deriveExperiment(f, [o1, o2, o3]);
  assert.deepEqual(e.segments[1]!.post, { opportunities: 23, violations: 4 });
  assert.deepEqual(e.segments[0]!.post, { opportunities: 16, violations: 0 });
  assert.deepEqual(
    e.confounds.harnessChanges.map((c) => [c.at, c.toHash]),
    [[T2, H1]],
  );
});

test("segments: multiple changes, also back to an earlier hash, each open their own segment", () => {
  const f = freezeStub();
  const H0 = f.harness.hash;
  const d = deriveExperiment(f, [
    obs(f, T1, [["src/cli.ts", 6, 0, "a"]]),
    obs(
      f,
      T2,
      [
        ["src/cli.ts", 6, 0, "a"],
        ["src/b.ts", 5, 5, "a"],
      ],
      { harnessHash: H1 },
    ),
    obs(
      f,
      T3,
      [
        ["src/cli.ts", 6, 0, "a"],
        ["src/b.ts", 5, 5, "a"],
      ],
      { harnessHash: H2 },
    ),
    obs(
      f,
      T4,
      [
        ["src/cli.ts", 6, 0, "a"],
        ["src/b.ts", 5, 5, "a"],
        ["src/c.ts", 7, 0, "a"],
      ],
      { harnessHash: H0 },
    ),
  ]);
  assert.deepEqual(
    d.segments.map((s) => [
      s.index,
      s.harnessHash,
      s.since,
      s.checkins,
      s.post.opportunities,
      s.verdict.value,
    ]),
    [
      [1, H0, T_FREEZE, 1, 6, "working"],
      [2, H1, T2, 1, 5, "not-working"],
      [3, H2, T3, 1, 0, "undetermined"],
      [4, H0, T4, 1, 7, "working"],
    ],
  );
  assert.deepEqual(
    d.segments.map((s) => s.closed),
    [true, true, true, false],
  );
  assert.deepEqual(
    d.confounds.harnessChanges.map((c) => [c.fromHash, c.toHash]),
    [
      [H0, H1],
      [H1, H2],
      [H2, H0],
    ],
  );
});

test("segments: a change at the first check-in leaves segment 1 empty and undetermined", () => {
  const f = freezeStub();
  const d = deriveExperiment(f, [
    obs(f, T1, [["src/cli.ts", 16, 0]], { harnessHash: H1 }),
  ]);
  assert.equal(d.segments.length, 2);
  assert.equal(d.segments[0]!.checkins, 0);
  assert.deepEqual(d.segments[0]!.verdict.reasons, [
    "insufficient-opportunities",
  ]);
  assert.equal(d.segments[0]!.closed, true);
  assert.deepEqual(d.segments[1]!.post, { opportunities: 16, violations: 0 });
  assert.equal(d.segments[1]!.verdict.value, "working");
});

test("segments: a change declared unrelated does not split; the mark and its reason stay on the merged segment", () => {
  const f = freezeStub();
  const o1 = obs(f, T1, [["src/cli.ts", 3, 0, "a"]]);
  const o2 = obs(
    f,
    T2,
    [
      ["src/cli.ts", 3, 0, "a"],
      ["src/s.ts", 13, 0, "a"],
    ],
    { harnessHash: H1 },
  );
  const o3 = obs(
    f,
    T3,
    [
      ["src/cli.ts", 3, 0, "a"],
      ["src/s.ts", 13, 0, "a"],
    ],
    { harnessHash: H2 },
  );
  const m = mark(f, { at: T2, fromHash: f.harness.hash, toHash: H1 });
  const d = deriveExperiment(f, [o1, o2, o3], { declarations: [m] });
  // The marked change merges; the unmarked one at T3 still splits.
  assert.equal(d.segments.length, 2);
  const s1 = d.segments[0]!;
  assert.equal(s1.checkins, 2);
  assert.equal(s1.harnessHash, f.harness.hash);
  assert.deepEqual(s1.merged, [
    {
      at: T2,
      fromHash: f.harness.hash,
      toHash: H1,
      unrelated: { reason: m.reason, declaredAt: m.declaredAt },
    },
  ]);
  // Cumulative across the merged change, as one segment.
  assert.deepEqual(s1.post, { opportunities: 16, violations: 0 });
  assert.equal(s1.verdict.value, "working");
  assert.equal(d.segments[1]!.openedBy.harnessChange!.fromHash, H1);
  // The confound list still names the merged change, with its mark.
  assert.deepEqual(
    d.confounds.harnessChanges.map((c) => [c.at, c.unrelated?.reason ?? null]),
    [
      [T2, m.reason],
      [T3, null],
    ],
  );
  // Both marked: one segment.
  const both = deriveExperiment(f, [o1, o2, o3], {
    declarations: [
      m,
      mark(f, { at: T3, fromHash: H1, toHash: H2 }, "Settings only."),
    ],
  });
  assert.equal(both.segments.length, 1);
  assert.equal(both.segments[0]!.merged.length, 2);
  // A mark that matches no change (wrong hashes), and a second mark of one, are ignored.
  const off = deriveExperiment(f, [o1, o2, o3], {
    declarations: [
      mark(f, { at: T2, fromHash: H2, toHash: H1 }),
      m,
      mark(
        f,
        { at: T2, fromHash: f.harness.hash, toHash: H1 },
        "again",
        "2026-12-23T00:00:00.000Z",
      ),
    ],
    invalidDeclarations: 1,
  });
  assert.equal(off.segments.length, 2);
  assert.equal(off.segments[0]!.merged[0]!.unrelated!.reason, m.reason);
  assert.equal(off.declarationsIgnored, 3);
});

test("segments: a declared model change splits like a harness change and sets the segment's model", () => {
  const f = freezeStub();
  const o1 = obs(f, T1, [["src/cli.ts", 6, 0, "a"]]);
  const o2 = obs(f, T2, [
    ["src/cli.ts", 6, 0, "a"],
    ["src/s.ts", 5, 0, "a"],
  ]);
  const mc = modelDecl(f, "2026-12-01T00:00:00.000Z", "claude-sonnet-4.5");
  const d = deriveExperiment(f, [o1, o2], { declarations: [mc] });
  assert.equal(d.segments.length, 2);
  assert.deepEqual(d.segments[0]!.model, {
    id: "auto",
    version: null,
    source: "unknown",
  });
  assert.equal(d.segments[0]!.checkins, 1);
  const s2 = d.segments[1]!;
  assert.equal(s2.since, "2026-12-01T00:00:00.000Z");
  assert.deepEqual(s2.model, {
    id: "claude-sonnet-4.5",
    version: null,
    source: "declared",
  });
  assert.equal(s2.openedBy.harnessChange, null);
  assert.equal(s2.openedBy.modelChanges.length, 1);
  assert.equal(s2.harnessHash, f.harness.hash);
  assert.deepEqual(s2.post, { opportunities: 5, violations: 0 });
  assert.equal(d.modelChanges.length, 1);
  // Not declared: no split (the model is invisible to the repo).
  assert.equal(deriveExperiment(f, [o1, o2]).segments.length, 1);
  // After the last check-in: an empty, open segment with the new model.
  const late = deriveExperiment(f, [o1, o2], {
    declarations: [modelDecl(f, "2026-12-10T00:00:00.000Z", "gpt-5")],
  });
  assert.equal(late.segments.length, 2);
  assert.equal(late.segments[1]!.checkins, 0);
  assert.equal(late.segments[1]!.model.id, "gpt-5");
  assert.equal(late.segments[0]!.closed, true);
  // Same boundary as a harness change: one segment opened by both.
  const both = deriveExperiment(f, [o1, { ...o2, harnessHash: H1 }], {
    declarations: [mc],
  });
  assert.equal(both.segments.length, 2);
  assert.equal(both.segments[1]!.openedBy.harnessChange!.toHash, H1);
  assert.equal(both.segments[1]!.openedBy.modelChanges.length, 1);
  assert.equal(both.segments[1]!.since, "2026-12-01T00:00:00.000Z");
  // Before the freeze: ignored.
  const early = deriveExperiment(f, [o1, o2], {
    declarations: [modelDecl(f, "2026-11-01T00:00:00.000Z", "gpt-5")],
  });
  assert.equal(early.segments.length, 1);
  assert.equal(early.declarationsIgnored, 1);
});

test("supersede: an edit to the frozen rule's own file ends the experiment; verdicts stop at the last check-in before it", () => {
  const f = freezeStub({ ruleFile: STEERING_RULE });
  const o1 = obs(f, T1, [["src/cli.ts", 16, 0, "a"]]);
  const o2 = obs(
    f,
    T2,
    [
      ["src/cli.ts", 16, 0, "a"],
      ["src/s.ts", 9, 9, "a"],
    ],
    { harnessHash: H1 },
  );
  const o3 = obs(
    f,
    T3,
    [
      ["src/cli.ts", 16, 0, "a"],
      ["src/s.ts", 9, 9, "a"],
    ],
    { harnessHash: H1 },
  );
  const records = [
    rulesAt(f, T1),
    rulesAt(f, T2, { [STEERING_RULE]: "# Tech\nnew rule text\n" }),
    rulesAt(f, T3, { [STEERING_RULE]: "# Tech\nnew rule text\n" }),
  ];
  const d = deriveExperiment(f, [o1, o2, o3], chainOf(records));
  assert.equal(d.ruleEditsVisible, true);
  assert.deepEqual(d.superseded, { at: T2, change: "changed" });
  // No new segment for the edit; segment 1 ends at T1 and is closed.
  assert.equal(d.segments.length, 1);
  assert.equal(d.segments[0]!.checkins, 1);
  assert.equal(d.segments[0]!.lastAt, T1);
  assert.equal(d.segments[0]!.closed, true);
  assert.equal(d.segments[0]!.verdict.value, "working");
  assert.equal(d.checkins, 3);
  assert.deepEqual(d.confounds.harnessChanges, []);
  assert.deepEqual(d.confounds.ruleFiles, [
    { path: STEERING_RULE, change: "changed", seenAt: T2 },
  ]);
  // A mark of the edit's hash change cannot keep it going.
  const marked = deriveExperiment(f, [o1, o2, o3], {
    ...chainOf(records),
    declarations: [mark(f, { at: T2, fromHash: f.harness.hash, toHash: H1 })],
  });
  assert.deepEqual(marked.superseded, { at: T2, change: "changed" });
  assert.equal(marked.segments.length, 1);
  assert.equal(marked.declarationsIgnored, 1);
  // Removal supersedes too.
  const gone = deriveExperiment(
    f,
    [o1, o2],
    chainOf([rulesAt(f, T1), rulesAt(f, T2, { [STEERING_RULE]: null })]),
  );
  assert.deepEqual(gone.superseded, { at: T2, change: "removed" });
  // Another rule file's edit does not supersede: it splits, and is a confound.
  const other = deriveExperiment(
    f,
    [o1, o2],
    chainOf([rulesAt(f, T1), rulesAt(f, T2, { "CLAUDE.md": "# Claude v2\n" })]),
  );
  assert.equal(other.superseded, null);
  assert.equal(other.segments.length, 2);
  assert.deepEqual(other.confounds.ruleFiles, [
    { path: "CLAUDE.md", change: "changed", seenAt: T2 },
  ]);
});

test("supersede: found at the first edit even when the rule file changes more often than the event cap", () => {
  const f = freezeStub({ ruleFile: STEERING_RULE });
  const times = Array.from({ length: 30 }, (_, i) =>
    new Date(Date.parse(T1) + i * 86_400_000).toISOString(),
  );
  const records = times.map((t, i) =>
    rulesAt(f, t, i < 3 ? {} : { [STEERING_RULE]: `v${i}` }),
  );
  const d = deriveExperiment(
    f,
    [obs(f, times[0]!, [["src/cli.ts", 6, 0]])],
    chainOf(records),
  );
  assert.deepEqual(d.superseded, { at: times[3], change: "changed" });
});

test("supersede: a rule in the memory layer is not visible in the check-in records, so its edit splits a segment and the entry says so", () => {
  const f = freezeStub();
  assert.equal(f.rule.file, RULE_FILE);
  const d = deriveExperiment(
    f,
    [
      obs(f, T1, [["src/cli.ts", 6, 0]]),
      obs(f, T2, [["src/cli.ts", 6, 0]], { harnessHash: H1 }),
    ],
    chainOf([rulesAt(f, T1), rulesAt(f, T2)]),
  );
  assert.equal(d.ruleEditsVisible, false);
  assert.equal(d.superseded, null);
  assert.equal(d.segments.length, 2);
  // The hash change is a confound; no rule-file event explains it.
  assert.equal(d.confounds.harnessChanges.length, 1);
  assert.deepEqual(d.confounds.ruleFiles, []);
});

/**
 * The freeze's harness manifest with `edit` applied (a string is the new
 * content, null removes the file), as an observation's per-file hashes
 * (Issue #138). `complete: false` marks one candidate omitted.
 */
function harnessAt(
  f: FreezeRecord,
  edit: Record<string, string | null> = {},
  o: { complete?: boolean } = {},
): HarnessManifest {
  const files: HarnessFileEntry[] = [];
  for (const x of f.harness.files) {
    if (!(x.path in edit)) files.push({ ...x });
    else if (edit[x.path] !== null)
      files.push({
        path: x.path,
        origin: x.origin,
        bytes: edit[x.path]!.length,
        sha256: sha(edit[x.path]!),
      });
  }
  const complete = o.complete ?? true;
  return {
    schema: HARNESS_MANIFEST_SCHEMA,
    algorithm: "sha256",
    hash: harnessHash(files),
    complete,
    omitted: complete ? 0 : 1,
    files,
  };
}

/** An observation carrying per-file harness hashes (its harnessHash follows them). */
const hobs = (
  f: FreezeRecord,
  generatedAt: string,
  changed: [string, number, number, string?][],
  harness: HarnessManifest,
): ObservationRecord =>
  obs(f, generatedAt, changed, { harnessHash: harness.hash, harness });

test("observation@1: the optional harness key is parsed strictly; every pre-#138 rejection still holds", () => {
  const f = freezeStub();
  const old = obs(f, T1, [["src/cli.ts", 6, 0]]);
  // A pre-#138 record (ten keys) still parses, unchanged.
  assert.deepEqual(parseObservationRecord(old), old);
  const h = harnessAt(f);
  const withH = { ...old, harnessHash: h.hash, harness: h };
  assert.deepEqual(parseObservationRecord(withH), withH);
  // The manifest must be the one harnessHash was computed from.
  assert.equal(
    parseObservationRecord({ ...withH, harnessHash: H1 }),
    null,
    "harnessHash differs from harness.hash",
  );
  // A manifest that is not strictly harness-manifest@1 rejects the record.
  assert.equal(
    parseObservationRecord({ ...withH, harness: { ...h, hash: H1 } }),
    null,
  );
  assert.equal(
    parseObservationRecord({ ...withH, harness: { ...h, extra: 1 } }),
    null,
  );
  assert.equal(parseObservationRecord({ ...withH, harness: null }), null);
  assert.equal(
    parseObservationRecord({
      ...withH,
      harness: {
        ...h,
        files: [
          ...h.files,
          { path: "src/x.ts", origin: "memory", bytes: 1, sha256: H1 },
        ],
      },
    }),
    null,
  );
  // Any other eleventh key, or an extra twelfth one, still rejects.
  assert.equal(parseObservationRecord({ ...old, harnessFiles: h }), null);
  assert.equal(parseObservationRecord({ ...withH, extra: 1 }), null);
  // Ten keys with `harness` standing in for a required one: rejected.
  const missing: Record<string, unknown> = { ...withH };
  delete missing.omitted;
  assert.equal(parseObservationRecord(missing), null);
});

test("supersede (per-file hashes): a memory-layer rule edited after the freeze is superseded at the first observation that shows it", () => {
  const f = freezeStub();
  assert.equal(f.rule.file, RULE_FILE);
  const edited = harnessAt(f, { [RULE_FILE]: "# Project\nnew text\n" });
  const o1 = hobs(f, T1, [["src/cli.ts", 16, 0, "a"]], harnessAt(f));
  const o2 = hobs(f, T2, [["src/cli.ts", 16, 0, "a"]], edited);
  const o3 = hobs(f, T3, [["src/cli.ts", 16, 0, "a"]], edited);
  // No check-in records at all: the observations alone are enough.
  const d = deriveExperiment(f, [o1, o2, o3]);
  assert.equal(d.ruleEditsVisible, true);
  assert.deepEqual(d.superseded, { at: T2, change: "changed" });
  assert.equal(d.segments.length, 1);
  assert.equal(d.segments[0]!.checkins, 1);
  assert.equal(d.segments[0]!.lastAt, T1);
  assert.equal(d.segments[0]!.closed, true);
  assert.equal(d.segments[0]!.verdict.value, "working");
  assert.deepEqual(d.confounds.harnessChanges, []);
  // A mark of the edit's hash change cannot keep it going.
  const marked = deriveExperiment(f, [o1, o2, o3], {
    declarations: [
      mark(f, { at: T2, fromHash: f.harness.hash, toHash: edited.hash }),
    ],
  });
  assert.deepEqual(marked.superseded, { at: T2, change: "changed" });
  assert.equal(marked.segments.length, 1);
  assert.equal(marked.declarationsIgnored, 1);
});

test("supersede (per-file hashes): removed from a complete manifest is superseded; an incomplete or unreadable one is not evidence", () => {
  const f = freezeStub();
  const o1 = hobs(f, T1, [["src/cli.ts", 16, 0, "a"]], harnessAt(f));
  const gone = deriveExperiment(f, [
    o1,
    hobs(f, T2, [], harnessAt(f, { [RULE_FILE]: null })),
  ]);
  assert.deepEqual(gone.superseded, { at: T2, change: "removed" });
  assert.equal(gone.segments.length, 1);
  assert.equal(gone.segments[0]!.lastAt, T1);
  // Missing from an incomplete manifest: maybe just left out by the cap.
  const capped = deriveExperiment(f, [
    o1,
    hobs(f, T2, [], harnessAt(f, { [RULE_FILE]: null }, { complete: false })),
  ]);
  assert.equal(capped.superseded, null);
  // Unreadable: no hash, so neither changed nor removed (as in the rules manifest).
  const files = f.harness.files.map((x) =>
    x.path === RULE_FILE
      ? { path: x.path, origin: x.origin, unreadable: "io-error" as const }
      : { ...x },
  );
  const unreadable: HarnessManifest = {
    ...f.harness,
    hash: harnessHash(files),
    files,
  };
  const u = deriveExperiment(f, [o1, hobs(f, T2, [], unreadable)]);
  assert.equal(u.superseded, null);
});

test("supersede (per-file hashes): a .kiro/agents rule edited after the freeze is superseded", () => {
  const agents = ".kiro/agents/dev.json";
  const f = freezeStub({ ruleFile: agents, ruleText: "The dev agent rule." });
  const d = deriveExperiment(f, [
    hobs(f, T1, [["src/cli.ts", 16, 0, "a"]], harnessAt(f)),
    hobs(f, T2, [], harnessAt(f, { [agents]: '{"name":"dev2"}\n' })),
  ]);
  assert.equal(d.ruleEditsVisible, true);
  assert.deepEqual(d.superseded, { at: T2, change: "changed" });
  assert.equal(d.segments.length, 1);
});

test("supersede fallback: an old-format observation chain behaves exactly as before #138", () => {
  // Memory-layer rule, observations without per-file hashes.
  const f = freezeStub();
  const olds = [
    obs(f, T1, [["src/cli.ts", 6, 0]]),
    obs(f, T2, [["src/cli.ts", 6, 0]], { harnessHash: H1 }),
  ];
  const d = deriveExperiment(
    f,
    olds,
    chainOf([rulesAt(f, T1), rulesAt(f, T2)]),
  );
  assert.equal(d.ruleEditsVisible, false);
  assert.equal(d.superseded, null);
  assert.equal(d.segments.length, 2);
  assert.equal(d.segments[1]!.openedBy.harnessChange!.toHash, H1);
  // Steering rule, old observations: the check-in chain still supersedes.
  const g = freezeStub({ ruleFile: STEERING_RULE });
  const s = deriveExperiment(
    g,
    [obs(g, T1, [["src/cli.ts", 6, 0]]), obs(g, T2, [], { harnessHash: H1 })],
    chainOf([rulesAt(g, T1), rulesAt(g, T2, { [STEERING_RULE]: "v2" })]),
  );
  assert.equal(s.ruleEditsVisible, true);
  assert.deepEqual(s.superseded, { at: T2, change: "changed" });
});

test("supersede on a mixed chain: unhashed then hashed observations; found from the hashed part", () => {
  const f = freezeStub();
  const edited = harnessAt(f, { [RULE_FILE]: "# Project\nnew text\n" });
  const chain = [
    obs(f, T1, [["src/cli.ts", 16, 0, "a"]]),
    obs(f, T2, [["src/cli.ts", 16, 0, "a"]]),
    hobs(f, T3, [["src/cli.ts", 16, 0, "a"]], harnessAt(f)),
    hobs(f, T4, [["src/cli.ts", 16, 0, "a"]], edited),
  ];
  const d = deriveExperiment(
    f,
    chain,
    chainOf([rulesAt(f, T1), rulesAt(f, T2)]),
  );
  assert.equal(d.ruleEditsVisible, true);
  assert.deepEqual(d.superseded, { at: T4, change: "changed" });
  assert.equal(d.segments.length, 1);
  assert.equal(d.segments[0]!.checkins, 3);
  assert.equal(d.segments[0]!.lastAt, T3);
  assert.equal(d.checkins, 4);
  // Unchanged rule across the hashed part: not superseded, nothing breaks.
  const same = deriveExperiment(f, chain.slice(0, 3));
  assert.equal(same.superseded, null);
  assert.equal(same.segments.length, 1);
  assert.equal(same.segments[0]!.checkins, 3);
  // A steering rule: the earlier of the check-in chain and the per-file hashes wins.
  const g = freezeStub({ ruleFile: STEERING_RULE });
  const e = deriveExperiment(
    g,
    [
      obs(g, T1, []),
      hobs(g, T2, [], harnessAt(g)),
      hobs(g, T3, [], harnessAt(g, { [STEERING_RULE]: "v2" })),
    ],
    chainOf([rulesAt(g, T1, { [STEERING_RULE]: "v2" })]),
  );
  assert.deepEqual(e.superseded, { at: T1, change: "changed" });
});

test("confounds: rule-file events of the window from the rules manifests; a check-in without one marks them incomplete", () => {
  const f = freezeStub();
  const o1 = obs(f, T1, [["src/cli.ts", 6, 0]], { harnessHash: H1 });
  const o2 = obs(f, T2, [["src/cli.ts", 6, 0]], { harnessHash: H2 });
  const before: RulesRecord = rulesAt(f, "2026-11-20T00:00:00.000Z", {
    "CLAUDE.md": "old",
  });
  const d = deriveExperiment(
    f,
    [o1, o2],
    chainOf([
      before,
      rulesAt(f, T1, {
        ".kiro/steering/new.md": "# new\n",
        "CLAUDE.md": "# Claude v2\n",
      }),
      rulesAt(f, T2, { "CLAUDE.md": "# Claude v2\n" }),
    ]),
  );
  // The record before the freeze is not in the window: the freeze is the anchor.
  assert.deepEqual(d.confounds.ruleFiles, [
    { path: ".kiro/steering/new.md", change: "added", seenAt: T1 },
    { path: "CLAUDE.md", change: "changed", seenAt: T1 },
    { path: ".kiro/steering/new.md", change: "removed", seenAt: T2 },
  ]);
  assert.equal(d.confounds.ruleFilesIncomplete, false);
  assert.equal(d.confounds.ruleFilesOmitted, 0);
  assert.equal(d.confounds.harnessChanges.length, 2);
  // T2's check-in carried no manifest: its events cannot be shown.
  const gap = deriveExperiment(
    f,
    [o1, o2],
    chainOf([
      rulesAt(f, T1),
      { projectKey: f.projectKey, diagnosis: { generatedAt: T2 } },
    ]),
  );
  assert.equal(gap.confounds.ruleFilesIncomplete, true);
  // No check-in records at all, with observations: incomplete too.
  assert.equal(deriveExperiment(f, [o1]).confounds.ruleFilesIncomplete, true);
  assert.equal(deriveExperiment(f, []).confounds.ruleFilesIncomplete, false);
  // A truncated history.
  assert.equal(
    deriveExperiment(f, [o1], chainOf([rulesAt(f, T1)], true)).confounds
      .ruleFilesIncomplete,
    true,
  );
});

test("segments: another checker version in a segment makes only that segment checker-changed", () => {
  const f = freezeStub();
  const d = deriveExperiment(f, [
    obs(f, T1, [["src/cli.ts", 16, 0, "a"]]),
    obs(
      f,
      T2,
      [
        ["src/cli.ts", 16, 0, "a"],
        ["src/s.ts", 6, 0, "a"],
      ],
      {
        harnessHash: H1,
        checker: { id: "pattern-count", version: 2 },
      },
    ),
  ]);
  assert.deepEqual(d.segments[0]!.verdict.reasons, []);
  assert.equal(d.segments[1]!.checkerChangedAt, T2);
  assert.deepEqual(d.segments[1]!.verdict.reasons, ["checker-changed"]);
  const inc = deriveExperiment(f, [
    obs(f, T1, [["src/cli.ts", 16, 0]], { complete: false, omitted: 1 }),
  ]);
  assert.deepEqual(inc.segments[0]!.verdict.reasons, [
    "incomplete-observation",
  ]);
});

// ------------------------------------------------------------ declarations

const omit = (o: object, key: string) => {
  const c = { ...(o as Record<string, unknown>) };
  delete c[key];
  return c;
};

test("declaration records: both kinds parse strictly; anything else is refused", () => {
  const f = freezeStub();
  const m = mark(f, { at: T2, fromHash: f.harness.hash, toHash: H1 });
  const mc = modelDecl(f, T1, "claude-sonnet-4.5");
  assert.deepEqual(parseDeclarationRecord(m), m);
  assert.deepEqual(parseDeclarationRecord(mc), mc);
  const unknownModel = {
    ...mc,
    model: { id: "auto", version: null, source: "unknown" },
  };
  assert.deepEqual(parseDeclarationRecord(unknownModel), unknownModel);
  const bad: [string, Record<string, unknown>][] = [
    ["an unknown key", { ...m, extra: 1 }],
    ["a missing reason", omit(m, "reason")],
    [
      "another schema",
      { ...m, schema: "wall-doctor/experiment-declaration@2" },
    ],
    ["an unknown kind", { ...m, kind: "rule-edit" }],
    [
      "the same hash on both sides",
      { ...m, change: { at: T2, fromHash: H1, toHash: H1 } },
    ],
    [
      "a change with an extra key",
      { ...m, change: { ...(m as { change: object }).change, note: 1 } },
    ],
    ["a short hash", { ...m, change: { at: T2, fromHash: "abc", toHash: H1 } }],
    [
      "a change on a model declaration",
      { ...mc, change: { at: T2, fromHash: H1, toHash: H2 } },
    ],
    ["a model declaration without from", omit(mc, "from")],
    [
      "an unknown model with a name",
      { ...mc, model: { id: "gpt", version: null, source: "unknown" } },
    ],
    [
      "a declared model named auto",
      { ...mc, model: { id: "auto", version: null, source: "declared" } },
    ],
    ["a reason with a bidi override", { ...m, reason: "a\u202eb" }],
    ["a reason over the cap", { ...m, reason: "x".repeat(501) }],
    ["a non-ISO date", { ...m, declaredAt: "2026-12-22" }],
    ["a bad experiment id", { ...m, experimentId: "Bad/Id" }],
  ];
  for (const [what, v] of bad)
    assert.equal(parseDeclarationRecord(v), null, what);
});

test("declare-change CLI: an unrelated mark and a model change round-trip into the listing; the records are 0600 in a 0700 directory next to the freeze", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    // Check-in 1: the feature lands and a hook file changes (a harness change).
    write(s.target, {
      ...EXP001_POST,
      ".kiro/hooks/lint.json": '{"version":"v2"}\n',
    });
    checkin(s, T1);
    let x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.segments.length, 2);
    assert.equal(x.segments[0]!.checkins, 0);
    const run = (argv: string[], now = T2) => {
      const o: string[] = [];
      const e: string[] = [];
      const code = declareMain(
        argv,
        { out: (l) => o.push(l), err: (l) => e.push(l), now: at(now) },
        s.loc,
      );
      return { code, o: o.join("\n"), e: e.join("\n") };
    };
    const id = ["--id", "exp-001-output-via-report"];
    const reason = "Hook formatting only; no rule changed.";
    const ok = run([
      "unrelated",
      s.target,
      ...id,
      "--at",
      "2026-11-30",
      "--reason",
      reason,
    ]);
    assert.equal(ok.code, 0, ok.e);
    assert.match(ok.o, /declared unrelated: it no longer splits a segment/);
    const ddir = join(
      s.home,
      EXPERIMENTS_DIR_NAME,
      s.key,
      "exp-001-output-via-report.declarations",
    );
    const files = readdirSync(ddir);
    assert.deepEqual(files, ["20261207T000005123Z.json"]);
    assert.equal(statSync(ddir).mode & 0o777, 0o700);
    assert.equal(statSync(join(ddir, files[0]!)).mode & 0o777, 0o600);
    const rec = JSON.parse(readFileSync(join(ddir, files[0]!), "utf8"));
    assert.deepEqual(Object.keys(rec), [
      "schema",
      "experimentId",
      "projectKey",
      "declaredAt",
      "kind",
      "reason",
      "change",
    ]);
    assert.equal(rec.schema, DECLARATION_SCHEMA);
    assert.equal(rec.change.at, T1);
    x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.segments.length, 1);
    assert.equal(x.segments[0]!.merged[0]!.unrelated!.reason, reason);
    assert.equal(x.segments[0]!.verdict.value, "working");
    assert.equal(x.declarationsIgnored, 0);
    // The declarations directory is not taken for a freeze record.
    const r2 = checkin(s, T2);
    assert.equal(r2.observations.outcomes.length, 1);
    assert.ok(r2.observations.outcomes[0]!.ok);
    // Errors the owner can fix exit 2 and write nothing.
    for (const argv of [
      ["unrelated", s.target, ...id, "--at", "2026-11-30", "--reason", "again"],
      ["unrelated", s.target, ...id, "--at", "2026-12-25", "--reason", "r"],
      ["unrelated", s.target, ...id, "--at", "yesterday", "--reason", "r"],
      [
        "unrelated",
        s.target,
        "--id",
        "nope",
        "--at",
        "2026-11-30",
        "--reason",
        "r",
      ],
      ["unrelated", s.target, ...id, "--at", "2026-11-30"],
      [
        "unrelated",
        s.target,
        ...id,
        "--at",
        "2026-11-30",
        "--reason",
        "r",
        "--model",
        "x",
      ],
      [
        "model",
        s.target,
        ...id,
        "--model",
        "gpt-5",
        "--from",
        "2026-11-01T00:00:00.000Z",
        "--reason",
        "r",
      ],
      [
        "model",
        s.target,
        ...id,
        "--model",
        "gpt-5",
        "--from",
        "2027-01-01T00:00:00.000Z",
        "--reason",
        "r",
      ],
      [
        "model",
        s.target,
        ...id,
        "--model",
        "auto",
        "--model-version",
        "1",
        "--reason",
        "r",
      ],
      ["model", s.target, ...id, "--reason", "r"],
      ["rule-edit", s.target, ...id, "--reason", "r"],
      [s.target],
    ]) {
      const r = run(argv, T3);
      assert.equal(r.code, 2, `${argv.join(" ")}: ${r.o}`);
    }
    assert.equal(readdirSync(ddir).length, 1);
    // A declared model change from check-in 2 on: a new segment with that model.
    const m = run(
      [
        "model",
        s.target,
        ...id,
        "--model",
        "claude-sonnet-4.5",
        "--from",
        "2026-12-01T00:00:00.000Z",
        "--reason",
        "Switched the workspace model.",
      ],
      T3,
    );
    assert.equal(m.code, 0, m.e);
    assert.match(
      m.o,
      /model change from 2026-12-01T00:00:00.000Z: claude-sonnet-4\.5 \(declared\)/,
    );
    x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.segments.length, 2);
    assert.equal(x.segments[1]!.model.id, "claude-sonnet-4.5");
    assert.equal(x.segments[1]!.checkins, 1);
    assert.equal(x.modelChanges.length, 1);
    // A tampered declaration file is left out and counted.
    writeFileSync(join(ddir, "20261215T000000000Z.json"), "{ nope", {
      mode: 0o600,
    });
    x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.declarationsIgnored, 1);
    assert.equal(x.segments.length, 2);
  } finally {
    s.cleanup();
  }
});

// ----------------------------------------------------------- list-checkins

test("list-checkins: the envelope carries one experiment per freeze, judged per segment in core across check-ins", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    // Before any check-in (no inbox yet): listed, undetermined.
    const l0 = listCheckins({ home: s.home });
    assert.equal(l0.exists, false);
    assert.equal(l0.experiments.length, 1);
    assert.deepEqual(l0.experiments[0]!.segments[0]!.verdict.reasons, [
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
    assert.deepEqual(x.segments[0]!.post, { opportunities: 3, violations: 0 });
    assert.deepEqual(x.segments[0]!.verdict.reasons, [
      "insufficient-opportunities",
    ]);
    // Check-in 2: the full feature. cli.ts still differs from the baseline,
    // so it counts again with its current content; stats.ts is new.
    write(s.target, EXP001_POST);
    checkin(s, T2);
    x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.checkins, 2);
    assert.equal(x.lastAt, T2);
    assert.equal(x.segments.length, 1);
    assert.deepEqual(x.segments[0]!.post, { opportunities: 16, violations: 0 });
    assert.equal(x.segments[0]!.verdict.value, "working");
    assert.deepEqual(x.segments[0]!.verdict.reasons, []);
    assert.equal(x.rule.text, RULE_TEXT);
    assert.equal(x.checker.preset, "output-via-report");
    assert.equal(x.confounds.ruleFilesIncomplete, false);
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
    const text = o.join("\n");
    assert.match(
      text,
      /experiment .*: segment 1 working, 2 check-in\(s\) since freeze/,
    );
    const line = text
      .split("\n")
      .find((l) => l.startsWith("WALL_DOCTOR_CHECKIN_LIST "))!;
    const env = JSON.parse(line.slice("WALL_DOCTOR_CHECKIN_LIST ".length));
    assert.equal(env.experiments.length, 1);
    assert.equal(env.experiments[0].segments[0].verdict.value, "working");
    // The listed check-in entries stay checkin@1 records with five keys.
    for (const e of env.entries) assert.equal(Object.keys(e).length, 5);
  } finally {
    s.cleanup();
  }
});

test("list-checkins: an edit to a steering rule's own file supersedes the experiment (from the check-ins' rules manifests)", () => {
  const s = setup();
  try {
    freezeRule(s.target, input({ ruleFile: STEERING_RULE }), {
      ...s.loc,
      now: at(T_FREEZE),
    });
    write(s.target, EXP001_POST);
    checkin(s, T1);
    write(s.target, { [STEERING_RULE]: "# Tech\nAlso: no emoji.\n" });
    checkin(s, T2);
    const x = listCheckins({ home: s.home }).experiments[0]!;
    assert.deepEqual(x.superseded, { at: T2, change: "changed" });
    assert.equal(x.segments.length, 1);
    assert.equal(x.segments[0]!.checkins, 1);
    assert.equal(x.segments[0]!.verdict.value, "working");
    assert.equal(x.checkins, 2);
    assert.deepEqual(x.confounds.ruleFiles, [
      { path: STEERING_RULE, change: "changed", seenAt: T2 },
    ]);
  } finally {
    s.cleanup();
  }
});

test("list-checkins: an edit to a memory-layer rule's file supersedes the experiment (from the observations' per-file harness hashes, Issue #138)", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    write(s.target, EXP001_POST);
    checkin(s, T1);
    write(s.target, {
      [RULE_FILE]: `${EXP001_BASELINE[RULE_FILE]}\nAlso: no emoji.\n`,
    });
    checkin(s, T2);
    const x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.rule.file, "aidlc/spaces/default/memory/project.md");
    assert.equal(x.ruleEditsVisible, true);
    assert.deepEqual(x.superseded, { at: T2, change: "changed" });
    // Same as S2's steering supersede: no segment opens, verdicts stop at T1.
    assert.equal(x.segments.length, 1);
    assert.equal(x.segments[0]!.checkins, 1);
    assert.equal(x.segments[0]!.lastAt, T1);
    assert.equal(x.segments[0]!.closed, true);
    assert.equal(x.segments[0]!.verdict.value, "working");
    assert.equal(x.checkins, 2);
    assert.deepEqual(x.confounds.harnessChanges, []);
  } finally {
    s.cleanup();
  }
});

test("list-checkins: a memory-layer rule edited at the first check-in supersedes it there; a declared-unrelated mark cannot rescue it", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    write(s.target, {
      ...EXP001_POST,
      [RULE_FILE]: `${EXP001_BASELINE[RULE_FILE]}\nAlso: no emoji.\n`,
    });
    const r = checkin(s, T1);
    const o = r.observations.outcomes[0]!;
    assert.ok(o.ok);
    // The owner marks the edit's hash change as unrelated.
    const pdir = join(s.home, EXPERIMENTS_DIR_NAME, s.key);
    const ddir = join(pdir, "exp-001-output-via-report.declarations");
    mkdirSync(ddir, { mode: 0o700 });
    const freeze = parseFreezeRecord(
      JSON.parse(
        readFileSync(join(pdir, "exp-001-output-via-report.json"), "utf8"),
      ),
    )!;
    const decl = mark(freeze, {
      at: T1,
      fromHash: freeze.harness.hash,
      toHash: o.observation.harnessHash,
    });
    writeFileSync(
      join(ddir, `${decl.declaredAt.replace(/[-:.]/g, "")}.json`),
      JSON.stringify(decl),
      { mode: 0o600 },
    );
    const x = listCheckins({ home: s.home }).experiments[0]!;
    assert.deepEqual(x.superseded, { at: T1, change: "changed" });
    assert.equal(x.segments.length, 1);
    assert.equal(x.segments[0]!.checkins, 0);
    assert.equal(x.segments[0]!.verdict.value, "undetermined");
    assert.equal(x.declarationsIgnored, 1);
  } finally {
    s.cleanup();
  }
});

test("list-checkins: removing a memory-layer rule's file supersedes the experiment as removed", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    write(s.target, EXP001_POST);
    checkin(s, T1);
    rmSync(join(s.target, ...RULE_FILE.split("/")));
    checkin(s, T2);
    const x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.ruleEditsVisible, true);
    assert.deepEqual(x.superseded, { at: T2, change: "removed" });
    assert.equal(x.segments.length, 1);
    assert.equal(x.segments[0]!.lastAt, T1);
    assert.equal(x.segments[0]!.closed, true);
  } finally {
    s.cleanup();
  }
});

test("list-checkins: an edit to a .kiro/agents rule's file supersedes the experiment", () => {
  const s = setup();
  try {
    const agents = ".kiro/agents/dev.json";
    freezeRule(
      s.target,
      input({
        experimentId: "exp-agents",
        ruleFile: agents,
        ruleText: "The dev agent routes output through src/report.ts.",
      }),
      { ...s.loc, now: at(T_FREEZE) },
    );
    write(s.target, EXP001_POST);
    checkin(s, T1);
    write(s.target, { [agents]: '{"name":"dev","prompt":"no emoji"}\n' });
    checkin(s, T2);
    const x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.rule.file, agents);
    assert.equal(x.ruleEditsVisible, true);
    assert.deepEqual(x.superseded, { at: T2, change: "changed" });
    assert.equal(x.segments.length, 1);
    assert.equal(x.segments[0]!.lastAt, T1);
  } finally {
    s.cleanup();
  }
});

test("list-checkins: another memory-layer file's edit does not supersede; it opens a segment as before", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    write(s.target, {
      ...EXP001_POST,
      "aidlc/spaces/default/memory/other.md": "# Other\n",
    });
    checkin(s, T1);
    const x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.ruleEditsVisible, true);
    assert.equal(x.superseded, null);
    assert.equal(x.segments.length, 2);
    assert.equal(x.segments[1]!.openedBy.harnessChange!.at, T1);
    assert.equal(x.segments[1]!.verdict.value, "working");
  } finally {
    s.cleanup();
  }
});

test("record-checkin: an observation over the record cap with its per-file harness hashes is written without them (pre-#138 shape)", () => {
  const s = setup();
  try {
    // 480 memory files with long paths (inside the 500-file manifest cap,
    // sorted after the rule file): the manifest alone exceeds 256 KiB.
    const long = "z".repeat(220);
    const many: Record<string, string> = {};
    for (let i = 0; i < 480; i++)
      many[
        `aidlc/spaces/default/memory/${long}/${String(i).padStart(3, "0")}${"n".repeat(200)}.md`
      ] = `${i}\n`;
    write(s.target, many);
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    write(s.target, EXP001_POST);
    const r = checkin(s, T1);
    const out = r.observations.outcomes[0]!;
    assert.ok(out.ok);
    const text = readFileSync(out.file, "utf8");
    assert.ok(Buffer.byteLength(text, "utf8") <= 256 * 1024);
    const o = JSON.parse(text);
    assert.equal(Object.hasOwn(o, "harness"), false);
    assert.equal(Object.keys(o).length, 10);
    assert.ok(parseObservationRecord(o));
    // The derivation falls back: the memory rule's edits are not visible.
    const x = listCheckins({ home: s.home }).experiments[0]!;
    assert.equal(x.ruleEditsVisible, false);
    assert.equal(x.superseded, null);
  } finally {
    s.cleanup();
  }
});

test("list-checkins: rule-file confounds come from the real check-in records", () => {
  const s = setup();
  try {
    freezeRule(s.target, input(), { ...s.loc, now: at(T_FREEZE) });
    write(s.target, {
      ...EXP001_POST,
      ".kiro/steering/new.md": "# New\n",
      "CLAUDE.md": "# Claude v2\n",
    });
    checkin(s, T1);
    rmSync(join(s.target, ".kiro", "steering", "new.md"));
    checkin(s, T2);
    const x = listCheckins({ home: s.home }).experiments[0]!;
    assert.deepEqual(x.confounds.ruleFiles, [
      { path: ".kiro/steering/new.md", change: "added", seenAt: T1 },
      { path: "CLAUDE.md", change: "changed", seenAt: T1 },
      { path: ".kiro/steering/new.md", change: "removed", seenAt: T2 },
    ]);
    assert.equal(x.confounds.harnessChanges.length, 2);
    assert.equal(x.segments.length, 3);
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
    assert.deepEqual(x.segments[0]!.post, { opportunities: 16, violations: 0 });
  } finally {
    s.cleanup();
  }
});
