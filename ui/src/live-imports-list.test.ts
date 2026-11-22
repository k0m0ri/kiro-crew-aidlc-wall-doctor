import { test } from "node:test";
import assert from "node:assert/strict";
import { createGateway, GATEWAY_PATHS, type ApiClient } from "./gateway.ts";
import {
  IMPORT_LIST_FAILED_MARKER,
  IMPORT_LIST_MARKER,
  IMPORT_LIST_SCHEMA,
  LIST_SLOT_PREFIX,
  PROJECT_NAME,
  classifyListCommand,
  createImportsList,
  listCommand,
  listFromRows,
  parseListLine,
  pickTarget,
  pickerView,
  type ImportList,
} from "./live-imports-list.ts";
import {
  createLiveImport,
  importCommand,
  type ImportState,
} from "./live-import.ts";
import { LIVE_SLOT_PREFIX, validateConfig } from "./live-treatment.ts";
import {
  IMPORT_LIST_FAILED_MARKER as CORE_FAILED,
  IMPORT_LIST_MARKER as CORE_MARKER,
  IMPORT_LIST_SCHEMA as CORE_SCHEMA,
  PROJECT_NAME as CORE_PROJECT_NAME,
  importListFailedLine,
  importListLine,
  importResultLine,
} from "../../core/import.ts";
import type { HistoryRow } from "./gateway.ts";

const APP = "/work/wall-doctor";
const AREA = "/home/u/.kiro/crew/scratch/app-1/wall-doctor-imports";
const NONCE_V = "0123456789abcdef0123456789abcdef";
const OTHER_NONCE = "fedcba9876543210fedcba9876543210";
const CMD = listCommand(APP, NONCE_V);

const LIST: ImportList = {
  area: AREA,
  exists: true,
  projects: [
    { name: "dead-memo-cli-0123abcd", path: `${AREA}/dead-memo-cli-0123abcd` },
    { name: "kiro-bridge-89abcdef", path: `${AREA}/kiro-bridge-89abcdef` },
  ],
};
const EMPTY: ImportList = { area: AREA, exists: true, projects: [] };
const MISSING: ImportList = { area: AREA, exists: false, projects: [] };

type Row = { role: string; content: string; meta: Record<string, unknown> };
const tool = (content: string): Row => ({ role: "tool", content, meta: {} });
const reply = (content: string): Row => ({
  role: "assistant",
  content,
  meta: {},
});

/** Fake Gateway: the agent asks for one command; approving it appends `after`. */
function fakeGateway(opts: { command?: string; after?: Row[] } = {}) {
  const rows: Row[] = [];
  const executed: string[] = [];
  const posts: string[] = [];
  let permission: Row | undefined;
  const api: ApiClient = {
    async get<T>(path: string) {
      if (path.startsWith(GATEWAY_PATHS.slot("s1")))
        return { messages: structuredClone(rows) } as T;
      return [] as T;
    },
    async post<T>(path: string, body?: unknown) {
      posts.push(path);
      const b = body as Record<string, unknown>;
      if (path === GATEWAY_PATHS.slots) {
        assert.match(String(b.name), new RegExp(`^${LIST_SLOT_PREFIX}\\d+$`));
        return { key: "s1" } as T;
      }
      if (path === GATEWAY_PATHS.send) {
        rows.push({ role: "user", content: String(b.message), meta: {} });
        permission = {
          role: "permission",
          content: "shell",
          meta: {
            approval_id: "1",
            mid: "m1",
            tool_name: "run_command",
            tool_input: JSON.stringify({ command: opts.command ?? CMD }),
          },
        };
        rows.push(permission);
        return {} as T;
      }
      if (path === GATEWAY_PATHS.approve("s1")) {
        permission!.meta.resolved = b.action;
        if (b.action === "approved") {
          executed.push(
            String(JSON.parse(String(permission!.meta.tool_input)).command),
          );
          rows.push(...(opts.after ?? []));
        }
        return undefined as T;
      }
      throw new Error(`API 404: ${path}`);
    },
  };
  return { api, rows, executed, posts };
}

