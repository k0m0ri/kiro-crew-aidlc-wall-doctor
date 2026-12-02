import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { HistoryRow } from "./gateway.ts";
import { PROJECT_KEY } from "./imports-area.ts";
import {
  REMOVE_IMPORT_FAILED_MARKER,
  REMOVE_IMPORT_MARKER,
  REMOVE_IMPORT_SCHEMA,
  WATCH_FAILED_MARKER,
  WATCH_MARKER,
  WATCH_RESULT_SCHEMA,
  WATCH_SCHEMA,
  classifyPinnedCommand,
  parseRemoveImportLine,
  parseWatchLine,
  parseWatchRegistry,
  pinnedArgs,
  pinnedCommand,
  pinnedPermissions,
  pinnedResult,
  type PinnedRequest,
  type RemoveImportResult,
  type WatchResult,
} from "./watch.ts";
import {
  PROJECT_KEY as CORE_PROJECT_KEY,
  WATCH_FAILED_MARKER as CORE_WATCH_FAILED,
  WATCH_MARKER as CORE_WATCH_MARKER,
  WATCH_RESULT_SCHEMA as CORE_WATCH_RESULT_SCHEMA,
  WATCH_SCHEMA as CORE_WATCH_SCHEMA,
  watchFailedLine,
} from "../../core/watch.ts";
import {
  REMOVE_IMPORT_FAILED_MARKER as CORE_REMOVE_FAILED,
  REMOVE_IMPORT_MARKER as CORE_REMOVE_MARKER,
  REMOVE_IMPORT_SCHEMA as CORE_REMOVE_SCHEMA,
  removeImportFailedLine,
  removeImportLine,
} from "../../core/import.ts";
import { main as watchMain } from "../../core/watch-cli.ts";
import { USAGE as WATCH_USAGE } from "../../core/watch-cli.ts";
import { LIST_USAGE as CHECKIN_LIST_USAGE } from "../../core/checkin-cli.ts";
import { REMOVE_USAGE } from "../../core/import-cli.ts";

const APP = "/work/wall-doctor";
const NONCE = "0123456789abcdef0123456789abcdef";
const OTHER = "fedcba9876543210fedcba9876543210";
const AREA = "/home/u/.wall-doctor/wall-doctor-imports";
const IMPORT = `${AREA}/patient-0123abcd`;
const DIAG = "2026-11-22T23:54:00.000Z";

const ADD: PinnedRequest = {
  kind: "watch-add",
  path: IMPORT,
  diagnosedAt: DIAG,
};
const OPT_OUT: PinnedRequest = {
  kind: "watch-set",
  projectKey: "patient-0123abcd",
  watched: false,
};
const LIST: PinnedRequest = { kind: "watch-list" };
const CHECKINS: PinnedRequest = { kind: "list-checkins", page: 2 };
const REMOVE: PinnedRequest = { kind: "remove-import", path: IMPORT };
const ALL = [ADD, OPT_OUT, LIST, CHECKINS, REMOVE];

const perm = (
  index: number,
  command: string,
  resolved?: string,
  tool = "run_command",
): HistoryRow => ({
  index,
  role: "permission",
  content: "shell",
  meta: {
    approval_id: String(index),
    tool_name: tool,
    tool_input: JSON.stringify({ command }),
    ...(resolved ? { resolved } : {}),
  },
});
const tool = (index: number, content: string): HistoryRow => ({
  index,
  role: "tool",
  content,
  meta: {},
});

// ------------------------------------------------------------- drift guard

test("watch: markers, schemas and the project key match core", () => {
  assert.equal(WATCH_MARKER, CORE_WATCH_MARKER);
  assert.equal(WATCH_FAILED_MARKER, CORE_WATCH_FAILED);
  assert.equal(WATCH_RESULT_SCHEMA, CORE_WATCH_RESULT_SCHEMA);
  assert.equal(WATCH_SCHEMA, CORE_WATCH_SCHEMA);
  assert.equal(REMOVE_IMPORT_MARKER, CORE_REMOVE_MARKER);
  assert.equal(REMOVE_IMPORT_FAILED_MARKER, CORE_REMOVE_FAILED);
  assert.equal(REMOVE_IMPORT_SCHEMA, CORE_REMOVE_SCHEMA);
  assert.equal(PROJECT_KEY.source, CORE_PROJECT_KEY.source);
});

// ---------------------------------------------------------- pinned shapes

