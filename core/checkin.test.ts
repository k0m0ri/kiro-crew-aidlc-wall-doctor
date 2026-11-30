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
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runAdoptionEvaluation } from "./adoption.ts";
import {
  CHECKIN_FILE,
  CHECKIN_LIST_FAILED_MARKER,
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
  withoutRules,
} from "./checkin.ts";
import type { CheckinRecord, RecordOptions } from "./checkin.ts";
import { listMain, recordMain } from "./checkin-cli.ts";
import { openRepo } from "./repo.ts";
import {
  MAX_RULE_FILES,
  RULES_MANIFEST_SCHEMA,
  captureRulesManifest,
} from "./rules-manifest.ts";
import type { RulesManifest } from "./rules-manifest.ts";
import { DIAGNOSIS_MARKER, main as treatMain } from "./treat-cli.ts";
import { CHECKINS_DIR_NAME } from "./wall-doctor-home.ts";
import { manualProjectKey } from "./watch.ts";
import { listingOf } from "./test-helpers.ts";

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
      "rules",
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
    // The rules manifest was captured on that same read-only run.
    const dir = join(s.inbox, manualProjectKey(realpathSync(FIXTURE)));
    const written = JSON.parse(
      readFileSync(join(dir, readdirSync(dir)[0]!), "utf8"),
    );
    assert.equal(written.rules.files.length, 3);
    assert.match(c.o.join("\n"), /rules manifest: 3 rule file\(s\) listed/);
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
    // The listing never forwards the manifests.
    assert.deepEqual(
      l.entries,
      [recs[3], recs[2]].map((r) => withoutRules(r!)),
    );
    assert.deepEqual(l.skipped, { invalid: 6, symlink: 2, oversized: 1 });
    assert.equal(l.omitted, 2);

    const c = io();
    assert.equal(listMain(["--nonce", NONCE], c.io, { home: s.home }), 0);
    const line = listingOf(c.o);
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
    const l = listingOf(c.o);
    assert.deepEqual(
      [l.exists, l.entries, l.area, l.nonce],
      [false, [], s.inbox, ""],
    );
    // An empty listing is still one line: part 0 with the inbox counts.
    assert.deepEqual(l.parts, [{ index: 0, of: 1, project: null }]);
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

// ------------------------------------------------------- rules manifest (#121)

const week = (n: number) =>
  new Date(Date.UTC(2026, 10, 2) + n * 7 * 86400000).toISOString();

/** A throwaway patient outside the fixture (the fixture is never modified). */
function patient(base: string, files: Record<string, string>): string {
  const dir = join(base, "patient");
  for (const [rel, content] of Object.entries(files)) {
    const p = join(dir, ...rel.split("/"));
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content);
  }
  return dir;
}

/** Write a record file by hand (old shapes, tampered shapes). */
function plant(inbox: string, r: object, generatedAt: string): void {
  const key = (r as { projectKey: string }).projectKey;
  mkdirSync(join(inbox, key), { recursive: true, mode: 0o700 });
  writeFileSync(
    join(inbox, key, checkinFileName(generatedAt)),
    JSON.stringify(r),
    { mode: 0o600 },
  );
}

test("record-checkin: the record carries healthy-mini's rules manifest, hashed over the raw bytes", () => {
  const s = setup();
  try {
    const { record, file } = recordCheckin(FIXTURE, {
      home: s.home,
      importsDir: s.importsDir,
      evaluate: fast,
      now: at(T0),
    });
    const m = record.rules!;
    assert.deepEqual(
      m.files.map((f) => f.path),
      [
        ".kiro/steering/product.md",
        ".kiro/steering/structure.md",
        ".kiro/steering/tech.md",
      ],
    );
    for (const f of m.files) {
      const raw = readFileSync(join(FIXTURE, f.path));
      assert.ok("sha256" in f);
      assert.equal(f.sha256, createHash("sha256").update(raw).digest("hex"));
      assert.equal(f.bytes, raw.length);
    }
    assert.deepEqual(m, captureRulesManifest(openRepo(FIXTURE)));
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")).rules, m);
    assert.deepEqual(parseCheckinRecord(record), record);
  } finally {
    s.cleanup();
  }
});

