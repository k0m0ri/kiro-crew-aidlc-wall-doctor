import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DATASETS } from "./data/dashboard-data.ts";
import { createGateway, GATEWAY_PATHS, type ApiClient } from "./gateway.ts";
import {
  DIAGNOSIS_MARKER,
  DIAGNOSIS_SCHEMA,
  SESSION_STORE_KEY,
  createLiveTreatment,
  storageSessionStore,
  type FoundDiagnosis,
  type LiveConfig,
  type LiveDiagnosis,
  type LiveState,
} from "./live-treatment.ts";
import {
  CHECKIN_SCHEMA,
  CHECKIN_SOURCE,
  checkinEntryId,
  parseCheckinRecord,
  type CheckinEntry,
} from "./checkins.ts";
import {
  IMPORT_RESULT_PREFIX,
  checkinLabel,
  checkinProjects,
  isImportedPath,
  pulldownValue,
  recordedImports,
  recordedOptions,
  resolveSelection,
  RULES_LINE_MAX_FILES,
  rulesSinceLine,
} from "./recorded-results.ts";
import type { RulesObservation } from "./rules-manifest.ts";
import { LIVE_ENTRY_ID } from "./view.ts";

const AREA = "/home/u/.wall-doctor/wall-doctor-imports";
const IMPORTED = `${AREA}/other-app-1a2b3c4d`;

const cfg = (target: string): LiveConfig => ({
  appDir: "/work/wall-doctor",
  target,
  copyDir: "/home/u/.wall-doctor/copies/run-1",
});

const DX = (target: string, generatedAt = "2026-11-22T13:05:00.000Z") =>
  ({
    target,
    targetName: target.split("/").at(-1)!,
    verdictKey: "conditional",
    provisional: true,
    evaluation: "static",
    baseline: { version: "2.11.4", harness: "kiro" },
    counts: {
      total: 1,
      auto: 0,
      human: 1,
      unconfirmedTarget: 0,
      unconfirmedTool: 0,
    },
    barriersByKind: { R3: 1 },
    barriers: [
      { key: "R3:x", id: "R3", title: "TBD left", remediation: "human" },
    ],
    unconfirmedTarget: [],
    verdictReasons: ["provisional"],
    aidlc: { present: false, versions: [] },
    generatedAt,
  }) satisfies LiveDiagnosis;

const idle = (): LiveState => createLiveTreatment(null).getState();

/** A live entry for `target`; with `dx`, its diagnosis as read from the command's own output. */
const entry = (target: string, dx?: FoundDiagnosis): LiveState => ({
  ...idle(),
  connection: "connected",
  phase: "active",
  slot: "wall-doctor-live-1",
  config: cfg(target),
  startedAt: "2026-11-22T13:00:00.000Z",
  diagnosis: dx,
});
const found = (target: string, generatedAt?: string): FoundDiagnosis => ({
  index: 3,
  fromTool: true,
  diagnosis: DX(target, generatedAt),
});

const BUILT_IN_LABELS = [
  "dead-memo-cli (demo)",
  "A: kiro-mobile-bridge",
  "B: saga-bus-navigator",
  "dead-link-cli (revived)",
  "healthy-mini (fixture)",
];

const app = () => readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
const top = () => {
  const src = app();
  return src.slice(src.indexOf("export default function WallDoctor"));
};

// --- The options -------------------------------------------------------------

test("built-in datasets and a diagnosed import are all options of the one pulldown", () => {
  const opts = recordedOptions(DATASETS, entry(IMPORTED, found(IMPORTED)));
  assert.deepEqual(
    opts.map((o) => o.label),
    [...BUILT_IN_LABELS, "other-app-1a2b3c4d · diagnosed 2026-11-22"],
  );
  assert.deepEqual(
    opts.map((o) => o.value),
    [...DATASETS.map((d) => d.id), `${IMPORT_RESULT_PREFIX}${IMPORTED}`],
  );
  assert.deepEqual(
    opts.map((o) => o.group),
    [...DATASETS.map(() => "dataset"), "import"],
  );
});

test("without a diagnosis date the import is labelled with its name only", () => {
  const opts = recordedOptions(DATASETS, entry(IMPORTED, found(IMPORTED, "")));
  assert.equal(opts.at(-1)!.label, "other-app-1a2b3c4d");
});

test("with no live entry the pulldown holds exactly the built-in datasets", () => {
  assert.deepEqual(
    recordedOptions(DATASETS, idle()).map((o) => o.label),
    BUILT_IN_LABELS,
  );
});

