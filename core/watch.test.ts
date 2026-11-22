import { test } from "node:test";
import assert from "node:assert/strict";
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
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { IMPORTS_DIR_NAME, defaultImportsDir } from "./import.ts";
import {
  HOME_ENV,
  WATCH_FILE_NAME,
  readCapped,
  wallDoctorHome,
} from "./wall-doctor-home.ts";
import {
  MAX_WATCH_BYTES,
  WATCH_FAILED_MARKER,
  WATCH_MARKER,
  WATCH_RESULT_SCHEMA,
  WATCH_SCHEMA,
  WatchInputError,
  addWatch,
  describeProject,
  listWatch,
  manualProjectKey,
  parseRegistry,
  readRegistry,
  removeWatch,
  setWatched,
  writeRegistry,
} from "./watch.ts";
import type { WatchRegistry } from "./watch.ts";
import { main } from "./watch-cli.ts";

const NONCE = "0123456789abcdef0123456789abcdef";
const T0 = "2026-11-23T00:00:00.000Z";
const T1 = "2026-11-24T00:00:00.000Z";
const T2 = "2026-11-25T00:00:00.000Z";
const DIAG = "2026-11-22T23:54:00.000Z";

/** A temp base with a Wall Doctor home path (not created), an imports area and two patients. */
function setup() {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "wall-doctor-watch-")));
  const home = join(base, "wd");
  const importsDir = join(home, IMPORTS_DIR_NAME);
  const manual = join(base, "projects", "dead-memo-cli");
  mkdirSync(manual, { recursive: true });
  writeFileSync(join(manual, "README.md"), "# dead-memo-cli\n");
  return {
    base,
    home,
    importsDir,
    manual,
    /** Create an import directory with a clone-like .git/config. */
    makeImport(name: string, url = "https://github.com/o/patient.git") {
      mkdirSync(importsDir, { recursive: true, mode: 0o700 });
      const dir = join(importsDir, name);
      mkdirSync(join(dir, ".git"), { recursive: true });
      writeFileSync(join(dir, "README.md"), "# patient\n");
      writeFileSync(
        join(dir, ".git", "config"),
        `[core]\n\tbare = false\n[remote "origin"]\n\turl = ${url}\n\tfetch = +refs/heads/main:refs/remotes/origin/main\n`,
      );
      return dir;
    },
    cleanup: () => rmSync(base, { recursive: true, force: true }),
  };
}

const at = (iso: string) => () => new Date(iso);

function io() {
  const o: string[] = [];
  const e: string[] = [];
  return {
    o,
    e,
    io: { out: (s: string) => o.push(s), err: (s: string) => e.push(s) },
  };
}

function resultLine(lines: string[], marker = WATCH_MARKER) {
  const all = lines
    .join("\n")
    .split("\n")
    .filter((l) => l.startsWith(`${marker} `));
  assert.equal(all.length, 1, lines.join("\n"));
  return JSON.parse(all[0]!.slice(marker.length + 1));
}

// ------------------------------------------------------------------ home

test("wall-doctor home: ~/.wall-doctor by default, an absolute WALL_DOCTOR_HOME wins", () => {
  assert.equal(HOME_ENV, "WALL_DOCTOR_HOME");
  assert.equal(wallDoctorHome({}), join(homedir(), ".wall-doctor"));
  assert.equal(wallDoctorHome({ [HOME_ENV]: "/srv/wd" }), "/srv/wd");
  for (const v of ["", "relative/wd"])
    assert.equal(
      wallDoctorHome({ [HOME_ENV]: v }),
      join(homedir(), ".wall-doctor"),
    );
  // The imports area follows the home; its own override still wins.
  assert.equal(
    defaultImportsDir({ [HOME_ENV]: "/srv/wd" }),
    join("/srv/wd", IMPORTS_DIR_NAME),
  );
  assert.equal(
    defaultImportsDir({
      [HOME_ENV]: "/srv/wd",
      WALL_DOCTOR_IMPORTS_DIR: "/x/wall-doctor-imports",
    }),
    "/x/wall-doctor-imports",
  );
});

// ------------------------------------------------------------- schema

