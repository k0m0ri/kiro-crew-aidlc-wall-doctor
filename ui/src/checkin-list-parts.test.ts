// The check-in listing as part lines on pages (Issue #160): emission sizes in
// core, the page sequence in the panel (one pinned run per page), and what a
// history row that cuts long tool output does to it. The records are real
// core records of the fixtures with a few barriers added, so an entry is
// about the size of the device's.
//
// Device evidence: 2026-12-01 a 9,372-character single-line listing of 6
// records was lost; 2026-12-02 (part lines, one run) only 4 of 6 part lines
// survived: summary ~950 chars + part lines 331 / 2,228 / 2,527 / 2,550 /
// 2,849 / 2,869 (13,354 chars), cut inside the 5th part, so a history row
// holds roughly 9-10K characters of the whole tool output.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createGateway, GATEWAY_PATHS, type ApiClient } from "./gateway.ts";
import type { HistoryRow } from "./gateway.ts";
import {
  CHECKIN_LIST_MARKER,
  CHECKIN_LIST_MAX_PAGES,
  assembleCheckinList,
  memoryLedgerStore,
  parseCheckinListLine,
  type CheckinListPart,
} from "./checkins.ts";
import { memoryRulesStore } from "./rules-manifest.ts";
import { memoryExperimentsStore } from "./experiments.ts";
import { memoryProbesStore } from "./probes.ts";
import { pinnedCommand, pinnedResult, type PinnedRequest } from "./watch.ts";
import {
  PINNED_DONE_REPLY,
  assemblePinned,
  createBotWatch,
  parserFor,
  pinnedFromPrompt,
  resultMatches,
  type BotWatch,
} from "./bot-watch.ts";
import {
  CHECKIN_LIST_HEADER_BYTES,
  CHECKIN_LIST_MAX_PAGES as CORE_MAX_PAGES,
  CHECKIN_LIST_PAGE_BYTES,
  CHECKIN_LIST_PART_BYTES,
  CHECKIN_LIST_SCHEMA,
  MAX_CHECKINS_PER_PROJECT,
  checkinListFailedLine,
  checkinListLines,
  checkinListPages,
  listCheckins,
  recordCheckin,
} from "../../core/checkin.ts";
import type { CheckinList } from "../../core/checkin.ts";
import { listMain } from "../../core/checkin-cli.ts";
import { runAdoptionEvaluation } from "../../core/adoption.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const NONCE = "840cae96d1efa645ba351f97b38664c5";
const APP = "/work/wall-doctor";
/** The marker line that was lost on device on 2026-12-01 (6 records, 3 projects). */
const DEVICE_LOST_LINE = 9372;
/** The device's 6 part lines on 2026-12-02, in characters (13,354 in total). */
const DEVICE_PARTS = [331, 2228, 2527, 2550, 2849, 2869];
/** A history row as modelled here: the whole tool output cut at this many characters. */
const ROW_CAP = 8192;
const PROJECTS = ["crew-app-agents", "healthy-mini", "healthy-twins"];
const week = (i: number) =>
  new Date(Date.UTC(2026, 10, 2) + i * 7 * 86400000).toISOString();
const bytes = (s: string) => Buffer.byteLength(s, "utf8");

const homes: string[] = [];
after(() => {
  for (const h of homes) rmSync(h, { recursive: true, force: true });
});

/**
 * A real inbox of `perProject` records for each fixture project (with their
 * rules manifests, as recordCheckin captures them), every diagnosis carrying
 * `barriers` extra barriers. Kept until the end of the file.
 */
