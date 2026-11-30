// The check-in listing as part lines (Issue #160): emission sizes in core,
// reassembly in the page, and what a history row that cuts long output does
// to it. The records are real core records of the fixtures with a few
// barriers added, so an entry is about the size of the device's (the 6 device
// records made a 9,372-character single line).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { HistoryRow } from "./gateway.ts";
import {
  CHECKIN_LIST_MARKER,
  assembleCheckinList,
  parseCheckinListLine,
  type CheckinListPart,
} from "./checkins.ts";
import { pinnedResult } from "./watch.ts";
import { assemblePinned, parserFor } from "./bot-watch.ts";
import {
  CHECKIN_LIST_PART_BYTES,
  CHECKIN_LIST_SCHEMA,
  MAX_CHECKINS_PER_PROJECT,
  checkinListFailedLine,
  checkinListLines,
  listCheckins,
  recordCheckin,
} from "../../core/checkin.ts";
import type { CheckinList } from "../../core/checkin.ts";
import { listMain } from "../../core/checkin-cli.ts";
import { runAdoptionEvaluation } from "../../core/adoption.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const NONCE = "840cae96d1efa645ba351f97b38664c5";
const APP = "/work/wall-doctor";
/** The marker line that was lost on device (6 records, 3 projects). */
const DEVICE_LOST_LINE = 9372;
const PROJECTS = ["crew-app-agents", "healthy-mini", "healthy-twins"];
const week = (i: number) =>
  new Date(Date.UTC(2026, 10, 2) + i * 7 * 86400000).toISOString();

/**
 * A real inbox of `perProject` records for each fixture project, every
 * diagnosis carrying `barriers` extra barriers. Returns core's listing and
 * the CLI's stdout for it.
 */
function inbox(
  perProject: number,
  barriers = 3,
): { list: CheckinList; stdout: string } {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "wd-160-")));
  try {
    const home = join(base, "wd");
    for (const name of PROJECTS) {
      const fx = join(ROOT, "fixtures", name);
      const ev = runAdoptionEvaluation(fx);
      const extra = Array.from({ length: barriers }, (_, i) => ({
        key: `C2:.kiro/steering/tech.md:${i}`,
        id: "C2",
        title: `steering claims a fact that the repository contradicts (${i})`,
        asset: ".kiro/steering/tech.md",
        remediation: "auto" as const,
      }));
      for (let i = 0; i < perProject; i++)
        recordCheckin(fx, {
          home,
          importsDir: join(home, "wall-doctor-imports"),
          now: () => new Date(week(i)),
          evaluate: () => ({
            ...ev,
            adoption: {
              ...ev.adoption,
              barriers: [...ev.adoption.barriers, ...extra],
            },
          }),
        });
    }
    const out: string[] = [];
    assert.equal(
      listMain(
        ["--nonce", NONCE],
        { out: (s) => out.push(s), err: () => {} },
        { home },
      ),
      0,
    );
    return { list: listCheckins({ home }), stdout: `${out.join("\n")}\n` };
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}
const DEVICE = inbox(2); // 3 projects x 2: the records on device
const DESIGN = inbox(MAX_CHECKINS_PER_PROJECT); // 3 projects x 5: the design size

/** What the CLI printed before Issue #160: the whole listing on one line. */
const singleLine = (l: CheckinList) =>
  `${CHECKIN_LIST_MARKER} ${JSON.stringify({ schema: CHECKIN_LIST_SCHEMA, nonce: NONCE, ...l })}`;
const markerLines = (stdout: string) =>
  stdout.split("\n").filter((l) => l.startsWith(`${CHECKIN_LIST_MARKER} `));
const bytes = (s: string) => Buffer.byteLength(s, "utf8");

/** History-row models: each line cut at `cap` characters, or the whole text. */
const cutLines = (text: string, cap: number) =>
  text
    .split("\n")
    .map((l) => l.slice(0, cap))
    .join("\n");
const cutRow = (text: string, cap: number) => text.slice(0, cap);

const tool = (content: string, index = 1): HistoryRow => ({
  index,
  role: "tool",
  content,
  meta: {},
});
const read = (rows: HistoryRow[]) =>
  pinnedResult({
    rows,
    appDir: APP,
    request: { kind: "list-checkins" },
    nonce: NONCE,
    approvedHere: true,
    parse: parserFor({ kind: "list-checkins" }),
    assemble: assemblePinned,
  });
const listOf = (r: ReturnType<typeof read>) => {
  assert.equal(r.status, "adopted");
  assert.ok(r.status === "adopted" && r.result.kind === "list-checkins");
  return r.result.result;
};

// --------------------------------------------------------------- sizes

