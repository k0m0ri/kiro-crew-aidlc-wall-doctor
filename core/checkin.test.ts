import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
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
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runAdoptionEvaluation } from "./adoption.ts";
import {
  CHECKIN_FILE,
  CHECKIN_LIST_FAILED_MARKER,
  CHECKIN_LIST_MARKER,
  CHECKIN_LIST_SCHEMA,
  CHECKIN_SCHEMA,
  CHECKIN_SOURCE,
  MAX_CHECKIN_BYTES,
  checkinFileName,
  listCheckins,
  parseCheckinRecord,
  recordCheckin,
  removeCheckins,
  validateDiagnosis,
} from "./checkin.ts";
import type { CheckinRecord, RecordOptions } from "./checkin.ts";
import { listMain, recordMain } from "./checkin-cli.ts";
import { openRepo } from "./repo.ts";
import { DIAGNOSIS_MARKER, main as treatMain } from "./treat-cli.ts";
import { CHECKINS_DIR_NAME } from "./wall-doctor-home.ts";
import { manualProjectKey } from "./watch.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = join(ROOT, "fixtures", "healthy-mini");
const NONCE = "0123456789abcdef0123456789abcdef";
const T0 = "2026-11-23T00:00:05.123Z";

function hashDir(dir: string): string {
  const h = createHash("sha256");
  for (const f of openRepo(dir).walk("")) {
    h.update(f);
    h.update(readFileSync(join(dir, f)));
  }
  return h.digest("hex");
}

function setup() {
  const base = realpathSync(
    mkdtempSync(join(tmpdir(), "wall-doctor-checkin-")),
  );
  const home = join(base, "wd");
  return {
    base,
    home,
    importsDir: join(home, "wall-doctor-imports"),
    inbox: join(home, CHECKINS_DIR_NAME),
    cleanup: () => rmSync(base, { recursive: true, force: true }),
  };
}

function io(now?: string) {
  const o: string[] = [];
  const e: string[] = [];
  return {
    o,
    e,
    io: {
      out: (s: string) => o.push(s),
      err: (s: string) => e.push(s),
      ...(now ? { now: () => new Date(now) } : {}),
    },
  };
}

const lineOf = (lines: string[], marker: string) => {
  const all = lines
    .join("\n")
    .split("\n")
    .filter((l) => l.startsWith(`${marker} `));
  assert.equal(all.length, 1, lines.join("\n"));
  return JSON.parse(all[0]!.slice(marker.length + 1));
};

// The real evaluation of the fixture, computed once and reused where only the
// inbox handling is under test.
let cached: ReturnType<typeof runAdoptionEvaluation> | undefined;
const fast: RecordOptions["evaluate"] = (t, now) =>
  (cached ??= runAdoptionEvaluation(t, now));

const at = (iso: string) => () => new Date(iso);

// --------------------------------------------------------------- record

test("record-checkin: the record carries exactly the treat dry run's WALL_DOCTOR_DIAGNOSIS JSON for healthy-mini", () => {
  const s = setup();
  try {
    const t = io(T0);
    assert.equal(
      treatMain([FIXTURE, "--copy-to", join(s.base, "copy")], t.io),
      0,
      t.e.join("\n"),
    );
    const live = lineOf(t.o, DIAGNOSIS_MARKER);

    const { record, file } = recordCheckin(FIXTURE, {
      home: s.home,
      importsDir: s.importsDir,
      now: at(T0),
    });
    assert.deepEqual(record.diagnosis, live);
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), record);
    assert.deepEqual(Object.keys(record), [
      "schema",
      "source",
      "projectKey",
      "recordedAt",
      "diagnosis",
    ]);
    assert.equal(record.schema, CHECKIN_SCHEMA);
    assert.equal(record.source, CHECKIN_SOURCE);
    assert.equal(record.projectKey, manualProjectKey(realpathSync(FIXTURE)));
    assert.equal(record.recordedAt, T0);
    assert.equal(
      file,
      join(s.inbox, record.projectKey, "20261123T000005Z.json"),
    );
    assert.equal(statSync(file).mode & 0o777, 0o600);
    for (const d of [s.home, s.inbox, dirname(file)])
      assert.equal(statSync(d).mode & 0o777, 0o700, d);
    assert.deepEqual(parseCheckinRecord(record), record);
  } finally {
    s.cleanup();
  }
});