test("watch: the exact pinned command shapes", () => {
  assert.deepEqual(
    ALL.map((r) => pinnedCommand(APP, r, NONCE)),
    [
      `npm --prefix ${APP} run watch -- add ${IMPORT} --diagnosed-at ${DIAG} --nonce ${NONCE}`,
      `npm --prefix ${APP} run watch -- set patient-0123abcd --watched false --nonce ${NONCE}`,
      `npm --prefix ${APP} run watch -- list --nonce ${NONCE}`,
      `npm --prefix ${APP} run list-checkins -- --page 2 --nonce ${NONCE}`,
      `npm --prefix ${APP} run remove-import -- ${IMPORT} --nonce ${NONCE}`,
    ],
  );
  assert.equal(
    pinnedCommand(APP, { ...OPT_OUT, watched: true }, NONCE),
    `npm --prefix ${APP} run watch -- set patient-0123abcd --watched true --nonce ${NONCE}`,
  );
  // Each shape is one the core CLI documents.
  assert.match(
    WATCH_USAGE,
    /add <path> \[--diagnosed-at <iso>\] \[--nonce <hex>\]/,
  );
  assert.match(
    WATCH_USAGE,
    /set <projectKey> --watched true\|false \[--nonce <hex>\]/,
  );
  assert.match(WATCH_USAGE, /list \[--nonce <hex>\]/);
  assert.match(
    CHECKIN_LIST_USAGE,
    /list-checkins -- \[--page <n>\] \[--nonce <hex>\]/,
  );
  assert.match(REMOVE_USAGE, /remove-import -- <importPath> \[--nonce <hex>\]/);
});

test("watch: requests with an unacceptable field have no command", () => {
  for (const [r, nonce] of [
    [{ ...ADD, path: "relative/p" }, NONCE],
    [{ ...ADD, path: "/a/../b" }, NONCE],
    [{ ...ADD, path: "/a b" }, NONCE],
    [{ ...ADD, path: "/" }, NONCE],
    [{ ...ADD, diagnosedAt: "2026-11-22" }, NONCE],
    [{ ...ADD, diagnosedAt: "2026-13-40T00:00:00.000Z" }, NONCE],
    [{ ...OPT_OUT, projectKey: "../x" }, NONCE],
    [{ ...OPT_OUT, projectKey: "a;b" }, NONCE],
    [{ ...REMOVE, path: "/home/u/projects/patient-0123abcd" }, NONCE],
    [{ ...REMOVE, path: `${AREA}/patient` }, NONCE],
    [{ ...REMOVE, path: AREA }, NONCE],
    [LIST, "XYZ"],
    [CHECKINS, ""],
    [{ kind: "list-checkins", page: -1 }, NONCE],
    [{ kind: "list-checkins", page: 1.5 }, NONCE],
    [{ kind: "list-checkins", page: 1000 }, NONCE],
  ] as [PinnedRequest, string][]) {
    assert.equal(pinnedArgs(r, nonce), null, JSON.stringify(r));
    assert.equal(pinnedCommand(APP, r, nonce), "");
    assert.equal(
      classifyPinnedCommand("shell", "npm run watch -- list", APP, r, nonce)
        .approvable,
      false,
    );
  }
  assert.equal(pinnedCommand("relative", LIST, NONCE), "");
});

// ------------------------------------------------------------- classifier

