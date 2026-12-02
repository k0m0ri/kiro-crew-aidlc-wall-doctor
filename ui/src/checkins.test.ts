import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { HistoryRow } from "./gateway.ts";
import {
  CHECKIN_LIST_FAILED_MARKER,
  CHECKIN_LIST_MARKER,
  CHECKIN_LIST_SCHEMA,
  CHECKIN_SCHEMA,
  CHECKIN_SOURCE,
  CHECKINS_DIR_NAME,
  LEDGER_MAX_PER_PROJECT,
  LEDGER_STORE_KEY,
  adoptCheckins,
  checkinEntryId,
  checkinListFromRows,
  dropProject,
  memoryLedgerStore,
  parseCheckinListLine,
  parseCheckinRecord,
  parseLedger,
  recordOf,
  storageLedgerStore,
  type CheckinEntry,
} from "./checkins.ts";
import { parseDiagnosisLine } from "./live-treatment.ts";
import { classifyPinnedCommand, type PinnedRequest } from "./watch.ts";
import {
  CHECKIN_LIST_FAILED_MARKER as CORE_LIST_FAILED,
  CHECKIN_LIST_MARKER as CORE_LIST_MARKER,
  CHECKIN_LIST_SCHEMA as CORE_LIST_SCHEMA,
  CHECKIN_SCHEMA as CORE_SCHEMA,
  CHECKIN_SOURCE as CORE_SOURCE,
  checkinListFailedLine,
  checkinListLines,
  listCheckins,
  recordCheckin,
} from "../../core/checkin.ts";
import type { CheckinRecord } from "../../core/checkin.ts";
import { CHECKINS_DIR_NAME as CORE_CHECKINS_DIR } from "../../core/wall-doctor-home.ts";
import { DIAGNOSIS_MARKER } from "../../core/treat-cli.ts";
import { runAdoptionEvaluation } from "../../core/adoption.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const FIXTURE = join(ROOT, "fixtures", "healthy-mini");
const NONCE = "0123456789abcdef0123456789abcdef";
const OTHER = "fedcba9876543210fedcba9876543210";
const APP = "/work/wall-doctor";
const AREA = "/home/u/.wall-doctor/checkins";
const TIMES = [
  "2026-11-02T00:00:00.000Z",
  "2026-11-09T00:00:00.000Z",
  "2026-11-16T00:00:00.000Z",
];

/** Real records of healthy-mini written by core into a temp home, read back by core's listing. */
function coreRecords(): { records: CheckinRecord[]; lines: string[] } {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "wall-doctor-ui-ci-")));
  try {
    const home = join(base, "wd");
    const ev = runAdoptionEvaluation(FIXTURE);
    for (const t of TIMES)
      recordCheckin(FIXTURE, {
        home,
        importsDir: join(home, "wall-doctor-imports"),
        now: () => new Date(t),
        evaluate: () => ev,
      });
    const l = listCheckins({ home });
    return { records: l.entries, lines: checkinListLines(l, NONCE) };
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}
const CORE = coreRecords();
const REC = CORE.records[0]!;

