import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CHECKIN_LIST_MARKER,
  CHECKIN_LIST_SCHEMA,
  checkinListFromRows,
  dropProject,
  parseCheckinListLine,
  parseCheckinRecord,
} from "./checkins.ts";
import {
  MAX_RULE_FILES,
  MAX_RULE_PATH,
  MAX_RULES_EVENTS,
  RULES_ALGORITHM,
  RULES_MANIFEST_SCHEMA,
  RULES_STORE_KEY,
  isRulePath,
  isRulesManifest,
  memoryRulesStore,
  parseRulesObservation,
  parseRulesObservations,
  rulesOf,
  storageRulesStore,
  type RulesObservation,
} from "./rules-manifest.ts";
import {
  checkinListLines,
  listCheckins,
  recordCheckin,
} from "../../core/checkin.ts";
import type { CheckinRecord } from "../../core/checkin.ts";
import { runAdoptionEvaluation } from "../../core/adoption.ts";
import { openRepo } from "../../core/repo.ts";
import {
  MAX_RULE_FILES as CORE_MAX_RULE_FILES,
  MAX_RULE_PATH as CORE_MAX_RULE_PATH,
  MAX_RULES_EVENTS as CORE_MAX_RULES_EVENTS,
  RULES_ALGORITHM as CORE_ALGORITHM,
  RULES_MANIFEST_SCHEMA as CORE_SCHEMA,
  captureRulesManifest,
  isRulePath as coreIsRulePath,
  parseRulesManifest,
} from "../../core/rules-manifest.ts";
import { MAX_CHECKIN_PROJECTS } from "../../core/checkin.ts";
import { MAX_RULES_OBSERVATIONS } from "./rules-manifest.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const FIXTURE = join(ROOT, "fixtures", "healthy-mini");
const NONCE = "0123456789abcdef0123456789abcdef";
const AREA = "/home/u/.wall-doctor/checkins";
const week = (n: number) =>
  new Date(Date.UTC(2026, 10, 2) + n * 7 * 86400000).toISOString();

