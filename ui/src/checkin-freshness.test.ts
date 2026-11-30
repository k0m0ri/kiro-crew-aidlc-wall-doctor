import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CHECKIN_GRACE_DAYS,
  DAY_MS,
  RUN_NOW_GUIDANCE,
  ageDays,
  checkinFreshness,
  freshnessText,
} from "./checkin-freshness.ts";
import {
  adoptCheckins,
  checkinListFromRows,
  parseCheckinRecord,
  type CheckinEntry,
} from "./checkins.ts";
import {
  checkinListLines,
  listCheckins,
  recordCheckin,
} from "../../core/checkin.ts";
import type { CheckinRecord } from "../../core/checkin.ts";
import { runAdoptionEvaluation } from "../../core/adoption.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const FIXTURE = join(ROOT, "fixtures", "healthy-mini");
const NONCE = "0123456789abcdef0123456789abcdef";
const T0 = "2026-11-02T09:00:00.000Z";
const at = (days: number, extraMs = 0) =>
  new Date(Date.parse(T0) + days * DAY_MS + extraMs);

/** One real record of healthy-mini, written and listed by core. */
function coreRecord(): CheckinRecord {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "wall-doctor-ui-fr-")));
  try {
    const home = join(base, "wd");
    recordCheckin(FIXTURE, {
      home,
      importsDir: join(home, "wall-doctor-imports"),
      now: () => new Date(T0),
      evaluate: () => runAdoptionEvaluation(FIXTURE),
    });
    return listCheckins({ home }).entries[0]!;
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}
const REC = coreRecord();
const KEY = REC.projectKey;

/** A valid entry of KEY evaluated at `generatedAt`, through the real parser. */
const entryAt = (generatedAt: string, projectKey = KEY): CheckinEntry => {
  const e = parseCheckinRecord({
    ...REC,
    projectKey,
    diagnosis: { ...REC.diagnosis, generatedAt },
  });
  assert.ok(e, generatedAt);
  return e;
};
const LEDGER = [entryAt(T0)];

test("grace window is 9 days: 8 and 9 days are current, past 9 and 10 days overdue", () => {
  assert.equal(CHECKIN_GRACE_DAYS, 9);
  assert.equal(checkinFreshness(LEDGER, KEY, at(8)).state, "current");
  assert.equal(checkinFreshness(LEDGER, KEY, at(9)).state, "current");
  assert.equal(checkinFreshness(LEDGER, KEY, at(9, 1)).state, "overdue");
  assert.equal(checkinFreshness(LEDGER, KEY, at(10)).state, "overdue");
  // An on-time weekly run approved a day or two later is not overdue.
  assert.equal(checkinFreshness(LEDGER, KEY, at(7)).state, "current");
  assert.equal(checkinFreshness(LEDGER, KEY, at(0)).state, "current");
});

test("the age is the newest landed evaluation's age (generatedAt), not recordedAt", () => {
  const ledger = adoptCheckins(
    [],
    [
      entryAt(T0),
      entryAt(at(-14).toISOString()),
      entryAt(at(-7).toISOString()),
    ],
  ).entries;
  const f = checkinFreshness(ledger, KEY, at(3));
  assert.equal(f.state, "current");
  assert.ok(f.state !== "none");
  assert.equal(f.lastAt, T0);
  assert.equal(f.ageMs, 3 * DAY_MS);
  // recordedAt plays no part: a late approval does not make it look fresher.
  const late = parseCheckinRecord({
    ...REC,
    recordedAt: at(20).toISOString(),
  });
  assert.ok(late);
  assert.equal(checkinFreshness([late], KEY, at(12)).state, "overdue");
});

test("other projects' check-ins do not count", () => {
  const other = entryAt(at(11).toISOString(), "other-app-1a2b3c4d");
  assert.equal(checkinFreshness([other], KEY, at(12)).state, "none");
  assert.equal(
    checkinFreshness([...LEDGER, other], KEY, at(12)).state,
    "overdue",
  );
});

