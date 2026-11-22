// Integration seam of the Live Treatment panel: the controller
// (live-treatment.ts) over the real Gateway adapter (gateway.ts) over a fake of
// the scoped `useAppApi()` client that behaves like Kiro Crew v0.13.0 where the
// panel broke on device (Issues #72, #71, 2026-11-22):
//
// - The bare `POST /api/chat` answers with an SSE stream that ends only when
//   the turn ends (dashboard/chat_api/chat_send.py api_chat), and the scoped
//   client's `post` reads the whole body before it resolves, then fails to
//   parse it as JSON (app-sdk/scopedApi.ts jsonFetch). `?ws=1` answers with a
//   JSON receipt at once.
// - The scoped client admits only the paths app.json declares, matched on the
//   pathname (the query passes through).
// - Permission rows have the shape GET /api/chat/slots/{slot} emits (title as
//   content, request fields in `cls` and merged into `meta`, plus `mid`).
//
// The older tests' fake answered `POST /api/chat` at once, so they passed while
// the panel never learned its slot on device.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createGateway, type ApiClient } from "./gateway.ts";
import {
  DIAGNOSIS_MARKER,
  LIVE_SLOT_PREFIX,
  buildPrompt,
  configFromPrompt,
  createLiveTreatment,
  liveSessionCandidates,
  memorySessionStore,
  panelStatus,
  storageDraftStore,
  storageSessionStore,
  treatCommand,
  type LiveConfig,
  type SessionStore,
} from "./live-treatment.ts";
import { liveEntryView } from "./view.ts";

const CFG: LiveConfig = {
  appDir: "/work/wall-doctor",
  target: "/work/patients/dead-memo-cli",
  copyDir: "/tmp/wd-copy",
};

const MANIFEST = JSON.parse(
  readFileSync(new URL("../../app.json", import.meta.url), "utf8"),
) as { permissions: { api: string[] } };

/** The scoped client's declared-pattern match (api-reference.md), pathname only. */
function declared(path: string): boolean {
  const p = new URL(path, "http://localhost").pathname;
  return MANIFEST.permissions.api.some((d) => {
    const base = d.endsWith("/*") ? d.slice(0, -2) : d;
    return p === base || p.startsWith(base + "/");
  });
}

const diagnosisLine = () =>
  `${DIAGNOSIS_MARKER} ${JSON.stringify({
    schema: "wall-doctor/diagnosis-result@1",
    target: CFG.target,
    targetName: "dead-memo-cli",
    verdictKey: "conditional",
    provisional: true,
    evaluation: "static",
    baseline: { version: "2.11.4", harness: "kiro" },
    counts: {
      total: 1,
      auto: 1,
      human: 0,
      unconfirmedTarget: 0,
      unconfirmedTool: 0,
    },
    barriersByKind: { R1: 1 },
    barriers: [
      { key: "R1:a", id: "R1", title: "rename miss", remediation: "auto" },
    ],
    unconfirmedTarget: [],
    verdictReasons: ["provisional"],
    aidlc: { present: false, versions: [] },
    generatedAt: "2026-11-22T05:59:00.000Z",
  })}`;

interface Slot {
  key: string;
  agent: string;
  title: string;
  rows: Record<string, unknown>[];
  /** Resolves the bare SSE send's body once the turn ends. */
  endTurn?: () => void;
}

