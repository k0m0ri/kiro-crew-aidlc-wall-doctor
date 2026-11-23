import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import { readSnapshots } from "../scripts/generate-dashboard-data.ts";
import { datasetOf } from "../scripts/treatment-record.ts";
import type { Dataset } from "../ui/src/data/types.ts";
import type {
  LiveDiagnosis,
  LiveResult,
  LiveState,
  TreatmentResult,
} from "../ui/src/live-treatment.ts";
import {
  DELTA_GROUP_TITLE,
  NO_VALUE,
  REFERENCE_SOURCE,
  TRUST_VIEW,
} from "../ui/src/view.ts";
import {
  EXPORT_LABELS,
  LIVE_EXPORT_LABELS,
  liveMarkdownFileName,
  markdownFileName,
  mdCode,
  mdText,
  renderDiagnosisMarkdown,
  renderLiveEntryMarkdown,
} from "./markdown-export.ts";

// Golden files: core/__snapshots__/markdown-export/<dataset id>.md.
// After an intended change (or a re-measured snapshot), regenerate with
//   UPDATE_MARKDOWN_SNAPSHOTS=1 npm test
// and review the diff of the .md files.
const SNAP_DIR = new URL("./__snapshots__/markdown-export/", import.meta.url);
const UPDATE = process.env.UPDATE_MARKDOWN_SNAPSHOTS === "1";

function matchesSnapshot(name: string, actual: string): void {
  const file = new URL(`${name}.md`, SNAP_DIR);
  if (UPDATE || !existsSync(file)) {
    mkdirSync(SNAP_DIR, { recursive: true });
    writeFileSync(file, actual, "utf8");
    if (!UPDATE) assert.fail(`snapshot ${name}.md was missing; written now`);
    return;
  }
  assert.equal(
    actual,
    readFileSync(file, "utf8"),
    `Markdown export of ${name} differs from its snapshot. If the change is intended, run UPDATE_MARKDOWN_SNAPSHOTS=1 npm test and review the diff.`,
  );
}

// The same Dataset values as ui/src/data/dashboard-data.ts (a test keeps that
// file equal to the generator's output); built here because the generated
// file's extensionless import does not typecheck under core's NodeNext.
const DATASETS: Dataset[] = readSnapshots().map(datasetOf);

const dataset = (id: string): Dataset => {
  const d = DATASETS.find((x) => x.id === id);
  assert.ok(d, `dataset ${id} not found`);
  return d;
};

/** Conditional verdict, no treatment record. */
const CONDITIONAL = dataset("third-party-dataset-a");
/** Has a recorded treatment (legacy premise). */
const TREATED = dataset("dead-memo-cli");

function liveResult(over: Partial<TreatmentResult> = {}): LiveResult {
  return {
    result: {
      target: "/t/dead-memo-cli",
      copyDir: "/tmp/copy",
      applied: ["fix-rename-miss"],
      notApplied: [],
      before: { build: 2, test: 1 },
      after: { build: 0, test: 0 },
      revivalVerified: true,
      generatedAt: "2026-11-21T10:00:00Z",
      ...over,
    },
    fromTool: true,
    decisionKey: "a1:m1",
  };
}

/** Table rows of the export, as cell arrays. */
function tableRows(md: string): string[][] {
  return md
    .split("\n")
    .filter((l) => l.startsWith("| ") && !l.startsWith("| ---"))
    .map((l) =>
      l
        .slice(2, -2)
        .split(/(?<!\\)\|/)
        .map((c) => c.trim()),
    );
}

test("snapshot: conditional dataset without a treatment record", () => {
  assert.equal(CONDITIONAL.adoption.verdictKey, "conditional");
  assert.equal(CONDITIONAL.treatment, undefined);
  matchesSnapshot(CONDITIONAL.id, renderDiagnosisMarkdown(CONDITIONAL));
});

test("snapshot: dataset with a recorded treatment", () => {
  assert.ok(TREATED.treatment);
  matchesSnapshot(TREATED.id, renderDiagnosisMarkdown(TREATED));
});

