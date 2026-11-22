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
  IMPORT_RESULT_PREFIX,
  isImportedPath,
  pulldownValue,
  recordedImports,
  recordedOptions,
  resolveSelection,
} from "./recorded-results.ts";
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
    /<RecordedPulldown\s+options=\{recordedOptions\(DATASETS, lt\.state\)\}\s+value=\{pulldownValue\(sel\)\}/,
  );
  // The Live session is its own button, outside the pulldown.
  const header = t.slice(
    t.indexOf('aria-label="Dataset"'),
    t.indexOf("/>\n      <div"),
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
    /sel\.kind === "import" \? \(\s*<RecordedImportView key=\{sel\.entry\.id\} r=\{sel\.entry\} lt=\{lt\} \/>/,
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
  assert.match(src, /<LiveEntry lt=\{\{ \.\.\.lt, imp \}\} \/>/);
});