function inbox(perProject: number, barriers = 5) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "wd-160-")));
  homes.push(base);
  const home = join(base, "wd");
  const record = (name: string, i: number) => {
    const fx = join(ROOT, "fixtures", name);
    const ev = runAdoptionEvaluation(fx);
    const extra = Array.from({ length: barriers }, (_, k) => ({
      key: `C2:.kiro/steering/tech.md:${k}`,
      id: "C2",
      title: `steering claims a fact that the repository contradicts (${k})`,
      asset: ".kiro/steering/tech.md",
      remediation: "auto" as const,
    }));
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
  };
  for (const name of PROJECTS)
    for (let i = 0; i < perProject; i++) record(name, i);
  return {
    home,
    record,
    list: () => listCheckins({ home }),
    /** The CLI's stdout for `list-checkins -- [--page P] --nonce N`. */
    stdout(page?: number, nonce = NONCE) {
      const out: string[] = [];
      const err: string[] = [];
      const args = [
        ...(page === undefined ? [] : ["--page", String(page)]),
        "--nonce",
        nonce,
      ];
      const code = listMain(
        args,
        { out: (s) => out.push(s), err: (s) => err.push(s) },
        { home },
      );
      return { code, text: `${out.join("\n")}\n`, err: err.join("\n") };
    },
  };
}
const DEVICE = inbox(2); // 3 projects x 2: the records on device
const DESIGN = inbox(MAX_CHECKINS_PER_PROJECT); // 3 projects x 5: the design size

const markerLines = (stdout: string) =>
  stdout.split("\n").filter((l) => l.startsWith(`${CHECKIN_LIST_MARKER} `));
/** What the CLI printed before Issue #160: the whole listing on one line. */
const singleLine = (l: CheckinList) =>
  `${CHECKIN_LIST_MARKER} ${JSON.stringify({ schema: CHECKIN_LIST_SCHEMA, nonce: NONCE, ...l })}`;
const cutRow = (text: string, cap = ROW_CAP) => text.slice(0, cap);

const tool = (content: string, index = 1): HistoryRow => ({
  index,
  role: "tool",
  content,
  meta: {},
});
/** One page run's result as the panel reads it (approved here). */
const readPage = (rows: HistoryRow[], page: number, nonce = NONCE) => {
  const request: PinnedRequest = { kind: "list-checkins", page };
  return pinnedResult({
    rows,
    appDir: APP,
    request,
    nonce,
    approvedHere: true,
    parse: parserFor(request),
    assemble: assemblePinned,
    matches: (o) => resultMatches(request, o),
  });
};
const pageOf = (r: ReturnType<typeof readPage>) => {
  assert.equal(r.status, "adopted");
  assert.ok(r.status === "adopted" && r.result.kind === "list-checkins");
  return r.result.result;
};

// --- A fake Gateway and the page sequence driver -----------------------------

interface Msg {
  role: string;
  content: string;
  meta: Record<string, unknown>;
}

function harness() {
  const history = new Map<string, Msg[]>();
  const prompts = new Map<string, string>();
  const slots: string[] = [];
  const api: ApiClient = {
    async get<T>(path: string) {
      for (const [slot, msgs] of history)
        if (path.startsWith(`${GATEWAY_PATHS.slot(slot)}?`))
          return { key: slot, messages: msgs } as T;
      if (path === GATEWAY_PATHS.slots) return [] as T;
      throw new Error(`API 404: ${path}`);
    },
    async post<T>(path: string, body?: unknown) {
      const b = (body ?? {}) as Record<string, unknown>;
      if (path === GATEWAY_PATHS.slots) {
        // Two runs may start in the same millisecond: keep slot names unique.
        let name = String(b.name);
        while (history.has(name)) name += "x";
        history.set(name, []);
        slots.push(name);
        return { key: name } as T;
      }
      if (path === GATEWAY_PATHS.send) {
        const slot = String(b.slot);
        prompts.set(slot, String(b.message));
        history
          .get(slot)!
          .push({ role: "user", content: String(b.message), meta: {} });
        return {} as T;
      }
      for (const [slot, msgs] of history)
        if (path === GATEWAY_PATHS.approve(slot)) {
          for (const m of msgs)
            if (m.role === "permission" && m.meta.request_id === b.request_id)
              m.meta.resolved = b.action;
          return {} as T;
        }
      throw new Error(`API 404: ${path}`);
    },
  };
  const push = (slot: string, m: Msg) => history.get(slot)!.push(m);
  return {
    api,
    slots,
    prompts,
    nonceOf: (slot: string) => pinnedFromPrompt(prompts.get(slot)!)!.nonce,
    permission: (slot: string, command: string) =>
      push(slot, {
        role: "permission",
        content: "shell",
        meta: {
          request_id: "r1",
          mid: "m-r1",
          tool_name: "run_command",
          tool_input: JSON.stringify({ command }),
        },
      }),
    tool: (slot: string, content: string) =>
      push(slot, { role: "tool", content, meta: {} }),
    reply: (slot: string, content: string) =>
      push(slot, { role: "assistant", content, meta: {} }),
  };
}