test("sizes: the device-sized listing was over the lost line on one line; every part line is under the budget", (t) => {
  const one = singleLine(DEVICE.list);
  t.diagnostic(
    `single line ${one.length} chars; stdout ${bytes(DEVICE.stdout)} bytes`,
  );
  assert.ok(one.length > DEVICE_LOST_LINE, `${one.length}`);
  const lines = markerLines(DEVICE.stdout);
  assert.deepEqual(lines, checkinListLines(DEVICE.list, NONCE));
  for (const l of lines) assert.ok(bytes(l) <= CHECKIN_LIST_PART_BYTES);
  // The human summary is printed as before, ahead of the part lines.
  assert.match(DEVICE.stdout, /^Wall Doctor - 6 check-in record\(s\) in /);
});

test("sizes: at the design size (3 projects x 5), one project on one line would not fit comfortably; its part lines do", (t) => {
  assert.equal(DESIGN.list.entries.length, 3 * MAX_CHECKINS_PER_PROJECT);
  const lines = checkinListLines(DESIGN.list, NONCE);
  const largest = Math.max(...lines.map(bytes));
  // The same project's items on one line (the per-project shape).
  const key = DESIGN.list.entries[0]!.projectKey;
  const project: CheckinList = {
    ...DESIGN.list,
    entries: DESIGN.list.entries.filter((e) => e.projectKey === key),
    rules: DESIGN.list.rules.filter((o) => o.projectKey === key),
  };
  const perProject = singleLine(project);
  t.diagnostic(
    `${lines.length} part lines, largest ${largest} bytes (budget ${CHECKIN_LIST_PART_BYTES}); one project of 5 records on one line: ${perProject.length} chars, ${bytes(perProject)} bytes`,
  );
  assert.ok(largest <= CHECKIN_LIST_PART_BYTES);
  // About 80% of the line that was lost: not a comfortable margin.
  assert.ok(
    perProject.length > 0.75 * DEVICE_LOST_LINE,
    `${perProject.length}`,
  );
  // Every line names one project (or is part 0), in key order.
  const parsed = lines.map((l) => parseCheckinListLine(l));
  assert.ok(parsed.every((p) => p?.ok));
  const projects = parsed.map((p) => (p?.ok ? p.part.project : undefined));
  assert.equal(projects[0], null);
  assert.deepEqual(
    projects.slice(1),
    [...projects.slice(1)].sort(),
    "projects in key order",
  );
});

test("sizes: a record bigger than the budget is never split; it gets a line of its own and still parses", () => {
  const big = inbox(2, 60);
  const lines = checkinListLines(big.list, NONCE);
  const over = lines.filter((l) => bytes(l) > CHECKIN_LIST_PART_BYTES);
  assert.ok(over.length > 0);
  for (const l of over) {
    const p = parseCheckinListLine(l);
    assert.ok(p?.ok);
    assert.equal(
      p.part.entries.length + p.part.rules.length,
      1,
      "alone in its part",
    );
  }
  const l = listOf(read([tool(lines.join("\n"))]));
  assert.equal(l.entries.length, 6);
});

// ---------------------------------------------------------- reassembly

test("(a) a listing over 9,372 characters as one line adopts every record from its parts, with or without a line cap", () => {
  for (const { list, stdout } of [DEVICE, DESIGN]) {
    const want = list.entries.length;
    for (const text of [
      stdout,
      cutLines(stdout, 8192),
      cutLines(stdout, 4096),
    ]) {
      const l = listOf(read([tool(text)]));
      assert.equal(l.entries.length, want);
      assert.deepEqual(
        [l.missingParts, l.dropped, l.parts],
        [0, 0, markerLines(stdout).length],
      );
      assert.deepEqual(
        l.rules,
        JSON.parse(JSON.stringify(list.rules)),
        "every rules observation",
      );
    }
  }
});

test("(a) the same parts in any order and split over several rows assemble the same listing", () => {
  const lines = markerLines(DEVICE.stdout);
  const whole = listOf(read([tool(lines.join("\n"))]));
  const shuffled = [...lines].reverse();
  const rows = shuffled.map((l, i) => tool(l, i + 1));
  assert.deepEqual(listOf(read(rows)), whole);
  // Each part read twice (content and meta.output) is still one listing.
  assert.deepEqual(
    listOf(
      read([
        {
          index: 1,
          role: "tool",
          content: lines.join("\n"),
          meta: { output: lines.join("\n") },
        },
      ]),
    ),
    whole,
  );
});

test("(b) a part line cut in the row is ignored and counted; the other parts are adopted", () => {
  const lines = markerLines(DEVICE.stdout);
  const victim = 2;
  const cutPart = parseCheckinListLine(lines[victim]!);
  assert.ok(cutPart?.ok);
  const cut = lines.map((l, i) =>
    i === victim ? l.slice(0, Math.floor(l.length / 2)) : l,
  );
  assert.equal(parseCheckinListLine(cut[victim]!), null);
  const l = listOf(read([tool(cut.join("\n"))]));
  assert.equal(l.missingParts, 1);
  assert.equal(
    l.entries.length,
    DEVICE.list.entries.length - cutPart.part.entries.length,
  );
  assert.ok(
    l.entries.every((e) => !cutPart.part.entries.some((c) => c.id === e.id)),
  );
  assert.equal(l.dropped, 0, "a cut line is not a dropped record");
});