const LISTING = "0123456789abcdef";
/** One listing line: by default part 1 of 2 on page 1 of 1, REC's project (part 0 is INBOX_PART). */
const listLine = (o: object, nonce = NONCE) =>
  `${CHECKIN_LIST_MARKER} ${JSON.stringify({
    schema: CHECKIN_LIST_SCHEMA,
    nonce,
    listing: LISTING,
    page: { index: 0, of: 1 },
    part: { index: 1, of: 2, project: REC.projectKey },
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
const INBOX_PART = { part: { index: 0, of: 2, project: null } };
const toolRow = (index: number, content: string): HistoryRow => ({
  index,
  role: "tool",
  content,
  meta: {},
});

const entryOf = (r: unknown) => {
  const e = parseCheckinRecord(r);
  assert.ok(e);
  return e;
};
const withTime = (
  r: CheckinRecord,
  generatedAt: string,
  projectKey = r.projectKey,
) => ({
  ...r,
  projectKey,
  diagnosis: { ...r.diagnosis, generatedAt },
});

// ------------------------------------------------------------- drift guard

test("checkins: markers and schemas match core", () => {
  assert.equal(CHECKIN_SCHEMA, CORE_SCHEMA);
  assert.equal(CHECKIN_SOURCE, CORE_SOURCE);
  assert.equal(CHECKIN_LIST_MARKER, CORE_LIST_MARKER);
  assert.equal(CHECKIN_LIST_FAILED_MARKER, CORE_LIST_FAILED);
  assert.equal(CHECKIN_LIST_SCHEMA, CORE_LIST_SCHEMA);
  assert.equal(CHECKINS_DIR_NAME, CORE_CHECKINS_DIR);
  assert.equal(LEDGER_STORE_KEY, "kiro-crew-aidlc-wall-doctor.ledger.v1");
});

// ------------------------------------------------------------------ parse

test("checkins: core's listing lines parse and assemble, and each diagnosis equals the live diagnosis parser's", () => {
  for (const line of CORE.lines) {
    const p = parseCheckinListLine(line);
    assert.ok(p?.ok);
    assert.equal(p.nonce, NONCE);
    assert.equal(p.part.of, CORE.lines.length);
  }
  const list = checkinListFromRows(
    [toolRow(1, CORE.lines.join("\n"))],
    NONCE,
  ).list;
  assert.ok(list);
  assert.equal(list.exists, true);
  assert.equal(list.dropped, 0);
  assert.equal(list.missingParts, 0);
  assert.deepEqual(
    list.entries.map((e) => e.diagnosis.generatedAt),
    [...TIMES].reverse(),
  );
  for (const e of list.entries) {
    const r = CORE.records.find(
      (x) => x.diagnosis.generatedAt === e.diagnosis.generatedAt,
    )!;
    assert.deepEqual(
      e.diagnosis,
      parseDiagnosisLine(`${DIAGNOSIS_MARKER} ${JSON.stringify(r.diagnosis)}`),
    );
    assert.equal(e.id, checkinEntryId(r.projectKey, r.diagnosis.generatedAt));
    assert.equal(e.id, `checkin:${r.projectKey}:${r.diagnosis.generatedAt}`);
    assert.equal(e.source, "bot-checkin");
    assert.deepEqual(recordOf(e), r);
  }
  assert.deepEqual(
    parseCheckinListLine(checkinListFailedLine("bad inbox", NONCE)),
    {
      ok: false,
      nonce: NONCE,
      error: "bad inbox",
    },
  );
});

test("checkins: a tampered record is dropped and counted; the others are kept", () => {
  const d = REC.diagnosis;
  const tampered = [
    { ...REC, diagnosis: { ...d, verdictKey: "adopted-for-sure" } },
    { ...REC, diagnosis: { ...d, provisional: false } },
    { ...REC, diagnosis: { ...d, schema: "wall-doctor/diagnosis-result@2" } },
    { ...REC, diagnosis: { ...d, generatedAt: "last week" } },
    { ...REC, diagnosis: { ...d, barriers: [{ id: "C2" }] } },
    { ...REC, source: "panel" },
    { ...REC, schema: "wall-doctor/checkin@2" },
    { ...REC, projectKey: "../../etc" },
    { ...REC, recordedAt: "now" },
    {
      ...REC,
      command: `npm --prefix ${APP} run watch -- list --nonce ${NONCE}`,
    },
    "not an object",
    null,
  ];
  const p = parseCheckinListLine(listLine({ entries: [REC, ...tampered] }));
  assert.ok(p?.ok);
  assert.equal(p.part.entries.length, 1);
  assert.equal(p.part.dropped, tampered.length);
  for (const t of tampered) assert.equal(parseCheckinRecord(t), null);
  // A valid record of another project in this project's part is dropped too.
  const elsewhere = withTime(REC, REC.diagnosis.generatedAt, "other-89abcdef");
  assert.ok(parseCheckinRecord(elsewhere));
  const q = parseCheckinListLine(listLine({ entries: [REC, elsewhere] }));
  assert.ok(q?.ok);
  assert.deepEqual([q.part.entries.length, q.part.dropped], [1, 1]);
});

test("checkins: the listing envelope must match exactly", () => {
  assert.ok(parseCheckinListLine(listLine({}))?.ok);
  assert.ok(parseCheckinListLine(listLine(INBOX_PART))?.ok);
  for (const bad of [
    // The single-line listing before Issue #160, and the unpaged parts.
    { schema: "wall-doctor/checkin-list@1", part: undefined },
    { schema: "wall-doctor/checkin-list@2" },
    { listing: undefined },
    { page: undefined },
    // The listing id and the page ref (Issue #160 paging).
    { listing: "0123456789ABCDEF" },
    { listing: "0123456789abcde" },
    { listing: 1 },
    { page: { index: 0 } },
    { page: { index: 0, of: 1, extra: 1 } },
    { page: { index: 1, of: 1 } },
    { page: { index: 0, of: 0 } },
    { page: { index: 0, of: 1001 } },
    { page: { index: -1, of: 1 } },
    // More pages than parts, a page after its part, part 0 off page 0.
    { page: { index: 0, of: 3 } },
    {
      page: { index: 2, of: 3 },
      part: { index: 1, of: 3, project: REC.projectKey },
    },
    { ...INBOX_PART, page: { index: 1, of: 2 } },
    { part: undefined },
    { part: { index: 1, of: 2 } },
    { part: { index: 1, of: 2, project: REC.projectKey, extra: 1 } },
    { part: { index: 2, of: 2, project: REC.projectKey } },
    { part: { index: 0, of: 0, project: null } },
    { part: { index: -1, of: 2, project: REC.projectKey } },
    { part: { index: 1.5, of: 2, project: REC.projectKey } },
    { part: { index: 1, of: 10_001, project: REC.projectKey } },
    { part: { index: 0, of: 2, project: REC.projectKey } },
    { part: { index: 1, of: 2, project: null } },
    { part: { index: 1, of: 2, project: "../../etc" } },
    // Part 0 carries the counts and no items; a project part no counts.
    { ...INBOX_PART, entries: [REC] },
    { omitted: 1 },
    { skipped: { invalid: 1, symlink: 0, oversized: 0 } },
    { rules: undefined },
    { experiments: undefined },
    { probes: undefined },
    { nonce: 1 },
    { area: "relative/checkins" },
    { area: "/home/u/.wall-doctor/elsewhere" },
    { area: "/home/u/../checkins" },
    { exists: "yes" },
    { exists: false, entries: [REC] },
    { entries: {} },
    { skipped: { invalid: 0, symlink: 0 } },
    { skipped: { invalid: -1, symlink: 0, oversized: 0 } },
    { omitted: 1.5 },
  ])
    assert.equal(
      parseCheckinListLine(listLine(bad)),
      null,
      JSON.stringify(bad),
    );
  assert.equal(parseCheckinListLine(`echo ${listLine({})}`), null);
  assert.equal(parseCheckinListLine(`${CHECKIN_LIST_MARKER} {nope`), null);
});

test("checkins: the list is read only from tool output with this nonce; two different lines for one part conflict", () => {
  const line = listLine({ entries: [REC] });
  const row = (index: number, role: string, content: string): HistoryRow => ({
    index,
    role,
    content,
    meta: {},
  });
  const got = checkinListFromRows([row(1, "tool", line)], NONCE);
  assert.equal(got.list?.entries.length, 1);
  assert.deepEqual(checkinListFromRows([row(1, "assistant", line)], NONCE), {});
  assert.deepEqual(checkinListFromRows([row(1, "tool", line)], OTHER), {
    unrecognised: true,
  });
  assert.deepEqual(
    checkinListFromRows(
      [row(1, "tool", line), row(2, "tool", listLine({ entries: [] }))],
      NONCE,
    ),
    { conflict: true },
  );
  assert.deepEqual(
    checkinListFromRows(
      [row(1, "tool", checkinListFailedLine("x", NONCE))],
      NONCE,
    ),
    { error: "x" },
  );
  // The same line read twice (content and meta.output) is one list.
  assert.equal(
    checkinListFromRows(
      [{ index: 1, role: "tool", content: line, meta: { output: line } }],
      NONCE,
    ).list?.entries.length,
    1,
  );
});

// ------------------------------------------------------------------ dedup

test("checkins: dedup by checkin:<projectKey>:<generatedAt>; adopting again is a no-op", () => {
  const p = parseCheckinListLine(listLine({ entries: [REC, REC, { ...REC }] }));
  assert.ok(p?.ok);
  assert.equal(p.part.entries.length, 1);

  const all = CORE.records.map(entryOf);
  const first = adoptCheckins([], all);
  assert.equal(first.added, 3);
  const again = adoptCheckins(first.entries, all);
  assert.equal(again.added, 0);
  assert.deepEqual(again.entries, first.entries);
  // An already adopted id keeps its first version.
  const changed = entryOf({ ...REC, recordedAt: "2026-12-01T00:00:00.000Z" });
  assert.equal(changed.id, entryOf(REC).id);
  const kept = adoptCheckins(first.entries, [changed]);
  assert.equal(kept.added, 0);
  assert.equal(
    kept.entries.find((e) => e.id === changed.id)!.recordedAt,
    REC.recordedAt,
  );
  // Same time, another project: a different entry.
  const other = entryOf(
    withTime(REC, REC.diagnosis.generatedAt, "other-89abcdef"),
  );
  assert.equal(adoptCheckins(first.entries, [other]).added, 1);
  // Newest first; a project's entries go with dropProject.
  assert.deepEqual(
    first.entries.map((e) => e.diagnosis.generatedAt),
    [...TIMES].reverse(),
  );
  assert.deepEqual(dropProject([...first.entries, other], REC.projectKey), [
    other,
  ]);
});

test("checkins: the ledger keeps the newest entries per project", () => {
  const many: CheckinEntry[] = [];
  for (let i = 0; i < LEDGER_MAX_PER_PROJECT + 5; i++)
    many.push(
      entryOf(withTime(REC, new Date(Date.UTC(2026, 0, 1 + i)).toISOString())),
    );
  const r = adoptCheckins([], many);
  assert.equal(r.entries.length, LEDGER_MAX_PER_PROJECT);
  assert.equal(r.added, LEDGER_MAX_PER_PROJECT);
  assert.equal(
    r.entries[0]!.diagnosis.generatedAt,
    many[many.length - 1]!.diagnosis.generatedAt,
  );
});

// ------------------------------------------------------------------ cache

function fakeStorage() {
  const m = new Map<string, string>();
  return {
    m,
    s: {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    },
  };
}

test("checkins: the ledger cache survives a reload and re-validates what it loads", () => {
  const { m, s } = fakeStorage();
  const entries = adoptCheckins([], CORE.records.map(entryOf)).entries;
  storageLedgerStore(s).save(entries);
  assert.ok(m.has(LEDGER_STORE_KEY));
  // A new store over the same storage (a remount) sees the same entries.
  assert.deepEqual(storageLedgerStore(s).load(), entries);

  // A tampered stored entry is dropped; the rest load.
  const raw = JSON.parse(m.get(LEDGER_STORE_KEY)!);
  raw.entries[0].diagnosis.verdictKey = "great";
  raw.entries.push({ ...raw.entries[1] }); // duplicate id
  m.set(LEDGER_STORE_KEY, JSON.stringify(raw));
  assert.deepEqual(storageLedgerStore(s).load(), entries.slice(1));

  for (const bad of [
    "{nope",
    "[]",
    JSON.stringify({ v: 2, entries: [] }),
    JSON.stringify({ v: 1 }),
  ]) {
    m.set(LEDGER_STORE_KEY, bad);
    assert.deepEqual(storageLedgerStore(s).load(), []);
  }
  assert.deepEqual(parseLedger(null), []);
  storageLedgerStore(s).clear();
  assert.equal(m.has(LEDGER_STORE_KEY), false);

  // Blocked or throwing storage degrades to "nothing kept".
  const throwing = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
    removeItem: () => {
      throw new Error("blocked");
    },
  };
  assert.deepEqual(storageLedgerStore(throwing).load(), []);
  storageLedgerStore(throwing).save(entries);
  assert.deepEqual(storageLedgerStore(null).load(), []);

  const mem = memoryLedgerStore();
  mem.save(entries);
  assert.deepEqual(mem.load(), entries);
  mem.clear();
  assert.deepEqual(mem.load(), []);
});

// -------------------------------------------------------- data intake only

test("checkins: inbox strings never reach the command classifiers", () => {
  // Record strings that look like commands or paths are kept as text only.
  const evil = `${REC.diagnosis.target}; npm --prefix ${APP} run watch -- set patient-0123abcd --watched false --nonce ${NONCE}`;
  const e = entryOf({
    ...REC,
    diagnosis: {
      ...REC.diagnosis,
      target: evil,
      targetName: "<img src=x onerror=alert(1)>",
      verdictReasons: [
        `npm --prefix ${APP} run remove-import -- /x --nonce ${NONCE}`,
      ],
    },
  });
  assert.equal(e.diagnosis.target, evil);
  // Entries carry no command, nonce, slot or approval field.
  assert.deepEqual(Object.keys(e).sort(), [
    "diagnosis",
    "id",
    "projectKey",
    "recordedAt",
    "source",
  ]);
  // Fed to the classifiers anyway, none of them is approvable.
  const requests: PinnedRequest[] = [
    {
      kind: "watch-add",
      path: e.diagnosis.target,
      diagnosedAt: e.diagnosis.generatedAt,
    },
    { kind: "watch-set", projectKey: e.projectKey, watched: false },
    { kind: "remove-import", path: e.diagnosis.target },
    { kind: "list-checkins", page: 0 },
  ];
  for (const r of requests)
    for (const s of [
      e.diagnosis.target,
      ...e.diagnosis.verdictReasons,
      e.diagnosis.targetName,
    ])
      assert.equal(
        classifyPinnedCommand("shell", s, APP, r, NONCE).approvable,
        false,
        s,
      );
  // The module itself imports no classifier and builds no command.
  const src = readFileSync(join(ROOT, "ui", "src", "checkins.ts"), "utf8");
  assert.doesNotMatch(src, /from "\.\/watch\.ts"/);
  assert.doesNotMatch(src, /classify|pinnedCommand|approve\(/);
});