test("watch registry: add writes a wall-doctor/watch@1 file that round-trips", () => {
  const s = setup();
  try {
    const c = addWatch(s.manual, {
      home: s.home,
      importsDir: s.importsDir,
      diagnosedAt: DIAG,
      now: at(T0),
    });
    assert.equal(c.changed, true);
    assert.equal(c.file, join(s.home, WATCH_FILE_NAME));
    const onDisk = JSON.parse(readFileSync(c.file, "utf8"));
    assert.deepEqual(parseRegistry(onDisk), c.registry);
    assert.deepEqual(onDisk, {
      schema: WATCH_SCHEMA,
      updatedAt: T0,
      projects: [
        {
          projectKey: manualProjectKey(s.manual),
          path: s.manual,
          name: "dead-memo-cli",
          source: "manual",
          repoUrl: null,
          addedAt: T0,
          firstDiagnosisAt: DIAG,
          watched: true,
          optedOutAt: null,
        },
      ],
    });
    assert.deepEqual(readRegistry({ home: s.home }).registry, c.registry);
    assert.equal(statSync(c.file).mode & 0o777, 0o600);
    assert.equal(statSync(s.home).mode & 0o777, 0o700);
  } finally {
    s.cleanup();
  }
});

test("watch registry: parseRegistry refuses anything that is not exactly the schema", () => {
  const entry = {
    projectKey: "patient-0123abcd",
    path: "/home/u/.wall-doctor/wall-doctor-imports/patient-0123abcd",
    name: "patient",
    source: "import",
    repoUrl: "https://github.com/o/patient.git",
    addedAt: T0,
    firstDiagnosisAt: DIAG,
    watched: true,
    optedOutAt: null,
  };
  const reg = { schema: WATCH_SCHEMA, updatedAt: T0, projects: [entry] };
  assert.deepEqual(parseRegistry(reg), reg);
  const bad: [string, unknown][] = [
    ["schema", { ...reg, schema: "wall-doctor/watch@2" }],
    ["extra top field", { ...reg, extra: 1 }],
    ["updatedAt", { ...reg, updatedAt: "yesterday" }],
    ["projects", { ...reg, projects: {} }],
    ["extra entry field", { ...reg, projects: [{ ...entry, x: 1 }] }],
    ["missing field", { ...reg, projects: [{ ...entry, name: undefined }] }],
    ["key", { ...reg, projects: [{ ...entry, projectKey: "../x" }] }],
    ["relative path", { ...reg, projects: [{ ...entry, path: "p" }] }],
    ["path ..", { ...reg, projects: [{ ...entry, path: "/a/../b" }] }],
    ["source", { ...reg, projects: [{ ...entry, source: "bot" }] }],
    [
      "repoUrl credentials",
      {
        ...reg,
        projects: [{ ...entry, repoUrl: "https://u:t@github.com/o/r" }],
      },
    ],
    [
      "repoUrl on manual",
      { ...reg, projects: [{ ...entry, source: "manual" }] },
    ],
    ["watched", { ...reg, projects: [{ ...entry, watched: "yes" }] }],
    [
      "opted out without optedOutAt",
      { ...reg, projects: [{ ...entry, watched: false }] },
    ],
    [
      "optedOutAt while watched",
      { ...reg, projects: [{ ...entry, optedOutAt: T1 }] },
    ],
    ["duplicate projectKey", { ...reg, projects: [entry, { ...entry }] }],
  ];
  for (const [why, v] of bad)
    assert.throws(() => parseRegistry(JSON.parse(JSON.stringify(v))), why);
  assert.throws(
    () => parseRegistry({ ...reg, projects: [entry, { ...entry }] }),
    /duplicate projectKey/,
  );
});

// ---------------------------------------------------------- operations

test("watch registry: add, opt-out, opt-in and remove", () => {
  const s = setup();
  try {
    const opts = { home: s.home, importsDir: s.importsDir };
    const key = manualProjectKey(s.manual);
    addWatch(s.manual, { ...opts, diagnosedAt: DIAG, now: at(T0) });

    const out = setWatched(key, false, { ...opts, now: at(T1) });
    assert.equal(out.changed, true);
    assert.deepEqual(
      [
        out.registry!.projects[0]!.watched,
        out.registry!.projects[0]!.optedOutAt,
      ],
      [false, T1],
    );
    assert.equal(out.registry!.updatedAt, T1);
    // The same state again changes nothing (and keeps the opt-out time).
    const again = setWatched(key, false, { ...opts, now: at(T2) });
    assert.equal(again.changed, false);
    assert.equal(readRegistry(opts).registry!.projects[0]!.optedOutAt, T1);
    assert.equal(readRegistry(opts).registry!.updatedAt, T1);

    const back = setWatched(key, true, { ...opts, now: at(T2) });
    assert.deepEqual(
      [
        back.registry!.projects[0]!.watched,
        back.registry!.projects[0]!.optedOutAt,
      ],
      [true, null],
    );
    // addedAt and firstDiagnosisAt survive the flips.
    assert.equal(back.registry!.projects[0]!.addedAt, T0);
    assert.equal(back.registry!.projects[0]!.firstDiagnosisAt, DIAG);

    const gone = removeWatch(key, { ...opts, now: at(T2) });
    assert.equal(gone.changed, true);
    assert.deepEqual(gone.registry!.projects, []);
    assert.deepEqual(readRegistry(opts).registry!.projects, []);
    // Removing an unlisted key is a no-op, not an error.
    assert.equal(removeWatch(key, opts).changed, false);
    assert.throws(
      () => setWatched(key, false, opts),
      (e) => e instanceof WatchInputError && /no such project/.test(e.message),
    );
  } finally {
    s.cleanup();
  }
});

