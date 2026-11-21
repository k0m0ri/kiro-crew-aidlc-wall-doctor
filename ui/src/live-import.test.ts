import { test } from "node:test";
import assert from "node:assert/strict";
import { createGateway, GATEWAY_PATHS, type ApiClient } from "./gateway.ts";
import {
  IMPORT_FAILED_MARKER,
  IMPORT_MARKER,
  IMPORT_SCHEMA,
  checkImportUrl,
  classifyImportCommand,
  createLiveImport,
  importCommand,
  parseImportLine,
} from "./live-import.ts";
import { validateConfig } from "./live-treatment.ts";
import {
  IMPORT_FAILED_MARKER as CORE_FAILED,
  IMPORT_MARKER as CORE_MARKER,
  IMPORT_SCHEMA as CORE_SCHEMA,
  checkRepoUrl,
} from "../../core/import.ts";

const APP = "/work/wall-doctor";
const URL = "https://github.com/k0m0ri/dead-memo-cli";
const PATH = "/tmp/wall-doctor-imports/dead-memo-cli-0123abcd";

const okLine = (url = URL, path = PATH) =>
  `${IMPORT_MARKER} ${JSON.stringify({ schema: IMPORT_SCHEMA, url, name: "dead-memo-cli", path })}`;
const failLine = (error: string) =>
  `${IMPORT_FAILED_MARKER} ${JSON.stringify({ schema: IMPORT_SCHEMA, url: URL, error })}`;

type Row = { role: string; content: string; meta: Record<string, unknown> };

/**
 * Fake Gateway: the agent asks for one command; once approved, the "tool" row
 * carries `output` (the import CLI's stdout), and the agent relays `relay`.
 */
function fakeGateway(
  opts: { command?: string; output?: string; relay?: string } = {},
) {
  const rows: Row[] = [];
  const executed: string[] = [];
  const api: ApiClient = {
    async get<T>(path: string) {
      if (path.startsWith(GATEWAY_PATHS.slot("s1")))
        return { messages: structuredClone(rows) } as T;
      return [] as T;
    },
    async post<T>(path: string, body?: unknown) {
      const b = body as Record<string, unknown>;
      if (path === GATEWAY_PATHS.slots) return { key: "s1" } as T;
      if (path === GATEWAY_PATHS.send) {
        rows.push({ role: "user", content: String(b.message), meta: {} });
        rows.push({
          role: "permission",
          content: "shell",
          meta: {
            approval_id: "1",
            mid: "m1",
            tool_input: JSON.stringify({
              command: opts.command ?? importCommand(APP, URL),
            }),
          },
        });
        return {} as T;
      }
      if (path === GATEWAY_PATHS.approve("s1")) {
        rows[1]!.meta.resolved = b.action;
        if (b.action === "approved") {
          executed.push(
            String(JSON.parse(String(rows[1]!.meta.tool_input)).command),
          );
          if (opts.output !== undefined)
            rows.push({ role: "tool", content: opts.output, meta: {} });
          if (opts.relay !== undefined)
            rows.push({ role: "assistant", content: opts.relay, meta: {} });
        }
        return undefined as T;
      }
      throw new Error(`API 404: ${path}`);
    },
  };
  return { api, rows, executed };
}

async function started(opts?: Parameters<typeof fakeGateway>[0]) {
  const f = fakeGateway(opts);
  const imp = createLiveImport(createGateway(f.api), () => new Date(0));
  await imp.start(APP, URL);
  return { ...f, imp };
}

test("the dashboard reads the same import markers and schema the import CLI prints", () => {
  assert.equal(IMPORT_MARKER, CORE_MARKER);
  assert.equal(IMPORT_FAILED_MARKER, CORE_FAILED);
  assert.equal(IMPORT_SCHEMA, CORE_SCHEMA);
});

test("the panel URL check agrees with core on accepted and rejected URLs", () => {
  for (const u of [
    URL,
    "https://gitlab.com/g/s/p.git",
    "https://h.example:8443/a/b/",
    "",
    "http://github.com/o/r",
    "git@github.com:o/r.git",
    "https://u:p@github.com/o/r",
    "https://github.com/o/r?x",
    "https://github.com/o/../r",
    "https://github.com/o/-r",
    "https://github.com/o/r;id",
    "https://github.com/o",
    "https://github.com/o/%2e",
  ]) {
    const ui = checkImportUrl(u);
    const core = checkRepoUrl(u);
    assert.equal(ui.ok, core.ok, u);
    if (ui.ok && core.ok) {
      assert.equal(ui.url, core.url);
      assert.equal(ui.name, core.name);
    }
  }
});

