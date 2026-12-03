// Usability polish pass (Issue #139): the wording that explains a label where
// it first appears, names the next action of an empty state or a failure, and
// confirms an outcome. The texts live in view.ts and experiments.ts (tested
// here as values); App.tsx is checked as source for where they are shown,
// following the wiring tests in recorded-results.test.ts and view.test.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ASSET_STATE_MEANING,
  CONSTRUCTION_NOTE,
  GATEWAY_NEXT_STEP,
  ORIGIN_LABEL,
  RECEPTACLE_MEANING,
  REMEDIATION_VIEW,
  UNCONFIRMED_TARGET_MEANING,
  originNote,
  pendingIdleHint,
} from "./view.ts";
import { HARNESS_OBSERVATION_TERMS, NO_FREEZE_LINE } from "./experiments.ts";
import type { LiveDecision, LiveState } from "./live-treatment.ts";

const app = () => readFileSync(new URL("./App.tsx", import.meta.url), "utf8");

/** The source of one top-level function of App.tsx, up to the next one. */
const fn = (name: string) => {
  const src = app();
  const start = src.indexOf(`function ${name}`);
  assert.ok(start >= 0, `App.tsx has function ${name}`);
  const end = src.indexOf("\nfunction ", start + 1);
  const end2 = src.indexOf("\nexport default function", start + 1);
  const stop = [end, end2].filter((i) => i > 0).sort((x, y) => x - y)[0];
  return src.slice(start, stop);
};
const top = () => {
  const src = app();
  return src.slice(src.indexOf("export default function WallDoctor"));
};
const flat = (s: string) => s.replace(/\s+/g, " ");

/** The string members of a `export type Name = "a" | "b";` union in a core file. */
function coreUnion(file: string, name: string): string[] {
  const src = readFileSync(
    new URL(`../../core/${file}`, import.meta.url),
    "utf8",
  );
  const m = new RegExp(`export type ${name} =([^;]*);`).exec(src);
  assert.ok(m, `core/${file} declares ${name}`);
  return [...m[1]!.matchAll(/"([^"]+)"/g)].map((x) => x[1]!);
}

// --- Labels explained where they first appear --------------------------------

test("each remediation label says who removes the barrier, and how", () => {
  assert.equal(REMEDIATION_VIEW.auto.label, "auto-fixable");
  assert.equal(REMEDIATION_VIEW.human.label, "needs human judgment");
  assert.equal(
    REMEDIATION_VIEW.auto.meaning,
    "A Wall Doctor treatment can remove this barrier: only after you approve it, and only in a copy of the project.",
  );
  assert.equal(
    REMEDIATION_VIEW.human.meaning,
    "No treatment removes this barrier: a person has to decide or fix it in the project.",
  );
  assert.match(UNCONFIRMED_TARGET_MEANING, /Confirm it by hand/);
  assert.match(UNCONFIRMED_TARGET_MEANING, /counts against the verdict/);
});