test("honest labels survive into the export verbatim", () => {
  const md = renderDiagnosisMarkdown(TREATED);
  const a = TREATED.adoption;
  assert.equal(a.provisional, true);
  for (const s of [
    // provisional / static
    EXPORT_LABELS.provisionalChip,
    EXPORT_LABELS.provisionalNote,
    // baseline
    `Baseline: AI-DLC ${a.baseline.version} / Target harness: ${a.baseline.harness}`,
    "Baseline: AI-DLC 2.11.4 / Target harness: kiro",
    // recorded vs reference provenance
    // the record carries a post-treatment adoption verdict
    EXPORT_LABELS.legacyCaveatWithAdoption,
    EXPORT_LABELS.recordFootnote,
    TRUST_VIEW.recorded.label,
    TRUST_VIEW.recorded.meaning,
    REFERENCE_SOURCE.label,
    REFERENCE_SOURCE.meaning,
    DELTA_GROUP_TITLE.record,
    DELTA_GROUP_TITLE.adoption,
    DELTA_GROUP_TITLE.barriers,
    DELTA_GROUP_TITLE.legacy,
    EXPORT_LABELS.recordNotVerified,
    // snapshot provenance
    `measured ${TREATED.measurement.generatedAt}`,
    `target commit \`${TREATED.measurement.targetCommit}\``,
    `engine commit \`${TREATED.measurement.engineCommit}\``,
  ])
    assert.ok(md.includes(s), `missing verbatim: ${s}`);
  // The revival note is engine prose: kept word for word.
  assert.ok(md.includes(TREATED.treatment!.revival.note));
  // A recorded treatment never reads as a verified revival or a live measurement.
  assert.ok(!md.includes(EXPORT_LABELS.recordVerified));
  assert.ok(!md.includes(TRUST_VIEW.live.label));

  // Every row names its own source; legacy rows say both sides' origins.
  const rows = tableRows(md).filter((r) => r.length === 6 && r[0] !== "Metric");
  assert.ok(rows.length >= 4);
  for (const r of rows) {
    const [metric, source, , , , where] = r;
    if (/exit code/.test(metric)) {
      assert.equal(source, TRUST_VIEW.recorded.label, metric);
      assert.match(where, /^snapshot \d{4}-\d{2}-\d{2} · target [0-9a-f]{7}$/);
    } else if (/^Adoption verdict/.test(metric)) {
      // Recorded pair from the same treat run, static evaluation.
      assert.equal(source, TRUST_VIEW.recorded.label, metric);
      assert.match(
        where,
        /^treat run \S+ · applied t1, t2 · engine [0-9a-f]{7} · target [0-9a-f]{7} · static evaluation, provisional · baseline AI-DLC 2\.11\.4, harness kiro$/,
      );
    } else if (/barriers/.test(metric)) {
      // Recorded pair from one treat run: names that run, static, baseline.
      assert.equal(source, TRUST_VIEW.recorded.label, metric);
      assert.match(
        where,
        /^treat run \S+ · applied t1, t2 · engine [0-9a-f]{7} · target [0-9a-f]{7} · static probes, provisional · baseline AI-DLC 2\.11\.4, harness kiro$/,
      );
    } else {
      assert.equal(source, REFERENCE_SOURCE.label, metric);
      assert.match(where, /^current diagnosis → treatment record · snapshot /);
    }
  }
});

test("the post-treatment adoption verdict is exported before → after, with the evaluation's reasons even when unchanged", () => {
  const md = renderDiagnosisMarkdown(TREATED);
  const a = TREATED.treatment!.adoption!;
  const row = tableRows(md).find(
    (r) => r[0] === "Adoption verdict (provisional)",
  );
  assert.ok(row, "adoption verdict row");
  assert.deepEqual(row.slice(1, 5), [
    TRUST_VIEW.recorded.label,
    "Conditional (条件付き可能)",
    "Conditional (条件付き可能)",
    "= unchanged",
  ]);
  assert.ok(
    md.includes(
      "Adoption verdict (provisional): unchanged by the treatment: Conditional (条件付き可能). Reasons the evaluation gives:",
    ),
  );
  for (const x of a.after.reasons)
    assert.ok(md.includes(`- After (treated copy): ${mdText(x)}`), x);
  for (const x of a.before.reasons)
    assert.ok(md.includes(`- Before (pristine copy): ${mdText(x)}`), x);
  // A record without the block keeps the old caveat and has no verdict row.
  const old: Dataset = structuredClone(TREATED);
  delete old.treatment!.adoption;
  const oldMd = renderDiagnosisMarkdown(old);
  assert.ok(oldMd.includes(EXPORT_LABELS.legacyCaveat));
  assert.ok(!oldMd.includes(DELTA_GROUP_TITLE.adoption));
});