test("an import without an adopted diagnosis is not an option", () => {
  const only = (s: LiveState) =>
    recordedOptions(DATASETS, s).filter((o) => o.group === "import");
  // session started on the import, no diagnosis line yet
  assert.deepEqual(only(entry(IMPORTED)), []);
  // only the agent's reply carries a diagnosis (unverified, not adopted)
  assert.deepEqual(
    only({
      ...entry(IMPORTED),
      relayedDiagnosis: { ...found(IMPORTED), fromTool: false },
    }),
    [],
  );
  assert.deepEqual(recordedImports(entry(IMPORTED)), []);
});

test("a diagnosed patient outside the imports area is not an imported result", () => {
  const p = "/work/patients/dead-memo-cli";
  assert.deepEqual(recordedImports(entry(p, found(p))), []);
  assert.equal(recordedOptions(DATASETS, entry(p, found(p))).length, 5);
});

test("imported paths: direct children of a wall-doctor-imports area only", () => {
  assert.equal(isImportedPath(IMPORTED), true);
  assert.equal(isImportedPath(`${IMPORTED}/`), true);
  assert.equal(isImportedPath(AREA), false);
  assert.equal(isImportedPath(`${IMPORTED}/sub`), false);
  assert.equal(isImportedPath(`${AREA}/.hidden`), false);
  assert.equal(isImportedPath(`${AREA}/../x`), false);
  assert.equal(isImportedPath("wall-doctor-imports/x"), false);
  assert.equal(isImportedPath("/srv/imports/x"), false);
});

test("the Live session is never a pulldown option", () => {
  for (const s of [idle(), entry(IMPORTED), entry(IMPORTED, found(IMPORTED))])
    assert.ok(
      recordedOptions(DATASETS, s).every(
        (o) => o.value !== LIVE_ENTRY_ID && !/live/i.test(o.label),
      ),
    );
});

// --- Selecting ------------------------------------------------------------------

test("selecting the import resolves to its recorded result (the adopted live entry)", () => {
  const s = entry(IMPORTED, found(IMPORTED));
  const sel = resolveSelection(
    `${IMPORT_RESULT_PREFIX}${IMPORTED}`,
    DATASETS,
    s,
  );
  assert.equal(sel.kind, "import");
  assert.ok(sel.kind === "import");
  assert.equal(sel.entry.name, "other-app-1a2b3c4d");
  assert.equal(sel.entry.path, IMPORTED);
  assert.equal(sel.entry.diagnosis, s.diagnosis!.diagnosis);
  assert.equal(pulldownValue(sel), `${IMPORT_RESULT_PREFIX}${IMPORTED}`);
});

test("selecting a built-in dataset shows it, unchanged", () => {
  for (const d of DATASETS) {
    const sel = resolveSelection(d.id, DATASETS, idle());
    assert.ok(sel.kind === "dataset");
    assert.equal(sel.dataset, d);
    assert.equal(pulldownValue(sel), d.id);
  }
});

test("the Live button's selection shows the Live session and the pulldown placeholder", () => {
  const sel = resolveSelection(
    LIVE_ENTRY_ID,
    DATASETS,
    entry(IMPORTED, found(IMPORTED)),
  );
  assert.deepEqual(sel, { kind: "live" });
  assert.equal(pulldownValue(sel), "");
});

test("an import result no longer recorded (discarded or replaced) falls back to the first dataset", () => {
  const sel = resolveSelection(
    `${IMPORT_RESULT_PREFIX}${IMPORTED}`,
    DATASETS,
    idle(),
  );
  assert.ok(sel.kind === "dataset");
  assert.equal(sel.dataset, DATASETS[0]);
});

// --- Storage: the live entry's own record ----------------------------------------