/** Four real check-ins of a throwaway patient written and listed by core: CLAUDE.md added, then changed. */
function coreListing(): {
  lines: string[];
  rules: RulesObservation[];
  records: CheckinRecord[];
} {
  const base = realpathSync(
    mkdtempSync(join(tmpdir(), "wall-doctor-ui-rules-")),
  );
  try {
    const home = join(base, "wd");
    const target = join(base, "patient");
    mkdirSync(join(target, ".kiro", "steering"), { recursive: true });
    writeFileSync(join(target, ".kiro", "steering", "tech.md"), "# tech\n");
    const ev = runAdoptionEvaluation(FIXTURE);
    const records: CheckinRecord[] = [];
    for (let i = 0; i < 4; i++) {
      if (i === 1) writeFileSync(join(target, "CLAUDE.md"), "v1\n");
      if (i === 3) writeFileSync(join(target, "CLAUDE.md"), "v2\n");
      records.push(
        recordCheckin(target, {
          home,
          importsDir: join(home, "wall-doctor-imports"),
          now: () => new Date(week(i)),
          evaluate: () => ev,
        }).record,
      );
    }
    const l = listCheckins({ home });
    return {
      lines: checkinListLines(l, NONCE),
      rules: l.rules as RulesObservation[],
      records,
    };
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}
const CORE = coreListing();
const OBS = CORE.rules[0]!;

/** One listing part of OBS's project (part 1 of 2). */
const listLine = (o: object) =>
  `${CHECKIN_LIST_MARKER} ${JSON.stringify({
    schema: CHECKIN_LIST_SCHEMA,
    nonce: NONCE,
    listing: "0123456789abcdef",
    page: { index: 0, of: 1 },
    part: { index: 1, of: 2, project: OBS.projectKey },
    area: AREA,
    exists: true,
    entries: [],
    skipped: { invalid: 0, symlink: 0, oversized: 0 },
    omitted: 0,
    rules: [],
    experiments: [],
    probes: [],
    ...o,
  })}`;

// ------------------------------------------------------------- drift guard

test("rules: constants match core", () => {
  assert.equal(RULES_MANIFEST_SCHEMA, CORE_SCHEMA);
  assert.equal(RULES_ALGORITHM, CORE_ALGORITHM);
  assert.equal(MAX_RULE_FILES, CORE_MAX_RULE_FILES);
  assert.equal(MAX_RULE_PATH, CORE_MAX_RULE_PATH);
  assert.equal(MAX_RULES_EVENTS, CORE_MAX_RULES_EVENTS);
  assert.equal(MAX_RULES_OBSERVATIONS, MAX_CHECKIN_PROJECTS);
  assert.equal(RULES_STORE_KEY, "kiro-crew-aidlc-wall-doctor.rules.v1");
});

test("rules: the page's manifest validator agrees with core's on real and tampered manifests", () => {
  const real = captureRulesManifest(openRepo(FIXTURE));
  const e0 = real.files[0]!;
  const cases: unknown[] = [
    real,
    { ...real, files: [] },
    { ...real, files: [], complete: false, omitted: 3 },
    {
      ...real,
      files: [
        { path: "CLAUDE.md", origin: "CLAUDE.md", unreadable: "outside-root" },
      ],
    },
    { ...real, files: [{ ...e0, symlink: true }] },
    { ...real, extra: 1 },
    { ...real, schema: "wall-doctor/rules-manifest@2" },
    { ...real, complete: false },
    { ...real, files: [{ ...e0, content: "# leaked" }] },
    { ...real, files: [{ ...e0, symlink: false }] },
    { ...real, files: [{ ...e0, origin: "CLAUDE.md" }] },
    { ...real, files: [{ ...e0, path: `${e0.path}\u202e` }] },
    { ...real, files: [{ ...e0, path: `/${e0.path}` }] },
    { ...real, files: [...real.files].reverse() },
    { ...real, files: [e0, e0] },
    {
      ...real,
      files: [{ path: "CLAUDE.md", origin: "CLAUDE.md", unreadable: "nope" }],
    },
    null,
    "manifest",
  ];
  for (const c of cases)
    assert.equal(
      isRulesManifest(c),
      parseRulesManifest(c) !== null,
      JSON.stringify(c)?.slice(0, 160),
    );
  for (const p of [
    "CLAUDE.md",
    ".kiro/steering/a b.md",
    "",
    "/a",
    "a/../b",
    "a\u2067b",
    "a\u009fb",
    "x".repeat(MAX_RULE_PATH + 1),
  ])
    assert.equal(isRulePath(p), coreIsRulePath(p), JSON.stringify(p));
});

// ------------------------------------------------------------- the records

test("rules: a 5-key record and a 6-key record with a valid manifest are entries; the entry never carries the manifest", () => {
  const r = CORE.records[0]!;
  assert.ok(r.rules);
  const six = parseCheckinRecord(r);
  assert.ok(six);
  assert.equal("rules" in six, false);
  const { rules: _rules, ...five } = r;
  void _rules;
  assert.deepEqual(parseCheckinRecord(five), six);
  for (const bad of [
    { ...r, rules: { ...r.rules, extra: 1 } },
    { ...r, rules: null },
    { ...r, rules: [] },
    { ...five, notes: "x" },
    { ...r, notes: "x" },
  ])
    assert.equal(
      parseCheckinRecord(bad),
      null,
      JSON.stringify(Object.keys(bad)),
    );
});

// ------------------------------------------------------------- the listing

test("rules: core's listing line parses with its observation; entries carry no manifest", () => {
  assert.deepEqual(OBS.events, [
    { path: "CLAUDE.md", change: "added", seenAt: week(1) },
    { path: "CLAUDE.md", change: "changed", seenAt: week(3) },
  ]);
  assert.equal(OBS.observedSince, week(0));
  const list = checkinListFromRows(
    [{ index: 1, role: "tool", content: CORE.lines.join("\n"), meta: {} }],
    NONCE,
  ).list;
  assert.ok(list);
  assert.deepEqual(list.rules, CORE.rules);
  assert.equal(list.entries.length, 4);
  assert.equal(list.dropped, 0);
  assert.deepEqual(parseRulesObservation(OBS), OBS);
  for (const line of CORE.lines)
    assert.doesNotMatch(line, /sha256|[0-9a-f]{64}/);
});

test("rules: a listing part without rules is rejected (the listing always carries the array)", () => {
  assert.ok(parseCheckinListLine(listLine({}))?.ok);
  assert.equal(parseCheckinListLine(listLine({ rules: undefined })), null);
});

test("rules: the rules envelope is validated strictly; anything else rejects the line", () => {
  assert.ok(parseCheckinListLine(listLine({ rules: [OBS] }))?.ok);
  const ev = OBS.events[0]!;
  const many = Array.from({ length: MAX_RULES_EVENTS + 1 }, () => ev);
  for (const rules of [
    {},
    "x",
    [null],
    [OBS, OBS],
    [{ ...OBS, extra: 1 }],
    [{ ...OBS, manifest: { files: [] } }],
    [{ ...OBS, projectKey: "../x" }],
    [{ ...OBS, manifestSchema: "wall-doctor/rules-manifest@2" }],
    [{ ...OBS, observedSince: "2026-11-02" }],
    [{ ...OBS, lastAt: week(-1) }],
    [{ ...OBS, observations: 0 }],
    [{ ...OBS, ruleFiles: -1 }],
    [{ ...OBS, eventsOmitted: 1.5 }],
    [{ ...OBS, incomplete: "no" }],
    [{ ...OBS, definitionChangedAt: week(2) }],
    [{ ...OBS, definitionChangedAt: "soon", incomplete: true }],
    [{ ...OBS, events: many }],
    [{ ...OBS, events: [{ ...ev, change: "renamed" }] }],
    [{ ...OBS, events: [{ ...ev, sha256: "a".repeat(64) }] }],
    [{ ...OBS, events: [{ ...ev, path: "CLAUDE.md\u202e" }] }],
    [{ ...OBS, events: [{ ...ev, path: "src/x.ts" }] }],
    [{ ...OBS, events: [{ ...ev, seenAt: OBS.observedSince }] }],
    [{ ...OBS, events: [{ ...ev, seenAt: week(9) }] }],
    [{ ...OBS, events: [...OBS.events].reverse() }],
    // Another project's observation in this project's part.
    [{ ...OBS, projectKey: "other-89abcdef" }],
  ])
    assert.equal(
      parseCheckinListLine(listLine({ rules })),
      null,
      JSON.stringify(rules).slice(0, 160),
    );
  assert.equal(
    parseCheckinListLine(listLine({ exists: false, rules: [OBS] })),
    null,
  );
  assert.equal(
    parseRulesObservations([OBS, { ...OBS, projectKey: "b-1" }])?.length,
    2,
  );
});

// ------------------------------------------------------------------ cache

test("rules: the observation cache survives a reload, re-validates, and dropProject clears a project", () => {
  const m = new Map<string, string>();
  const s = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
  const other = { ...OBS, projectKey: "other-0000aaaa" };
  storageRulesStore(s).save([OBS, other]);
  assert.deepEqual(storageRulesStore(s).load(), [OBS, other]);
  assert.deepEqual(rulesOf(storageRulesStore(s).load(), OBS.projectKey), OBS);
  assert.equal(rulesOf([OBS], undefined), undefined);
  // dropProject is the same function the ledger uses.
  storageRulesStore(s).save(dropProject([OBS, other], OBS.projectKey));
  assert.deepEqual(storageRulesStore(s).load(), [other]);
  for (const bad of [
    "{nope",
    JSON.stringify({ v: 2, observations: [OBS] }),
    JSON.stringify({ v: 1, observations: [{ ...OBS, extra: 1 }] }),
  ]) {
    m.set(RULES_STORE_KEY, bad);
    assert.deepEqual(storageRulesStore(s).load(), []);
  }
  storageRulesStore(s).clear();
  assert.equal(m.has(RULES_STORE_KEY), false);
  const mem = memoryRulesStore();
  assert.deepEqual(mem.load(), []);
  mem.save([OBS]);
  assert.deepEqual(mem.load(), [OBS]);
  assert.deepEqual(storageRulesStore(null).load(), []);
});