test("no record and an invalid record are 'no check-in yet', never 'overdue'", () => {
  // Never run / missing: nothing in the ledger.
  assert.deepEqual(checkinFreshness([], KEY, at(400)), { state: "none" });
  // An invalid record in the listing is dropped and counted, as before; it
  // never lands, so the project still has no check-in.
  const bad = { ...REC, extra: true };
  const lines = checkinListLines(
    {
      area: "/home/u/.wall-doctor/checkins",
      exists: true,
      entries: [bad as unknown as CheckinRecord],
      skipped: { invalid: 2, symlink: 0, oversized: 1 },
      omitted: 0,
      rules: [],
      experiments: [],
      probes: [],
    },
    NONCE,
  );
  const list = checkinListFromRows(
    [{ index: 1, role: "tool", content: lines.join("\n"), meta: {} }],
    NONCE,
  ).list;
  assert.ok(list);
  assert.equal(list.entries.length, 0);
  assert.equal(list.dropped, 1);
  assert.equal(list.skipped.invalid, 2);
  const ledger = adoptCheckins([], list.entries).entries;
  assert.deepEqual(checkinFreshness(ledger, KEY, at(400)), { state: "none" });
  assert.equal(freshnessText({ state: "none" }).label, "No check-in yet");
});

test("a negative age (the Bot host's clock ahead) is clamped to 0 and current", () => {
  const f = checkinFreshness(LEDGER, KEY, at(-2));
  assert.equal(f.state, "current");
  assert.ok(f.state !== "none");
  assert.equal(f.ageMs, 0);
  assert.equal(ageDays(-5 * DAY_MS), 0);
});

test("wording: honest about what the ledger proves, with the gap when overdue", () => {
  const current = freshnessText(checkinFreshness(LEDGER, KEY, at(3)));
  assert.equal(current.label, "Check-in current");
  assert.match(
    current.detail,
    /^Last check-in in this dashboard: 2026-11-02 \(the date the Bot evaluated the project\)\. If the Bot ran since then, its results are waiting for approval in the Bot thread or for Check for Bot results\.$/,
  );
  const over = freshnessText(checkinFreshness(LEDGER, KEY, at(12, 5000)));
  assert.equal(over.label, "Check-in overdue");
  assert.match(over.detail, /^12 days since the last landed check-in/);
  assert.match(over.detail, /Last check-in in this dashboard: 2026-11-02/);
  assert.equal(
    freshnessText(checkinFreshness(LEDGER, KEY, at(10))).detail.split(" ")[0],
    "10",
  );
  for (const t of [current, over, freshnessText({ state: "none" })])
    assert.doesNotMatch(
      `${t.label} ${t.detail}`,
      /awaiting approval|report (is )?waiting|Monday/i,
    );
});

test("overdue and no-check-in-yet carry the run-now guidance; current does not", () => {
  assert.match(
    RUN_NOW_GUIDANCE,
    /Run now on the wall-doctor Bot's schedule in Kiro Crew/,
  );
  assert.match(RUN_NOW_GUIDANCE, /ask the Bot in its thread/);
  assert.match(RUN_NOW_GUIDANCE, /then use Check for Bot results\.$/);
  const over = freshnessText(checkinFreshness(LEDGER, KEY, at(12)));
  const none = freshnessText(checkinFreshness([], KEY, at(12)));
  const current = freshnessText(checkinFreshness(LEDGER, KEY, at(3)));
  assert.ok(over.detail.endsWith(RUN_NOW_GUIDANCE));
  assert.ok(none.detail.endsWith(RUN_NOW_GUIDANCE));
  assert.ok(!current.detail.includes(RUN_NOW_GUIDANCE));
  // Guidance only: no command text in any wording.
  for (const t of [over, none, current])
    assert.doesNotMatch(t.detail, /npm |--nonce|record-checkin/);
});

test("the freshness UI starts no session and requests no approval", () => {
  // The module is pure: it imports only the ledger's entry type.
  const mod = readFileSync(
    new URL("./checkin-freshness.ts", import.meta.url),
    "utf8",
  );
  const imports = mod.match(/^import .*$/gm) ?? [];
  assert.deepEqual(imports, [
    'import type { CheckinEntry } from "./checkins.ts";',
  ]);
  // In App.tsx the freshness pill and line only render text: the row's
  // freshness block calls no Bot, Gateway or approval method.
  const src = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  const start = src.indexOf("const [now] = useState(() => new Date());");
  const end = src.indexOf("return (", start);
  assert.ok(start > 0 && end > start);
  const block = src.slice(start, end);
  assert.doesNotMatch(
    block,
    /bp\.bot\.|startSession|approve|gateway|\.start\(/,
  );
  const line = src.slice(
    src.indexOf('data-testid="checkin-freshness"'),
    src.indexOf("</span>", src.indexOf('data-testid="checkin-freshness"')),
  );
  assert.match(line, /\{freshText\.detail\}/);
  assert.doesNotMatch(line, /onClick|Btn/);
});