async function started(opts?: Parameters<typeof fakeGateway>[0]) {
  const f = fakeGateway(opts);
  const list = createImportsList(
    createGateway(f.api),
    () => new Date(0),
    () => NONCE_V,
  );
  await list.start(APP);
  return { ...f, list };
}

async function approvedWith(after: Row[]) {
  const f = await started({ after });
  await f.list.approve(f.list.getState().pending[0]!.key);
  return f;
}

// --- parity with core --------------------------------------------------------

test("the picker reads the same markers, schema and name rule as the list CLI", () => {
  assert.equal(IMPORT_LIST_MARKER, CORE_MARKER);
  assert.equal(IMPORT_LIST_FAILED_MARKER, CORE_FAILED);
  assert.equal(IMPORT_LIST_SCHEMA, CORE_SCHEMA);
  assert.equal(PROJECT_NAME.source, CORE_PROJECT_NAME.source);
  // a listing session is never mistaken for a live treatment session
  assert.equal(LIST_SLOT_PREFIX.startsWith(LIVE_SLOT_PREFIX), false);
});

test("parseListLine reads the CLI's own lines", () => {
  for (const l of [LIST, EMPTY, MISSING])
    assert.deepEqual(parseListLine(importListLine(l, NONCE_V)), {
      ok: true,
      nonce: NONCE_V,
      list: l,
    });
  assert.deepEqual(parseListLine(importListFailedLine("nope", NONCE_V)), {
    ok: false,
    nonce: NONCE_V,
    error: "nope",
  });
});

test("parseListLine ignores quoted markers and anything outside the imports area", () => {
  const line = importListLine(LIST, NONCE_V);
  assert.equal(parseListLine(`grep: ${line}`), null);
  assert.equal(parseListLine(line.replace(IMPORT_LIST_SCHEMA, "x@1")), null);
  // an import result line is not a listing (and vice versa)
  assert.equal(
    parseListLine(
      importResultLine(
        {
          url: "https://github.com/o/r",
          name: "r",
          area: AREA,
          path: `${AREA}/r-0123abcd`,
        },
        NONCE_V,
      ),
    ),
    null,
  );
  const bad = (patch: Partial<ImportList>) =>
    parseListLine(importListLine({ ...LIST, ...patch }, NONCE_V));
  assert.equal(bad({ area: "/tmp/elsewhere" }), null);
  assert.equal(bad({ area: "/tmp/../wall-doctor-imports" }), null);
  assert.equal(bad({ area: "relative/wall-doctor-imports" }), null);
  assert.equal(
    bad({ projects: [{ name: "x", path: "/etc/x" }] }),
    null,
    "path not under the area",
  );
  assert.equal(
    bad({ projects: [{ name: "a/b", path: `${AREA}/a/b` }] }),
    null,
    "nested path",
  );
  assert.equal(
    bad({ projects: [{ name: "..", path: `${AREA}/..` }] }),
    null,
    "traversal",
  );
  assert.equal(
    bad({ projects: [{ name: ".hidden", path: `${AREA}/.hidden` }] }),
    null,
  );
  assert.equal(bad({ exists: false }), null, "missing area with projects");
});

test("every listed path is accepted as a patient repo by the treatment config check", () => {
  for (const p of LIST.projects)
    assert.deepEqual(
      validateConfig({ appDir: APP, target: p.path, copyDir: "/tmp/copy" }),
      [],
    );
});

// --- the listing command ----------------------------------------------------