test("record-checkin: the target is left unmodified", () => {
  const s = setup();
  try {
    const before = hashDir(FIXTURE);
    const c = io(T0);
    assert.equal(
      recordMain([FIXTURE], c.io, { home: s.home, importsDir: s.importsDir }),
      0,
      c.e.join("\n"),
    );
    assert.equal(hashDir(FIXTURE), before);
    assert.match(c.o.join("\n"), /check-in recorded: healthy-mini/);
    assert.match(c.o.join("\n"), /nothing in it was changed/);
  } finally {
    s.cleanup();
  }
});

test("record-checkin: a record is written on every run; a repeated timestamp is refused, never overwritten", () => {
  const s = setup();
  try {
    const opts = { home: s.home, importsDir: s.importsDir, evaluate: fast };
    const a = recordCheckin(FIXTURE, { ...opts, now: at(T0) });
    const content = readFileSync(a.file, "utf8");
    // Same second, different milliseconds: same file name, so it is refused.
    assert.throws(
      () =>
        recordCheckin(FIXTURE, {
          ...opts,
          now: at("2026-11-23T00:00:05.999Z"),
        }),
      /already exists; nothing was overwritten/,
    );
    assert.equal(readFileSync(a.file, "utf8"), content);
    // A later run with nothing changed still writes its own record.
    const b = recordCheckin(FIXTURE, {
      ...opts,
      now: at("2026-11-30T00:00:00.000Z"),
    });
    assert.notEqual(a.file, b.file);
    assert.deepEqual(readdirSync(dirname(a.file)).sort(), [
      "20261123T000005Z.json",
      "20261130T000000Z.json",
    ]);
    const c = io("2026-11-30T00:00:00.000Z");
    assert.equal(recordMain([FIXTURE], c.io, opts), 1);
    assert.match(c.e.join("\n"), /already exists/);
  } finally {
    s.cleanup();
  }
});

test("record-checkin: refuses a missing target, an inbox inside the target and a planted symlink", () => {
  const s = setup();
  try {
    const opts = { home: s.home, importsDir: s.importsDir, evaluate: fast };
    for (const argv of [[], ["a", "b"], ["--nonce"]]) {
      const c = io();
      assert.equal(recordMain(argv, c.io, opts), 2);
    }
    const c = io();
    assert.equal(recordMain([join(s.base, "missing")], c.io, opts), 2);
    // An inbox inside the target would write into it.
    const target = join(s.base, "patient");
    mkdirSync(target);
    writeFileSync(join(target, "README.md"), "# p\n");
    const inside = io();
    assert.equal(
      recordMain([target], inside.io, { ...opts, home: join(target, "wd") }),
      2,
    );
    assert.match(inside.e.join("\n"), /must be outside the target/);
    assert.deepEqual(readdirSync(target), ["README.md"]);
    // A symlink in place of the project directory is never followed.
    const key = manualProjectKey(realpathSync(FIXTURE));
    mkdirSync(s.inbox, { recursive: true, mode: 0o700 });
    const elsewhere = join(s.base, "elsewhere");
    mkdirSync(elsewhere, { mode: 0o700 });
    symlinkSync(elsewhere, join(s.inbox, key));
    assert.throws(
      () => recordCheckin(FIXTURE, { ...opts, now: at(T0) }),
      /symlink/,
    );
    assert.deepEqual(readdirSync(elsewhere), []);
  } finally {
    s.cleanup();
  }
});