test("watch registry: adding a listed project never duplicates it or undoes an opt-out", () => {
  const s = setup();
  try {
    const opts = { home: s.home, importsDir: s.importsDir };
    const key = manualProjectKey(s.manual);
    addWatch(s.manual, { ...opts, now: at(T0) });
    assert.equal(
      readRegistry(opts).registry!.projects[0]!.firstDiagnosisAt,
      null,
    );
    // A later add fills a missing firstDiagnosisAt only.
    const filled = addWatch(s.manual, {
      ...opts,
      diagnosedAt: DIAG,
      now: at(T1),
    });
    assert.equal(filled.changed, true);
    assert.equal(filled.registry!.projects.length, 1);
    assert.equal(filled.registry!.projects[0]!.firstDiagnosisAt, DIAG);
    assert.equal(filled.registry!.projects[0]!.addedAt, T0);
    setWatched(key, false, { ...opts, now: at(T1) });
    const re = addWatch(s.manual, { ...opts, diagnosedAt: T2, now: at(T2) });
    assert.equal(re.changed, false);
    assert.equal(re.registry!.projects.length, 1);
    assert.equal(re.registry!.projects[0]!.watched, false);
    assert.equal(re.registry!.projects[0]!.firstDiagnosisAt, DIAG);
    // The same directory through another spelling (trailing slash, symlink) is the same key.
    const alias = join(s.base, "alias");
    symlinkSync(s.manual, alias);
    assert.equal(addWatch(`${s.manual}/`, opts).changed, false);
    assert.equal(addWatch(alias, opts).changed, false);
    assert.equal(readRegistry(opts).registry!.projects.length, 1);
  } finally {
    s.cleanup();
  }
});

test("watch registry: a corrupt or duplicate-key file is refused and never overwritten", () => {
  const s = setup();
  try {
    const opts = { home: s.home, importsDir: s.importsDir };
    addWatch(s.manual, { ...opts, now: at(T0) });
    const file = join(s.home, WATCH_FILE_NAME);
    const reg = JSON.parse(readFileSync(file, "utf8")) as WatchRegistry;
    const dup = JSON.stringify({
      ...reg,
      projects: [reg.projects[0], reg.projects[0]],
    });
    for (const content of [
      dup,
      "{not json",
      JSON.stringify({ ...reg, schema: "x" }),
    ]) {
      writeFileSync(file, content);
      assert.throws(() => readRegistry(opts));
      assert.throws(() => setWatched(reg.projects[0]!.projectKey, false, opts));
      assert.throws(() => addWatch(s.manual, opts));
      assert.equal(readFileSync(file, "utf8"), content);
    }
    writeFileSync(file, " ".repeat(MAX_WATCH_BYTES + 1));
    assert.throws(() => readRegistry(opts), /larger than/);
  } finally {
    s.cleanup();
  }
});

// ---------------------------------------------------------- confinement