/** A fake Crew host: the scoped client plus the chat-side controls an operator has. */
function crewHost(
  opts: {
    refuseSend?: boolean;
    /** The slot create answers only once this resolves. */
    holdCreate?: Promise<void>;
  } = {},
) {
  const slots = new Map<string, Slot>();
  const calls: { method: string; path: string; body?: unknown }[] = [];
  let reqN = 0;
  /** Called on every send; a test reads the saved record from here. */
  let onSend: (() => void) | undefined;

  const ask = (s: Slot, command: string) => {
    reqN++;
    const f = {
      request_id: String(reqN),
      tool_input: JSON.stringify({ command }),
      tool_title: `Running: ${command}`,
      is_shell: "1",
      tool_kind: "execute",
    };
    s.rows.push({
      role: "permission",
      content: f.tool_title,
      cls: JSON.stringify(f),
      meta: { ...f, mid: `m${reqN}` },
    });
  };
  const pendingRow = (s: Slot) =>
    s.rows.find(
      (r) =>
        r.role === "permission" &&
        !(r.meta as Record<string, unknown>).resolved,
    );
  /** What happens once a request is decided, in the chat or from the panel. */
  const resolve = (s: Slot, row: Record<string, unknown>, action: string) => {
    const meta = row.meta as Record<string, unknown>;
    meta.resolved = action;
    const command = JSON.parse(String(meta.tool_input)).command as string;
    if (action !== "approved") {
      s.rows.push({
        role: "assistant",
        content: "Treatment rejected; nothing was applied.",
      });
      return;
    }
    if (!command.includes("--approve")) {
      s.rows.push({
        role: "tool",
        content: `${diagnosisLine()}\n  t1 [fix-rename-miss] findings: R1\nDry-run: nothing was applied`,
      });
      s.rows.push({ role: "assistant", content: diagnosisLine() });
      ask(s, treatCommand(CFG, ["t1"]));
    }
  };

  const api: ApiClient = {
    async get<T>(path: string) {
      calls.push({ method: "GET", path });
      if (!declared(path)) throw new Error(`[app-sdk] not declared: ${path}`);
      const u = new URL(path, "http://localhost");
      if (u.pathname === "/api/chat/slots")
        return [...slots.values()].map((s) => {
          const p = pendingRow(s);
          const pm = (p?.meta ?? {}) as Record<string, unknown>;
          return {
            key: s.key,
            title: s.title,
            agent: s.agent,
            app: "kiro-crew-aidlc-wall-doctor",
            running: s.endTurn !== undefined,
            pending_approval: p !== undefined,
            pending_approval_info: p
              ? {
                  origin: "native",
                  tool: p.content,
                  tool_input: pm.tool_input,
                  tool_kind: "execute",
                  request_id: pm.request_id,
                  request_mid: pm.mid,
                }
              : null,
          };
        }) as T;
      const m = /^\/api\/chat\/slots\/([^/]+)$/.exec(u.pathname);
      const s = m && slots.get(decodeURIComponent(m[1]!));
      if (s)
        return {
          key: s.key,
          messages: structuredClone(s.rows),
          total: s.rows.length,
        } as T;
      throw Object.assign(new Error(`API 404: ${path}`), { status: 404 });
    },
    async post<T>(path: string, body?: unknown) {
      calls.push({ method: "POST", path, body });
      if (!declared(path)) throw new Error(`[app-sdk] not declared: ${path}`);
      const b = (body ?? {}) as Record<string, unknown>;
      const u = new URL(path, "http://localhost");
      if (u.pathname === "/api/chat/slots") {
        await opts.holdCreate;
        const key = String(b.name);
        slots.set(key, { key, agent: String(b.agent), title: "", rows: [] });
        return { key, agent: b.agent } as T;
      }
      if (u.pathname === "/api/chat") {
        onSend?.();
        if (opts.refuseSend)
          throw Object.assign(new Error('API 409: {"error":"busy"}'), {
            status: 409,
          });
        const s = slots.get(String(b.slot));
        if (!s) throw Object.assign(new Error("API 404"), { status: 404 });
        s.rows.push({ role: "user", content: String(b.message) });
        s.title = "Wall Doctor Treatment of dead-memo-cli";
        // The agent's first act: ask for the dry run.
        ask(s, treatCommand(CFG));
        const ended = new Promise<void>((r) => (s.endTurn = r));
        if (u.searchParams.get("ws") === "1")
          return { ok: true, slot: s.key } as T;
        // SSE: the body is complete only at turn end, and it is not JSON.
        await ended;
        throw new SyntaxError(
          "Unexpected token 'd', \"data: {...\" is not valid JSON",
        );
      }
      const ap = /^\/api\/chat\/slots\/([^/]+)\/approve$/.exec(u.pathname);
      if (ap) {
        const s = slots.get(decodeURIComponent(ap[1]!));
        const row = s?.rows.find((r) => {
          const m = r.meta as Record<string, unknown> | undefined;
          return (
            r.role === "permission" &&
            m?.request_id === b.request_id &&
            m?.mid === b.request_mid &&
            !m?.resolved
          );
        });
        if (!s || !row)
          throw Object.assign(new Error("API 404"), { status: 404 });
        resolve(s, row, String(b.action));
        return { ok: true } as T;
      }
      throw Object.assign(new Error(`API 404: ${path}`), { status: 404 });
    },
  };

  return {
    api,
    calls,
    slots,
    set onSend(fn: () => void) {
      onSend = fn;
    },
    /** The operator decides the open request in Crew's chat UI, not on the panel. */
    decideInChat(slot: string, action: "approved" | "rejected") {
      const s = slots.get(slot)!;
      const row = pendingRow(s)!;
      resolve(s, row, action);
    },
    /** A session someone opened in the chat, not from this panel. */
    addForeign(key: string, agent: string, prompt: string) {
      slots.set(key, {
        key,
        agent,
        title: "",
        rows: [{ role: "user", content: prompt }],
      });
    },
    creates: () =>
      calls.filter((c) => c.method === "POST" && c.path === "/api/chat/slots")
        .length,
  };
}