test("only the pinned list command with this nonce is approvable", () => {
  const ok = (cmd: string, tool = "shell") =>
    classifyListCommand(tool, cmd, APP, NONCE_V).approvable;
  assert.equal(ok(CMD), true);
  assert.equal(ok(CMD, "run_command"), true);
  assert.equal(
    ok(`cd ${APP} && npm run list-imports -- --nonce ${NONCE_V}`),
    true,
  );
  assert.equal(ok(`npm run list-imports -- --nonce ${NONCE_V}`), false);
  assert.equal(ok(listCommand("/other", NONCE_V)), false);
  assert.equal(ok(listCommand(APP, OTHER_NONCE)), false);
  assert.equal(ok(`npm --prefix ${APP} run list-imports --`), false);
  assert.equal(ok(`${CMD} --extra`), false);
  assert.equal(ok(`${CMD}; rm -rf ${AREA}`), false);
  assert.equal(
    ok(`npm --prefix ${APP} run import-repo -- --discard ${AREA}/x-0123abcd`),
    false,
  );
  assert.equal(ok(CMD, "write"), false);
});

// --- picker view --------------------------------------------------------------

test("pickerView: not loaded, missing area and empty area give a disabled pulldown with a reason", () => {
  for (const [list, re] of [
    [undefined, /not loaded/],
    [MISSING, /No imports area/],
    [EMPTY, /empty/],
  ] as const) {
    const v = pickerView(list, "");
    assert.equal(v.disabled, true);
    assert.deepEqual(v.options, []);
    assert.equal(v.selected, "");
    assert.match(v.label, re);
  }
});

test("pickerView lists the projects and selects the one the Patient field holds", () => {
  const v = pickerView(LIST, "");
  assert.equal(v.disabled, false);
  assert.deepEqual(v.options, LIST.projects);
  assert.equal(v.selected, "");
  assert.equal(
    pickerView(LIST, `${LIST.projects[1]!.path}/`).selected,
    LIST.projects[1]!.path,
  );
  // free text that is not an import leaves the placeholder selected
  assert.equal(pickerView(LIST, "/somewhere/else").selected, "");
});

test("pickTarget fills the Patient field with the picked path and keeps free text otherwise", () => {
  assert.equal(
    pickTarget(LIST, LIST.projects[0]!.path, "/typed"),
    LIST.projects[0]!.path,
  );
  assert.equal(pickTarget(LIST, "", "/typed"), "/typed");
  assert.equal(pickTarget(LIST, "/not/listed", "/typed"), "/typed");
  assert.equal(pickTarget(undefined, LIST.projects[0]!.path, "/t"), "/t");
  assert.equal(pickTarget(EMPTY, `${AREA}/x`, "/t"), "/t");
});

// --- controller ------------------------------------------------------------------

test("the listing waits for approval, then lists from the command's own output", async () => {
  const f = await started({ after: [tool(importListLine(LIST, NONCE_V))] });
  let s = f.list.getState();
  assert.equal(s.phase, "waiting");
  assert.equal(s.pending.length, 1);
  assert.equal(s.pending[0]!.approvable, true);
  assert.equal(s.list, undefined);
  await f.list.approve(s.pending[0]!.key);
  s = f.list.getState();
  assert.equal(s.phase, "listed");
  assert.deepEqual(s.list, LIST);
  assert.deepEqual(f.executed, [CMD]);
  // the prompt names only the read-only listing command
  assert.match(f.rows[0]!.content, /creates, changes and deletes nothing/);
  assert.doesNotMatch(f.rows[0]!.content, /import-repo|--discard/);
});

test("an empty or missing imports area is listed as such", async () => {
  for (const l of [EMPTY, MISSING]) {
    const f = await approvedWith([tool(importListLine(l, NONCE_V))]);
    assert.equal(f.list.getState().phase, "listed");
    assert.deepEqual(f.list.getState().list, l);
    assert.equal(pickerView(f.list.getState().list, "").disabled, true);
  }
});

test("a listing relayed in chat text, or carrying another nonce, is never used", async () => {
  let f = await approvedWith([reply(importListLine(LIST, NONCE_V))]);
  assert.equal(f.list.getState().phase, "waiting");
  assert.equal(f.list.getState().list, undefined);
  f = await approvedWith([tool(importListLine(LIST, OTHER_NONCE))]);
  assert.equal(f.list.getState().list, undefined);
  assert.equal(f.list.getState().phase, "failed");
});