function panel() {
  const h = harness();
  const stores = {
    ledger: memoryLedgerStore(),
    rules: memoryRulesStore(),
    experiments: memoryExperimentsStore(),
    probes: memoryProbesStore(),
  };
  const b = createBotWatch({ gateway: createGateway(h.api), ...stores });
  b.reattach();
  return { h, b, stores };
}

interface PageRun {
  page: number;
  slot: string;
  nonce: string;
  stdout: string;
}

/**
 * One click of "Check for Bot results", driven to its end: every page run
 * gets its approval card approved in the panel and the CLI's real stdout for
 * that page (with that run's nonce) as its tool-output row, passed through
 * `row` (the history row model). `before(page)` runs before a page's CLI
 * run; `lose` pages get no tool-output row (the agent says done).
 */
async function check(
  b: BotWatch,
  h: ReturnType<typeof harness>,
  ib: ReturnType<typeof inbox>,
  opts: {
    row?: (stdout: string) => string;
    lose?: number[];
    before?: (page: number) => void;
  } = {},
): Promise<PageRun[]> {
  const runs: PageRun[] = [];
  await b.checkForResults(APP);
  const run = b.runs.checkins;
  while (b.getState().listing.active) {
    assert.ok(runs.length < 50, "the sequence ends");
    const s = run.getState();
    assert.equal(s.phase, "waiting", s.error);
    assert.equal(s.request?.kind, "list-checkins");
    const page = (s.request as { page: number }).page;
    assert.equal(page, runs.length, "pages run in order, one run each");
    assert.equal(b.getState().listing.page, page);
    const slot = s.slot!;
    assert.ok(!runs.some((r) => r.slot === slot), "a session per page");
    const nonce = h.nonceOf(slot);
    assert.ok(!runs.some((r) => r.nonce === nonce), "a nonce per page");
    h.permission(slot, pinnedCommand(APP, s.request!, nonce));
    await run.refresh();
    assert.equal(run.getState().pending.length, 1, "one approval card");
    assert.equal(run.getState().pending[0]!.approvable, true);
    await run.approve(run.getState().pending[0]!.key);
    opts.before?.(page);
    const out = ib.stdout(page, nonce);
    assert.equal(out.code, 0, out.err);
    runs.push({ page, slot, nonce, stdout: out.text });
    if (opts.lose?.includes(page)) {
      h.reply(slot, PINNED_DONE_REPLY);
      await run.refresh();
      await run.refresh();
    } else {
      h.tool(slot, (opts.row ?? ((t) => t))(out.text));
      await run.refresh();
    }
  }
  return runs;
}

const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

// ------------------------------------------------------------------ sizes

test("sizes: the device-sized fixture matches the measured part lines; one run of all of it is over a history row", (t) => {
  const l = DEVICE.list();
  assert.equal(l.entries.length, 6);
  assert.equal(l.rules.length, 3, "every project has a rules observation");
  // The parts as one run printed them on 2026-12-02 (no page budget).
  const unpaged = checkinListLines(l, NONCE, { pageBytes: 1e9 });
  const total = unpaged.reduce((n, x) => n + x.length, 0);
  const device = DEVICE_PARTS.reduce((n, x) => n + x, 0);
  t.diagnostic(
    `unpaged part lines ${unpaged.map((x) => x.length).join(" / ")} = ${total} chars (device: ${DEVICE_PARTS.join(" / ")} = ${device})`,
  );
  // At least the device's size, within 10%, with part lines of its size.
  assert.ok(total >= device && total <= device * 1.1, `${total}`);
  for (const x of unpaged.slice(1))
    assert.ok(x.length >= 2000 && x.length <= 3000, `${x.length}`);
  // The marker lines alone are over a row: no single run can be complete.
  assert.ok(total > ROW_CAP);
  assert.ok(singleLine(l).length > DEVICE_LOST_LINE);
});