/** Resolves to "hung" when `p` has not settled within `ms`. */
const settles = <T>(p: Promise<T>, ms = 300) =>
  Promise.race([
    p.then(() => "settled" as const),
    new Promise<"hung">((r) => setTimeout(() => r("hung"), ms)),
  ]);

const mount = (host: ReturnType<typeof crewHost>, store: SessionStore) =>
  createLiveTreatment(createGateway(host.api), undefined, store);

test("a session started from the panel is bound in the same mount, and its pending dry run renders as a card", async () => {
  const host = crewHost();
  const live = mount(host, memorySessionStore());
  await live.connect();
  assert.equal(live.getState().connection, "connected");
  // On device the start never settled while the turn waited for approval.
  assert.equal(await settles(live.start(CFG)), "settled");
  const s = live.getState();
  assert.equal(s.phase, "active");
  assert.ok(s.slot?.startsWith(LIVE_SLOT_PREFIX));
  assert.equal(panelStatus(s), "awaiting-approval");
  assert.equal(liveEntryView(s).tabLabel, "Live session: dead-memo-cli");
  assert.equal(s.pending.length, 1);
  const card = s.pending[0]!;
  assert.equal(card.command.kind, "dry-run");
  assert.equal(card.command.approvable, true);
  assert.equal(card.approval.decidable, true);
  // The prompt went out on the JSON-receipt send, never the SSE one.
  const sends = host.calls.filter(
    (c) => new URL(c.path, "http://x").pathname === "/api/chat",
  );
  assert.deepEqual(
    sends.map((c) => c.path),
    ["/api/chat?ws=1"],
  );
  // The card decides from the panel; the result of the dry run shows.
  await live.approve(card.key);
  const after = live.getState();
  assert.ok(after.diagnosis, "diagnosis read from the dry run's own output");
  assert.equal(after.pending[0]?.command.kind, "apply");
});

test("the session is saved before its prompt is sent, so a remount mid-send still finds it", async () => {
  const host = crewHost();
  const store = memorySessionStore();
  let savedAtSend: unknown = "unset";
  host.onSend = () => {
    savedAtSend = store.load()?.slot;
  };
  const live = mount(host, store);
  await live.connect();
  await live.start(CFG);
  assert.equal(savedAtSend, live.getState().slot);
});

test("every path the panel calls is declared in app.json permissions.api", async () => {
  const host = crewHost();
  const live = mount(host, memorySessionStore());
  await live.connect();
  await live.start(CFG);
  await live.approve(live.getState().pending[0]!.key);
  await live.refresh();
  assert.ok(host.calls.length > 0);
  for (const c of host.calls) assert.ok(declared(c.path), c.path);
});

test("a remount without a saved record rediscovers the running session from the Gateway, with its paths and pending card", async () => {
  const host = crewHost();
  const first = mount(host, memorySessionStore());
  await first.connect();
  await first.start(CFG);
  const slot = first.getState().slot!;

  // A remount where the page's storage kept nothing.
  const second = mount(host, storageSessionStore(null));
  const connecting = second.connect();
  // Start stays unavailable until the pick-up has finished.
  assert.notEqual(second.getState().connection, "connected");
  await connecting;
  const s = second.getState();
  assert.equal(s.connection, "connected");
  assert.equal(s.slot, slot);
  assert.deepEqual(s.config, CFG, "paths read back from the panel's prompt");
  assert.equal(s.reattached, true);
  assert.equal(s.reattachSource, "gateway");
  assert.equal(panelStatus(s), "awaiting-approval");
  assert.equal(s.pending.length, 1);
  assert.equal(s.pending[0]!.command.approvable, true);
  // It never starts a second session, and Start is refused while bound.
  await second.start(CFG);
  assert.equal(host.creates(), 1);
  assert.equal(second.getState().slot, slot);
});