test("the imported result survives a remount through the live entry's saved record, with no new session", async () => {
  const mem = new Map<string, string>();
  const storage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
  // What the earlier page saved (the PR #77 record), under its own key only.
  storageSessionStore(storage).save({
    v: 1,
    slot: "s1",
    config: cfg(IMPORTED),
    startedAt: "2026-11-22T13:00:00.000Z",
    decisions: [],
  });
  assert.deepEqual([...mem.keys()], [SESSION_STORE_KEY]);
  const line = `${DIAGNOSIS_MARKER} ${JSON.stringify({ schema: DIAGNOSIS_SCHEMA, ...DX(IMPORTED) })}`;
  const posts: string[] = [];
  const api: ApiClient = {
    async get<T>(path: string) {
      if (path === GATEWAY_PATHS.slots)
        return [{ key: "s1", agent: "diagnostician" }] as T;
      if (path.startsWith(GATEWAY_PATHS.slot("s1")))
        return {
          key: "s1",
          messages: [{ role: "tool", content: line, meta: {} }],
        } as T;
      throw new Error(`API 404: ${path}`);
    },
    async post(path: string): Promise<never> {
      posts.push(path);
      throw new Error(`API 404: ${path}`);
    },
  };
  const live = createLiveTreatment(
    createGateway(api),
    undefined,
    storageSessionStore(storage),
  );
  await live.connect();
  const opts = recordedOptions(DATASETS, live.getState());
  assert.equal(opts.length, 6);
  assert.equal(opts[5]!.value, `${IMPORT_RESULT_PREFIX}${IMPORTED}`);
  assert.deepEqual(posts, [], "nothing created or sent");
  assert.deepEqual([...mem.keys()], [SESSION_STORE_KEY], "no second store");
});

// --- Wiring in App.tsx ------------------------------------------------------------

test("App.tsx renders one recorded-result pulldown fed by recordedOptions, and the Live button beside it", () => {
  const t = top();
  assert.equal(t.split("<RecordedPulldown").length - 1, 1);
  assert.match(
    t,
    /<RecordedPulldown\s+options=\{recordedOptions\(DATASETS, lt\.state, ledger\)\}\s+value=\{pulldownValue\(sel\)\}/,
  );
  // The Live session is its own button, outside the pulldown.
  const header = t.slice(
    t.indexOf('aria-label="Dataset"'),
    t.indexOf("</div>", t.indexOf('aria-label="Dataset"')),
  );
  assert.match(
    header,
    /<Btn onClick=\{\(\) => setId\(LIVE_ENTRY_ID\)\} disabled=\{onLive\}>\s*\{liveView\.tabLabel\}\s*<\/Btn>/,
  );
  // No per-dataset button row any more.
  assert.doesNotMatch(t, /DATASETS\.map/);
  // The pulldown itself holds no Live option.
  const src = app();
  const pd = src.slice(
    src.indexOf("function RecordedPulldown"),
    src.indexOf("function RecordedImportView"),
  );
  assert.doesNotMatch(pd, /LIVE_ENTRY_ID|Live session/);
});