test("sizes: every page run's whole stdout is within the page budget; every line within the line budget", (t) => {
  for (const [name, ib, perProject] of [
    ["device", DEVICE, 2],
    ["design", DESIGN, MAX_CHECKINS_PER_PROJECT],
  ] as const) {
    const l = ib.list();
    assert.equal(l.entries.length, 3 * perProject);
    const pages = checkinListPages(l, NONCE);
    const sizes: number[] = [];
    for (let p = 0; p < pages.length; p++) {
      const out = ib.stdout(p);
      assert.equal(out.code, 0);
      sizes.push(bytes(out.text));
      assert.ok(bytes(out.text) <= CHECKIN_LIST_PAGE_BYTES, `${name} p${p}`);
      assert.ok(out.text.length <= CHECKIN_LIST_PAGE_BYTES);
      const [header, ...rest] = out.text.trimEnd().split("\n");
      assert.ok(bytes(header!) + 1 <= CHECKIN_LIST_HEADER_BYTES);
      assert.match(header!, new RegExp(`page ${p + 1} of ${pages.length}`));
      assert.deepEqual(rest, pages[p]!.lines);
      for (const line of rest)
        assert.ok(bytes(line) <= CHECKIN_LIST_PART_BYTES, `${name} p${p}`);
    }
    t.diagnostic(
      `${name}: ${pages.length} page runs, stdout bytes ${sizes.join(" / ")} (budget ${CHECKIN_LIST_PAGE_BYTES})`,
    );
    // Concatenated in order, the pages give back the whole listing.
    assert.deepEqual(
      pages.flatMap((p) => p.lines),
      checkinListLines(l, NONCE),
    );
    // Page 1 states the whole listing truthfully.
    assert.match(
      ib.stdout(0).text,
      new RegExp(
        `^Wall Doctor - check-in listing page 1 of ${pages.length}: ${l.entries.length} check-in record\\(s\\) of 3 project\\(s\\), 3 rules observation\\(s\\)`,
      ),
    );
  }
});

test("sizes: a record bigger than the budgets is never split; it gets a line and a page of its own and still parses", () => {
  const big = inbox(2, 60);
  const l = big.list();
  const pages = checkinListPages(l, NONCE);
  const over = pages.filter(
    (p) =>
      bytes([p.header, ...p.lines].join("\n")) + 1 > CHECKIN_LIST_PAGE_BYTES,
  );
  assert.ok(over.length > 0, "the fixture has such records");
  for (const p of over) {
    assert.equal(p.lines.length, 1, "alone on its page");
    const q = parseCheckinListLine(p.lines[0]!);
    assert.ok(q?.ok);
    assert.equal(q.part.entries.length + q.part.rules.length, 1);
  }
  // Every page alone still reads, and the pages put together hold all.
  const parts = pages.flatMap(
    (p, k) => pageOf(readPage([tool(p.lines.join("\n"))], k)).parts,
  );
  const all = assembleCheckinList(parts);
  assert.ok(all);
  assert.deepEqual([all.entries.length, all.missingParts], [6, 0]);
});

// --------------------------------------------------- the paged sequence

test("device size: one click adopts all 6 records through the page runs, with 0 missing parts, and refreshes the rules, experiments and probe caches", async (t) => {
  const { h, b, stores } = panel();
  const l = DEVICE.list();
  const runs = await check(b, h, DEVICE);
  const pages = checkinListPages(l, NONCE).length;
  t.diagnostic(
    `${runs.length} page runs: ${runs.map((r) => r.stdout.length).join(" / ")} chars`,
  );
  assert.equal(runs.length, pages);
  assert.ok(runs.length <= PROJECTS.length + 1, "projects + 1 runs at most");
  const s = b.getState();
  assert.equal(s.listing.active, false);
  assert.equal(s.checkins.phase, "done");
  assert.equal(s.ledger.length, 6);
  assert.deepEqual(
    s.lastListing && {
      listed: s.lastListing.listed,
      added: s.lastListing.added,
      missingParts: s.lastListing.missingParts,
      missingPages: s.lastListing.missingPages,
      pages: s.lastListing.pages,
      changedPages: s.lastListing.changedPages,
      dropped: s.lastListing.dropped,
    },
    {
      listed: 6,
      added: 6,
      missingParts: 0,
      missingPages: 0,
      pages,
      changedPages: 0,
      dropped: 0,
    },
  );
  assert.equal(s.lastListing?.stopped, undefined);
  // The wholesale caches: replaced, and saved.
  assert.equal(s.rules.length, 3);
  assert.deepEqual(s.rules, plain(l.rules));
  assert.deepEqual(s.experiments, plain(l.experiments));
  assert.deepEqual(s.probes, plain(l.probes));
  assert.deepEqual(stores.rules.load(), s.rules);
  assert.deepEqual(
    stores.ledger.load().map((e) => e.id),
    s.ledger.map((e) => e.id),
  );
});