test("a remount after the session posted its diagnosis line (decided in the chat) restores 'Diagnosed'", async () => {
  const host = crewHost();
  const first = mount(host, memorySessionStore());
  await first.connect();
  await first.start(CFG);
  const slot = first.getState().slot!;
  host.decideInChat(slot, "approved"); // dry run
  host.decideInChat(slot, "rejected"); // apply

  for (const store of [memorySessionStore(), storageSessionStore(null)]) {
    const again = mount(host, store);
    await again.connect();
    const s = again.getState();
    assert.equal(s.slot, slot);
    assert.equal(panelStatus(s), "diagnosed");
    assert.equal(s.diagnosis?.diagnosis.verdictKey, "conditional");
    assert.equal(liveEntryView(s).tabLabel, "Live diagnosis: dead-memo-cli");
  }
  assert.equal(host.creates(), 1);
});

test("a remount with the saved record restores the record (and its decisions)", async () => {
  const host = crewHost();
  const store = memorySessionStore();
  const first = mount(host, store);
  await first.connect();
  await first.start(CFG);
  await first.approve(first.getState().pending[0]!.key);
  const again = mount(host, store);
  await again.connect();
  const s = again.getState();
  assert.equal(s.reattachSource, "saved");
  assert.equal(s.slot, first.getState().slot);
  assert.equal(s.decisions.length, 1);
  assert.equal(panelStatus(s), "awaiting-approval");
});

test("slots the panel did not start are never bound", async () => {
  const host = crewHost();
  // the person's own chat with the diagnostician
  host.addForeign("chat-123", "diagnostician", buildPrompt(CFG));
  // a live-prefixed slot whose first message is not the panel's prompt
  host.addForeign(`${LIVE_SLOT_PREFIX}9999999999999`, "diagnostician", "hello");
  // the panel's prompt under another agent
  host.addForeign(
    `${LIVE_SLOT_PREFIX}9999999999998`,
    "coder",
    buildPrompt(CFG),
  );
  const live = mount(host, memorySessionStore());
  await live.connect();
  assert.equal(panelStatus(live.getState()), "no-session");
  assert.equal(live.getState().slot, undefined);
});

test("discard keeps a remount from picking the session up again; Start then makes a new one", async () => {
  const host = crewHost();
  const m = new Map<string, string>();
  const storage = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
  const first = mount(host, storageSessionStore(storage));
  await first.connect();
  await first.start(CFG);
  first.discard();
  const again = mount(host, storageSessionStore(storage));
  await again.connect();
  assert.equal(panelStatus(again.getState()), "no-session");
  await again.start(CFG);
  assert.equal(host.creates(), 2);
  assert.equal(panelStatus(again.getState()), "awaiting-approval");
});

test("a prompt the Gateway refuses unbinds the panel and is not rediscovered", async () => {
  const host = crewHost({ refuseSend: true });
  const store = memorySessionStore();
  const live = mount(host, store);
  await live.connect();
  await live.start(CFG);
  const s = live.getState();
  assert.equal(s.phase, "idle");
  assert.match(s.error ?? "", /Session not started: API 409/);
  assert.equal(store.load(), null);
  const again = mount(host, store);
  await again.connect();
  assert.equal(again.getState().slot, undefined);
});

test("configFromPrompt reads only the panel's own prompt, and the candidates are newest first", () => {
  assert.deepEqual(configFromPrompt(buildPrompt(CFG)), CFG);
  assert.equal(configFromPrompt(treatCommand(CFG)), null);
  const tampered = buildPrompt(CFG).replace(
    `copy directory (the only place a treatment is applied): ${CFG.copyDir}`,
    "copy directory (the only place a treatment is applied): /tmp/other",
  );
  assert.equal(configFromPrompt(tampered), null);
  assert.equal(
    configFromPrompt(buildPrompt({ ...CFG, copyDir: `${CFG.target}/copy` })),
    null,
    "paths are re-validated",
  );
  const c = liveSessionCandidates(
    [
      { key: `${LIVE_SLOT_PREFIX}100`, agent: "diagnostician" },
      { key: `${LIVE_SLOT_PREFIX}300` },
      { key: `${LIVE_SLOT_PREFIX}200`, agent: "diagnostician" },
      { key: "wall-doctor-import-400", agent: "diagnostician" },
    ],
    new Set([`${LIVE_SLOT_PREFIX}200`]),
  );
  assert.deepEqual(
    c.map((x) => x.slot),
    [`${LIVE_SLOT_PREFIX}300`, `${LIVE_SLOT_PREFIX}100`],
  );
});