test("every remediation and unconfirmed pill on the page carries its meaning", () => {
  assert.match(fn("RemediationPill"), /title=\{v\.meaning\}/);
  assert.match(
    fn("UnconfirmedPill"),
    /title=\{UNCONFIRMED_TARGET_MEANING\}[\s\S]*target-specific unconfirmed/,
  );
  // No remediation label is rendered without the pill that explains it.
  assert.doesNotMatch(app(), /REMEDIATION_VIEW\[[^\]]+\]\.label/);
  for (const f of ["VerdictHero", "BarrierCard", "LiveDiagnosisHero"])
    assert.match(fn(f), /<RemediationPill r=\{/, `${f} uses RemediationPill`);
  for (const f of ["VerdictHero", "LiveDiagnosisHero"])
    assert.match(fn(f), /<UnconfirmedPill \/>/, `${f} uses UnconfirmedPill`);
  // The live hero's check ids explain themselves on hover, as the dataset's do.
  const live = fn("LiveDiagnosisHero");
  assert.equal(live.split("title={checkTitle(").length - 1, 3);
  assert.doesNotMatch(live, /<Pill tone="slate">\{/);
});

test("the verdict says it is not Construction readiness, in both heroes", () => {
  assert.equal(
    CONSTRUCTION_NOTE,
    "The verdict covers adopting AI-DLC only. Whether the project builds and its tests pass matters later, in AI-DLC's Construction phase, and is not part of the verdict.",
  );
  for (const f of ["VerdictHero", "LiveDiagnosisHero"])
    assert.match(
      fn(f),
      /<Muted testId="construction-note">\s*\{CONSTRUCTION_NOTE\}/,
      `${f} shows the Construction note`,
    );
  assert.match(
    flat(fn("ReferenceSection")),
    /Construction phase notes \(build\/test not run; not part of the verdict\)/,
  );
});

test("the asset table explains every receptacle and state core can emit", () => {
  assert.deepEqual(
    Object.keys(RECEPTACLE_MEANING).sort(),
    coreUnion("inventory.ts", "Receptacle").sort(),
  );
  assert.deepEqual(
    Object.keys(ASSET_STATE_MEANING).sort(),
    coreUnion("inventory.ts", "AssetState").sort(),
  );
  // One meaning per value: no separator of the legend inside a meaning.
  for (const m of [
    ...Object.values(RECEPTACLE_MEANING),
    ...Object.values(ASSET_STATE_MEANING),
  ])
    assert.doesNotMatch(m, /[;.]$|;/);
  assert.match(fn("AssetsSection"), /<\/summary>\s*<AssetTermsLegend \/>/);
  const row = fn("AssetRow");
  assert.match(row, /originNote\(x\.kind, x\.origin\)/);
  assert.match(row, /title=\{RECEPTACLE_MEANING\[x\.receptacle\]\}/);
  assert.match(row, /title=\{ASSET_STATE_MEANING\[x\.state\]\}/);
});

test("the asset table names the origin a kind does not already say (Crew app agents, Issue #152)", () => {
  assert.deepEqual(
    Object.keys(ORIGIN_LABEL).sort(),
    coreUnion("inventory.ts", "Origin").sort(),
  );
  assert.equal(originNote("agent", "crew"), ORIGIN_LABEL.crew);
  assert.equal(originNote("other", "crew"), ORIGIN_LABEL.crew);
  assert.equal(originNote("other", "claude"), ORIGIN_LABEL.claude);
  assert.equal(originNote("agent", "kiro"), undefined);
  assert.equal(originNote("claude-agent", "claude"), undefined);
  assert.equal(originNote("codex", "codex"), undefined);
});

test("the Bot check-in and Live chips say where their record came from", () => {
  assert.match(
    fn("BotCheckinChip"),
    /title="A record the wall-doctor Bot wrote on its weekly read-only check-in\./,
  );
  assert.match(
    fn("LiveChip"),
    /title="A diagnosis from a Live session started on this page/,
  );
  assert.match(
    flat(fn("CheckinHistory")),
    /A Live session diagnosis of the same project is a separate entry, under Imported projects in the pulldown\./,
  );
});

// --- Empty states name the next action ----------------------------------------

test("first load: the dataset subtitle and the empty Bot results bar name the next step", () => {
  assert.match(
    top(),
    /`Built-in dataset: can \$\{d\.targetName\} adopt AI-DLC\? To diagnose your own repository, open Live session\.`/,
  );
  const bar = flat(fn("BotResultsBar"));
  assert.match(
    bar,
    /No Bot check-in results in this dashboard yet\. The wall-doctor Bot writes one on its weekly read-only check-in of each project registered for Bot watch \(import a project in the Live session, then register it\); this button brings them in\./,
  );
  assert.match(
    bar,
    /Checking needs the Kiro Crew Gateway, which is not connected\./,
  );
  assert.match(
    fn("RecordedPulldown"),
    /title="Recorded result: built-in datasets, imported projects with a diagnosis, and Bot check-ins\. Each opens read-only\."/,
  );
});

test("without a Gateway, both fallbacks say how to get a live session", () => {
  assert.match(GATEWAY_NEXT_STEP, /open this dashboard in Kiro Crew/);
  assert.match(GATEWAY_NEXT_STEP, /recorded results in the pulldown work/);
  assert.match(
    fn("LocalApprovalPanel"),
    /<Muted>\{GATEWAY_NEXT_STEP\}<\/Muted>/,
  );
  assert.match(fn("LiveSection"), /<Muted>\{GATEWAY_NEXT_STEP\}<\/Muted>/);
});

test("no check-ins and no frozen rule: each says what brings them", () => {
  assert.match(
    flat(fn("RecordedImportView")),
    /history\.length === 0 && \( <Muted testId="checkin-history-none"[^>]*> No Bot check-ins for \{r\.name\} in this dashboard yet\./,
  );
  assert.match(
    fn("CheckinHistory"),
    /\{live \? \(\s*<LiveHarnessObservation\s+rows=\{live\}\s+probes=\{probes\}\s+probeRun=\{probeRun\}\s*\/>\s*\) : \([\s\S]*?\{NO_FREEZE_LINE\}/,
  );
  assert.match(
    NO_FREEZE_LINE,
    /^Harness observation \(live\): no rule is frozen/,
  );
  assert.match(NO_FREEZE_LINE, /docs\/harness-observation-notes\.md/);
  assert.match(
    flat(fn("HarnessObservationSection")),
    /experiments\.length === 0 && [\s\S]*No recorded experiment is bundled with this build\./,
  );
});

test("the live observation block explains its terms, naming no owner command", () => {
  assert.deepEqual(
    HARNESS_OBSERVATION_TERMS.map((t) => t.term),
    [
      "Harness",
      "Frozen rule",
      "Segment",
      "Verdict",
      "Superseded",
      "Declared",
      "Confound candidates",
    ],
  );
  const all = [
    NO_FREEZE_LINE,
    ...HARNESS_OBSERVATION_TERMS.map((t) => t.meaning),
  ];
  for (const text of all) {
    assert.doesNotMatch(text, /freeze-rule|declare-change|npm run/);
    // A trend with evidence, never a claim of cause.
    assert.doesNotMatch(text, /\bproves?\b|\bcaused?\b/i);
  }
  assert.match(
    HARNESS_OBSERVATION_TERMS.find((t) => t.term === "Segment")!.meaning,
    /never added up across segments/,
  );
  const block = fn("LiveHarnessObservation");
  assert.match(block, /<summary>How to read this block<\/summary>/);
  assert.match(block, /HARNESS_OBSERVATION_TERMS\.map\(/);
});

// --- Next actions in the Live panel --------------------------------------------

const decision = (
  kind: LiveDecision["kind"],
  d: LiveDecision["decision"],
): LiveDecision => ({
  key: `k-${kind}`,
  approvalId: "a",
  mid: "m",
  command: "c",
  kind,
  ids: [],
  decision: d,
  at: "2026-11-24T00:00:00.000Z",
});
const idle = (o: Partial<LiveState> = {}) =>
  pendingIdleHint({ decisions: [], slot: "slot-1", ...o });

test("pendingIdleHint: a rejection says nothing ran and how to try again", () => {
  assert.equal(
    idle({ decisions: [decision("apply", "rejected")] }),
    "You rejected the treatment: it did not run and nothing was applied. If the agent asks for anything else it appears here; to try again, Discard the live result and start a new session.",
  );
  assert.match(
    idle({ decisions: [decision("dry-run", "rejected")] }),
    /^You rejected the dry run: it did not run/,
  );
  // The latest decision counts: an approval after a rejection is not "rejected".
  assert.doesNotMatch(
    idle({
      decisions: [
        decision("dry-run", "rejected"),
        decision("apply", "approved"),
      ],
    }),
    /You rejected/,
  );
});

test("pendingIdleHint: while the agent works it may also have stopped or declined", () => {
  assert.equal(
    idle(),
    "Nothing is waiting for you right now; the agent may still be working. If nothing new appears, read its reply in the Crew chat (session slot-1): it may have stopped or declined. Discard the live result to start over.",
  );
  assert.doesNotMatch(idle({ slot: undefined }), /session/);
  assert.match(
    idle({ live: {} as LiveState["live"] }),
    /measured result of the treatment you approved is shown below/,
  );
  assert.match(fn("GatewayPanel"), /\{pendingIdleHint\(state\)\}/);
});

test("the Live panel says what is missing before Start, and the import result points the right way", () => {
  const panel = flat(fn("GatewayPanel"));
  assert.match(
    panel,
    /state\.phase === "idle" && !filled && \( <Muted testId="start-missing"> To start, fill in/,
  );
  const box = flat(fn("ImportBox"));
  assert.match(
    box,
    /It is now the patient repo above\. Next: Start diagnostician session/,
  );
  assert.doesNotMatch(box, /patient repo below/);
  assert.match(box, /Cannot import this URL: \{check\.error\}\./);
  assert.match(
    box,
    /Nothing was imported\. Check the URL and click Import from URL to try again/,
  );
  assert.match(
    flat(fn("ImportPicker")),
    /s\.phase === "failed" && \( <Muted> To try again, click \{list \? "Reload" : "Load"\} imported projects\./,
  );
  assert.match(
    flat(fn("PinnedRunCards")),
    /s\.phase === "failed" && \( <Muted> To try again, use the same button again\./,
  );
});

test("a measured live result shows its exit codes and what was not applied", () => {
  const r = fn("LiveResultPanel");
  assert.match(r, /testId="live-result-exits"/);
  for (const v of [
    "x.before.build",
    "x.after.build",
    "x.before.test",
    "x.after.test",
  ])
    assert.ok(r.includes(`{${v}}`), `LiveResultPanel shows ${v}`);
  assert.match(r, /Not applied: \$\{x\.notApplied\.join\(", "\)\}/);
  assert.match(
    flat(r),
    /!x\.revivalVerified && \( <Muted> Nothing was claimed as revived\./,
  );
});

// --- Delete -------------------------------------------------------------------

test("a Delete's outcome stays visible when its view falls back to a dataset", () => {
  const t = flat(top());
  assert.match(
    t,
    /\{removal && \(sel\.kind === "dataset" \|\| sel\.kind === "checkin"\) && \( <Panel style=\{\{ marginBottom: 16 \}\}> <Label>Imported project deleted<\/Label> <BotRunsPanel bp=\{bot\} appDir=\{bot\.appDir\} \/>/,
  );
  // The views that already hold a BotRunsPanel do not get a second one.
  assert.match(fn("ImportPicker"), /<BotRunsPanel/);
  assert.match(fn("ImportBotControls"), /<BotRunsPanel/);
  assert.match(
    flat(fn("BotRunsPanel")),
    /On this dashboard, \{r\.name\} is gone from the import list and the pulldown, together with any recorded result and Bot check-in entries it had\./,
  );
  assert.match(
    flat(fn("ImportWatchRow")),
    /Registering is offered once a Live session diagnosis of it is adopted\./,
  );
});