test("record-checkin: an empty rules set is recorded as files [] (a real baseline)", () => {
  const s = setup();
  try {
    const target = patient(s.base, { "README.md": "# p\n" });
    const { record } = recordCheckin(target, {
      home: s.home,
      importsDir: s.importsDir,
      evaluate: fast,
      now: at(T0),
    });
    assert.deepEqual(record.rules, {
      schema: RULES_MANIFEST_SCHEMA,
      algorithm: "sha256",
      complete: true,
      omitted: 0,
      files: [],
    });
  } finally {
    s.cleanup();
  }
});

test("record-checkin: a record over the cap with its manifest is written with a degraded manifest", () => {
  const s = setup();
  try {
    const long = "x".repeat(480);
    const files = Array.from({ length: MAX_RULE_FILES }, (_, i) => ({
      path: `.kiro/steering/${long}${String(i).padStart(4, "0")}.md`,
      origin: "steering" as const,
      bytes: 1,
      sha256: "a".repeat(64),
    }));
    const big: RulesManifest = {
      schema: RULES_MANIFEST_SCHEMA,
      algorithm: "sha256",
      complete: false,
      omitted: 7,
      files,
    };
    assert.ok(JSON.stringify(big).length > MAX_CHECKIN_BYTES);
    const opts = {
      home: s.home,
      importsDir: s.importsDir,
      evaluate: fast,
      captureRules: () => big,
    };
    const c = io(T0);
    assert.equal(recordMain([FIXTURE], c.io, opts), 0, c.e.join("\n"));
    assert.match(
      c.o.join("\n"),
      /rules manifest: 0 rule file\(s\) listed, 507 not listed \(incomplete\)/,
    );
    const l = listCheckins({ home: s.home });
    assert.equal(l.entries.length, 1, "the record is adoptable");
    const dir = join(s.inbox, l.entries[0]!.projectKey);
    const text = readFileSync(join(dir, readdirSync(dir)[0]!), "utf8");
    assert.ok(Buffer.byteLength(text) <= MAX_CHECKIN_BYTES);
    assert.deepEqual(JSON.parse(text).rules, {
      schema: RULES_MANIFEST_SCHEMA,
      algorithm: "sha256",
      complete: false,
      omitted: MAX_RULE_FILES + 7,
      files: [],
    });
    assert.equal(l.rules[0]!.incomplete, true);
    assert.equal(l.rules[0]!.ruleFiles, MAX_RULE_FILES + 7);
  } finally {
    s.cleanup();
  }
});

test("record-checkin: an io-error entry, or a capture that throws, still writes the record", () => {
  const s = setup();
  try {
    const target = patient(s.base, { "CLAUDE.md": "c", "AGENTS.md": "a" });
    const opts = { home: s.home, importsDir: s.importsDir, evaluate: fast };
    const a = recordCheckin(target, {
      ...opts,
      now: at(week(0)),
      captureRules: (t) => {
        const repo = openRepo(t);
        return captureRulesManifest({
          ...repo,
          digest: (rel) =>
            rel === "CLAUDE.md"
              ? { ok: false, reason: "io-error" }
              : repo.digest(rel),
        });
      },
    });
    assert.deepEqual(a.record.rules!.files[1], {
      path: "CLAUDE.md",
      origin: "CLAUDE.md",
      unreadable: "io-error",
    });
    assert.ok(statSync(a.file).isFile());
    // A capture that throws leaves the key out ("not recorded"), never files [].
    const c = io(week(1));
    assert.equal(
      recordMain([target], c.io, {
        ...opts,
        captureRules: () => {
          throw new Error("EIO");
        },
      }),
      0,
    );
    assert.match(c.o.join("\n"), /rules manifest: not recorded/);
    const l = listCheckins({ home: s.home });
    assert.equal(l.entries.length, 2);
    assert.equal(l.rules.length, 1);
    assert.equal(
      l.rules[0]!.observations,
      1,
      "the record without a manifest is not an observation",
    );
    assert.equal(l.rules[0]!.incomplete, true);
  } finally {
    s.cleanup();
  }
});