test("watch registry: a symlinked home or watch.json, or an unsafe home, is refused", () => {
  const s = setup();
  try {
    const real = join(s.base, "elsewhere");
    mkdirSync(real, { mode: 0o700 });
    symlinkSync(real, s.home);
    assert.throws(
      () => addWatch(s.manual, { home: s.home, importsDir: s.importsDir }),
      /symlink/,
    );
    assert.throws(() => listWatch({ home: s.home }), /symlink/);
    assert.deepEqual(readdirSync(real), []);
    rmSync(s.home);

    // watch.json itself a symlink: never read through, never written through.
    mkdirSync(s.home, { mode: 0o700 });
    const target = join(s.base, "target.json");
    const reg = {
      schema: WATCH_SCHEMA,
      updatedAt: T0,
      projects: [],
    };
    writeFileSync(target, JSON.stringify(reg));
    symlinkSync(target, join(s.home, WATCH_FILE_NAME));
    assert.throws(() => listWatch({ home: s.home }), /symlink/);
    assert.throws(
      () => addWatch(s.manual, { home: s.home, importsDir: s.importsDir }),
      /symlink/,
    );
    assert.equal(readFileSync(target, "utf8"), JSON.stringify(reg));
    assert.equal(readCapped(join(s.home, WATCH_FILE_NAME), 100).ok, false);
    rmSync(join(s.home, WATCH_FILE_NAME));

    // group/world-writable home
    chmodSync(s.home, 0o777);
    assert.throws(
      () => addWatch(s.manual, { home: s.home, importsDir: s.importsDir }),
      /writable/,
    );
    chmodSync(s.home, 0o700);
  } finally {
    s.cleanup();
  }
});

test("watch registry: paths inside Wall Doctor's own area, with '..' or not a directory are refused", () => {
  const s = setup();
  try {
    const opts = { home: s.home, importsDir: s.importsDir };
    s.makeImport("patient-0123abcd");
    const notImport = join(s.importsDir, "patient-0123abcd", "src");
    mkdirSync(notImport);
    const inHome = join(s.home, "checkins");
    mkdirSync(inHome);
    for (const p of [
      notImport,
      inHome,
      s.home,
      `${s.manual}/../dead-memo-cli`,
      join(s.base, "missing"),
      join(s.manual, "README.md"),
    ])
      assert.throws(
        () => addWatch(p, opts),
        (e) => e instanceof WatchInputError,
        p,
      );
    // A symlink to an import resolves to the import itself.
    const link = join(s.base, "link");
    symlinkSync(join(s.importsDir, "patient-0123abcd"), link);
    assert.equal(describeProject(link, opts).projectKey, "patient-0123abcd");
    // Paths with characters the panel does not accept are refused.
    const spaced = join(s.base, "has space");
    mkdirSync(spaced);
    assert.throws(() => addWatch(spaced, opts), /may contain only/);
  } finally {
    s.cleanup();
  }
});

test("watch registry: an import is keyed by its directory name and carries its checked origin URL", () => {
  const s = setup();
  try {
    const opts = { home: s.home, importsDir: s.importsDir };
    const dir = s.makeImport("patient-0123abcd");
    assert.deepEqual(describeProject(dir, opts), {
      projectKey: "patient-0123abcd",
      path: dir,
      name: "patient",
      source: "import",
      repoUrl: "https://github.com/o/patient.git",
    });
    const leaky = s.makeImport(
      "leaky-89abcdef",
      "https://user:tok@github.com/o/leaky",
    );
    assert.equal(describeProject(leaky, opts).repoUrl, null);
    const c = addWatch(dir, { ...opts, diagnosedAt: DIAG, now: at(T0) });
    assert.equal(c.registry!.projects[0]!.source, "import");
    assert.equal(c.projectKey, "patient-0123abcd");
    // Manual keys: slug of the real path plus a hash, so look-alike paths differ.
    const a = manualProjectKey("/a-b/c");
    const b = manualProjectKey("/a/b-c");
    assert.notEqual(a, b);
    assert.match(a, /^a-b-c-[0-9a-f]{8}$/);
  } finally {
    s.cleanup();
  }
});

// ---------------------------------------------------------- atomic write

test("watch registry: a failed write leaves the previous file untouched and no temp file", () => {
  const s = setup();
  try {
    const opts = { home: s.home, importsDir: s.importsDir };
    addWatch(s.manual, { ...opts, now: at(T0) });
    const file = join(s.home, WATCH_FILE_NAME);
    const before = readFileSync(file, "utf8");
    const key = manualProjectKey(s.manual);
    assert.throws(
      () =>
        setWatched(key, false, {
          ...opts,
          now: at(T1),
          rename: () => {
            throw new Error("disk full");
          },
        }),
      /disk full/,
    );
    assert.equal(readFileSync(file, "utf8"), before);
    const names = () =>
      readdirSync(s.home).filter((n) => n !== IMPORTS_DIR_NAME);
    assert.deepEqual(names(), [WATCH_FILE_NAME]);
    setWatched(key, false, { ...opts, now: at(T1) });
    assert.deepEqual(names(), [WATCH_FILE_NAME]);
    assert.notEqual(readFileSync(file, "utf8"), before);
    // writeRegistry validates before writing anything.
    assert.throws(() =>
      writeRegistry(realpathSync(s.home), {
        schema: WATCH_SCHEMA,
        updatedAt: "now",
        projects: [],
      } as unknown as WatchRegistry),
    );
    assert.deepEqual(names(), [WATCH_FILE_NAME]);
  } finally {
    s.cleanup();
  }
});