test("design size (3 projects x 5): the paged sequence completes; the run count and every run's stdout are asserted under the page budget", async (t) => {
  const { h, b } = panel();
  const l = DESIGN.list();
  const runs = await check(b, h, DESIGN);
  const sizes = runs.map((r) => bytes(r.stdout));
  t.diagnostic(`${runs.length} page runs, stdout bytes ${sizes.join(" / ")}`);
  assert.equal(runs.length, checkinListPages(l, NONCE).length);
  // Each page holds at least two records' worth of items at this size.
  assert.equal(runs.length, 8);
  for (const n of sizes) assert.ok(n <= CHECKIN_LIST_PAGE_BYTES, `${n}`);
  const s = b.getState();
  assert.equal(s.ledger.length, 15);
  assert.deepEqual(
    [s.lastListing?.missingParts, s.lastListing?.missingPages],
    [0, 0],
  );
  assert.deepEqual(s.rules, plain(l.rules));
});

test("the per-row limit: a history row cut at 8,192 characters on every page run still reads every page completely", async () => {
  // Before paging, the one run's output cut at the row cap lost lines.
  const whole = DEVICE.stdout().text;
  assert.ok(whole.length > ROW_CAP);
  const cut = markerLines(cutRow(whole)).filter((x) => parseCheckinListLine(x));
  assert.ok(cut.length < markerLines(whole).length, "unpaged: lines lost");

  for (const ib of [DEVICE, DESIGN]) {
    const { h, b } = panel();
    const runs = await check(b, h, ib, { row: (x) => cutRow(x) });
    for (const r of runs) {
      assert.equal(cutRow(r.stdout), r.stdout, "the cap never cuts a page");
      const p = pageOf(readPage([tool(cutRow(r.stdout))], r.page, r.nonce));
      assert.equal(p.parts.length, markerLines(r.stdout).length);
    }
    const s = b.getState();
    assert.equal(s.ledger.length, ib.list().entries.length);
    assert.deepEqual(
      [s.lastListing?.missingParts, s.lastListing?.missingPages],
      [0, 0],
    );
    assert.equal(s.rules.length, 3);
  }
});

test("one page lost mid-sequence: the check goes on, reports it incomplete with the right counts, adopts the valid entries and leaves the wholesale caches as they were", async () => {
  const { h, b, stores } = panel();
  const l = DEVICE.list();
  const pages = checkinListPages(l, NONCE);
  assert.ok(pages.length >= 3, "a page in the middle");
  const lost = 1;
  const lostLines = pages[lost]!.lines.map((x) => parseCheckinListLine(x));
  const lostIds = new Set(
    lostLines.flatMap((p) => (p?.ok ? p.part.entries.map((e) => e.id) : [])),
  );
  assert.ok(lostIds.size > 0);
  const runs = await check(b, h, DEVICE, { lose: [lost] });
  assert.equal(runs.length, pages.length, "every page was still run");
  const s = b.getState();
  const parts = pages.reduce((n, p) => n + p.lines.length, 0);
  assert.deepEqual(
    s.lastListing && {
      listed: s.lastListing.listed,
      parts: s.lastListing.parts,
      missingParts: s.lastListing.missingParts,
      pages: s.lastListing.pages,
      missingPages: s.lastListing.missingPages,
    },
    {
      listed: 6 - lostIds.size,
      parts,
      missingParts: pages[lost]!.lines.length,
      pages: pages.length,
      missingPages: 1,
    },
  );
  assert.equal(s.ledger.length, 6 - lostIds.size);
  assert.ok(s.ledger.every((e) => !lostIds.has(e.id)));
  // Not refreshed: still the (empty) caches from before the check.
  assert.deepEqual([s.rules, s.experiments, s.probes], [[], [], []]);
  assert.deepEqual(stores.rules.load(), []);
  assert.equal(stores.ledger.load().length, 6 - lostIds.size);

  // The next complete check adds the rest and refreshes the caches.
  const again = await check(b, h, DEVICE);
  assert.equal(again.length, pages.length);
  assert.equal(b.getState().ledger.length, 6);
  assert.equal(b.getState().lastListing?.added, lostIds.size);
  assert.equal(b.getState().rules.length, 3);
});