test("two different listings conflict and neither is used", async () => {
  const f = await approvedWith([
    tool(importListLine(LIST, NONCE_V)),
    tool(importListLine(EMPTY, NONCE_V)),
  ]);
  assert.equal(f.list.getState().phase, "failed");
  assert.equal(f.list.getState().list, undefined);
  assert.match(f.list.getState().error!, /Conflicting/);
});

test("a failed listing is reported; a rejected one runs nothing", async () => {
  let f = await approvedWith([
    tool(importListFailedLine("imports area is world-writable", NONCE_V)),
  ]);
  assert.equal(f.list.getState().phase, "failed");
  assert.match(f.list.getState().error!, /world-writable/);
  f = await started({ after: [tool(importListLine(LIST, NONCE_V))] });
  await f.list.reject(f.list.getState().pending[0]!.key);
  assert.equal(f.list.getState().phase, "failed");
  assert.deepEqual(f.executed, []);
  assert.equal(f.list.getState().list, undefined);
});

test("a command other than the pinned listing is not approvable", async () => {
  const f = await started({
    command: `npm --prefix ${APP} run import-repo -- --discard ${AREA}/x-0123abcd`,
  });
  const p = f.list.getState().pending[0]!;
  assert.equal(p.approvable, false);
  await f.list.approve(p.key);
  assert.deepEqual(f.executed, []);
  assert.match(f.list.getState().error!, /Not approvable/);
});

test("the controller only starts its session and sends decisions (nothing else is posted)", async () => {
  const f = await approvedWith([tool(importListLine(LIST, NONCE_V))]);
  assert.deepEqual(f.posts, [
    GATEWAY_PATHS.slots,
    GATEWAY_PATHS.send,
    GATEWAY_PATHS.approve("s1"),
  ]);
});

test("adopt takes a list another approved command printed", () => {
  const list = createImportsList(null);
  assert.equal(list.getState().list, undefined);
  list.adopt(LIST);
  assert.equal(list.getState().phase, "listed");
  assert.deepEqual(list.getState().list, LIST);
});

test("without a Gateway nothing starts", async () => {
  const list = createImportsList(null);
  await list.start(APP);
  assert.equal(list.getState().phase, "idle");
});

test("listFromRows reads tool rows inside the range only", () => {
  const rows: HistoryRow[] = [
    {
      index: 0,
      role: "tool",
      content: importListLine(EMPTY, NONCE_V),
      meta: {},
    },
    { index: 1, role: "permission", content: "", meta: {} },
    {
      index: 2,
      role: "tool",
      content: importListLine(LIST, NONCE_V),
      meta: {},
    },
    { index: 3, role: "permission", content: "", meta: {} },
    {
      index: 4,
      role: "tool",
      content: importListLine(EMPTY, NONCE_V),
      meta: {},
    },
  ];
  assert.deepEqual(listFromRows(rows, 1, 3, NONCE_V), { list: LIST });
  assert.deepEqual(listFromRows(rows, 1, 3, OTHER_NONCE), {
    unrecognised: true,
  });
  // no marker in range: nothing has landed yet
  assert.deepEqual(listFromRows(rows, 1, 2, NONCE_V), {});
});

// --- refresh after an import ---------------------------------------------------