test(
  "record-checkin: a chmod 000 rule file is io-error and the record is written (real permissions)",
  { skip: process.getuid?.() === 0 ? "root can read a chmod 000 file" : false },
  () => {
    const s = setup();
    try {
      const target = patient(s.base, { "CLAUDE.md": "c" });
      chmodSync(join(target, "CLAUDE.md"), 0o000);
      try {
        const { record } = recordCheckin(target, {
          home: s.home,
          importsDir: s.importsDir,
          evaluate: fast,
          now: at(T0),
        });
        assert.deepEqual(record.rules!.files, [
          { path: "CLAUDE.md", origin: "CLAUDE.md", unreadable: "io-error" },
        ]);
      } finally {
        chmodSync(join(target, "CLAUDE.md"), 0o600);
      }
    } finally {
      s.cleanup();
    }
  },
);

test("list-checkins: 8 records list 5 entries without manifests, but the observation starts at the first record", () => {
  const s = setup();
  try {
    const target = patient(s.base, { "CLAUDE.md": "v1\n" });
    const opts = { home: s.home, importsDir: s.importsDir, evaluate: fast };
    for (let i = 0; i < 8; i++) {
      if (i === 2) writeFileSync(join(target, "AGENTS.md"), "@CLAUDE.md\n");
      if (i === 5) writeFileSync(join(target, "CLAUDE.md"), "v2\r\n");
      recordCheckin(target, { ...opts, now: at(week(i)) });
    }
    const l = listCheckins({ home: s.home });
    assert.equal(l.entries.length, 5);
    assert.equal(l.omitted, 3);
    for (const e of l.entries) assert.equal("rules" in e, false);
    assert.equal(l.rules.length, 1);
    assert.deepEqual(l.rules[0], {
      projectKey: l.entries[0]!.projectKey,
      manifestSchema: RULES_MANIFEST_SCHEMA,
      observedSince: week(0),
      lastAt: week(7),
      observations: 8,
      ruleFiles: 2,
      events: [
        { path: "AGENTS.md", change: "added", seenAt: week(2) },
        { path: "CLAUDE.md", change: "changed", seenAt: week(5) },
      ],
      eventsOmitted: 0,
      incomplete: false,
      definitionChangedAt: null,
    });
    // The listing line carries the observation, never a manifest or a hash.
    const c = io();
    assert.equal(listMain(["--nonce", NONCE], c.io, { home: s.home }), 0);
    const listed = listingOf(c.o);
    assert.deepEqual(listed.rules, l.rules);
    for (const line of listed.lines)
      assert.doesNotMatch(line, /sha256|[0-9a-f]{64}/);
    // A shorter history bound marks the observation incomplete.
    const short = listCheckins({ home: s.home, maxRulesHistory: 4 });
    assert.equal(short.rules[0]!.incomplete, true);
    assert.equal(short.rules[0]!.observedSince, week(4));
    assert.deepEqual(short.entries, l.entries);
  } finally {
    s.cleanup();
  }
});