test("a conditional dataset says it has no measurement and keeps its labels", () => {
  const md = renderDiagnosisMarkdown(CONDITIONAL);
  assert.ok(md.includes(EXPORT_LABELS.provisionalChip));
  assert.ok(md.includes(EXPORT_LABELS.provisionalNote));
  assert.ok(md.includes(EXPORT_LABELS.noTreatment));
  assert.ok(md.includes("**! Conditional**"));
  for (const l of [TRUST_VIEW.recorded.label, REFERENCE_SOURCE.meaning])
    assert.ok(!md.includes(l), `unexpected: ${l}`);
});

test("App.tsx still shows each label the export repeats", () => {
  // JSX text wraps across lines; compare with whitespace collapsed.
  const src = readFileSync(
    new URL("../ui/src/App.tsx", import.meta.url),
    "utf8",
  ).replace(/\s+/g, " ");
  for (const [k, s] of Object.entries({
    ...EXPORT_LABELS,
    ...LIVE_EXPORT_LABELS,
  }))
    assert.ok(src.includes(s), `App.tsx no longer contains ${k}: ${s}`);
});

test("live result: Measured (live) with its own timestamp, separate from the record", () => {
  const md = renderDiagnosisMarkdown(TREATED, { live: liveResult() });
  assert.ok(
    md.includes(`${TRUST_VIEW.live.label} · measured 2026-11-21T10:00:00Z`),
  );
  assert.ok(md.includes(DELTA_GROUP_TITLE.live));
  assert.ok(md.includes(EXPORT_LABELS.liveVerified));
  assert.ok(md.includes("target commit not reported"));
  // The record stays labelled as recorded.
  assert.ok(md.includes(DELTA_GROUP_TITLE.record));
  const live = tableRows(md).filter((r) => r[1] === TRUST_VIEW.live.label);
  assert.equal(live.length, 2);
  for (const r of live) assert.match(r[5], /measured 2026-11-21T10:00:00Z$/);
});

test("live result without a timestamp says so", () => {
  const md = renderDiagnosisMarkdown(TREATED, {
    live: liveResult({ generatedAt: "" }),
  });
  assert.ok(md.includes("measured time not reported"));
});

test("relayed result: no values and no direction", () => {
  const md = renderDiagnosisMarkdown(TREATED, { relayed: liveResult() });
  assert.ok(md.includes(TRUST_VIEW.relayed.label));
  assert.ok(md.includes(TRUST_VIEW.relayed.meaning));
  assert.ok(!md.includes(TRUST_VIEW.live.label));
  const rows = tableRows(md).filter((r) => r[1] === TRUST_VIEW.relayed.label);
  assert.equal(rows.length, 2);
  for (const r of rows)
    assert.deepEqual(r.slice(2, 5), [NO_VALUE, NO_VALUE, NO_VALUE]);
});

test("untrusted text cannot inject Markdown structure or raw HTML", () => {
  const evil =
    "<img src=x onerror=alert(1)>\n# Injected | cell [link](http://x)";
  const d: Dataset = structuredClone(TREATED);
  d.targetName = evil;
  d.adoption.barriers[0].title = evil;
  d.treatment!.revival.note = "1. starts like a list";
  d.findings = d.findings.map((f) => ({
    ...f,
    evidence: f.evidence.map((e) => ({ ...e, value: "a `b` c" })),
  }));
  const md = renderDiagnosisMarkdown(d);
  // Only escaped forms remain (`\<` renders as a literal "<").
  assert.doesNotMatch(md, /(?<!\\)<img/);
  assert.ok(md.includes("\\<img"));
  assert.doesNotMatch(md, /(?<!\\)\[link\]/);
  assert.ok(!md.split("\n").some((l) => l.startsWith("# Injected")));
  assert.ok(md.includes("\n1\\. starts like a list\n"));
  assert.ok(md.includes("``a `b` c``"));
  // Table cells stay six columns.
  for (const r of tableRows(md)) assert.ok(r.length === 6 || r.length === 2);
});

test("escape helpers", () => {
  assert.equal(mdText("a|b\nc*d"), "a\\|b c\\*d");
  assert.equal(mdCode("x"), "`x`");
  assert.equal(mdCode("`x`"), "`` `x` ``");
});

