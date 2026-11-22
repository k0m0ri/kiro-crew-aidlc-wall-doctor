import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import { readSnapshots } from "../scripts/generate-dashboard-data.ts";
import { datasetOf } from "../scripts/treatment-record.ts";
import type { Dataset } from "../ui/src/data/types.ts";
import type { LiveResult, TreatmentResult } from "../ui/src/live-treatment.ts";
import {
  DELTA_GROUP_TITLE,
  NO_VALUE,
  REFERENCE_SOURCE,
  TRUST_VIEW,
} from "../ui/src/view.ts";
import {
  EXPORT_LABELS,
  markdownFileName,
  mdCode,
  mdText,
  renderDiagnosisMarkdown,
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
const CONDITIONAL = dataset("kiro-mobile-bridge");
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
  for (const [k, s] of Object.entries(EXPORT_LABELS))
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
