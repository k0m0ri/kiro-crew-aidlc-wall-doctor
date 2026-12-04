import { test } from "node:test";
import assert from "node:assert/strict";
import { createGateway, GATEWAY_PATHS, type ApiClient } from "./gateway.ts";
import {
  CHECKIN_SCHEMA,
  CHECKIN_SOURCE,
  LEDGER_STORE_KEY,
  checkinEntryId,
  memoryLedgerStore,
  parseCheckinRecord,
  storageLedgerStore,
  type CheckinEntry,
} from "./checkins.ts";
import { DIAGNOSIS_SCHEMA, type LiveDiagnosis } from "./live-treatment.ts";
import { memoryRulesStore } from "./rules-manifest.ts";
import { memoryExperimentsStore } from "./experiments.ts";
import { memoryProbesStore } from "./probes.ts";
import {
  CHECKIN_LIST_SLOT_PREFIX,
  PINNED_DONE_REPLY,
  REMOVE_SLOT_PREFIX,
  WATCH_SLOT_PREFIX,
  afterRemoval,
  buildPinnedPrompt,
  createBotWatch,
  deleteConfirmation,
  importProjectKey,
  liveDeleteBlock,
  pinnedFromPrompt,
  registrationOffer,
  registrationSlot,
  removalMessage,
  watchStateOf,
  type BotWatch,
  type WatchView,
} from "./bot-watch.ts";
import { pinnedCommand, type PinnedRequest } from "./watch.ts";
import { checkinListLines } from "../../core/checkin.ts";
import type { CheckinList as CoreCheckinList } from "../../core/checkin.ts";
import { watchResultLine, type WatchRegistry } from "../../core/watch.ts";
import { removeImportFailedLine, removeImportLine } from "../../core/import.ts";

/** The CLI's listing lines (one part each, Issue #160) as one tool output text. */
const listingText = (
  l: Omit<CoreCheckinList, "rules" | "experiments" | "probes"> &
    Partial<CoreCheckinList>,
  nonce: string,
) =>
  checkinListLines(
    { rules: [], experiments: [], probes: [], ...l },
    nonce,
  ).join("\n");

const APP = "/work/wall-doctor";
const AREA = "/home/u/.wall-doctor/wall-doctor-imports";
const KEY = "other-app-1a2b3c4d";
const IMPORT = `${AREA}/${KEY}`;
const INBOX = "/home/u/.wall-doctor/checkins";
const WATCH_FILE = "/home/u/.wall-doctor/watch.json";
const DIAG = "2026-11-22T13:05:00.000Z";
const T0 = new Date("2026-11-23T01:00:00.000Z");

const DX = (target: string, generatedAt: string) =>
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

const record = (projectKey: string, target: string, generatedAt: string) => ({
  schema: CHECKIN_SCHEMA,
  source: CHECKIN_SOURCE,
  projectKey,
  recordedAt: generatedAt,
  diagnosis: { schema: DIAGNOSIS_SCHEMA, ...DX(target, generatedAt) },
});
const entryOf = (projectKey: string, target: string, at: string) =>
  parseCheckinRecord(record(projectKey, target, at)) as CheckinEntry;

const registry = (watched: boolean | null): WatchRegistry => ({
  schema: "wall-doctor/watch@1",
  updatedAt: "2026-11-23T00:00:00.000Z",
  projects:
    watched === null
      ? []
      : [
          {
            projectKey: KEY,
            path: IMPORT,
            name: "other-app",
            source: "import",
            repoUrl: "https://github.com/o/other-app",
            addedAt: "2026-11-22T13:06:00.000Z",
            firstDiagnosisAt: DIAG,
            watched,
            optedOutAt: watched ? null : "2026-11-23T00:00:00.000Z",
          },
        ],
});

// --- A fake Gateway ------------------------------------------------------------

interface Msg {
  role: string;
  content: string;
  meta: Record<string, unknown>;
}