test("App.tsx shows a selected import's recorded result read-only, through the live diagnosis view", () => {
  const t = top();
  assert.match(
    t,
    /sel\.kind === "import" \? \(\s*<RecordedImportView\s+key=\{sel\.entry\.id\}\s+r=\{sel\.entry\}\s+lt=\{lt\}\s+bp=\{bot\}\s+onSelect=\{setId\}\s*\/>/,
  );
  const src = app();
  const view = src.slice(
    src.indexOf("function RecordedImportView"),
    src.indexOf("export default function WallDoctor"),
  );
  assert.match(view, /<LiveDiagnosisHero v=\{v\} lt=\{lt\} \/>/);
  assert.match(view, /diagnosis: r\.diagnosis/);
  // Read-only: no session controls, approvals or Discard here.
  assert.doesNotMatch(view, /LiveSection|GatewayPanel|DiscardControl|approve/);
});

test("the #109 top imported-project pulldown and its patient hand-off are gone", () => {
  const src = app();
  for (const gone of [
    "SelectorImports",
    "selector-imports",
    "Imported project…",
    "dataset-selector",
    "PatientRequest",
    "applyPatientRequest",
    "pickFromSelector",
  ])
    assert.ok(!src.includes(gone), `App.tsx still contains ${gone}`);
  // One <select> in the page header area: the recorded-result pulldown.
  assert.equal(top().split("<select").length - 1, 0);
  assert.equal(src.split('aria-label="Recorded result"').length - 1, 1);
});

test("the Live panel keeps its own patient picker", () => {
  const src = app();
  assert.match(src, /function PatientCandidates/);
  assert.match(src, /<LiveEntry lt=\{\{ \.\.\.lt, imp, bot \}\} \/>/);
});

// --- Bot check-ins in the pulldown (Issue #113) -------------------------------------

const DEMO = "/Users/u/muse/dead-memo-cli";
const checkin = (
  projectKey: string,
  target: string,
  generatedAt: string,
  verdictKey: LiveDiagnosis["verdictKey"] = "conditional",
): CheckinEntry => {
  const e = parseCheckinRecord({
    schema: CHECKIN_SCHEMA,
    source: CHECKIN_SOURCE,
    projectKey,
    recordedAt: generatedAt,
    diagnosis: {
      schema: DIAGNOSIS_SCHEMA,
      ...DX(target, generatedAt),
      verdictKey,
    },
  });
  assert.ok(e, "fixture record parses");
  return e;
};
const LEDGER = [
  checkin(
    "other-app-1a2b3c4d",
    IMPORTED,
    "2026-11-16T00:00:00.000Z",
    "not-feasible",
  ),
  checkin("other-app-1a2b3c4d", IMPORTED, "2026-11-23T00:01:00.000Z"),
  checkin("other-app-1a2b3c4d", IMPORTED, "2026-11-09T00:00:00.000Z"),
  checkin(
    "users-u-muse-dead-memo-cli-0a1b2c3d",
    DEMO,
    "2026-11-23T00:00:00.000Z",
  ),
];

test("Bot check-ins are their own group of the one pulldown, after datasets and the import", () => {
  const opts = recordedOptions(
    DATASETS,
    entry(IMPORTED, found(IMPORTED)),
    LEDGER,
  );
  assert.deepEqual(
    opts.map((o) => o.group),
    [...DATASETS.map(() => "dataset"), "import", "checkin", "checkin"],
  );
  assert.deepEqual(
    opts.filter((o) => o.group === "checkin").map((o) => o.label),
    [
      "other-app-1a2b3c4d · Bot check-in · 2026-11-23",
      "dead-memo-cli · Bot check-in · 2026-11-23",
    ],
  );
});

test("the pulldown holds the newest check-in per project, not one entry per check-in", () => {
  const opts = recordedOptions(DATASETS, idle(), LEDGER).filter(
    (o) => o.group === "checkin",
  );
  assert.equal(opts.length, 2, "two projects, four check-ins");
  assert.equal(
    opts[0]!.value,
    checkinEntryId("other-app-1a2b3c4d", "2026-11-23T00:01:00.000Z"),
  );
  // Without check-ins, nothing changes.
  assert.deepEqual(
    recordedOptions(DATASETS, idle(), []).map((o) => o.label),
    BUILT_IN_LABELS,
  );
});

test("checkinProjects groups by project key, newest first, and checkinLabel dates from generatedAt", () => {
  const groups = checkinProjects(LEDGER);
  assert.deepEqual(
    groups.map((g) => g.map((e) => e.diagnosis.generatedAt.slice(0, 10))),
    [["2026-11-23", "2026-11-16", "2026-11-09"], ["2026-11-23"]],
  );
  assert.equal(
    checkinLabel(groups[1]![0]!),
    "dead-memo-cli · Bot check-in · 2026-11-23",
  );
});

test("selecting a check-in shows it with its project's history; an older one is reachable and keeps the project's option", () => {
  const newest = checkinEntryId(
    "other-app-1a2b3c4d",
    "2026-11-23T00:01:00.000Z",
  );
  const older = checkinEntryId(
    "other-app-1a2b3c4d",
    "2026-11-09T00:00:00.000Z",
  );
  const a = resolveSelection(newest, DATASETS, idle(), LEDGER);
  assert.ok(a.kind === "checkin");
  assert.equal(a.entry.id, newest);
  assert.equal(a.entry.source, "bot-checkin");
  assert.deepEqual(
    a.history.map((e) => e.diagnosis.verdictKey),
    ["conditional", "not-feasible", "conditional"],
  );
  const b = resolveSelection(older, DATASETS, idle(), LEDGER);
  assert.ok(b.kind === "checkin");
  assert.equal(b.entry.id, older);
  assert.equal(b.history.length, 3);
  // The pulldown shows the project's (newest) option for an older check-in.
  assert.equal(pulldownValue(b), newest);
  // A check-in dropped from the ledger falls back to the first dataset.
  const c = resolveSelection(older, DATASETS, idle(), []);
  assert.ok(c.kind === "dataset");
  assert.equal(c.dataset, DATASETS[0]);
});

test("a check-in is never the Live session and never an import option", () => {
  const s = entry(IMPORTED, found(IMPORTED));
  const opts = recordedOptions(DATASETS, s, LEDGER);
  assert.ok(opts.every((o) => o.value !== LIVE_ENTRY_ID));
  assert.equal(opts.filter((o) => o.group === "import").length, 1);
  assert.ok(
    opts
      .filter((o) => o.group === "checkin")
      .every((o) => o.value.startsWith("checkin:")),
  );
});

// --- Wiring in App.tsx (Issue #113) -------------------------------------------------

const fn = (name: string) => {
  const src = app();
  const start = src.indexOf(`function ${name}`);
  assert.ok(start >= 0, `App.tsx has function ${name}`);
  const end = src.indexOf("\nfunction ", start + 1);
  const end2 = src.indexOf("\nexport default function", start + 1);
  const stop = [end, end2].filter((i) => i > 0).sort((x, y) => x - y)[0];
  return src.slice(start, stop);
};

test("App.tsx: the pulldown groups Bot check-ins under their own optgroup", () => {
  const pd = fn("RecordedPulldown");
  assert.match(pd, /o\.group === "checkin"/);
  assert.match(pd, /<optgroup label="Bot check-ins">/);
});

test("App.tsx: a selected check-in is shown read-only through the live diagnosis view, with a Bot provenance chip", () => {
  const t = top();
  assert.match(
    t,
    /sel\.kind === "checkin" \? \(\s*<CheckinView\s+key=\{sel\.entry\.id\}\s+entry=\{sel\.entry\}\s+history=\{sel\.history\}/,
  );
  assert.match(t, /resolveSelection\(id, DATASETS, lt\.state, ledger\)/);
  const view = fn("CheckinView");
  assert.match(view, /<LiveDiagnosisHero\s+v=\{v\}\s+lt=\{lt\}\s+origin=\{\{/);
  assert.match(view, /chip: <BotCheckinChip e=\{entry\} \/>/);
  assert.match(view, /source: \$\{entry\.source\}\), not a panel session/);
  assert.match(view, /<CheckinHistory\s+history=\{history\}/);
  // Read-only: no session controls, no Live form, no session start.
  assert.doesNotMatch(
    view,
    /LiveSection|GatewayPanel|DiscardControl|\.start\(|setCfg|approve/,
  );
  // The hero replaces the Live chip and the session provenance when an origin is given.
  const hero = fn("LiveDiagnosisHero");
  assert.match(hero, /origin \? origin\.chip : <LiveChip v=\{v\} \/>/);
  assert.match(hero, /origin \? \(\s*origin\.provenance/);
  assert.match(fn("BotCheckinChip"), /Bot check-in · weekly watch/);
});

test("App.tsx: the history lists date + verdict and selects an older check-in read-only", () => {
  const h = fn("CheckinHistory");
  assert.match(h, /generatedAt\.slice\(0, 10\)/);
  assert.match(h, /ADOPTION_VERDICT_VIEW\[e\.diagnosis\.verdictKey\]/);
  assert.match(h, /onClick=\{\(\) => onSelect\(e\.id\)\}/);
  // Reachable from the project's views: the check-in view and the import view.
  assert.match(
    fn("RecordedImportView"),
    /<CheckinHistory\s+history=\{history\}/,
  );
});

test("App.tsx: the ledger is reattached after the live entry, with no session and no approval", () => {
  const src = app();
  const hook = fn("useLiveTreatment");
  assert.match(
    hook,
    /void live\.connect\(\)\.finally\(\(\) => after\?\.reattach\(\)\);/,
  );
  assert.match(top(), /const lt = useLiveTreatment\(bw\.bot\);/);
  const bw = fn("useBotWatch");
  assert.match(bw, /ledger: storageLedgerStore\(storageOrNull\(\)\)/);
  // The Bot hook itself never starts or approves anything on mount.
  assert.doesNotMatch(
    bw,
    /checkForResults|loadWatch|register\(|remove\(|approve|\.start\(/,
  );
  // "Check for Bot results" is an explicit button running the pinned listing.
  const bar = fn("BotResultsBar");
  assert.match(
    bar,
    /onClick=\{\(\) => void bp\.bot\.checkForResults\(bp\.appDir\)\}/,
  );
  assert.match(bar, /Check for Bot results/);
  assert.equal(src.split("<BotResultsBar").length - 1, 1);
});

test("App.tsx: watch state and the opt-out toggle per imported project, from the page's result lines only", () => {
  const row = fn("ImportWatchRow");
  assert.match(row, /watchStateOf\(bp\.state\.watch, key\)/);
  assert.match(row, /void bp\.bot\.loadWatch\(appDir\)/);
  assert.match(
    row,
    /void bp\.bot\.setWatched\(appDir, key, w\.kind === "opted-out"\)/,
  );
  assert.match(row, /Opt out of Bot watch/);
  assert.match(row, /Opt in to Bot watch/);
  // In the Live panel's import list and in the recorded import's view.
  assert.match(fn("ImportPicker"), /<ImportWatchRow/);
  assert.match(fn("ImportBotControls"), /<ImportWatchRow/);
  assert.match(fn("RecordedImportView"), /<ImportBotControls/);
});

test("App.tsx: the registration offer runs watch add with the diagnosis time, and Not now dismisses it", () => {
  const o = fn("RegisterOffer");
  assert.match(o, /registrationSlot\(bp\.state, recorded\)/);
  assert.doesNotMatch(o, /registrationOffer\(/);
  const offer = o.slice(o.indexOf("const offer = slot.offer;"));
  assert.ok(
    offer.length < o.length,
    "the offer branch follows the load branch",
  );
  assert.match(
    offer,
    /void bp\.bot\.register\(bp\.appDir, offer\.path, offer\.diagnosedAt\)/,
  );
  assert.match(
    offer,
    /onClick=\{\(\) => bp\.bot\.dismissOffer\(offer\.path\)\}/,
  );
  // Offered where the adoption shows: the Live entry and the recorded import.
  assert.match(
    fn("LiveEntry"),
    /<RegisterOffer\s+bp=\{lt\.bot\}\s+recorded=\{recordedImports\(s\)\[0\]\}\s+loadWatchHere\s+\/>/,
  );
  assert.match(
    fn("RecordedImportView"),
    /<RegisterOffer bp=\{bp\} recorded=\{r\} \/>/,
  );
});

test("App.tsx: while watch state is not loaded the offer's place shows not loaded + Load watch state, never Register or Not now", () => {
  const o = fn("RegisterOffer");
  const i = o.indexOf('if (slot.kind === "load-watch") {');
  assert.ok(i >= 0, "a load-watch branch");
  const load = o.slice(i, o.indexOf("const offer = slot.offer;"));
  assert.match(load, /WATCH_PILL\["not-loaded"\]/);
  assert.match(load, /void bp\.bot\.loadWatch\(bp\.appDir\)/);
  assert.match(load, /Load watch state/);
  assert.match(load, /\{slot\.label\}/);
  assert.match(load, /data-testid="register-offer-not-loaded"/);
  assert.doesNotMatch(
    load,
    /register\(|dismissOffer|Register for Bot watch|Not now|register-offer"/,
  );
  // The same affordance as the Bot watch and Delete section's row.
  assert.match(fn("ImportWatchRow"), /Load watch state/);
});

test("App.tsx: the recorded import view does not repeat Load watch state in the offer's place; the Live entry has it", () => {
  const o = fn("RegisterOffer");
  // The load-watch block renders only when asked for, and off by default.
  assert.match(o, /loadWatchHere = false,/);
  const i = o.indexOf('if (slot.kind === "load-watch") {');
  assert.ok(i >= 0, "a load-watch branch");
  assert.match(
    o.slice(i, i + 120),
    /if \(slot\.kind === "load-watch"\) \{\s+if \(!loadWatchHere\) return null;/,
  );
  // Only the Live entry asks for it.
  assert.match(fn("LiveEntry"), /<RegisterOffer[^>]*\bloadWatchHere\b/);
  const rv = fn("RecordedImportView");
  assert.doesNotMatch(rv, /loadWatchHere/);
  assert.match(rv, /<RegisterOffer bp=\{bp\} recorded=\{r\} \/>/);
  // The recorded view keeps its one affordance, in the Bot watch and Delete section.
  assert.match(rv, /<ImportBotControls/);
  assert.match(fn("ImportBotControls"), /<ImportWatchRow/);
  assert.equal(app().split("<RegisterOffer").length - 1, 2);
});

test("App.tsx: Delete confirms first, then runs remove-import; its result drops the import list entry and the live entry", () => {
  const del = fn("DeleteControl");
  assert.match(del, /deleteConfirmation\(name, path, checkins\)/);
  assert.match(del, /Confirm delete of \{name\}/);
  const row = fn("ImportWatchRow");
  assert.match(
    row,
    /onConfirm=\{\(\) => void bp\.bot\.remove\(appDir, path\)\}/,
  );
  // Held back while the live session works on the project.
  assert.match(row, /const block = liveDeleteBlock\(bp\.live, path\);/);
  assert.match(row, /block !== null/);
  const runs = fn("BotRunsPanel");
  assert.match(runs, /removalMessage\(r\)/);
  assert.match(runs, /r\.watchError !== null/);
  const t = top();
  assert.match(t, /afterRemoval\(\s*removal,\s*picker\.getState\(\)\.list,/);
  assert.match(t, /if \(r\.list\) picker\.adopt\(r\.list\);/);
  assert.match(t, /if \(r\.discardLive\) live\.discard\(\);/);
  // Watch and Delete never take a path from an inbox record: the check-in
  // view has neither; the import's own entry and the Live import list do.
  assert.doesNotMatch(
    fn("CheckinView"),
    /ImportBotControls|ImportWatchRow|RegisterOffer|bp\.bot|\.remove\(/,
  );
});

test("App.tsx never wires record-checkin or watch remove", () => {
  const src = app();
  assert.doesNotMatch(src, /record-checkin|recordCheckin/);
  assert.doesNotMatch(src, /"watch-remove"|watch -- remove <|kind: "remove"/);
});

// --- Header layout: the picker row is always under the title --------------------

test("App.tsx header: title block first, the dataset picker row always on its own row under it", () => {
  const src = app();
  const t = top();
  // The SDK header's actions slot (beside the title) is not used anywhere.
  assert.doesNotMatch(src, /\bactions=\{/);
  // One header column: PageHeader, then the picker row, as siblings in that order.
  const start = t.indexOf('<div className="wd-header">');
  assert.ok(start >= 0, "header wrapper present");
  const header = t.slice(start, t.indexOf('className="px-6 pb-8', start));
  const ph = header.indexOf("<PageHeader");
  const phEnd = header.indexOf("/>", header.indexOf("subtitle={", ph));
  const row = header.indexOf('className="wd-picker-row"');
  assert.ok(
    ph > 0 && phEnd > ph && row > phEnd,
    "PageHeader closes before the picker row",
  );
  assert.doesNotMatch(
    header.slice(ph, phEnd),
    /RecordedPulldown|LIVE_ENTRY_ID/,
  );
  // The wrapper stacks its rows vertically and never wraps them side by side.
  const css = /\.wd-root \.wd-header\{([^}]*)\}/.exec(src);
  assert.ok(css, "wd-header style present");
  assert.match(css[1]!, /display:flex;flex-direction:column;/);
  assert.doesNotMatch(css[1]!, /flex-direction:row|flex-wrap|wrap/);
  // The picker row keeps its contents, order and its own internal wrapping.
  const picker = header.slice(row);
  assert.match(
    picker,
    /flexWrap: "wrap",[\s\S]*role="group"\s+aria-label="Dataset"\s*>\s*<RecordedPulldown[\s\S]*?\/>\s*<Btn onClick=\{\(\) => setId\(LIVE_ENTRY_ID\)\} disabled=\{onLive\}>/,
  );
  assert.equal(src.split('aria-label="Dataset"').length - 1, 1);
});

// --- Rules since observation start (Issue #121) -----------------------------------

const RKEY = "other-app-1a2b3c4d";
const obsOf = (o: Partial<RulesObservation> = {}): RulesObservation => ({
  projectKey: RKEY,
  manifestSchema: "wall-doctor/rules-manifest@1",
  observedSince: "2026-11-22T00:00:05.000Z",
  lastAt: "2026-12-13T00:00:05.000Z",
  observations: 4,
  ruleFiles: 4,
  events: [],
  eventsOmitted: 0,
  incomplete: false,
  definitionChangedAt: null,
  ...o,
});
const ev = (
  path: string,
  change: "added" | "removed" | "changed",
  seenAt: string,
) => ({ path, change, seenAt });

test("rulesSinceLine: no events names the observation start and the current count", () => {
  assert.equal(
    rulesSinceLine(obsOf()),
    "Rules since observation start (2026-11-22): no differences between check-ins. Rule files in the 2026-12-13 check-in: 4.",
  );
  assert.equal(
    rulesSinceLine(obsOf({ ruleFiles: 0, lastAt: "2026-11-22T00:00:05.000Z" })),
    "Rules since observation start (2026-11-22): no differences between check-ins. Rule files in the 2026-11-22 check-in: 0.",
  );
});

test("rulesSinceLine: an added file is first seen in a check-in, never given an add date", () => {
  assert.equal(
    rulesSinceLine(
      obsOf({ events: [ev("CLAUDE.md", "added", "2026-11-29T00:00:05.000Z")] }),
    ),
    "Rules since observation start (2026-11-22): CLAUDE.md added (first seen in the 2026-11-29 check-in). Rule files in the 2026-12-13 check-in: 4.",
  );
});

test("rulesSinceLine: the latest event per file, newest first, at most 3 files then 'and N more'", () => {
  const o = obsOf({
    events: [
      ev("CLAUDE.md", "added", "2026-11-29T00:00:05.000Z"),
      ev(".kiro/steering/a.md", "changed", "2026-11-29T00:00:05.000Z"),
      ev("CLAUDE.md", "changed", "2026-12-06T00:00:05.000Z"),
      ev(".kiro/steering/b.md", "removed", "2026-12-06T00:00:05.000Z"),
      ev("AGENTS.md", "added", "2026-12-13T00:00:05.000Z"),
      ev(".kiro/steering/c.md", "added", "2026-12-13T00:00:05.000Z"),
    ],
  });
  assert.equal(
    rulesSinceLine(o),
    "Rules since observation start (2026-11-22): .kiro/steering/c.md added (first seen in the 2026-12-13 check-in); AGENTS.md added (first seen in the 2026-12-13 check-in); .kiro/steering/b.md removed (first seen in the 2026-12-06 check-in); and 2 more. Rule files in the 2026-12-13 check-in: 4.",
  );
  assert.equal(RULES_LINE_MAX_FILES, 3);
  // Exactly three files: no "and N more".
  assert.doesNotMatch(
    rulesSinceLine(obsOf({ events: o.events.slice(0, 4) })),
    /more/,
  );
});

test("rulesSinceLine: the incomplete suffix, older events left out, and a definition change", () => {
  assert.equal(
    rulesSinceLine(obsOf({ incomplete: true })),
    "Rules since observation start (2026-11-22): no differences between check-ins. Rule files in the 2026-12-13 check-in: 4. Incomplete: some rule files could not be read, were over the cap, or older check-ins were not read, so not every change is shown.",
  );
  assert.match(
    rulesSinceLine(
      obsOf({
        events: [ev("CLAUDE.md", "changed", "2026-12-13T00:00:05.000Z")],
        eventsOmitted: 2,
      }),
    ),
    /check-in: 4\. 2 older change\(s\) not listed\.$/,
  );
  assert.match(
    rulesSinceLine(
      obsOf({
        incomplete: true,
        definitionChangedAt: "2026-12-20T00:00:05.000Z",
      }),
    ),
    /The rule-file definition changed in the 2026-12-20 check-in; later check-ins are not compared\. Incomplete: /,
  );
  assert.doesNotMatch(rulesSinceLine(obsOf()), /Incomplete/);
});

test("rulesSinceLine: facts only, never a hash, never 'unguarded' wording", () => {
  const o = obsOf({
    events: [
      ev("CLAUDE.md", "added", "2026-11-29T00:00:05.000Z"),
      ev(".kiro/steering/tech.md", "changed", "2026-12-06T00:00:05.000Z"),
      ev("AGENTS.md", "removed", "2026-12-13T00:00:05.000Z"),
    ],
    incomplete: true,
    eventsOmitted: 1,
  });
  for (const line of [rulesSinceLine(o), rulesSinceLine(obsOf())]) {
    assert.match(
      line,
      /^Rules since observation start \(\d{4}-\d{2}-\d{2}\): /,
    );
    assert.doesNotMatch(line, /[0-9a-f]{16,}|sha256|hash/i);
    assert.doesNotMatch(
      line,
      /unguarded|unprotected|ungoverned|no rules before|was missing|lacked|healthy|safe|stable|good|bad/i,
    );
  }
});

test("App.tsx: the rules line shows in the Bot check-in view and the import view, from the adopted observation", () => {
  const h = fn("CheckinHistory");
  assert.match(h, /rules\?: RulesObservation/);
  assert.match(h, /\{rulesSinceLine\(rules\)\}/);
  assert.match(h, /data-testid="rules-since"/);
  assert.match(
    fn("CheckinView"),
    /<CheckinHistory\s+history=\{history\}\s+rules=\{rules\}/,
  );
  assert.match(
    top(),
    /<CheckinView[\s\S]*?rules=\{rulesOf\(bw\.state\.rules, sel\.entry\.projectKey\)\}/,
  );
  assert.match(
    fn("RecordedImportView"),
    /<CheckinHistory\s+history=\{history\}\s+rules=\{rulesOf\(bp\.state\.rules, key\)\}/,
  );
  // The observations have their own cache, next to the ledger's.
  assert.match(
    fn("useBotWatch"),
    /rules: storageRulesStore\(storageOrNull\(\)\)/,
  );
  // The page never derives rules from the ledger's entries.
  assert.doesNotMatch(app(), /deriveRulesObservation|captureRulesManifest/);
});