test("watch: only the exact pinned commands are approvable", () => {
  for (const r of ALL) {
    const cmd = pinnedCommand(APP, r, NONCE);
    const bare = cmd.replace(`npm --prefix ${APP} `, "npm ");
    for (const ok of [
      cmd,
      `cd ${APP} && ${bare}`,
      `cd ${APP}/ && ${cmd.replace(APP, `${APP}/`)}`,
      `  ${cmd}  `,
    ])
      assert.deepEqual(
        classifyPinnedCommand("shell", ok, APP, r, NONCE),
        { approvable: true, reason: "" },
        ok,
      );
    for (const t of [
      "execute_bash",
      "bash",
      "run_shell",
      "run_command",
      "Shell",
    ])
      assert.equal(
        classifyPinnedCommand(t, cmd, APP, r, NONCE).approvable,
        true,
        t,
      );
    const no = [
      bare, // working directory not pinned
      cmd.replace(APP, "/elsewhere"),
      `cd /elsewhere && ${cmd}`,
      cmd.replace(NONCE, OTHER),
      `${cmd} --extra`,
      `${cmd}; rm -rf ~`,
      `${cmd} && echo x`,
      `${cmd} | tee /tmp/x`,
      cmd.replace(" -- ", " "),
      cmd.replace(/ --nonce \S+$/, ""),
      ...(r.kind === "list-checkins"
        ? [
            cmd.replace("--page 2", "--page 3"),
            cmd.replace(" --page 2", ""),
            cmd
              .replace("--page 2 --nonce", "--nonce")
              .replace(/$/, " --page 2"),
          ]
        : []),
      `npx ${cmd.slice(4)}`,
    ];
    for (const bad of no)
      assert.equal(
        classifyPinnedCommand("shell", bad, APP, r, NONCE).approvable,
        false,
        bad,
      );
    for (const t of ["read", "write", "grep", "glob", "fs_write"])
      assert.equal(
        classifyPinnedCommand(t, cmd, APP, r, NONCE).approvable,
        false,
      );
  }
  // A command for one request never passes for another.
  for (const a of ALL)
    for (const b of ALL)
      if (a !== b)
        assert.equal(
          classifyPinnedCommand(
            "shell",
            pinnedCommand(APP, a, NONCE),
            APP,
            b,
            NONCE,
          ).approvable,
          false,
          `${a.kind} as ${b.kind}`,
        );
  // Changed fields are not approvable.
  for (const bad of [
    pinnedCommand(APP, { ...OPT_OUT, watched: true }, NONCE),
    pinnedCommand(APP, { ...OPT_OUT, projectKey: "other-89abcdef" }, NONCE),
    pinnedCommand(APP, { ...ADD, path: `${AREA}/other-89abcdef` }, NONCE),
    pinnedCommand(
      APP,
      { ...ADD, diagnosedAt: "2026-11-23T00:00:00.000Z" },
      NONCE,
    ),
    pinnedCommand(APP, { ...REMOVE, path: `${AREA}/other-89abcdef` }, NONCE),
  ]) {
    const kind = bad.includes(" set ")
      ? OPT_OUT
      : bad.includes("remove-import")
        ? REMOVE
        : ADD;
    assert.equal(
      classifyPinnedCommand("shell", bad, APP, kind, NONCE).approvable,
      false,
      bad,
    );
  }
  // Commands the page never approves.
  for (const other of [
    `npm --prefix ${APP} run record-checkin -- ${IMPORT}`,
    `npm --prefix ${APP} run watch -- remove patient-0123abcd --nonce ${NONCE}`,
    `npm --prefix ${APP} run treat -- ${IMPORT} --copy-to /tmp/c`,
    `npm --prefix ${APP} run list-imports -- --nonce ${NONCE}`,
    `npm --prefix ${APP} run import-repo -- --discard ${IMPORT}`,
  ])
    for (const r of ALL)
      assert.equal(
        classifyPinnedCommand("shell", other, APP, r, NONCE).approvable,
        false,
        other,
      );
});

// ------------------------------------------------- permissions and results

const watchLine = (r: object, nonce = NONCE) =>
  `${WATCH_MARKER} ${JSON.stringify({ schema: WATCH_RESULT_SCHEMA, nonce, ...r })}`;
const REGISTRY = {
  schema: WATCH_SCHEMA,
  updatedAt: DIAG,
  projects: [
    {
      projectKey: "patient-0123abcd",
      path: IMPORT,
      name: "patient",
      source: "import",
      repoUrl: "https://github.com/o/patient.git",
      addedAt: DIAG,
      firstDiagnosisAt: DIAG,
      watched: false,
      optedOutAt: DIAG,
    },
  ],
};
const SET_RESULT = {
  action: "set",
  file: "/home/u/.wall-doctor/watch.json",
  exists: true,
  changed: true,
  projectKey: "patient-0123abcd",
  registry: REGISTRY,
};