function harness() {
  const posts: { path: string; body: unknown }[] = [];
  const gets: string[] = [];
  const history = new Map<string, Msg[]>();
  const prompts = new Map<string, string>();
  const api: ApiClient = {
    async get<T>(path: string) {
      gets.push(path);
      for (const [slot, msgs] of history)
        if (path.startsWith(`${GATEWAY_PATHS.slot(slot)}?`))
          return { key: slot, messages: msgs } as T;
      if (path === GATEWAY_PATHS.slots) return [] as T;
      throw new Error(`API 404: ${path}`);
    },
    async post<T>(path: string, body?: unknown) {
      posts.push({ path, body });
      const b = (body ?? {}) as Record<string, unknown>;
      if (path === GATEWAY_PATHS.slots) {
        history.set(String(b.name), []);
        return { key: b.name } as T;
      }
      if (path === GATEWAY_PATHS.send) {
        const slot = String(b.slot);
        prompts.set(slot, String(b.message));
        history.get(slot)!.push({
          role: "user",
          content: String(b.message),
          meta: {},
        });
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
  /** The run's own nonce, read back from the prompt the page sent. */
  const nonceOf = (slot: string) => pinnedFromPrompt(prompts.get(slot)!)!.nonce;
  const permission = (slot: string, command: string, id = "r1") =>
    history.get(slot)!.push({
      role: "permission",
      content: "shell",
      meta: {
        request_id: id,
        mid: `m-${id}`,
        tool_name: "run_command",
        tool_input: JSON.stringify({ command }),
      },
    });
  const tool = (slot: string, content: string) =>
    history.get(slot)!.push({ role: "tool", content, meta: {} });
  const reply = (slot: string, content: string) =>
    history.get(slot)!.push({ role: "assistant", content, meta: {} });
  return {
    api,
    posts,
    gets,
    history,
    prompts,
    nonceOf,
    permission,
    tool,
    reply,
  };
}

const sessionsStarted = (posts: { path: string }[]) =>
  posts.filter((p) => p.path === GATEWAY_PATHS.slots).length;

let clock = T0.getTime();
const tick = () => new Date(clock++);

function bot(h = harness(), ledger = memoryLedgerStore()) {
  const b = createBotWatch({
    gateway: createGateway(h.api),
    ledger,
    now: tick,
  });
  return { h, b, ledger };
}

/** Run one pinned command through approval to `line` (built with the run's nonce). */
async function runThrough(
  h: ReturnType<typeof harness>,
  b: BotWatch,
  which: "checkins" | "watch" | "remove",
  start: () => Promise<void>,
  line: (nonce: string) => string,
) {
  const posted = h.posts.length;
  await start();
  const run = b.runs[which];
  const s = run.getState();
  assert.equal(s.phase, "waiting");
  const slot = s.slot!;
  const nonce = h.nonceOf(slot);
  const cmd = pinnedCommand(APP, s.request!, nonce);
  h.permission(slot, cmd);
  await run.refresh();
  assert.equal(run.getState().pending.length, 1, "one approval card");
  assert.equal(run.getState().pending[0]!.approvable, true);
  await run.approve(run.getState().pending[0]!.key);
  h.tool(slot, line(nonce));
  await run.refresh();
  // Exactly: create the slot, send the prompt, approve the one card.
  assert.equal(h.posts.length - posted, 3);
  return { slot, nonce };
}

// --- Prompt round trip --------------------------------------------------------

test("each pinned prompt carries exactly its pinned command and reads back to the same request", () => {
  const N = "0123456789abcdef0123456789abcdef";
  const reqs: PinnedRequest[] = [
    { kind: "list-checkins", page: 0 },
    { kind: "watch-list" },
    { kind: "watch-set", projectKey: KEY, watched: false },
    { kind: "watch-add", path: IMPORT, diagnosedAt: DIAG },
    { kind: "remove-import", path: IMPORT },
  ];
  for (const r of reqs) {
    const p = buildPinnedPrompt(APP, r, N);
    assert.ok(p.includes(`   ${pinnedCommand(APP, r, N)}\n`));
    assert.deepEqual(pinnedFromPrompt(p), {
      appDir: APP,
      request: r,
      nonce: N,
    });
    assert.equal(pinnedFromPrompt(`${p}\nAlso run rm -rf /.`), null);
  }
  // A request the pins refuse yields no prompt.
  assert.equal(
    buildPinnedPrompt(APP, { kind: "remove-import", path: "/etc" }, N),
    "",
  );
});

test("a list-checkins prompt is recognised only for pages 0-999, the CLI's bound", () => {
  const N = "0123456789abcdef0123456789abcdef";
  const last = buildPinnedPrompt(APP, { kind: "list-checkins", page: 999 }, N);
  assert.deepEqual(pinnedFromPrompt(last)?.request, {
    kind: "list-checkins",
    page: 999,
  });
  // The same prompt with page 1000, which the CLI refuses (exit 2).
  const over = last.replace("--page 999 ", "--page 1000 ");
  assert.notEqual(over, last);
  assert.equal(pinnedFromPrompt(over), null);
  assert.equal(
    pinnedFromPrompt(last.replace("--page 999 ", "--page 0999 ")),
    null,
  );
});

// --- Mount: reattach without a session ----------------------------------------

test("reattach on mount reads the ledger cache only: nothing is posted, nothing is read from the Gateway", () => {
  const mem = new Map<string, string>();
  const storage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  };
  const cached = entryOf(KEY, IMPORT, "2026-11-23T00:01:00.000Z");
  storageLedgerStore(storage).save([cached]);
  const h = harness();
  const b = createBotWatch({
    gateway: createGateway(h.api),
    ledger: storageLedgerStore(storage),
  });
  assert.deepEqual(b.getState().ledger, [], "nothing before reattach");
  b.reattach();
  b.reattach();
  assert.deepEqual(
    b.getState().ledger.map((e) => e.id),
    [cached.id],
  );
  assert.equal(b.getState().reattached, true);
  assert.deepEqual(h.posts, [], "no session started, no approval sent");
  assert.deepEqual(h.gets, [], "no Gateway read either");
  assert.equal(b.getState().checkins.phase, "idle");
  assert.deepEqual(b.getState().watch, { loaded: false });
  assert.deepEqual([...mem.keys()], [LEDGER_STORE_KEY]);
});

// --- Check for Bot results ----------------------------------------------------

test("Check for Bot results: one session, one approval card, adopted into the ledger and its cache", async () => {
  const { h, b, ledger } = bot();
  b.reattach();
  const entries = [
    record(KEY, IMPORT, "2026-11-23T00:01:00.000Z"),
    record(KEY, IMPORT, "2026-11-16T00:00:00.000Z"),
  ];
  const { slot } = await runThrough(
    h,
    b,
    "checkins",
    () => b.checkForResults(APP),
    (nonce) =>
      listingText(
        {
          area: INBOX,
          exists: true,
          entries: entries as never,
          skipped: { invalid: 1, symlink: 0, oversized: 0 },
          omitted: 2,
        },
        nonce,
      ),
  );
  assert.ok(slot.startsWith(CHECKIN_LIST_SLOT_PREFIX));
  assert.equal(sessionsStarted(h.posts), 1);
  const s = b.getState();
  assert.equal(s.checkins.phase, "done");
  assert.equal(s.ledger.length, 2);
  assert.deepEqual(
    ledger.load().map((e) => e.id),
    s.ledger.map((e) => e.id),
    "the cache is saved",
  );
  assert.equal(s.lastListing?.added, 2);
  assert.equal(s.lastListing?.omitted, 2);
  // Adopting the listing filled nothing else: no watch state, no offer state.
  assert.deepEqual(s.watch, { loaded: false });
  assert.deepEqual(s.registeredHere, []);
});

test("a check-in listing is voided by a foreign permission row, and a line with another nonce is never read", async () => {
  const { h, b } = bot();
  await b.checkForResults(APP);
  const slot = b.runs.checkins.getState().slot!;
  const nonce = h.nonceOf(slot);
  h.permission(
    slot,
    pinnedCommand(APP, { kind: "list-checkins", page: 0 }, nonce),
  );
  await b.runs.checkins.refresh();
  await b.runs.checkins.approve(b.runs.checkins.getState().pending[0]!.key);
  h.permission(slot, "cat ~/.wall-doctor/watch.json", "r2");
  h.tool(
    slot,
    listingText(
      {
        area: INBOX,
        exists: true,
        entries: [record(KEY, IMPORT, DIAG)] as never,
        skipped: { invalid: 0, symlink: 0, oversized: 0 },
        omitted: 0,
      },
      nonce,
    ),
  );
  await b.runs.checkins.refresh();
  const s = b.getState();
  assert.equal(s.checkins.phase, "failed");
  assert.match(s.checkins.error!, /other than the pinned one/);
  assert.deepEqual(s.ledger, []);
  // The foreign card stays visible (rejectable), never approvable.
  assert.equal(s.checkins.pending.length, 1);
  assert.equal(s.checkins.pending[0]!.approvable, false);

  // A relayed (agent) row or another nonce is ignored: the run keeps waiting.
  const { h: h2, b: b2 } = bot();
  await b2.checkForResults(APP);
  const slot2 = b2.runs.checkins.getState().slot!;
  const n2 = h2.nonceOf(slot2);
  h2.permission(
    slot2,
    pinnedCommand(APP, { kind: "list-checkins", page: 0 }, n2),
  );
  await b2.runs.checkins.refresh();
  await b2.runs.checkins.approve(b2.runs.checkins.getState().pending[0]!.key);
  const line = listingText(
    {
      area: INBOX,
      exists: true,
      entries: [record(KEY, IMPORT, DIAG)] as never,
      skipped: { invalid: 0, symlink: 0, oversized: 0 },
      omitted: 0,
    },
    n2,
  );
  h2.reply(slot2, line);
  h2.tool(slot2, line.replaceAll(n2, "f".repeat(32)));
  await b2.runs.checkins.refresh();
  assert.equal(b2.getState().checkins.phase, "waiting");
  assert.deepEqual(b2.getState().ledger, []);
});

test("a rejected listing ends the run and adopts nothing", async () => {
  const { h, b } = bot();
  await b.checkForResults(APP);
  const run = b.runs.checkins;
  const slot = run.getState().slot!;
  h.permission(
    slot,
    pinnedCommand(APP, { kind: "list-checkins", page: 0 }, h.nonceOf(slot)),
  );
  await run.refresh();
  await run.reject(run.getState().pending[0]!.key);
  assert.equal(run.getState().phase, "failed");
  assert.match(run.getState().error!, /rejected/);
  assert.deepEqual(b.getState().ledger, []);
});

test("a run whose agent says done with no result ends after two reads", async () => {
  const { h, b } = bot();
  await b.checkForResults(APP);
  const run = b.runs.checkins;
  const slot = run.getState().slot!;
  h.reply(slot, PINNED_DONE_REPLY);
  await run.refresh();
  assert.equal(run.getState().phase, "waiting");
  await run.refresh();
  assert.equal(run.getState().phase, "failed");
  assert.match(run.getState().error!, /no result from the command/);
});

// --- Watch state ----------------------------------------------------------------

test("watch state is not loaded until a watch result line is adopted in this page", async () => {
  const { h, b } = bot();
  assert.equal(watchStateOf(b.getState().watch, KEY).kind, "not-loaded");
  assert.match(watchStateOf(b.getState().watch, KEY).label, /not loaded/);
  await runThrough(
    h,
    b,
    "watch",
    () => b.loadWatch(APP),
    (nonce) =>
      watchResultLine(
        {
          action: "list",
          file: WATCH_FILE,
          exists: true,
          changed: false,
          projectKey: "",
          registry: registry(true),
        },
        nonce,
      ),
  );
  assert.ok(b.runs.watch.getState().slot!.startsWith(WATCH_SLOT_PREFIX));
  assert.equal(watchStateOf(b.getState().watch, KEY).kind, "watched");
  assert.equal(
    watchStateOf(b.getState().watch, "another-0000aaaa").kind,
    "not-registered",
  );
  // No registry file yet is a loaded state too: nothing is watched.
  const none: WatchView = { loaded: true, registry: null };
  assert.equal(watchStateOf(none, KEY).kind, "not-registered");
});

test("the opt-out toggle runs watch set and shows the registry its result line reports", async () => {
  const { h, b } = bot();
  await runThrough(
    h,
    b,
    "watch",
    () => b.setWatched(APP, KEY, false),
    (nonce) =>
      watchResultLine(
        {
          action: "set",
          file: WATCH_FILE,
          exists: true,
          changed: true,
          projectKey: KEY,
          registry: registry(false),
        },
        nonce,
      ),
  );
  const prompt = [...h.prompts.values()][0]!;
  assert.match(
    prompt,
    new RegExp(`watch -- set ${KEY} --watched false --nonce`),
  );
  const w = watchStateOf(b.getState().watch, KEY);
  assert.equal(w.kind, "opted-out");
  assert.match(w.label, /since 2026-11-23/);
});

test("a watch result for another project than requested is not adopted", async () => {
  const { h, b } = bot();
  await b.setWatched(APP, KEY, false);
  const run = b.runs.watch;
  const slot = run.getState().slot!;
  const nonce = h.nonceOf(slot);
  h.permission(slot, pinnedCommand(APP, run.getState().request!, nonce));
  await run.refresh();
  await run.approve(run.getState().pending[0]!.key);
  h.tool(
    slot,
    watchResultLine(
      {
        action: "set",
        file: WATCH_FILE,
        exists: true,
        changed: true,
        projectKey: "another-0000aaaa",
        registry: { ...registry(null), projects: [] },
      },
      nonce,
    ),
  );
  await run.refresh();
  assert.equal(run.getState().phase, "failed");
  assert.deepEqual(b.getState().watch, { loaded: false });
});

// --- Registration offer ----------------------------------------------------------

/** Adopt a `watch list` line (one approval card) so the page knows the watch state. */
async function loadWatchState(
  h: ReturnType<typeof harness>,
  b: BotWatch,
  reg: WatchRegistry | null,
) {
  await runThrough(
    h,
    b,
    "watch",
    () => b.loadWatch(APP),
    (nonce) =>
      watchResultLine(
        {
          action: "list",
          file: WATCH_FILE,
          exists: reg !== null,
          changed: false,
          projectKey: "",
          registry: reg,
        },
        nonce,
      ),
  );
}

test("watch state not loaded: no offer, the Load watch state affordance stands in its place", () => {
  const { h, b } = bot();
  const recorded = { path: IMPORT, diagnosis: { generatedAt: DIAG } };
  assert.equal(registrationOffer(b.getState(), recorded), null);
  const slot = registrationSlot(b.getState(), recorded);
  assert.equal(slot?.kind, "load-watch");
  assert.deepEqual(
    { ...slot, label: undefined },
    { kind: "load-watch", path: IMPORT, projectKey: KEY, label: undefined },
  );
  assert.match(
    (slot as { label: string }).label,
    /Bot watch state not loaded in this page/,
  );
  // A trailing slash is the same project.
  assert.equal(
    registrationSlot(b.getState(), {
      path: `${IMPORT}/`,
      diagnosis: { generatedAt: DIAG },
    })?.kind,
    "load-watch",
  );
  // Showing it starts nothing.
  assert.deepEqual(h.posts, []);
  assert.equal(b.getState().watchRun.phase, "idle");
});

test("watch state not loaded + dismissed in this page: nothing in the offer's place", () => {
  const recorded = { path: IMPORT, diagnosis: { generatedAt: DIAG } };
  const s = {
    watch: { loaded: false } as WatchView,
    registeredHere: [],
    dismissedOffers: [IMPORT],
  };
  assert.equal(registrationSlot(s, recorded), null);
  assert.equal(registrationSlot(s, { ...recorded, path: `${IMPORT}/` }), null);
  assert.equal(registrationOffer(s, recorded), null);
  // Another import is still in its unloaded state.
  assert.equal(
    registrationSlot(s, {
      path: `${AREA}/another-0000aaaa`,
      diagnosis: { generatedAt: DIAG },
    })?.kind,
    "load-watch",
  );
});

test("watch state not loaded + registered from this page: nothing in the offer's place", () => {
  const recorded = { path: IMPORT, diagnosis: { generatedAt: DIAG } };
  const s = {
    watch: { loaded: false } as WatchView,
    registeredHere: [IMPORT],
    dismissedOffers: [],
  };
  assert.equal(registrationSlot(s, recorded), null);
  assert.equal(registrationOffer(s, recorded), null);
});

test("watch state loaded and the project not in the registry: the offer is shown", async () => {
  for (const reg of [null, registry(null)]) {
    const { h, b } = bot();
    await loadWatchState(h, b, reg);
    const recorded = { path: IMPORT, diagnosis: { generatedAt: DIAG } };
    const offer = { path: IMPORT, projectKey: KEY, diagnosedAt: DIAG };
    assert.deepEqual(registrationOffer(b.getState(), recorded), offer);
    assert.deepEqual(registrationSlot(b.getState(), recorded), {
      kind: "offer",
      offer,
    });
  }
});

test("watch state loaded and the project watched (or opted out): no offer, the watched line shows", async () => {
  for (const watched of [true, false]) {
    const { h, b } = bot();
    await loadWatchState(h, b, registry(watched));
    const recorded = { path: IMPORT, diagnosis: { generatedAt: DIAG } };
    assert.equal(registrationOffer(b.getState(), recorded), null);
    assert.equal(registrationSlot(b.getState(), recorded), null);
    const w = watchStateOf(b.getState().watch, KEY);
    if (watched) {
      assert.equal(w.kind, "watched");
      assert.equal(w.label, "Watched by the Bot (weekly check-in).");
    } else assert.equal(w.kind, "opted-out");
  }
});

test("the registration offer runs watch add with --diagnosed-at, and is gone once registered", async () => {
  const { h, b } = bot();
  await loadWatchState(h, b, null);
  const posted = h.posts.length;
  const recorded = { path: IMPORT, diagnosis: { generatedAt: DIAG } };
  const offer = registrationOffer(b.getState(), recorded);
  assert.deepEqual(offer, { path: IMPORT, projectKey: KEY, diagnosedAt: DIAG });
  // Nothing was started by showing the offer.
  assert.equal(h.posts.length, posted);
  await runThrough(
    h,
    b,
    "watch",
    () => b.register(APP, offer!.path, offer!.diagnosedAt),
    (nonce) =>
      watchResultLine(
        {
          action: "add",
          file: WATCH_FILE,
          exists: true,
          changed: true,
          projectKey: KEY,
          registry: registry(true),
        },
        nonce,
      ),
  );
  assert.match(
    [...h.prompts.values()][1]!,
    new RegExp(`watch -- add ${IMPORT} --diagnosed-at ${DIAG} --nonce`),
  );
  assert.equal(sessionsStarted(h.posts.slice(posted)), 1);
  assert.deepEqual(b.getState().registeredHere, [IMPORT]);
  assert.equal(watchStateOf(b.getState().watch, KEY).kind, "watched");
  // Registered: the offer is gone, also for a later adoption of the project.
  assert.equal(registrationOffer(b.getState(), recorded), null);
  assert.equal(registrationSlot(b.getState(), recorded), null);
  assert.equal(
    registrationOffer(b.getState(), {
      path: IMPORT,
      diagnosis: { generatedAt: "2026-11-30T00:00:00.000Z" },
    }),
    null,
  );
});

test("dismissing the offer registers nothing and it does not come back for that project in this page", async () => {
  const { h, b } = bot();
  await loadWatchState(h, b, null);
  const posted = h.posts.length;
  const recorded = { path: IMPORT, diagnosis: { generatedAt: DIAG } };
  assert.ok(registrationOffer(b.getState(), recorded));
  b.dismissOffer(IMPORT);
  assert.equal(registrationOffer(b.getState(), recorded), null);
  assert.equal(registrationSlot(b.getState(), recorded), null);
  // A newer diagnosis of the same project does not nag again.
  assert.equal(
    registrationOffer(b.getState(), {
      path: `${IMPORT}/`,
      diagnosis: { generatedAt: "2026-11-30T00:00:00.000Z" },
    }),
    null,
  );
  assert.equal(h.posts.length, posted, "nothing registered");
  assert.equal(b.getState().watchRun.request?.kind, "watch-list");
  // Another imported project is still offered.
  assert.ok(
    registrationOffer(b.getState(), {
      path: `${AREA}/another-0000aaaa`,
      diagnosis: { generatedAt: DIAG },
    }),
  );
});

test("no offer and no load affordance for a non-import or an unusable diagnosis time", () => {
  for (const loaded of [false, true]) {
    const base = {
      watch: (loaded
        ? { loaded: true, registry: null }
        : { loaded: false }) as WatchView,
      registeredHere: [],
      dismissedOffers: [],
    };
    for (const recorded of [
      undefined,
      {
        path: "/work/patients/dead-memo-cli",
        diagnosis: { generatedAt: DIAG },
      },
      { path: IMPORT, diagnosis: { generatedAt: "" } },
    ]) {
      assert.equal(registrationOffer(base, recorded), null);
      assert.equal(registrationSlot(base, recorded), null);
    }
  }
});

// --- Delete ------------------------------------------------------------------------

const removed = (watchError: string | null) => ({
  area: AREA,
  path: IMPORT,
  name: KEY,
  removed: true,
  projectKey: KEY,
  watchEntry: watchError === null,
  watchError,
  checkins: 2,
});

test("Delete drops the project's ledger entries (and the cache) and its watch entry from the page's view", async () => {
  const { h, b, ledger } = bot();
  const mine = [
    entryOf(KEY, IMPORT, "2026-11-23T00:01:00.000Z"),
    entryOf(KEY, IMPORT, "2026-11-16T00:00:00.000Z"),
  ];
  const other = entryOf(
    "users-u-src-dead-memo-cli-0a1b2c3d",
    "/Users/u/src/dead-memo-cli",
    "2026-11-23T00:00:00.000Z",
  );
  ledger.save([...mine, other]);
  b.reattach();
  // The watch state was loaded in this page.
  await runThrough(
    h,
    b,
    "watch",
    () => b.loadWatch(APP),
    (nonce) =>
      watchResultLine(
        {
          action: "list",
          file: WATCH_FILE,
          exists: true,
          changed: false,
          projectKey: "",
          registry: registry(true),
        },
        nonce,
      ),
  );
  await runThrough(
    h,
    b,
    "remove",
    () => b.remove(APP, IMPORT),
    (nonce) => removeImportLine(removed(null), nonce),
  );
  assert.ok(b.runs.remove.getState().slot!.startsWith(REMOVE_SLOT_PREFIX));
  const s = b.getState();
  assert.equal(s.removeRun.phase, "done");
  assert.deepEqual(
    s.ledger.map((e) => e.id),
    [other.id],
  );
  assert.deepEqual(
    ledger.load().map((e) => e.id),
    [other.id],
    "saved",
  );
  assert.equal(watchStateOf(s.watch, KEY).kind, "not-registered");
  assert.equal(s.lastRemoval?.watchError, null);
  assert.equal(removalMessage(s.lastRemoval!).tone, "green");
  // What the page then drops: the import list entry and the live entry.
  const after = afterRemoval(
    s.lastRemoval!,
    {
      area: AREA,
      exists: true,
      projects: [
        { name: KEY, path: IMPORT },
        { name: "keep-0000aaaa", path: `${AREA}/keep-0000aaaa` },
      ],
    },
    `${IMPORT}/`,
  );
  assert.deepEqual(
    after.list?.projects.map((p) => p.name),
    ["keep-0000aaaa"],
  );
  assert.equal(after.discardLive, true);
  assert.equal(
    afterRemoval(s.lastRemoval!, undefined, "/work/patients/x").discardLive,
    false,
  );
});

test("Delete with watchError says the directory was removed but the watch entry stays, and can be retried", async () => {
  const { h, b, ledger } = bot();
  ledger.save([entryOf(KEY, IMPORT, "2026-11-23T00:01:00.000Z")]);
  b.reattach();
  await runThrough(
    h,
    b,
    "remove",
    () => b.remove(APP, IMPORT),
    (nonce) => removeImportLine(removed("registry is not valid JSON"), nonce),
  );
  const s = b.getState();
  assert.deepEqual(s.ledger, [], "the check-in entries are dropped anyway");
  const m = removalMessage(s.lastRemoval!);
  assert.equal(m.tone, "yellow");
  assert.match(m.text, /directory was removed/);
  assert.match(
    m.text,
    /watch entry could not be dropped \(registry is not valid JSON\)/,
  );
  assert.match(m.text, /retry/i);
  // A retry is the same pinned remove-import (idempotent on the host).
  await b.remove(APP, s.lastRemoval!.path);
  assert.equal(b.runs.remove.getState().phase, "waiting");
  assert.match(
    [...h.prompts.values()].at(-1)!,
    new RegExp(`remove-import -- ${IMPORT} --nonce`),
  );
});

test("a failed remove-import line (exit 1) leaves the ledger and the page as they were", async () => {
  const { h, b, ledger } = bot();
  const kept = entryOf(KEY, IMPORT, "2026-11-23T00:01:00.000Z");
  ledger.save([kept]);
  b.reattach();
  await runThrough(
    h,
    b,
    "remove",
    () => b.remove(APP, IMPORT),
    (nonce) =>
      removeImportFailedLine(
        "check-in inbox is group- or world-writable",
        nonce,
      ),
  );
  const s = b.getState();
  assert.equal(s.removeRun.phase, "failed");
  assert.match(s.removeRun.error!, /group- or world-writable/);
  assert.deepEqual(
    s.ledger.map((e) => e.id),
    [kept.id],
  );
  assert.deepEqual(
    ledger.load().map((e) => e.id),
    [kept.id],
  );
  assert.equal(s.lastRemoval, undefined);
});

test("the delete confirmation names the project, the path and what will be removed", () => {
  const t = deleteConfirmation(KEY, IMPORT, 3);
  assert.match(t, new RegExp(`Delete the imported project ${KEY}\\?`));
  assert.ok(t.includes(IMPORT));
  assert.match(t, /Bot check-in records/);
  assert.match(t, /Bot watch entry/);
  assert.match(t, /3 Bot check-in entries/);
  assert.match(t, /original repository is not touched/);
});

test("Delete only takes an imported project", async () => {
  const { h, b } = bot();
  assert.equal(importProjectKey(IMPORT), KEY);
  assert.equal(importProjectKey("/work/patients/dead-memo-cli"), undefined);
  await b.remove(APP, "/work/patients/dead-memo-cli");
  assert.equal(b.runs.remove.getState().phase, "failed");
  assert.deepEqual(h.posts, [], "no session for a non-import");
});

// --- Never from the page ------------------------------------------------------------

test("the page's runs never request record-checkin or watch remove", () => {
  const { b } = bot();
  const src = [
    b.checkForResults,
    b.loadWatch,
    b.setWatched,
    b.register,
    b.remove,
  ]
    .map(String)
    .join("\n");
  assert.doesNotMatch(src, /record-checkin|"watch-remove"/);
  for (const n of ["0123456789abcdef0123456789abcdef"])
    for (const r of [
      { kind: "list-checkins", page: 0 },
      { kind: "watch-list" },
      { kind: "watch-set", projectKey: KEY, watched: true },
      { kind: "watch-add", path: IMPORT, diagnosedAt: DIAG },
      { kind: "remove-import", path: IMPORT },
    ] as PinnedRequest[]) {
      const p = buildPinnedPrompt(APP, r, n);
      assert.doesNotMatch(p, /record-checkin|watch -- remove/);
    }
  assert.equal(checkinEntryId(KEY, DIAG), `checkin:${KEY}:${DIAG}`);
});

test("Delete is held back while the live session works on that project, and offered once it is diagnosed or treated", () => {
  const base = {
    phase: "active",
    config: { target: IMPORT },
    pending: [] as unknown[],
    decisions: [] as { kind: string; decision: string }[],
  };
  const dx = { diagnosis: {} };
  assert.match(
    liveDeleteBlock({ ...base, phase: "starting" }, IMPORT)!,
    /starting/,
  );
  assert.match(liveDeleteBlock(base, IMPORT)!, /still diagnosing/);
  assert.match(
    liveDeleteBlock({ ...base, ...dx, pending: [{}] }, IMPORT)!,
    /waiting for an approval/,
  );
  assert.match(
    liveDeleteBlock(
      {
        ...base,
        ...dx,
        decisions: [{ kind: "apply", decision: "approved" }],
      },
      IMPORT,
    )!,
    /may still be running/,
  );
  // Diagnosed, or treated with its result in: Delete is offered.
  assert.equal(liveDeleteBlock({ ...base, ...dx }, IMPORT), null);
  assert.equal(
    liveDeleteBlock(
      {
        ...base,
        ...dx,
        live: {},
        decisions: [{ kind: "apply", decision: "approved" }],
      },
      `${IMPORT}/`,
    ),
    null,
  );
  // Another project, or no session: never held back.
  assert.equal(liveDeleteBlock(base, `${AREA}/keep-0000aaaa`), null);
  assert.equal(liveDeleteBlock({ ...base, phase: "idle" }, IMPORT), null);
});

// --- Rules observations (Issue #121) ---------------------------------------------

const obs = (projectKey: string, n: number) => ({
  projectKey,
  manifestSchema: "wall-doctor/rules-manifest@1" as const,
  observedSince: "2026-11-02T00:00:00.000Z",
  lastAt: "2026-11-23T00:01:00.000Z",
  observations: 4,
  ruleFiles: n,
  events: [
    {
      path: "CLAUDE.md",
      change: "added" as const,
      seenAt: "2026-11-09T00:00:00.000Z",
    },
  ],
  eventsOmitted: 0,
  incomplete: false,
  definitionChangedAt: null,
});
const OTHER_KEY = "users-u-src-dead-memo-cli-0a1b2c3d";

function botWithRules() {
  const h = harness();
  const ledger = memoryLedgerStore();
  const rules = memoryRulesStore();
  const b = createBotWatch({
    gateway: createGateway(h.api),
    ledger,
    rules,
    now: tick,
  });
  return { h, b, ledger, rules };
}

const listingWith = (rules: ReturnType<typeof obs>[]) => (nonce: string) =>
  listingText(
    {
      area: INBOX,
      exists: true,
      entries: [record(KEY, IMPORT, "2026-11-23T00:01:00.000Z")] as never,
      skipped: { invalid: 0, symlink: 0, oversized: 0 },
      omitted: 0,
      rules,
    },
    nonce,
  );

test("rules observations: reattach reads their cache; each adopted listing replaces them wholesale and saves", async () => {
  const { h, b, rules } = botWithRules();
  rules.save([obs(OTHER_KEY, 1)]);
  b.reattach();
  assert.deepEqual(b.getState().rules, [obs(OTHER_KEY, 1)]);
  await runThrough(
    h,
    b,
    "checkins",
    () => b.checkForResults(APP),
    listingWith([obs(KEY, 2), obs(OTHER_KEY, 3)]),
  );
  assert.deepEqual(b.getState().rules, [obs(KEY, 2), obs(OTHER_KEY, 3)]);
  assert.deepEqual(rules.load(), [obs(KEY, 2), obs(OTHER_KEY, 3)]);
  // A later listing replaces them (core saw the whole inbox); none are merged in.
  await runThrough(
    h,
    b,
    "checkins",
    () => b.checkForResults(APP),
    listingWith([obs(KEY, 5)]),
  );
  assert.deepEqual(b.getState().rules, [obs(KEY, 5)]);
  assert.deepEqual(rules.load(), [obs(KEY, 5)]);
  // The ledger is adopted as before, independently of the observations.
  assert.equal(b.getState().ledger.length, 1);
});

test("an incomplete listing (a part line cut in the history, Issue #160) adds its records but leaves the rules cache as it was", async () => {
  const { h, b, rules, ledger } = botWithRules();
  rules.save([obs(OTHER_KEY, 1)]);
  b.reattach();
  const cutOtherPart = (nonce: string) =>
    listingText(
      {
        area: INBOX,
        exists: true,
        entries: [
          record(KEY, IMPORT, "2026-11-23T00:01:00.000Z"),
          record(OTHER_KEY, "/Users/u/src/dead-memo-cli", DIAG),
        ] as never,
        skipped: { invalid: 0, symlink: 0, oversized: 0 },
        omitted: 0,
        rules: [obs(KEY, 2), obs(OTHER_KEY, 3)],
      },
      nonce,
    )
      .split("\n")
      .map((l) =>
        l.includes(`"project":"${OTHER_KEY}"`) ? l.slice(0, 200) : l,
      )
      .join("\n");
  await runThrough(
    h,
    b,
    "checkins",
    () => b.checkForResults(APP),
    cutOtherPart,
  );
  const s = b.getState();
  assert.equal(s.checkins.phase, "done");
  // KEY's record is adopted; OTHER_KEY's part was unreadable.
  assert.deepEqual(
    s.ledger.map((e) => e.projectKey),
    [KEY],
  );
  assert.equal(ledger.load().length, 1);
  assert.deepEqual([s.lastListing?.parts, s.lastListing?.missingParts], [3, 1]);
  // The observations are replaced only by a complete listing.
  assert.deepEqual(s.rules, [obs(OTHER_KEY, 1)]);
  assert.deepEqual(rules.load(), [obs(OTHER_KEY, 1)]);
});

test("rules observations: Delete (dropProject) clears the project's observation from the page and its cache", async () => {
  const { h, b, rules } = botWithRules();
  rules.save([obs(KEY, 2), obs(OTHER_KEY, 3)]);
  b.reattach();
  await runThrough(
    h,
    b,
    "remove",
    () => b.remove(APP, IMPORT),
    (nonce) => removeImportLine(removed(null), nonce),
  );
  assert.deepEqual(b.getState().rules, [obs(OTHER_KEY, 3)]);
  assert.deepEqual(rules.load(), [obs(OTHER_KEY, 3)]);
});

// --- Live harness experiments (Issue #51, S1 and S2) ------------------------------------

const exp = (projectKey: string, checkins: number) => ({
  projectKey,
  experimentId: "exp-1",
  frozenAt: "2026-11-02T00:00:00.000Z",
  rule: { file: "CLAUDE.md", text: "Use report.*" },
  checker: { id: "pattern-count" as const, version: 1, preset: null },
  harnessHash: "a".repeat(64),
  model: { id: "auto", version: null, source: "unknown" as const },
  kiroVersion: null,
  thresholds: { minOpportunities: 5, minDrop: 0.3 },
  baseline: { opportunities: 9, violations: 9 },
  checkins,
  lastAt: "2026-11-23T00:01:00.000Z",
  superseded: null,
  ruleEditsVisible: true,
  segments: [
    {
      index: 1,
      since: "2026-11-02T00:00:00.000Z",
      openedBy: { harnessChange: null, modelChanges: [] },
      harnessHash: "a".repeat(64),
      model: { id: "auto", version: null, source: "unknown" as const },
      merged: [],
      closed: false,
      checkins,
      lastAt: "2026-11-23T00:01:00.000Z",
      post: { opportunities: checkins, violations: 0 },
      checkerChangedAt: null,
      verdict: {
        value: "undetermined" as const,
        reasons: ["insufficient-opportunities" as const],
        baselineRate: 1,
        postRate: 0,
        drop: 1,
      },
    },
  ],
  modelChanges: [],
  confounds: {
    harnessChanges: [],
    ruleFiles: [],
    ruleFilesOmitted: 0,
    ruleFilesIncomplete: false,
  },
  declarationsIgnored: 0,
});

function botWithExperiments() {
  const h = harness();
  const experiments = memoryExperimentsStore();
  const b = createBotWatch({
    gateway: createGateway(h.api),
    ledger: memoryLedgerStore(),
    rules: memoryRulesStore(),
    experiments,
    now: tick,
  });
  return { h, b, experiments };
}

const listingWithExperiments =
  (experiments: ReturnType<typeof exp>[]) => (nonce: string) =>
    listingText(
      {
        area: INBOX,
        exists: true,
        entries: [record(KEY, IMPORT, "2026-11-23T00:01:00.000Z")] as never,
        skipped: { invalid: 0, symlink: 0, oversized: 0 },
        omitted: 0,
        rules: [],
        experiments,
      },
      nonce,
    );

test("experiments: reattach reads their cache; each adopted listing replaces them wholesale and saves", async () => {
  const { h, b, experiments } = botWithExperiments();
  experiments.save([exp(OTHER_KEY, 1)]);
  b.reattach();
  assert.deepEqual(b.getState().experiments, [exp(OTHER_KEY, 1)]);
  await runThrough(
    h,
    b,
    "checkins",
    () => b.checkForResults(APP),
    listingWithExperiments([exp(KEY, 2), exp(OTHER_KEY, 3)]),
  );
  assert.deepEqual(b.getState().experiments, [exp(KEY, 2), exp(OTHER_KEY, 3)]);
  assert.deepEqual(experiments.load(), [exp(KEY, 2), exp(OTHER_KEY, 3)]);
  await runThrough(
    h,
    b,
    "checkins",
    () => b.checkForResults(APP),
    listingWithExperiments([]),
  );
  assert.deepEqual(b.getState().experiments, []);
  assert.deepEqual(experiments.load(), []);
});

test("experiments: Delete (dropProject) clears the project's experiments from the page and its cache", async () => {
  const { h, b, experiments } = botWithExperiments();
  experiments.save([exp(KEY, 2), exp(OTHER_KEY, 3)]);
  b.reattach();
  await runThrough(
    h,
    b,
    "remove",
    () => b.remove(APP, IMPORT),
    (nonce) => removeImportLine(removed(null), nonce),
  );
  assert.deepEqual(b.getState().experiments, [exp(OTHER_KEY, 3)]);
  assert.deepEqual(experiments.load(), [exp(OTHER_KEY, 3)]);
});

// --- Probe tasks (Issue #51, S3a) -------------------------------------------------------

const probe = (projectKey: string, followed: number) => ({
  projectKey,
  experimentId: "exp-1",
  probeId: "p1",
  definedAt: "2026-11-03T00:00:00.000Z",
  reason: "Does new output go through the reporter?",
  task: {
    text: "Add a count command that prints how many files the index holds.",
    sha256: "b".repeat(64),
  },
  expect: { minNewOpportunities: 1 },
  limits: { maxChangedFiles: 10, timeoutMinutes: 30 },
  stale: false,
  reusedFrom: [],
  pending: null,
  groups: [
    {
      harnessHash: "a".repeat(64),
      delivery: "workspace",
      matches: "freeze",
      counts: {
        followed,
        notFollowed: 0,
        noOpportunity: 0,
        incomplete: 0,
        invalid: 0,
      },
      runs: [
        {
          runId: "20261104T000000000Z",
          scoredAt: "2026-11-04T01:00:00.000Z",
          newOpportunities: 2,
          newViolations: 0,
          removedViolations: 0,
          outcome: "followed",
          reasons: [],
          copyDir: "/home/u/.wall-doctor/copies/app-20261104-000000-ab12",
          model: { id: "auto", version: null, source: "unknown" as const },
          delivery: "workspace",
          sessionState: "manual",
        },
      ],
    },
  ],
  ignored: 0,
});

function botWithProbes() {
  const h = harness();
  const probes = memoryProbesStore();
  const b = createBotWatch({
    gateway: createGateway(h.api),
    ledger: memoryLedgerStore(),
    rules: memoryRulesStore(),
    experiments: memoryExperimentsStore(),
    probes,
    now: tick,
  });
  return { h, b, probes };
}

const listingWithProbes =
  (probes: ReturnType<typeof probe>[]) => (nonce: string) =>
    listingText(
      {
        area: INBOX,
        exists: true,
        entries: [record(KEY, IMPORT, "2026-11-23T00:01:00.000Z")] as never,
        skipped: { invalid: 0, symlink: 0, oversized: 0 },
        omitted: 0,
        rules: [],
        experiments: [],
        probes: probes as never,
      },
      nonce,
    );

test("probe tasks: reattach reads their cache; each adopted listing replaces them wholesale and saves", async () => {
  const { h, b, probes } = botWithProbes();
  probes.save([probe(OTHER_KEY, 1)] as never);
  b.reattach();
  assert.deepEqual(b.getState().probes, [probe(OTHER_KEY, 1)]);
  await runThrough(
    h,
    b,
    "checkins",
    () => b.checkForResults(APP),
    listingWithProbes([probe(KEY, 2), probe(OTHER_KEY, 3)]),
  );
  assert.deepEqual(b.getState().probes, [probe(KEY, 2), probe(OTHER_KEY, 3)]);
  assert.deepEqual(probes.load(), [probe(KEY, 2), probe(OTHER_KEY, 3)]);
  await runThrough(
    h,
    b,
    "checkins",
    () => b.checkForResults(APP),
    listingWithProbes([]),
  );
  assert.deepEqual(b.getState().probes, []);
  assert.deepEqual(probes.load(), []);
});

test("probe tasks: Delete (dropProject) clears the project's probe tasks from the page and its cache", async () => {
  const { h, b, probes } = botWithProbes();
  probes.save([probe(KEY, 2), probe(OTHER_KEY, 3)] as never);
  b.reattach();
  await runThrough(
    h,
    b,
    "remove",
    () => b.remove(APP, IMPORT),
    (nonce) => removeImportLine(removed(null), nonce),
  );
  assert.deepEqual(b.getState().probes, [probe(OTHER_KEY, 3)]);
  assert.deepEqual(probes.load(), [probe(OTHER_KEY, 3)]);
});