test("record-checkin: a record over MAX_CHECKIN_BYTES fails loudly and writes nothing", () => {
  const s = setup();
  try {
    const ev = runAdoptionEvaluation(FIXTURE);
    const huge: RecordOptions["evaluate"] = () => ({
      ...ev,
      adoption: {
        ...ev.adoption,
        verdict: {
          ...ev.adoption.verdict,
          reasons: ["x".repeat(MAX_CHECKIN_BYTES)],
        },
      },
    });
    const opts = { home: s.home, importsDir: s.importsDir, evaluate: huge };
    assert.throws(
      () => recordCheckin(FIXTURE, { ...opts, now: at(T0) }),
      new RegExp(
        `is \\d+ bytes, over the ${MAX_CHECKIN_BYTES}-byte cap the listing accepts; nothing was written`,
      ),
    );
    const c = io(T0);
    assert.equal(recordMain([FIXTURE], c.io, opts), 1);
    assert.equal(c.o.length, 0);
    assert.equal(c.e.length, 1);
    assert.equal(c.e[0]!.split("\n").length, 1);
    assert.match(c.e[0]!, /^error: .* \d+ bytes, over the \d+-byte cap/);
    // Nothing was created: no home, no inbox, no record.
    assert.throws(() => statSync(s.home));
    // A normal-sized record is still written.
    const ok: RecordOptions["evaluate"] = () => ev;
    assert.ok(recordCheckin(FIXTURE, { ...opts, evaluate: ok, now: at(T0) }));
  } finally {
    s.cleanup();
  }
});

// ----------------------------------------------------------------- list

test("list-checkins: strict validation skips and counts invalid, symlinked and oversized files and caps per project", () => {
  const s = setup();
  try {
    const opts = { home: s.home, importsDir: s.importsDir, evaluate: fast };
    const times = [
      "2026-11-02T00:00:00.000Z",
      "2026-11-09T00:00:00.000Z",
      "2026-11-16T00:00:00.000Z",
      "2026-11-23T00:00:00.000Z",
    ];
    const recs = times.map(
      (t) => recordCheckin(FIXTURE, { ...opts, now: at(t) }).record,
    );
    const key = recs[0]!.projectKey;
    const dir = join(s.inbox, key);

    // Newer files that must all be skipped (they sort first).
    const tampered = {
      ...recs[3],
      diagnosis: { ...recs[3]!.diagnosis, verdictKey: "great" },
    };
    writeFileSync(join(dir, "20261201T000000Z.json"), JSON.stringify(tampered));
    const wrongKey = { ...recs[3], projectKey: "other-0123abcd" };
    writeFileSync(join(dir, "20261202T000000Z.json"), JSON.stringify(wrongKey));
    // Valid record, but its file name does not match its generatedAt.
    writeFileSync(join(dir, "20261203T000000Z.json"), JSON.stringify(recs[3]));
    writeFileSync(join(dir, "20261204T000000Z.json"), "{not json");
    writeFileSync(join(dir, "notes.txt"), "hello");
    const outside = join(s.base, "outside.json");
    writeFileSync(outside, JSON.stringify(recs[3]));
    symlinkSync(outside, join(dir, "20261205T000000Z.json"));
    writeFileSync(
      join(dir, "20261206T000000Z.json"),
      " ".repeat(MAX_CHECKIN_BYTES + 1),
    );
    // A symlinked project directory and a stray file in the inbox.
    const otherDir = join(s.base, "other");
    mkdirSync(otherDir, { mode: 0o700 });
    symlinkSync(otherDir, join(s.inbox, "linked-0123abcd"));
    writeFileSync(join(s.inbox, "stray.json"), "{}");

    const l = listCheckins({ home: s.home, maxPerProject: 2 });
    assert.equal(l.exists, true);
    assert.equal(l.area, s.inbox);
    assert.deepEqual(
      l.entries.map((e) => e.diagnosis.generatedAt),
      [times[3], times[2]],
    );
    assert.deepEqual(l.entries, [recs[3], recs[2]]);
    assert.deepEqual(l.skipped, { invalid: 6, symlink: 2, oversized: 1 });
    assert.equal(l.omitted, 2);

    const c = io();
    assert.equal(listMain(["--nonce", NONCE], c.io, { home: s.home }), 0);
    const line = lineOf(c.o, CHECKIN_LIST_MARKER);
    assert.equal(line.schema, CHECKIN_LIST_SCHEMA);
    assert.equal(line.nonce, NONCE);
    assert.equal(line.entries.length, 4);
    for (const e of line.entries as CheckinRecord[])
      assert.match(checkinFileName(e.diagnosis.generatedAt), CHECKIN_FILE);
  } finally {
    s.cleanup();
  }
});