test("watch: foreign permission rows void the result", () => {
  const cmd = pinnedCommand(APP, OPT_OUT, NONCE);
  const base = {
    appDir: APP,
    request: OPT_OUT,
    nonce: NONCE,
    parse: parseWatchLine,
  };
  const ok = [perm(1, cmd, "approved"), tool(2, watchLine(SET_RESULT))];
  const adopted = pinnedResult<WatchResult>({
    ...base,
    rows: ok,
    approvedHere: false,
  });
  assert.equal(adopted.status, "adopted");
  assert.deepEqual(pinnedPermissions(ok, APP, OPT_OUT, NONCE), {
    approved: true,
    foreign: false,
  });

  for (const foreign of [
    perm(3, `npm --prefix ${APP} run watch -- list --nonce ${NONCE}`),
    perm(3, `echo '${watchLine(SET_RESULT)}'`, "approved"),
    perm(3, cmd, "approved", "fs_write"),
    perm(3, `npm --prefix ${APP} run record-checkin -- ${IMPORT}`, "rejected"),
  ]) {
    const rows = [...ok, foreign];
    assert.equal(pinnedPermissions(rows, APP, OPT_OUT, NONCE).foreign, true);
    assert.deepEqual(
      pinnedResult<WatchResult>({ ...base, rows, approvedHere: true }),
      { status: "foreign" },
    );
  }
  // Not approved: only a rejected pinned row and not approved from this page.
  assert.deepEqual(
    pinnedResult<WatchResult>({
      ...base,
      rows: [perm(1, cmd, "rejected"), tool(2, watchLine(SET_RESULT))],
      approvedHere: false,
    }),
    { status: "not-approved" },
  );
  // Approved from this page; the history no longer shows the row.
  assert.equal(
    pinnedResult<WatchResult>({
      ...base,
      rows: [tool(2, watchLine(SET_RESULT))],
      approvedHere: true,
    }).status,
    "adopted",
  );
  // Relayed text (an agent row) and another nonce are never read.
  assert.deepEqual(
    pinnedResult<WatchResult>({
      ...base,
      rows: [
        {
          index: 2,
          role: "assistant",
          content: watchLine(SET_RESULT),
          meta: {},
        },
        tool(3, watchLine(SET_RESULT, OTHER)),
      ],
      approvedHere: true,
    }),
    { status: "none" },
  );
  // Two different results conflict.
  assert.deepEqual(
    pinnedResult<WatchResult>({
      ...base,
      rows: [
        tool(2, watchLine(SET_RESULT)),
        tool(3, watchLine({ ...SET_RESULT, changed: false })),
      ],
      approvedHere: true,
    }),
    { status: "conflict" },
  );
  // A failed line ends in failed; matches() can require the requested key.
  assert.deepEqual(
    pinnedResult<WatchResult>({
      ...base,
      rows: [tool(2, watchFailedLine("set", "no such project", NONCE))],
      approvedHere: true,
    }),
    { status: "failed", error: "no such project" },
  );
  assert.deepEqual(
    pinnedResult<WatchResult>({
      ...base,
      rows: [tool(2, watchLine(SET_RESULT))],
      approvedHere: true,
      matches: (r) => r.projectKey === "other-89abcdef",
    }),
    { status: "mismatch" },
  );
});

test("watch: parseWatchLine reads core's own lines and refuses anything else", () => {
  const base = realpathSync(
    mkdtempSync(join(tmpdir(), "wall-doctor-ui-watch-")),
  );
  try {
    const home = join(base, "wd");
    const patient = join(base, "patient");
    mkdirSync(patient);
    const out: string[] = [];
    const io = { out: (s: string) => out.push(s), err: () => {} };
    const deps = { home, importsDir: join(home, "wall-doctor-imports") };
    assert.equal(watchMain(["list", "--nonce", NONCE], io, deps), 0);
    assert.equal(
      watchMain(
        ["add", patient, "--diagnosed-at", DIAG, "--nonce", NONCE],
        io,
        deps,
      ),
      0,
    );
    const lines = out
      .join("\n")
      .split("\n")
      .filter((l) => l.startsWith(`${WATCH_MARKER} `));
    const [listed, added] = lines.map(parseWatchLine);
    assert.deepEqual(listed, {
      ok: true,
      nonce: NONCE,
      result: {
        action: "list",
        file: join(home, "watch.json"),
        exists: false,
        changed: false,
        projectKey: "",
        registry: null,
      },
    });
    assert.ok(added?.ok);
    assert.equal(added.result.registry!.projects[0]!.path, patient);
    assert.equal(added.result.registry!.projects[0]!.watched, true);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }

  assert.ok(parseWatchLine(watchLine(SET_RESULT))?.ok);
  assert.deepEqual(parseWatchLine(watchFailedLine("add", "bad path", NONCE)), {
    ok: false,
    nonce: NONCE,
    error: "bad path",
  });
  const entry = REGISTRY.projects[0]!;
  for (const bad of [
    { ...SET_RESULT, action: "delete" },
    { ...SET_RESULT, file: "/home/u/.wall-doctor/other.json" },
    { ...SET_RESULT, file: "relative/watch.json" },
    { ...SET_RESULT, projectKey: "../x" },
    { ...SET_RESULT, exists: false },
    { ...SET_RESULT, registry: null },
    { ...SET_RESULT, registry: { ...REGISTRY, schema: "wall-doctor/watch@2" } },
    { ...SET_RESULT, registry: { ...REGISTRY, extra: 1 } },
    { ...SET_RESULT, registry: { ...REGISTRY, projects: [entry, entry] } },
    {
      ...SET_RESULT,
      registry: { ...REGISTRY, projects: [{ ...entry, optedOutAt: null }] },
    },
    {
      ...SET_RESULT,
      registry: { ...REGISTRY, projects: [{ ...entry, path: "/a/../b" }] },
    },
    {
      ...SET_RESULT,
      registry: { ...REGISTRY, projects: [{ ...entry, x: 1 }] },
    },
    { ...SET_RESULT, action: "list" },
  ])
    assert.equal(parseWatchLine(watchLine(bad)), null, JSON.stringify(bad));
  assert.equal(
    parseWatchLine(
      `${WATCH_MARKER} ${JSON.stringify({ ...SET_RESULT, schema: "x", nonce: NONCE })}`,
    ),
    null,
  );
  assert.equal(parseWatchLine(`echo ${watchLine(SET_RESULT)}`), null);
  assert.equal(parseWatchLine(`${WATCH_MARKER} {not json`), null);
  assert.equal(parseWatchRegistry(REGISTRY)?.projects.length, 1);
});