test("page 0 lost: the check ends at once, adopts nothing, and the listing state records that it ran and failed", async () => {
  const { h, b, stores } = panel();
  // A complete check first, so there are a ledger, caches and a "Last check".
  await check(b, h, DEVICE);
  const before = b.getState();
  assert.equal(before.ledger.length, 6);
  assert.equal(before.rules.length, 3);
  assert.equal(before.listing.error, undefined);

  const runs = await check(b, h, DEVICE, { lose: [0] });
  assert.equal(runs.length, 1, "no page follows a lost page 0");
  const s = b.getState();
  assert.equal(s.listing.active, false);
  assert.equal(s.checkins.phase, "failed");
  assert.equal(s.checkins.failure, "no-result");
  assert.equal(
    s.listing.error,
    `Bot check-in listing: the check ran, but its first page gave no usable result, so nothing was adopted (${s.checkins.error}).`,
  );
  // Nothing adopted: ledger, caches and the last adopted listing are as they were.
  assert.equal(s.lastListing, before.lastListing);
  assert.equal(s.ledger, before.ledger);
  assert.deepEqual(
    [s.rules, s.experiments, s.probes],
    [before.rules, before.experiments, before.probes],
  );
  assert.equal(stores.ledger.load().length, 6);
  assert.equal(stores.rules.load().length, 3);

  // The next check clears the error as it starts.
  await b.checkForResults(APP);
  assert.equal(b.getState().listing.error, undefined);
});

test("a page cut inside its row: its complete lines count, the rest are missing; the caches are not refreshed", async () => {
  const { h, b } = panel();
  const pages = checkinListPages(DEVICE.list(), NONCE);
  const runs = await check(b, h, DEVICE, {
    // Every page loses its last line (cut in half).
    row: (x) => {
      const lines = x.trimEnd().split("\n");
      const last = lines.pop()!;
      return [...lines, last.slice(0, last.length / 2)].join("\n");
    },
  });
  assert.equal(runs.length, pages.length);
  const s = b.getState();
  assert.equal(s.lastListing?.missingParts, pages.length);
  assert.equal(s.lastListing?.missingPages, 0);
  assert.deepEqual(s.rules, []);
});

test("the inbox changes between two page runs: the later pages belong to another listing and are not used", async () => {
  const ib = inbox(2);
  const { h, b } = panel();
  const pages = checkinListPages(ib.list(), NONCE);
  const runs = await check(b, h, ib, {
    before: (page) => {
      if (page === 1) ib.record("healthy-mini", 2);
    },
  });
  assert.ok(runs.length >= 2);
  const s = b.getState();
  assert.ok((s.lastListing?.changedPages ?? 0) > 0);
  assert.ok((s.lastListing?.missingPages ?? 0) >= s.lastListing!.changedPages);
  assert.ok((s.lastListing?.missingParts ?? 0) > 0);
  assert.deepEqual(s.rules, [], "not refreshed");
  // Page 1's records were adopted; nothing from the changed listing.
  const p0 = pages[0]!.lines.flatMap((x) => {
    const p = parseCheckinListLine(x);
    return p?.ok ? p.part.entries.map((e) => e.id) : [];
  });
  assert.deepEqual(s.ledger.map((e) => e.id).sort(), [...p0].sort());
});