test("an import from the panel carries the refreshed list from the import command's output", async () => {
  const URL = "https://github.com/k0m0ri/dead-memo-cli";
  const PATH = `${AREA}/dead-memo-cli-0123abcd`;
  const rows: Row[] = [];
  let permission: Row | undefined;
  const after = tool(
    [
      importResultLine(
        { url: URL, name: "dead-memo-cli", area: AREA, path: PATH },
        NONCE_V,
      ),
      importListLine(LIST, NONCE_V),
    ].join("\n"),
  );
  const api: ApiClient = {
    async get<T>() {
      return { messages: structuredClone(rows) } as T;
    },
    async post<T>(path: string, body?: unknown) {
      const b = body as Record<string, unknown>;
      if (path === GATEWAY_PATHS.slots) return { key: "s1" } as T;
      if (path === GATEWAY_PATHS.send) {
        permission = {
          role: "permission",
          content: "shell",
          meta: {
            approval_id: "1",
            mid: "m1",
            tool_input: JSON.stringify({
              command: importCommand(APP, URL, NONCE_V),
            }),
          },
        };
        rows.push(permission);
        return {} as T;
      }
      permission!.meta.resolved = b.action;
      rows.push(after);
      return undefined as T;
    },
  };
  const imp = createLiveImport(
    createGateway(api),
    () => new Date(0),
    () => NONCE_V,
  );
  await imp.start(APP, URL);
  await imp.approve(imp.getState().pending[0]!.key);
  const s: ImportState = imp.getState();
  assert.equal(s.phase, "imported");
  assert.equal(s.imported!.path, PATH);
  assert.deepEqual(s.list, LIST);
  const picker = createImportsList(null);
  picker.adopt(s.list!);
  assert.equal(pickerView(picker.getState().list, PATH).selected, PATH);
});

// --- review fixes (PR #97) -------------------------------------------------------

test("a listing line this page does not accept fails the listing instead of waiting forever", async () => {
  // a host path outside the accepted character set: the CLI prints it, the panel rejects it
  const odd = importListLine(
    {
      area: "/home/u s/wall-doctor-imports",
      exists: true,
      projects: [
        {
          name: "r-0123abcd",
          path: "/home/u s/wall-doctor-imports/r-0123abcd",
        },
      ],
    },
    NONCE_V,
  );
  for (const after of [
    [tool(odd)],
    [tool(`${IMPORT_LIST_MARKER} {not json`)],
    [tool(importListLine(LIST, OTHER_NONCE))],
  ]) {
    const f = await approvedWith(after);
    const s = f.list.getState();
    assert.equal(s.phase, "failed");
    assert.match(s.error!, /listing output not recognised/);
    assert.equal(s.list, undefined);
  }
  // the marker only in chat text is not the command's output: still waiting
  const f = await approvedWith([reply(odd)]);
  assert.equal(f.list.getState().phase, "waiting");
  assert.equal(f.list.getState().error, undefined);
});

test("a listing started before an import does not overwrite the adopted post-import list", async () => {
  const POST_IMPORT: ImportList = {
    area: AREA,
    exists: true,
    projects: [
      ...LIST.projects,
      { name: "new-repo-00ff00ff", path: `${AREA}/new-repo-00ff00ff` },
    ],
  };
  // start listing (it will print the older LIST when it lands)
  const f = await started({ after: [tool(importListLine(LIST, NONCE_V))] });
  assert.equal(f.list.getState().phase, "waiting");
  // an import completes meanwhile and its listing is adopted
  f.list.adopt(POST_IMPORT);
  assert.deepEqual(f.list.getState().list, POST_IMPORT);
  assert.equal(f.list.getState().phase, "waiting");
  // the older listing lands
  await f.list.approve(f.list.getState().pending[0]!.key);
  await f.list.refresh();
  const s = f.list.getState();
  assert.deepEqual(s.list, POST_IMPORT);
  assert.equal(s.phase, "listed");
  assert.equal(s.error, undefined);
  assert.deepEqual(f.executed, [CMD]);
});

test("a new listing started after adopt() is used again", async () => {
  const f = fakeGateway({ after: [tool(importListLine(LIST, NONCE_V))] });
  const list = createImportsList(
    createGateway(f.api),
    () => new Date(0),
    () => NONCE_V,
  );
  list.adopt(EMPTY);
  await list.start(APP);
  await list.approve(list.getState().pending[0]!.key);
  assert.equal(list.getState().phase, "listed");
  assert.deepEqual(list.getState().list, LIST);
});