test("watch: parseRemoveImportLine reads core's own lines and refuses anything else", () => {
  const ok = {
    area: AREA,
    path: IMPORT,
    name: "patient-0123abcd",
    removed: true,
    projectKey: "patient-0123abcd",
    watchEntry: true,
    watchError: null,
    checkins: 3,
  };
  const line = removeImportLine(ok, NONCE);
  const want: RemoveImportResult = {
    area: AREA,
    path: IMPORT,
    projectKey: "patient-0123abcd",
    removed: { importDir: true, watchEntry: true, checkins: 3 },
    watchError: null,
  };
  assert.deepEqual(parseRemoveImportLine(line), {
    ok: true,
    nonce: NONCE,
    result: want,
  });
  // The watch step failed: the directory and check-ins went, the line says why
  // the entry is still there.
  const partial = removeImportLine(
    {
      ...ok,
      watchEntry: false,
      watchError: "watch registry is not valid JSON",
    },
    NONCE,
  );
  assert.deepEqual(parseRemoveImportLine(partial), {
    ok: true,
    nonce: NONCE,
    result: {
      ...want,
      removed: { ...want.removed, watchEntry: false },
      watchError: "watch registry is not valid JSON",
    },
  });
  // watchError must be present, null or a non-empty string, and a string only
  // when the entry was not dropped (watchEntry false).
  const raw = JSON.parse(line.slice(REMOVE_IMPORT_MARKER.length + 1));
  const missing = { ...raw };
  delete missing.watchError;
  for (const bad of [
    missing,
    { ...raw, watchError: "" },
    { ...raw, watchError: 1 },
    { ...raw, watchError: "unreadable" }, // watchEntry is still true
  ])
    assert.equal(
      parseRemoveImportLine(`${REMOVE_IMPORT_MARKER} ${JSON.stringify(bad)}`),
      null,
      JSON.stringify(bad),
    );
  assert.deepEqual(
    parseRemoveImportLine(removeImportFailedLine("nope", NONCE)),
    {
      ok: false,
      nonce: NONCE,
      error: "nope",
    },
  );
  for (const bad of [
    { ...ok, area: "/home/u/elsewhere" },
    { ...ok, path: `${AREA}/other-89abcdef` },
    { ...ok, projectKey: "patient", path: `${AREA}/patient`, name: "patient" },
    { ...ok, checkins: -1 },
  ])
    assert.equal(parseRemoveImportLine(removeImportLine(bad, NONCE)), null);
  const rows = [
    perm(1, pinnedCommand(APP, REMOVE, NONCE), "approved"),
    tool(2, line),
  ];
  assert.deepEqual(
    pinnedResult<RemoveImportResult>({
      rows,
      appDir: APP,
      request: REMOVE,
      nonce: NONCE,
      approvedHere: false,
      parse: parseRemoveImportLine,
      matches: (r) => r.path === IMPORT,
    }),
    { status: "adopted", result: want },
  );
});