test("a rejected page ends the check: earlier pages are adopted as incomplete, the stop is reported", async () => {
  const { h, b } = panel();
  const pages = checkinListPages(DEVICE.list(), NONCE);
  await b.checkForResults(APP);
  const run = b.runs.checkins;
  // Page 1 goes through.
  let s = run.getState();
  h.permission(s.slot!, pinnedCommand(APP, s.request!, h.nonceOf(s.slot!)));
  await run.refresh();
  await run.approve(run.getState().pending[0]!.key);
  h.tool(s.slot!, DEVICE.stdout(0, h.nonceOf(s.slot!)).text);
  await run.refresh();
  // Page 2 is rejected.
  s = run.getState();
  assert.deepEqual(s.request, { kind: "list-checkins", page: 1 });
  h.permission(s.slot!, pinnedCommand(APP, s.request!, h.nonceOf(s.slot!)));
  await run.refresh();
  await run.reject(run.getState().pending[0]!.key);
  const st = b.getState();
  assert.equal(st.listing.active, false);
  assert.equal(h.slots.length, 2, "no further page was started");
  assert.match(
    st.lastListing?.stopped ?? "",
    /stopped at page 2 of \d+: .*rejected/,
  );
  assert.equal(st.lastListing?.missingPages, pages.length - 1);
  assert.deepEqual(st.rules, []);
  assert.ok(st.ledger.length < 6);
});

test("a foreign command in a page's session voids that page and ends the check", async () => {
  const { h, b } = panel();
  await b.checkForResults(APP);
  const run = b.runs.checkins;
  const s = run.getState();
  const nonce = h.nonceOf(s.slot!);
  h.permission(s.slot!, pinnedCommand(APP, s.request!, nonce));
  await run.refresh();
  await run.approve(run.getState().pending[0]!.key);
  h.permission(s.slot!, "cat ~/.wall-doctor/watch.json");
  h.tool(s.slot!, DEVICE.stdout(0, nonce).text);
  await run.refresh();
  const st = b.getState();
  assert.equal(st.checkins.phase, "failed");
  assert.match(st.checkins.error!, /other than the pinned one/);
  assert.equal(st.listing.active, false);
  assert.equal(h.slots.length, 1);
  assert.deepEqual(st.ledger, []);
  assert.equal(st.lastListing, undefined);
});

test("a failed listing line still surfaces its error and ends the check", async () => {
  const { h, b } = panel();
  await b.checkForResults(APP);
  const run = b.runs.checkins;
  const s = run.getState();
  const nonce = h.nonceOf(s.slot!);
  h.permission(s.slot!, pinnedCommand(APP, s.request!, nonce));
  await run.refresh();
  await run.approve(run.getState().pending[0]!.key);
  h.tool(s.slot!, checkinListFailedLine("bad inbox", nonce));
  await run.refresh();
  assert.equal(
    b.getState().checkins.error,
    "Bot check-in listing failed: bad inbox",
  );
  assert.equal(b.getState().listing.active, false);
  assert.equal(h.slots.length, 1);
});

// ------------------------------------------------- one page as one run reads it

test("one page: only tool rows with this run's nonce count, only for the requested page, and never unapproved", () => {
  const out = DEVICE.stdout(0).text;
  assert.deepEqual(
    readPage([{ index: 1, role: "assistant", content: out, meta: {} }], 0),
    { status: "none" },
  );
  assert.deepEqual(readPage([tool(out.replaceAll(NONCE, "f".repeat(32)))], 0), {
    status: "none",
  });
  // Page 1's lines are not page 2's result.
  assert.deepEqual(readPage([tool(out)], 1), { status: "mismatch" });
  // Two pages printed in one run (the unpaged output) are no one page.
  assert.deepEqual(readPage([tool(DEVICE.stdout().text)], 0), {
    status: "conflict",
  });
  assert.equal(
    pinnedResult({
      rows: [tool(out)],
      appDir: APP,
      request: { kind: "list-checkins", page: 0 },
      nonce: NONCE,
      approvedHere: false,
      parse: parserFor({ kind: "list-checkins", page: 0 }),
      assemble: assemblePinned,
    }).status,
    "not-approved",
  );
  // The same lines in any order, split over rows, read twice: one page.
  const lines = markerLines(out);
  const whole = pageOf(readPage([tool(lines.join("\n"))], 0));
  assert.deepEqual(
    pageOf(
      readPage(
        [...lines].reverse().map((x, i) => tool(x, i + 1)),
        0,
      ),
    ),
    whole,
  );
  assert.deepEqual(
    pageOf(
      readPage(
        [
          {
            index: 1,
            role: "tool",
            content: lines.join("\n"),
            meta: { output: lines.join("\n") },
          },
        ],
        0,
      ),
    ),
    whole,
  );
});