test("(b) a row cut at 8,192 characters of its whole text: the complete part lines are adopted and the rest is counted missing", (t) => {
  const l = listOf(read([tool(cutRow(DEVICE.stdout, 8192))]));
  t.diagnostic(
    `${l.entries.length} of ${DEVICE.list.entries.length} records adopted; ${l.missingParts} of ${l.parts} parts missing`,
  );
  assert.ok(l.entries.length > 0);
  assert.ok(l.missingParts > 0);
});

test("(c) two different parts for one project conflict; so do parts that disagree on the envelope", () => {
  const lines = markerLines(DEVICE.stdout);
  const j = (l: string) =>
    JSON.parse(l.slice(CHECKIN_LIST_MARKER.length + 1)) as Record<
      string,
      unknown
    > & { entries: { recordedAt: string }[] };
  const line = (o: object) => `${CHECKIN_LIST_MARKER} ${JSON.stringify(o)}`;
  const i = lines.findIndex((l) => j(l).entries.length > 0);
  const p = j(lines[i]!);
  // Same part, one record's content changed (still valid).
  const divergent = line({
    ...p,
    entries: [
      { ...p.entries[0], recordedAt: "2026-12-01T00:00:00.000Z" },
      ...p.entries.slice(1),
    ],
  });
  assert.ok(parseCheckinListLine(divergent)?.ok);
  assert.deepEqual(read([tool(lines.join("\n")), tool(divergent, 2)]), {
    status: "conflict",
  });
  // The same project's items under another index as well (its rules
  // observation twice).
  const part = p.part as { index: number; of: number; project: string };
  assert.ok((p.rules as unknown[]).length > 0);
  const moved = line({ ...p, part: { ...part, index: part.of - 1 } });
  const others = lines.filter((_, k) => k !== part.of - 1);
  assert.deepEqual(read([tool([...others, moved].join("\n"))]), {
    status: "conflict",
  });
  // Another area, another `of`, or another `exists` for one of the parts.
  for (const change of [
    { area: "/home/x/.wall-doctor/checkins" },
    { part: { ...part, of: part.of + 1 } },
  ]) {
    const odd = line({ ...p, ...change });
    assert.ok(parseCheckinListLine(odd)?.ok, JSON.stringify(change));
    const rest = lines.filter((_, k) => k !== i);
    assert.deepEqual(
      read([tool([...rest, odd].join("\n"))]),
      { status: "conflict" },
      JSON.stringify(change),
    );
  }
  const inbox0 = j(lines[0]!);
  const gone = line({ ...inbox0, exists: false });
  assert.ok(parseCheckinListLine(gone)?.ok);
  assert.deepEqual(read([tool([gone, ...lines.slice(1)].join("\n"))]), {
    status: "conflict",
  });
});

test("assembly: duplicate rules observations across parts conflict; a record repeated with the same content is one entry", () => {
  const parts = markerLines(DEVICE.stdout).map((l) => {
    const p = parseCheckinListLine(l);
    assert.ok(p?.ok);
    return p.part;
  });
  const withRules = parts.find((p) => p.rules.length > 0)!;
  const twin: CheckinListPart = {
    ...withRules,
    index: parts.length,
    of: parts.length + 1,
    entries: [],
  };
  const grown = parts.map((p) => ({ ...p, of: parts.length + 1 }));
  assert.equal(
    assembleCheckinList([...grown, { ...twin, of: parts.length + 1 }]),
    null,
  );
  const withEntries = parts.find((p) => p.entries.length > 0)!;
  const again: CheckinListPart = {
    ...withEntries,
    index: parts.length,
    of: parts.length + 1,
    rules: [],
  };
  const l = assembleCheckinList([...grown, again]);
  assert.ok(l);
  assert.equal(l.entries.length, DEVICE.list.entries.length);
});

test("invariants: only tool rows with this nonce count; a failed listing still surfaces its error", () => {
  const text = markerLines(DEVICE.stdout).join("\n");
  assert.deepEqual(
    read([{ index: 1, role: "assistant", content: text, meta: {} }]),
    { status: "none" },
  );
  const other = text.replaceAll(NONCE, "f".repeat(32));
  assert.deepEqual(read([tool(other)]), { status: "none" });
  assert.deepEqual(read([tool(checkinListFailedLine("bad inbox", NONCE))]), {
    status: "failed",
    error: "bad inbox",
  });
  // Not approved here and no resolved pinned row: never adopted.
  assert.equal(
    pinnedResult({
      rows: [tool(text)],
      appDir: APP,
      request: { kind: "list-checkins" },
      nonce: NONCE,
      approvedHere: false,
      parse: parserFor({ kind: "list-checkins" }),
      assemble: assemblePinned,
    }).status,
    "not-approved",
  );
});