test("only the pinned import command for the requested URL is approvable", () => {
  const ok = (c: string) =>
    classifyImportCommand("shell", c, APP, URL).approvable;
  assert.equal(ok(importCommand(APP, URL)), true);
  assert.equal(ok(`cd ${APP} && npm run import-repo -- ${URL}`), true);
  assert.equal(ok(`npm run import-repo -- ${URL}`), false); // cwd not pinned
  assert.equal(ok(`npm --prefix /elsewhere run import-repo -- ${URL}`), false);
  assert.equal(ok(importCommand(APP, "https://github.com/evil/other")), false);
  assert.equal(ok(`${importCommand(APP, URL)} && rm -rf /`), false);
  assert.equal(
    ok(`npm --prefix ${APP} run import-repo -- --discard ${PATH}`),
    false,
  );
  assert.equal(
    ok(`npm --prefix ${APP} run treat -- ${URL} --copy-to /tmp/x`),
    false,
  );
  assert.equal(ok(`git clone ${URL}`), false);
  assert.equal(
    classifyImportCommand("write", importCommand(APP, URL), APP, URL)
      .approvable,
    false,
  );
});

test("parseImportLine accepts a well-formed result and rejects implausible paths", () => {
  assert.deepEqual(parseImportLine(okLine()), {
    ok: true,
    imported: { url: URL, name: "dead-memo-cli", path: PATH },
  });
  assert.deepEqual(parseImportLine(failLine("fatal: not found")), {
    ok: false,
    error: "fatal: not found",
  });
  for (const p of [
    "/home/me/dead-memo-cli",
    "relative/dead-memo-cli-0123abcd",
    "/tmp/../etc/dead-memo-cli-0123abcd",
    "/tmp/x;y/dead-memo-cli-0123abcd",
  ])
    assert.equal(parseImportLine(okLine(URL, p)), null, p);
  assert.equal(parseImportLine(`${IMPORT_MARKER} {not json`), null);
});

test("import success: approve runs the command and the imported path becomes a valid patient repo", async () => {
  const { imp, executed } = await started({
    output: `Wall Doctor - imported\n${okLine()}`,
  });
  let s = imp.getState();
  assert.equal(s.phase, "waiting");
  assert.equal(s.pending.length, 1);
  assert.equal(s.pending[0]!.approvable, true);
  assert.deepEqual(executed, []);
  await imp.approve(s.pending[0]!.key);
  s = imp.getState();
  assert.deepEqual(executed, [importCommand(APP, URL)]);
  assert.equal(s.phase, "imported");
  assert.deepEqual(s.imported, { url: URL, name: "dead-memo-cli", path: PATH });
  assert.equal(s.error, undefined);
  // the imported path feeds the existing treatment config unchanged
  assert.deepEqual(
    validateConfig({ appDir: APP, target: PATH, copyDir: "/tmp/wd-copy" }),
    [],
  );
});

test("import failure: the CLI failure line puts the panel into failed with the reason", async () => {
  const { imp } = await started({
    output: failLine(
      "git clone failed (exit 128): fatal: repository not found",
    ),
  });
  await imp.approve(imp.getState().pending[0]!.key);
  const s = imp.getState();
  assert.equal(s.phase, "failed");
  assert.match(s.error!, /repository not found/);
  assert.equal(s.imported, undefined);
});

test("rejecting the import runs nothing and fails the import", async () => {
  const { imp, executed } = await started({ output: okLine() });
  await imp.reject(imp.getState().pending[0]!.key);
  const s = imp.getState();
  assert.deepEqual(executed, []);
  assert.equal(s.phase, "failed");
  assert.match(s.error!, /rejected/);
  assert.equal(s.imported, undefined);
});

test("a result only relayed by the agent is shown but not used as the patient repo", async () => {
  const { imp } = await started({ relay: okLine() });
  await imp.approve(imp.getState().pending[0]!.key);
  const s = imp.getState();
  assert.equal(s.phase, "waiting");
  assert.equal(s.imported, undefined);
  assert.equal(s.relayed?.path, PATH);
});

test("a result for a different URL is ignored", async () => {
  const { imp } = await started({
    output: okLine("https://github.com/o/other"),
  });
  await imp.approve(imp.getState().pending[0]!.key);
  assert.equal(imp.getState().imported, undefined);
});

test("an unexpected command cannot be approved from the panel", async () => {
  const { imp, executed } = await started({
    command: `git clone ${URL} /home/me/x`,
  });
  const p = imp.getState().pending[0]!;
  assert.equal(p.approvable, false);
  await imp.approve(p.key);
  assert.deepEqual(executed, []);
  assert.match(imp.getState().error!, /Not approvable/);
});

test("an invalid URL or checkout path never starts a session", async () => {
  const f = fakeGateway();
  const imp = createLiveImport(createGateway(f.api));
  await imp.start(APP, "http://github.com/o/r");
  assert.equal(imp.getState().phase, "failed");
  assert.match(imp.getState().error!, /https/);
  await imp.start("relative/dir", URL);
  assert.match(imp.getState().error!, /Wall Doctor checkout/);
  assert.equal(f.rows.length, 0);
});