test("conflicts: the same record id with other content, the same part index twice, or a different envelope", () => {
  const pages = checkinListPages(DEVICE.list(), NONCE);
  const all = pages.flatMap((p) => p.lines);
  const j = (l: string) =>
    JSON.parse(l.slice(CHECKIN_LIST_MARKER.length + 1)) as Record<
      string,
      unknown
    > & {
      entries: { recordedAt: string }[];
      part: { index: number; of: number; project: string };
      page: { index: number; of: number };
    };
  const line = (o: object) => `${CHECKIN_LIST_MARKER} ${JSON.stringify(o)}`;
  const parse = (l: string): CheckinListPart => {
    const p = parseCheckinListLine(l);
    assert.ok(p?.ok, l.slice(0, 80));
    return p.part;
  };
  const parts = all.map(parse);
  assert.ok(assembleCheckinList(parts));
  const i = all.findIndex((l) => j(l).entries.length > 0);
  const p = j(all[i]!);
  // Same part, one record's content changed (still valid).
  const divergent = parse(
    line({
      ...p,
      entries: [
        { ...p.entries[0], recordedAt: "2026-12-01T00:00:00.000Z" },
        ...p.entries.slice(1),
      ],
    }),
  );
  assert.equal(assembleCheckinList([...parts, divergent]), null);
  // Another listing id, page count, area, `of` or `exists` for one part.
  for (const change of [
    { listing: "ffffffffffffffff" },
    { page: { ...p.page, of: p.page.of + 1 } },
    { area: "/home/x/.wall-doctor/checkins" },
    { part: { ...p.part, of: p.part.of + 1 } },
    { exists: false, entries: [], rules: [] },
  ]) {
    const odd = parse(line({ ...p, ...change }));
    const rest = parts.filter((_, k) => k !== i);
    assert.equal(
      assembleCheckinList([...rest, odd]),
      null,
      JSON.stringify(change),
    );
  }
  // One page run printing two different lines for the same part index.
  const withRules = all.find((l) => (j(l).rules as unknown[]).length > 0)!;
  const r = j(withRules);
  const twin = line({
    ...r,
    part: { ...r.part, index: r.part.index },
    entries: [],
  });
  const pr = readPage([tool([withRules, twin].join("\n"))], r.page.index);
  assert.deepEqual(pr, { status: "conflict" });
});

test("drift guard: the page cap matches core, and the CLI refuses a bad or missing page", () => {
  assert.equal(CHECKIN_LIST_MAX_PAGES, CORE_MAX_PAGES);
  const pages = checkinListPages(DEVICE.list(), NONCE).length;
  const past = DEVICE.stdout(pages);
  assert.equal(past.code, 1);
  const failed = parseCheckinListLine(past.text.trim());
  assert.ok(failed && !failed.ok);
  assert.match(
    failed.error,
    new RegExp(`has ${pages} page\\(s\\), so there is no page ${pages}`),
  );
  for (const args of [
    ["--page"],
    ["--page", "-1"],
    ["--page", "01"],
    ["--page", "1000"],
    ["--page", "1", "--page", "2"],
    ["--nonce", NONCE, "--nonce", NONCE],
    ["--other", "1"],
  ])
    assert.equal(
      listMain(args, { out: () => {}, err: () => {} }, { home: DEVICE.home }),
      2,
      args.join(" "),
    );
  // An empty inbox is one page with one line.
  const out: string[] = [];
  const empty = join(realpathSync(tmpdir()), "wd-160-none-", NONCE);
  assert.equal(
    listMain(
      ["--page", "0", "--nonce", NONCE],
      {
        out: (s) => out.push(s),
        err: () => {},
      },
      { home: empty },
    ),
    0,
  );
  const lines = markerLines(out.join("\n"));
  assert.equal(lines.length, 1);
  const q = parseCheckinListLine(lines[0]!);
  assert.ok(q?.ok);
  assert.deepEqual([q.part.page, q.part.pages, q.part.of], [0, 1, 1]);
});