test("the form draft survives a remount through Web Storage and degrades to nothing", () => {
  const m = new Map<string, string>();
  const storage = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
  storageDraftStore(storage).save(CFG);
  assert.deepEqual(storageDraftStore(storage).load(), CFG);
  m.set([...m.keys()][0]!, '{"appDir":1}');
  assert.equal(storageDraftStore(storage).load(), null);
  assert.equal(storageDraftStore(null).load(), null);
  const blocked = storageDraftStore({
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
    removeItem: () => {},
  });
  blocked.save(CFG);
  assert.equal(blocked.load(), null);
});

const sends = (host: ReturnType<typeof crewHost>) =>
  host.calls.filter((c) => new URL(c.path, "http://x").pathname === "/api/chat")
    .length;

test("discard while the slot is being created sends no prompt, saves nothing, and a remount does not pick the slot up", async () => {
  let release!: () => void;
  const host = crewHost({ holdCreate: new Promise((r) => (release = r)) });
  const store = memorySessionStore();
  const live = mount(host, store);
  await live.connect();
  const starting = live.start(CFG);
  assert.equal(live.getState().phase, "starting");
  live.discard();
  release();
  await starting;
  assert.equal(host.creates(), 1, "the create was already under way");
  const slot = [...host.slots.keys()][0]!;
  assert.equal(sends(host), 0, "the abandoned session gets no prompt");
  assert.equal(store.load(), null, "no record saved");
  assert.ok(store.dismissed().includes(slot));
  const s = live.getState();
  assert.equal(s.slot, undefined);
  assert.equal(panelStatus(s), "no-session");

  // remount with the same store, and with storage blocked
  for (const st of [store, storageSessionStore(null)]) {
    const again = mount(host, st);
    await again.connect();
    assert.equal(again.getState().slot, undefined);
    assert.equal(panelStatus(again.getState()), "no-session");
  }
  assert.equal(store.load(), null);
});

test("a start abandoned by discard does not bind over the next start", async () => {
  let release!: () => void;
  const hold = new Promise<void>((r) => (release = r));
  const host = crewHost({ holdCreate: hold });
  let tick = Date.parse("2026-11-22T06:00:00.000Z");
  const live = createLiveTreatment(
    createGateway(host.api),
    () => new Date(tick++),
    memorySessionStore(),
  );
  await live.connect();
  const first = live.start(CFG);
  live.discard();
  const second = live.start(CFG);
  assert.equal(live.getState().phase, "starting");
  release();
  await Promise.all([first, second]);
  const s = live.getState();
  assert.equal(host.creates(), 2);
  assert.equal(sends(host), 1, "only the current start sends its prompt");
  assert.ok(s.slot);
  const sent = host.slots.get(s.slot!)!;
  assert.ok(
    sent.rows.some((r) => r.role === "user"),
    "bound to the sent one",
  );
});

test("a saved record whose slot the Gateway no longer lists is never bound", async () => {
  const gone = {
    v: 1 as const,
    slot: `${LIVE_SLOT_PREFIX}1000`,
    config: CFG,
    startedAt: "2026-11-21T00:00:00.000Z",
    decisions: [],
  };
  // candidates exist but none validates
  const host = crewHost();
  host.addForeign(`${LIVE_SLOT_PREFIX}2000`, "diagnostician", "hello");
  const store = memorySessionStore();
  store.save(gone);
  const live = mount(host, store);
  await live.connect();
  assert.equal(live.getState().connection, "connected");
  assert.equal(live.getState().slot, undefined);
  assert.equal(panelStatus(live.getState()), "no-session");
  assert.equal(
    host.calls.filter((c) => c.path.includes(encodeURIComponent(gone.slot)))
      .length,
    0,
    "the dead slot is never read",
  );

  // no candidates at all
  const empty = crewHost();
  const live2 = mount(empty, store);
  await live2.connect();
  assert.equal(live2.getState().slot, undefined);
  assert.equal(live2.getState().error, undefined);
});