test("list-checkins: a missing inbox is reported, never created; an unsafe inbox fails closed", () => {
  const s = setup();
  try {
    const c = io();
    assert.equal(listMain([], c.io, { home: s.home }), 0);
    const l = lineOf(c.o, CHECKIN_LIST_MARKER);
    assert.deepEqual(
      [l.exists, l.entries, l.area, l.nonce],
      [false, [], s.inbox, ""],
    );
    assert.throws(() => statSync(s.home));

    mkdirSync(s.home, { mode: 0o700 });
    const elsewhere = join(s.base, "elsewhere");
    mkdirSync(elsewhere, { mode: 0o700 });
    symlinkSync(elsewhere, s.inbox);
    const f = io();
    assert.equal(listMain(["--nonce", NONCE], f.io, { home: s.home }), 1);
    const failed = lineOf(f.o, CHECKIN_LIST_FAILED_MARKER);
    assert.equal(failed.nonce, NONCE);
    assert.match(failed.error, /symlink/);

    for (const argv of [["--nonce"], ["--nonce", "XYZ"], ["extra"]]) {
      const u = io();
      assert.equal(listMain(argv, u.io, { home: s.home }), 2);
      assert.equal(u.o.length, 0);
    }
  } finally {
    s.cleanup();
  }
});

test("check-in records: the validators accept only the exact schemas", () => {
  const s = setup();
  try {
    const { record } = recordCheckin(FIXTURE, {
      home: s.home,
      importsDir: s.importsDir,
      evaluate: fast,
      now: at(T0),
    });
    const d = record.diagnosis;
    assert.deepEqual(validateDiagnosis(d), d);
    for (const bad of [
      { ...d, schema: "wall-doctor/diagnosis-result@2" },
      { ...d, provisional: false },
      { ...d, evaluation: "measured" },
      { ...d, verdictKey: "great" },
      { ...d, counts: { ...d.counts, total: -1 } },
      { ...d, generatedAt: "2026-11-23" },
      { ...d, barriers: [{ key: "k", id: "C2", title: 1 }] },
      { ...d, unconfirmedTarget: [{ message: "m" }] },
    ])
      assert.equal(validateDiagnosis(bad), null);
    // Unknown diagnosis keys are dropped, not carried.
    assert.deepEqual(validateDiagnosis({ ...d, injected: "x" }), d);
    for (const bad of [
      { ...record, schema: "wall-doctor/checkin@2" },
      { ...record, source: "panel" },
      { ...record, projectKey: "../x" },
      { ...record, recordedAt: "now" },
      { ...record, extra: 1 },
      { ...record, diagnosis: { ...d, verdictKey: "great" } },
    ])
      assert.equal(parseCheckinRecord(bad), null);
  } finally {
    s.cleanup();
  }
});

test("removeCheckins: removes one project's records, never follows a symlink and never creates the inbox", () => {
  const s = setup();
  try {
    assert.equal(removeCheckins("patient-0123abcd", { home: s.home }), 0);
    assert.throws(() => statSync(s.home));
    const opts = { home: s.home, importsDir: s.importsDir, evaluate: fast };
    const a = recordCheckin(FIXTURE, { ...opts, now: at(T0) });
    recordCheckin(FIXTURE, { ...opts, now: at("2026-11-30T00:00:00.000Z") });
    assert.equal(removeCheckins(a.record.projectKey, { home: s.home }), 2);
    assert.deepEqual(readdirSync(s.inbox), []);
    const elsewhere = join(s.base, "elsewhere");
    mkdirSync(elsewhere);
    writeFileSync(join(elsewhere, "keep.json"), "{}");
    symlinkSync(elsewhere, join(s.inbox, "linked-0123abcd"));
    assert.equal(removeCheckins("linked-0123abcd", { home: s.home }), 0);
    assert.deepEqual(readdirSync(elsewhere), ["keep.json"]);
    assert.deepEqual(readdirSync(s.inbox), []);
    assert.throws(() => removeCheckins("../x", { home: s.home }));
  } finally {
    s.cleanup();
  }
});