test("list-checkins: old 5-key records validate and list exactly as before; the baseline is the first manifest-bearing record", () => {
  const s = setup();
  try {
    const opts = { home: s.home, importsDir: s.importsDir, evaluate: fast };
    const target = patient(s.base, { "CLAUDE.md": "c" });
    const a = recordCheckin(target, { ...opts, now: at(week(0)) }).record;
    const b = recordCheckin(target, { ...opts, now: at(week(1)) }).record;
    const dir = join(s.inbox, a.projectKey);
    // Rewrite both as pre-#121 records (no rules key).
    rmSync(dir, { recursive: true });
    plant(s.inbox, withoutRules(a), week(0));
    plant(s.inbox, withoutRules(b), week(1));
    const old = listCheckins({ home: s.home });
    assert.deepEqual(old.entries, [withoutRules(b), withoutRules(a)]);
    assert.deepEqual(old.skipped, { invalid: 0, symlink: 0, oversized: 0 });
    assert.deepEqual(old.rules, [], "absent manifest is not an empty manifest");
    assert.deepEqual(parseCheckinRecord(withoutRules(a)), withoutRules(a));
    // New records after the old ones: the baseline is the first new one.
    writeFileSync(join(target, "AGENTS.md"), "a");
    recordCheckin(target, { ...opts, now: at(week(2)) });
    recordCheckin(target, { ...opts, now: at(week(3)) });
    const mixed = listCheckins({ home: s.home });
    assert.equal(mixed.entries.length, 4);
    assert.equal(mixed.rules[0]!.observedSince, week(2));
    assert.equal(mixed.rules[0]!.observations, 2);
    assert.deepEqual(mixed.rules[0]!.events, []);
  } finally {
    s.cleanup();
  }
});

test("list-checkins: invalid 6-key records are skipped and never feed the observation", () => {
  const s = setup();
  try {
    const opts = { home: s.home, importsDir: s.importsDir, evaluate: fast };
    const target = patient(s.base, { "CLAUDE.md": "c" });
    const good = recordCheckin(target, { ...opts, now: at(week(0)) }).record;
    const m = good.rules!;
    const tampered: [object, string][] = [
      [{ ...good, rules: { ...m, extra: 1 } }, week(1)],
      [
        {
          ...good,
          rules: { ...m, files: [{ ...m.files[0], content: "# leaked" }] },
        },
        week(2),
      ],
      [
        { ...good, rules: { ...m, schema: "wall-doctor/rules-manifest@9" } },
        week(3),
      ],
      [{ ...withoutRules(good), notes: "x" }, week(4)],
      [{ ...good, rules: null }, week(5)],
    ];
    for (const [r, t] of tampered) {
      const withTime = {
        ...r,
        diagnosis: { ...good.diagnosis, generatedAt: t },
      };
      assert.equal(parseCheckinRecord(withTime), null);
      plant(s.inbox, withTime, t);
    }
    const l = listCheckins({ home: s.home });
    assert.deepEqual(l.entries, [withoutRules(good)]);
    assert.equal(l.skipped.invalid, tampered.length);
    assert.equal(l.rules[0]!.observations, 1);
    assert.equal(l.rules[0]!.lastAt, week(0));
  } finally {
    s.cleanup();
  }
});

test("list-checkins: the observation follows file-name order, never recordedAt", () => {
  const s = setup();
  try {
    const opts = { home: s.home, importsDir: s.importsDir, evaluate: fast };
    const target = patient(s.base, { "README.md": "# p\n" });
    const first = recordCheckin(target, { ...opts, now: at(week(0)) }).record;
    writeFileSync(join(target, "CLAUDE.md"), "c");
    const second = recordCheckin(target, { ...opts, now: at(week(1)) }).record;
    rmSync(join(s.inbox, first.projectKey), { recursive: true });
    // recordedAt reversed against the file names (a clock step on write).
    plant(s.inbox, { ...first, recordedAt: week(9) }, week(0));
    plant(s.inbox, { ...second, recordedAt: week(8) }, week(1));
    const l = listCheckins({ home: s.home });
    assert.deepEqual(l.rules[0]!.events, [
      { path: "CLAUDE.md", change: "added", seenAt: week(1) },
    ]);
  } finally {
    s.cleanup();
  }
});