test("watch registry: list and remove never create the home", () => {
  const s = setup();
  try {
    const l = listWatch({ home: s.home });
    assert.deepEqual(
      [l.exists, l.registry, l.file],
      [false, null, join(s.home, WATCH_FILE_NAME)],
    );
    assert.equal(
      removeWatch("patient-0123abcd", { home: s.home }).changed,
      false,
    );
    assert.throws(() => statSync(s.home));
  } finally {
    s.cleanup();
  }
});

// ------------------------------------------------------------------ CLI

test("watch CLI: every action prints one result line that echoes the nonce", () => {
  const s = setup();
  try {
    const deps = { home: s.home, importsDir: s.importsDir, now: at(T0) };
    const key = manualProjectKey(s.manual);
    const runs: [string[], string, boolean][] = [
      [
        ["add", s.manual, "--diagnosed-at", DIAG, "--nonce", NONCE],
        "add",
        true,
      ],
      [["set", key, "--watched", "false", "--nonce", NONCE], "set", true],
      [["set", key, "--nonce", NONCE, "--watched", "true"], "set", true],
      [["list", "--nonce", NONCE], "list", false],
      [["remove", key, "--nonce", NONCE], "remove", true],
    ];
    for (const [argv, action, changed] of runs) {
      const c = io();
      assert.equal(main(argv, c.io, deps), 0, c.e.join("\n"));
      const r = resultLine(c.o);
      assert.equal(r.schema, WATCH_RESULT_SCHEMA);
      assert.equal(r.nonce, NONCE);
      assert.equal(r.action, action);
      assert.equal(r.changed, changed);
      if (action !== "list") assert.equal(r.projectKey, key);
      assert.deepEqual(r.registry, readRegistry({ home: s.home }).registry);
    }
    const c = io();
    assert.equal(main(["list"], c.io, deps), 0);
    assert.equal(resultLine(c.o).nonce, "");
  } finally {
    s.cleanup();
  }
});

test("watch CLI: usage errors exit 2 without a result line; rejected input prints a failed line", () => {
  const s = setup();
  try {
    const deps = { home: s.home, importsDir: s.importsDir };
    for (const argv of [
      [],
      ["frobnicate"],
      ["add"],
      ["add", "--nonce", NONCE],
      ["add", s.manual, "--watched", "true"],
      ["set", "k"],
      ["set", "k", "--watched", "maybe"],
      ["set", "k", "--watched", "true", "--watched", "false"],
      ["remove", "k", "--diagnosed-at", DIAG],
      ["list", "extra"],
      ["list", "--nonce", "XYZ"],
      ["list", "--nonce"],
    ]) {
      const c = io();
      assert.equal(main(argv, c.io, deps), 2, argv.join(" "));
      assert.equal(c.o.length, 0, argv.join(" "));
      assert.match(c.e.join("\n"), /Usage: npm run watch/);
    }
    const c = io();
    assert.equal(
      main(
        ["add", s.manual, "--diagnosed-at", "yesterday", "--nonce", NONCE],
        c.io,
        deps,
      ),
      2,
    );
    const f = resultLine(c.o, WATCH_FAILED_MARKER);
    assert.deepEqual([f.nonce, f.action], [NONCE, "add"]);
    const u = io();
    assert.equal(main(["set", "nope", "--watched", "false"], u.io, deps), 2);
    assert.match(resultLine(u.o, WATCH_FAILED_MARKER).error, /no such project/);
    // A registry that cannot be read safely is an IO error (exit 1).
    writeFileSync(join(s.home, WATCH_FILE_NAME), "{");
    const r = io();
    assert.equal(main(["list", "--nonce", NONCE], r.io, deps), 1);
    assert.equal(resultLine(r.o, WATCH_FAILED_MARKER).nonce, NONCE);
    const h = io();
    assert.equal(main(["--help"], h.io, deps), 0);
  } finally {
    s.cleanup();
  }
});