test("a bare URL in a title stays non-clickable text", () => {
  const title =
    "Docs at https://evil.example/x, x_http://evil.example, ftp://f.example, WWW.evil.example, mailto:me@evil.example, ping @user, see #12 or o/r#12 or GH-12";
  const d: Dataset = structuredClone(CONDITIONAL);
  d.adoption.barriers[0].title = title;
  const md = renderDiagnosisMarkdown(d);
  // The title appears in the verdict drivers, the barrier heading and next actions.
  const lines = md.split("\n").filter((l) => l.includes("Docs at"));
  assert.equal(lines.length, 3);
  for (const l of lines) {
    // GFM autolink triggers are broken: the scheme colon, the www. dot, ...
    assert.doesNotMatch(l, /(?<!\\):\/\//);
    assert.doesNotMatch(l, /www(?!\\\.)/i);
    assert.doesNotMatch(l, /(?<!\\)mailto:/);
    // ... and GitHub's email / @mention / issue-reference linker is split by an empty comment.
    assert.doesNotMatch(l, /@(?!<!-- -->)/);
    assert.doesNotMatch(l, /#(?!<!-- -->)\d/);
    assert.doesNotMatch(l, /GH-(?!<!-- -->)/);
    assert.ok(l.includes("https\\://evil.example/x"));
    assert.ok(l.includes("\\@<!-- -->user"));
  }
  // Read back as plain text (escapes and comments removed), the title is unchanged.
  const plain = (s: string) =>
    s.replace(/<!-- -->/g, "").replace(/\\(.)/g, "$1");
  assert.ok(plain(lines[1]).endsWith(title));
});

test("a newline, CR or pipe in a table cell keeps the row on one line with six cells", () => {
  const md = renderDiagnosisMarkdown(TREATED, {
    live: liveResult({ copyDir: "/tmp/a\r\nb|c\rd" }),
  });
  const live = md
    .split("\n")
    .filter((l) =>
      l.startsWith(`| Build exit code | ${TRUST_VIEW.live.label}`),
    );
  assert.equal(live.length, 1);
  assert.ok(!md.includes("\r"));
  assert.equal(tableRows(live[0])[0].length, 6);
  assert.ok(live[0].includes("copy /tmp/a b\\|c d ·"));
});

test("mdCode: empty or whitespace-only input becomes the placeholder", () => {
  assert.equal(mdCode(""), NO_VALUE);
  assert.equal(mdCode("   "), NO_VALUE);
  assert.equal(mdCode("\n"), NO_VALUE);
  const d: Dataset = structuredClone(TREATED);
  d.measurement.targetCommit = "";
  const md = renderDiagnosisMarkdown(d, {
    live: liveResult({ copyDir: "" }),
  });
  assert.ok(md.includes(`target commit ${NO_VALUE}\n`));
  assert.ok(md.includes(`copy ${NO_VALUE} ·`));
  // No empty code span (two literal backticks) is left.
  assert.ok(!md.includes("target commit ``"));
  assert.ok(!md.includes("copy `` "));
});

test("mdCode: leading or trailing spaces are padded so they render word for word", () => {
  // CommonMark strips exactly one space on each side when both are present.
  assert.equal(mdCode(" x"), "`  x `");
  assert.equal(mdCode("x "), "` x  `");
  assert.equal(mdCode(" x "), "`  x  `");
  assert.equal(mdCode(" `a` "), "``  `a`  ``");
  assert.equal(mdCode("a b"), "`a b`");
});

// --- Live diagnosis entry (Issue #86) ----------------------------------------

function liveDiagnosis(over: Partial<LiveDiagnosis> = {}): LiveDiagnosis {
  return {
    target: "/repos/memo-app",
    targetName: "memo-app",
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
    barriersByKind: { C2: 2, C3: 1 },
    barriers: [
      {
        key: "C2:0",
        id: "C2",
        title: "Steering file names a script that does not exist",
        asset: ".kiro/steering/tech.md",
        remediation: "auto",
      },
      {
        key: "C2:1",
        id: "C2",
        title: "README points to a removed doc",
        asset: "README.md",
        remediation: "auto",
      },
      {
        key: "C3:0",
        id: "C3",
        title: "Two steering files disagree on the test runner",
        remediation: "human",
      },
    ],
    unconfirmedTarget: [
      { message: "No CI config found to confirm the build", assets: [] },
    ],
    verdictReasons: [
      "3 barriers remain (2 auto, 1 human)",
      "1 target-specific item unconfirmed",
    ],
    aidlc: { present: false, versions: [] },
    generatedAt: "2026-11-21T09:30:00Z",
    ...over,
  };
}

function liveState(over: Partial<LiveState> = {}): LiveState {
  return {
    connection: "connected",
    phase: "active",
    slot: "slot-42",
    config: {
      appDir: "/opt/wall-doctor",
      target: "/repos/memo-app",
      copyDir: "/tmp/memo-copy",
    },
    pending: [],
    proposals: [],
    decisions: [],
    unboundResults: 0,
    ignoredDiagnoses: 0,
    startedAt: "2026-11-21T09:00:00Z",
    reattached: false,
    ...over,
  };
}

/** Measured diagnosis plus a measured treatment result. */
const LIVE_MEASURED = liveState({
  diagnosis: { index: 3, fromTool: true, diagnosis: liveDiagnosis() },
  live: liveResult({
    target: "/repos/memo-app",
    copyDir: "/tmp/memo-copy",
    applied: ["fix-rename-miss", "fix-dead-link"],
  }),
});

/** Diagnosis and result only relayed in the agent's reply. */
const RELAYED_DX = liveDiagnosis({
  verdictKey: "adoptable",
  targetName: "relayed-secret-name",
  barriers: [
    {
      key: "R3:0",
      id: "R3",
      title: "Relayed barrier title",
      remediation: "auto",
    },
  ],
  verdictReasons: ["relayed reason text"],
  generatedAt: "2026-11-21T11:11:11Z",
});
const LIVE_RELAYED = liveState({
  relayedDiagnosis: { index: 5, fromTool: false, diagnosis: RELAYED_DX },
  relayed: liveResult({
    applied: ["fix-rename-miss"],
    copyDir: "/tmp/relayed-copy-dir",
    before: { build: 7, test: 9 },
    after: { build: 0, test: 0 },
    generatedAt: "2026-11-21T12:12:12Z",
  }),
});

/** Every diagnosis line was skipped (schema drift or another patient). */
const LIVE_SKIPPED = liveState({ ignoredDiagnoses: 2 });

test("live snapshot: measured diagnosis with a measured treatment result", () => {
  matchesSnapshot("live-measured", renderLiveEntryMarkdown(LIVE_MEASURED));
});

test("live snapshot: relayed (unverified) diagnosis and result", () => {
  matchesSnapshot("live-relayed", renderLiveEntryMarkdown(LIVE_RELAYED));
});

test("live snapshot: entry whose diagnosis lines were skipped", () => {
  matchesSnapshot("live-skipped", renderLiveEntryMarkdown(LIVE_SKIPPED));
});

test("live entry keeps the provisional label, the baseline and the Measured (live) source", () => {
  const md = renderLiveEntryMarkdown(LIVE_MEASURED);
  for (const s of [
    `> **${EXPORT_LABELS.provisionalChip}.** ${EXPORT_LABELS.provisionalNote}`,
    `**! Conditional** · ${EXPORT_LABELS.provisionalChip}`,
    "Baseline: AI-DLC 2.11.4 / Target harness: kiro",
    `- Diagnosis: ${TRUST_VIEW.live.symbol} ${TRUST_VIEW.live.label} · ${LIVE_EXPORT_LABELS.fromTool} · diagnosed 2026-11-21T09:30:00Z`,
    `### ${TRUST_VIEW.live.label}: ${EXPORT_LABELS.liveVerified}`,
    "| C2 | 2 | 2 | 0 |",
    "| C3 | 1 | 0 | 1 |",
    "- [ ] `C3` Two steering files disagree on the test runner",
    "- [ ] No CI config found to confirm the build",
    LIVE_EXPORT_LABELS.noEvidence,
  ])
    assert.ok(md.includes(s), `missing verbatim: ${s}`);
  assert.ok(!md.includes(TRUST_VIEW.relayed.label));
  // A live diagnosis has no recorded sections to borrow.
  for (const s of ["## Provenance", "## Asset classification", "Recorded"])
    assert.ok(!md.includes(s), `unexpected: ${s}`);
});

test("relayed live entry: no diagnosis or result values are exported", () => {
  const md = renderLiveEntryMarkdown(LIVE_RELAYED);
  assert.ok(md.includes(`## Diagnosis: ${TRUST_VIEW.relayed.label}`));
  assert.ok(md.includes(LIVE_EXPORT_LABELS.relayedDiagnosis));
  assert.ok(md.includes(TRUST_VIEW.relayed.meaning));
  for (const s of [
    TRUST_VIEW.live.label,
    EXPORT_LABELS.provisionalNote,
    "Adoptable",
    "relayed-secret-name",
    "Relayed barrier title",
    "relayed reason text",
    "2026-11-21T11:11:11Z",
    "2026-11-21T12:12:12Z",
    "relayed-copy-dir",
    EXPORT_LABELS.liveVerified,
    EXPORT_LABELS.liveNotVerified,
    "Baseline:",
    "| ",
  ])
    assert.ok(!md.includes(s), `relayed value leaked: ${s}`);
});

test("skipped diagnosis lines are counted next to a measured diagnosis too", () => {
  const md = renderLiveEntryMarkdown({ ...LIVE_MEASURED, ignoredDiagnoses: 1 });
  assert.ok(md.includes(`> 1 ${LIVE_EXPORT_LABELS.ignored}`));
  assert.ok(md.includes("**! Conditional**"));
  const none = renderLiveEntryMarkdown(LIVE_SKIPPED);
  assert.ok(none.includes(LIVE_EXPORT_LABELS.waiting));
  assert.ok(none.includes(`> 2 ${LIVE_EXPORT_LABELS.ignored}`));
  assert.ok(!none.includes(EXPORT_LABELS.provisionalChip));
});

test("live entry: untrusted text cannot inject Markdown structure or links", () => {
  const evil =
    "<img src=x onerror=alert(1)>\n# Injected | cell [link](http://x) @user #12";
  const dx = liveDiagnosis({
    barriers: [{ key: "C2:0", id: "C2|x", title: evil, remediation: "auto" }],
    barriersByKind: { "C2|x": 1 },
    verdictReasons: [evil],
    unconfirmedTarget: [{ message: evil, assets: ["a `b` c"] }],
    baseline: { version: evil, harness: "kiro" },
  });
  const md = renderLiveEntryMarkdown(
    liveState({
      config: { appDir: "/a", target: "/repos/x\n# Injected", copyDir: "/c" },
      diagnosis: { index: 0, fromTool: true, diagnosis: dx },
      live: liveResult({ copyDir: "/tmp/a\r\nb|c" }),
    }),
  );
  assert.doesNotMatch(md, /(?<!\\)<img/);
  assert.doesNotMatch(md, /(?<!\\)\[link\]/);
  assert.doesNotMatch(md, /(?<!\\):\/\//);
  assert.doesNotMatch(md, /@(?!<!-- -->)/);
  assert.doesNotMatch(md, /#(?!<!-- -->)\d/);
  assert.ok(!md.split("\n").some((l) => l.startsWith("# Injected")));
  assert.ok(!md.includes("\r"));
  assert.ok(md.includes("``a `b` c``"));
  for (const r of tableRows(md)) assert.equal(r.length, 4);
});

test("live entry export is deterministic and names the file after patient and time", () => {
  assert.equal(
    renderLiveEntryMarkdown(LIVE_MEASURED),
    renderLiveEntryMarkdown(LIVE_MEASURED),
  );
  assert.equal(
    liveMarkdownFileName(LIVE_MEASURED),
    "wall-doctor-live-memo-app-2026-11-21T09-30-00Z.md",
  );
  // No measured diagnosis: the session start time, never the relayed line's.
  assert.equal(
    liveMarkdownFileName(LIVE_RELAYED),
    "wall-doctor-live-memo-app-2026-11-21T09-00-00Z.md",
  );
});

test("renderer is deterministic and names the file after dataset and snapshot", () => {
  assert.equal(
    renderDiagnosisMarkdown(TREATED),
    renderDiagnosisMarkdown(TREATED),
  );
  assert.equal(
    markdownFileName(TREATED),
    `wall-doctor-dead-memo-cli-${TREATED.measurement.generatedAt}.md`,
  );
  assert.match(markdownFileName(TREATED, { live: liveResult() }), /-live\.md$/);
});
