import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  chownSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, join } from "node:path";
import {
  IMPORT_FAILED_MARKER,
  IMPORT_LIST_FAILED_MARKER,
  IMPORT_LIST_MARKER,
  IMPORT_LIST_SCHEMA,
  IMPORT_MARKER,
  IMPORT_SCHEMA,
  IMPORTS_DIR_ENV,
  IMPORTS_DIR_NAME,
  REMOVE_IMPORT_FAILED_MARKER,
  REMOVE_IMPORT_MARKER,
  REMOVE_IMPORT_SCHEMA,
  assertImportPath,
  checkRepoUrl,
  cloneArgs,
  defaultImportsDir,
  discardImport,
  importRepository,
  listImports,
  deniedHost,
  looksLikeProjectRoot,
  redact,
  removeImport,
  verifyArea,
} from "./import.ts";
import type { GitRunner } from "./import.ts";
import { listMain, main, removeMain } from "./import-cli.ts";
import { recordCheckin } from "./checkin.ts";
import { addWatch, readRegistry } from "./watch.ts";
import { runDiagnosis } from "./run.ts";

const URL = "https://example.com/owner/patient.git";

const git = (cwd: string, ...args: string[]) =>
  execFileSync(
    "git",
    [
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@example.com",
      "-c",
      "commit.gpgsign=false",
      "-c",
      "init.defaultBranch=main",
      ...args,
    ],
    { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );

/** A temp dir with a local fixture repo (two commits) and an empty imports area path. */
function setup(files: Record<string, string> = { "README.md": "# patient\n" }) {
  const base = realpathSync(
    mkdtempSync(join(tmpdir(), "wall-doctor-import-test-")),
  );
  const source = join(base, "source");
  mkdirSync(source);
  git(source, "init", "-q");
  writeFileSync(join(source, "old.txt"), "first\n");
  git(source, "add", ".");
  git(source, "commit", "-q", "-m", "first");
  for (const [rel, content] of Object.entries(files)) {
    const p = join(source, ...rel.split("/"));
    mkdirSync(join(p, ".."), { recursive: true });
    writeFileSync(p, content);
  }
  git(source, "add", ".");
  git(source, "commit", "-q", "-m", "second", "--allow-empty");
  const area = join(base, "imports");
  return {
    base,
    source,
    area,
    cleanup: () => rmSync(base, { recursive: true, force: true }),
  };
}

/**
 * Git runner for tests: checks the exact restricted clone arguments, then runs
 * the real git against the local fixture instead of the network URL.
 */
function localGit(source: string, seen: string[][] = []): GitRunner {
  return (args, env) => {
    seen.push(args);
    const url = args[args.length - 2]!;
    const dest = args[args.length - 1]!;
    assert.deepEqual(args, cloneArgs(url, dest));
    assert.equal(env.GIT_TERMINAL_PROMPT, "0");
    const local = args.map((a) => (a === url ? `file://${source}` : a));
    // the https-only restriction is lifted for the local file transport only
    local.splice(0, 0, "-c", "protocol.file.allow=always");
    try {
      execFileSync("git", local, {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
      return { exitCode: 0, output: "" };
    } catch (e) {
      const err = e as { status?: number; stderr?: string };
      return { exitCode: err.status ?? 1, output: err.stderr ?? "" };
    }
  };
}

const ID = () => "0123abcd";

// ------------------------------------------------------------------- URL

test("checkRepoUrl accepts plain https repository URLs and derives the display name", () => {
  for (const [input, url, name] of [
    [
      "https://github.com/k0m0ri/dead-memo-cli",
      "https://github.com/k0m0ri/dead-memo-cli",
      "dead-memo-cli",
    ],
    [
      "https://github.com/k0m0ri/dead-memo-cli.git",
      "https://github.com/k0m0ri/dead-memo-cli.git",
      "dead-memo-cli",
    ],
    ["  https://github.com/o/r/  ", "https://github.com/o/r", "r"],
    [
      "https://gitlab.com/group/sub/project.git",
      "https://gitlab.com/group/sub/project.git",
      "project",
    ],
    [
      "https://git.example.com:8443/team/my_repo.v2",
      "https://git.example.com:8443/team/my_repo.v2",
      "my_repo.v2",
    ],
  ]) {
    const r = checkRepoUrl(input!);
    assert.ok(r.ok, `${input}: ${r.ok ? "" : r.error}`);
    assert.equal(r.url, url);
    assert.equal(r.name, name);
  }
});

test("checkRepoUrl rejects other schemes, credentials, query, fragment, encoding and traversal", () => {
  for (const input of [
    "",
    "http://github.com/o/r",
    "git@github.com:o/r.git",
    "ssh://git@github.com/o/r",
    "file:///etc/passwd",
    "ext::sh -c touch% /tmp/pwned",
    "https://user:token@github.com/o/r",
    "https://token@github.com/o/r",
    "https://github.com/o/r?x=1",
    "https://github.com/o/r#main",
    "https://github.com/o/%2e%2e/r",
    "https://github.com/o/../r",
    "https://github.com/o/./r",
    "https://github.com/o//r",
    "https://github.com/o/-r",
    "https://github.com/o/.git",
    "https://github.com/o r/x",
    "https://github.com/o/r;rm -rf",
    "https://github.com/onlyowner",
    "https://github.com",
    "https://-bad.com/o/r",
    "https://localhost/o/r",
    "https://foo.localhost/o/r",
    "https://intranet/o/r",
    "https://gitlab.internal/o/r",
    "https://metadata.google.internal/computeMetadata/v1",
    "https://nas.local/o/r",
    "https://169.254.169.254/latest/meta-data",
    "https://169.254.0.1/o/r",
    "https://127.0.0.1/o/r",
    "https://127.1.2.3:8443/o/r",
    "https://0.0.0.0/o/r",
    "https://10.0.0.5/o/r",
    "https://172.16.0.1/o/r",
    "https://172.31.255.255/o/r",
    "https://192.168.1.10/o/r",
    "https://100.64.0.1/o/r",
    "https://224.0.0.1/o/r",
    "https://2130706433/o/r",
    "https://0x7f.0.0.1/o/r",
    "https://0177.0.0.1/o/r",
    "https://127.1/o/r",
    "https://github.com:99999/o/r",
    `https://github.com/o/${"a".repeat(300)}`,
  ]) {
    const r = checkRepoUrl(input);
    assert.equal(r.ok, false, `accepted: ${input}`);
  }
});

// ---------------------------------------------------------- import (local)

test("importRepository shallow-clones into a direct child of the imports area and returns path and name", () => {
  const s = setup({
    "README.md": "# patient\n",
    ".kiro/steering/product.md": "# P\n",
  });
  try {
    const seen: string[][] = [];
    const r = importRepository(URL, {
      importsDir: s.area,
      git: localGit(s.source, seen),
      randomId: ID,
    });
    assert.equal(r.name, "patient");
    assert.equal(r.url, URL);
    assert.equal(r.path, join(s.area, "patient-0123abcd"));
    assert.ok(statSync(join(r.path, ".kiro/steering/product.md")).isFile());
    assert.deepEqual(readdirSync(s.area), ["patient-0123abcd"]);
    // shallow: only the newest commit was fetched
    assert.equal(git(r.path, "rev-list", "--count", "HEAD").trim(), "1");
    // restricted clone flags were passed to git
    const args = seen[0]!;
    for (const flag of [
      "protocol.allow=never",
      "protocol.https.allow=always",
      "core.symlinks=false",
      "core.hooksPath=/dev/null",
      "http.followRedirects=false",
      "--depth",
      "--no-recurse-submodules",
      "--",
    ])
      assert.ok(args.includes(flag), flag);
  } finally {
    s.cleanup();
  }
});

test("an invalid URL never reaches git and creates nothing", () => {
  const s = setup();
  try {
    let called = false;
    assert.throws(
      () =>
        importRepository("https://user:pw@example.com/o/r", {
          importsDir: s.area,
          git: () => {
            called = true;
            return { exitCode: 0, output: "" };
          },
        }),
      /invalid repository URL/,
    );
    assert.equal(called, false);
    assert.equal(existsSync(s.area), false);
  } finally {
    s.cleanup();
  }
});

test("a failed clone removes its partial directory inside the area and reports the error", () => {
  const s = setup();
  try {
    assert.throws(
      () =>
        importRepository(URL, {
          importsDir: s.area,
          randomId: ID,
          git: (args) => {
            mkdirSync(args[args.length - 1]!);
            writeFileSync(join(args[args.length - 1]!, "partial"), "x");
            return { exitCode: 128, output: "fatal: repository not found" };
          },
        }),
      /git clone failed \(exit 128\): fatal: repository not found/,
    );
    assert.deepEqual(readdirSync(s.area), []);
  } finally {
    s.cleanup();
  }
});

test("a clone that does not look like a project root is discarded", () => {
  const s = setup({});
  try {
    rmSync(join(s.source, "old.txt"));
    writeFileSync(join(s.source, "data.bin"), "x");
    git(s.source, "add", "-A");
    git(s.source, "commit", "-q", "-m", "no root markers");
    assert.throws(
      () =>
        importRepository(URL, {
          importsDir: s.area,
          git: localGit(s.source),
          randomId: ID,
        }),
      /does not look like a project root/,
    );
    assert.deepEqual(readdirSync(s.area), []);
  } finally {
    s.cleanup();
  }
});

test("an existing import directory is never overwritten", () => {
  const s = setup();
  try {
    mkdirSync(join(s.area, "patient-0123abcd"), { recursive: true });
    writeFileSync(join(s.area, "patient-0123abcd", "keep"), "x");
    assert.throws(
      () =>
        importRepository(URL, {
          importsDir: s.area,
          git: localGit(s.source),
          randomId: ID,
        }),
      /already exists/,
    );
    assert.equal(
      readFileSync(join(s.area, "patient-0123abcd", "keep"), "utf8"),
      "x",
    );
  } finally {
    s.cleanup();
  }
});

test("a relative imports area is rejected", () => {
  assert.throws(
    () =>
      importRepository(URL, {
        importsDir: "imports",
        git: () => ({ exitCode: 0, output: "" }),
      }),
    /absolute/,
  );
});

test("diagnosis of an imported repository is read-only", () => {
  const s = setup({
    "README.md": "# patient\n",
    "package.json": '{"name":"patient"}\n',
  });
  try {
    const r = importRepository(URL, {
      importsDir: s.area,
      git: localGit(s.source),
      randomId: ID,
    });
    const snapshot = () =>
      execFileSync("git", ["status", "--porcelain", "--ignored"], {
        cwd: r.path,
        encoding: "utf8",
      }) + readdirSync(r.path).join(",");
    const before = snapshot();
    const d = runDiagnosis(r.path, new Date("2026-11-21T00:00:00Z"));
    assert.equal(d.repoName, "patient-0123abcd");
    assert.equal(snapshot(), before);
  } finally {
    s.cleanup();
  }
});

test("looksLikeProjectRoot needs a manifest, README or harness directory", () => {
  const base = mkdtempSync(join(tmpdir(), "wall-doctor-root-test-"));
  try {
    assert.equal(looksLikeProjectRoot(base), false);
    mkdirSync(join(base, ".git"));
    assert.equal(looksLikeProjectRoot(base), false);
    mkdirSync(join(base, ".kiro"));
    assert.equal(looksLikeProjectRoot(base), true);
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

// ------------------------------------------------------------ confinement

test("assertImportPath accepts only direct import children of the area", () => {
  const s = setup();
  try {
    mkdirSync(s.area, { mode: 0o700 });
    const ok = join(s.area, "patient-0123abcd");
    assert.equal(assertImportPath(s.area, ok), ok);
    for (const bad of [
      s.area,
      join(s.area, "patient-0123abcd", "nested-0123abcd"),
      join(s.base, "source"),
      join(s.base, "victim-0123abcd"),
      `${s.area}/../imports/patient-0123abcd`,
      `${s.area}/../victim-0123abcd`,
      join(s.area, "no-id"),
      join(s.area, ".hidden-0123abcd"),
      "patient-0123abcd",
      "/",
    ])
      assert.throws(() => assertImportPath(s.area, bad), Error, bad);
  } finally {
    s.cleanup();
  }
});

test("discardImport removes an imported clone", () => {
  const s = setup();
  try {
    const r = importRepository(URL, {
      importsDir: s.area,
      git: localGit(s.source),
      randomId: ID,
    });
    assert.equal(discardImport(r.path, { importsDir: s.area }), r.path);
    assert.equal(existsSync(r.path), false);
    assert.ok(existsSync(s.area));
    assert.ok(existsSync(join(s.source, "README.md")));
  } finally {
    s.cleanup();
  }
});

test("discardImport rejects a traversal out of the area and leaves the outside directory intact", () => {
  const s = setup();
  try {
    mkdirSync(s.area, { mode: 0o700 });
    const victim = join(s.base, "victim-0123abcd");
    mkdirSync(victim);
    writeFileSync(join(victim, "keep"), "x");
    for (const p of [
      `${s.area}/../victim-0123abcd`,
      `${s.area}/patient-0123abcd/../../victim-0123abcd`,
      victim,
      s.source,
      s.area,
      s.base,
    ])
      assert.throws(() => discardImport(p, { importsDir: s.area }), Error, p);
    assert.equal(readFileSync(join(victim, "keep"), "utf8"), "x");
    assert.ok(existsSync(join(s.source, "README.md")));
  } finally {
    s.cleanup();
  }
});

test("discardImport never follows a symlink in the area to a directory outside it", () => {
  const s = setup();
  try {
    mkdirSync(s.area, { mode: 0o700 });
    const outside = join(s.base, "outside");
    mkdirSync(outside);
    writeFileSync(join(outside, "keep"), "x");
    const link = join(s.area, "patient-0123abcd");
    symlinkSync(outside, link, "dir");
    assert.throws(() => discardImport(link, { importsDir: s.area }), /symlink/);
    assert.equal(readFileSync(join(outside, "keep"), "utf8"), "x");
  } finally {
    s.cleanup();
  }
});

test("discardImport checks confinement by real path, so an alias of the area still resolves inside it", () => {
  const s = setup();
  try {
    mkdirSync(s.area, { mode: 0o700 });
    const alias = join(s.base, "alias");
    symlinkSync(s.area, alias, "dir");
    mkdirSync(join(s.area, "patient-0123abcd"));
    // the alias resolves to the same real area, so this is still confined
    assert.equal(
      discardImport(join(alias, "patient-0123abcd"), { importsDir: s.area }),
      join(s.area, "patient-0123abcd"),
    );
    assert.equal(existsSync(join(s.area, "patient-0123abcd")), false);
  } finally {
    s.cleanup();
  }
});

// -------------------------------------------------------------------- CLI

function io() {
  const out: string[] = [];
  const err: string[] = [];
  return {
    out,
    err,
    io: { out: (x: string) => out.push(x), err: (x: string) => err.push(x) },
  };
}

test("CLI prints one machine-readable import line on success", () => {
  const s = setup();
  try {
    const c = io();
    const code = main([URL, "--nonce", "00112233445566778899aabb"], c.io, {
      importsDir: s.area,
      git: localGit(s.source),
      randomId: ID,
    });
    assert.equal(code, 0);
    const line = c.out
      .join("\n")
      .split("\n")
      .find((l) => l.startsWith(`${IMPORT_MARKER} {`))!;
    assert.deepEqual(JSON.parse(line.slice(IMPORT_MARKER.length + 1)), {
      schema: IMPORT_SCHEMA,
      nonce: "00112233445566778899aabb",
      url: URL,
      name: "patient",
      area: s.area,
      path: join(s.area, "patient-0123abcd"),
    });
  } finally {
    s.cleanup();
  }
});

test("CLI prints a failure line and exit 2 for an invalid URL, 1 for a failed clone", () => {
  const s = setup();
  try {
    let c = io();
    assert.equal(
      main(["http://example.com/o/r"], c.io, { importsDir: s.area }),
      2,
    );
    assert.match(c.out.join("\n"), new RegExp(`^${IMPORT_FAILED_MARKER} \\{`));
    // a rejected URL (possibly carrying a token) is never echoed back
    c = io();
    assert.equal(
      main(["https://user:s3cret@example.com/o/r"], c.io, {
        importsDir: s.area,
      }),
      2,
    );
    assert.doesNotMatch([...c.out, ...c.err].join("\n"), /s3cret/);
    c = io();
    assert.equal(
      main([URL], c.io, {
        importsDir: s.area,
        git: () => ({ exitCode: 128, output: "fatal: nope" }),
      }),
      1,
    );
    const f = JSON.parse(c.out[0]!.slice(IMPORT_FAILED_MARKER.length + 1));
    assert.equal(f.url, URL);
    assert.match(f.error, /fatal: nope/);
    c = io();
    assert.equal(main([], c.io), 2);
    assert.equal(main([URL, "extra"], c.io), 2);
    assert.equal(main(["--copy-to", "/x"], c.io), 2);
  } finally {
    s.cleanup();
  }
});

test("CLI --discard removes an import and rejects a traversal", () => {
  const s = setup();
  try {
    const r = importRepository(URL, {
      importsDir: s.area,
      git: localGit(s.source),
      randomId: ID,
    });
    const victim = join(s.base, "victim-0123abcd");
    mkdirSync(victim);
    let c = io();
    assert.equal(
      main(["--discard", `${s.area}/../victim-0123abcd`], c.io, {
        importsDir: s.area,
      }),
      2,
    );
    assert.ok(existsSync(victim));
    c = io();
    assert.equal(main(["--discard", r.path], c.io, { importsDir: s.area }), 0);
    assert.equal(existsSync(r.path), false);
  } finally {
    s.cleanup();
  }
});

// ------------------------------------------------------ review fixes (#81)

test("deniedHost refuses internal addresses and keeps public hosts and addresses", () => {
  for (const h of [
    "github.com",
    "gitlab.com",
    "8.8.8.8",
    "172.32.0.1",
    "11.0.0.1",
  ])
    assert.equal(deniedHost(h), "", h);
  for (const h of [
    "169.254.169.254",
    "127.0.0.1",
    "10.1.2.3",
    "localhost",
    "host",
  ])
    assert.notEqual(deniedHost(h), "", h);
  assert.equal(checkRepoUrl("https://169.254.169.254/a/b").ok, false);
});

test("the imports area is created with mode 0700", () => {
  const s = setup();
  try {
    importRepository(URL, {
      importsDir: s.area,
      git: localGit(s.source),
      randomId: ID,
    });
    assert.equal(statSync(s.area).mode & 0o777, 0o700);
  } finally {
    s.cleanup();
  }
});

test("a group- or world-writable imports area is refused (fail closed)", () => {
  const s = setup();
  try {
    mkdirSync(s.area, { mode: 0o700 });
    chmodSync(s.area, 0o777);
    let called = false;
    const git: GitRunner = () => {
      called = true;
      return { exitCode: 0, output: "" };
    };
    assert.throws(
      () => importRepository(URL, { importsDir: s.area, git }),
      /world-writable/,
    );
    assert.equal(called, false);
    mkdirSync(join(s.area, "patient-0123abcd"));
    assert.throws(
      () =>
        discardImport(join(s.area, "patient-0123abcd"), { importsDir: s.area }),
      /world-writable/,
    );
    assert.ok(existsSync(join(s.area, "patient-0123abcd")));
    chmodSync(s.area, 0o720);
    assert.throws(() => verifyArea(s.area), /group- or world-writable/);
  } finally {
    s.cleanup();
  }
});

test("an imports area that is a symlink is refused, even to an own 0700 directory", () => {
  const s = setup();
  try {
    const real = join(s.base, "real-area");
    mkdirSync(real, { mode: 0o700 });
    symlinkSync(real, s.area, "dir");
    assert.throws(
      () =>
        importRepository(URL, { importsDir: s.area, git: localGit(s.source) }),
      /not a symlink/,
    );
    assert.deepEqual(readdirSync(real), []);
  } finally {
    s.cleanup();
  }
});

test(
  "an imports area owned by another user is refused",
  { skip: process.getuid?.() !== 0 },
  () => {
    // Only root can hand a directory to another uid; elsewhere this case is covered by code review.
    const s = setup();
    try {
      mkdirSync(s.area, { mode: 0o700 });
      chownSync(s.area, 65534, 65534);
      assert.throws(() => verifyArea(s.area), /not owned by the current user/);
    } finally {
      s.cleanup();
    }
  },
);

test("a clone result that is a symlink or file is removed itself, never followed", () => {
  const s = setup();
  try {
    const outside = join(s.base, "outside");
    mkdirSync(outside);
    writeFileSync(join(outside, "keep"), "x");
    for (const make of [
      (dest: string) => symlinkSync(outside, dest, "dir"),
      (dest: string) => writeFileSync(dest, "not a dir"),
    ])
      assert.throws(
        () =>
          importRepository(URL, {
            importsDir: s.area,
            randomId: ID,
            git: (args) => {
              make(args[args.length - 1]!);
              return { exitCode: 0, output: "" };
            },
          }),
        /not a directory \(symlink or file\); it was removed/,
      );
    assert.deepEqual(readdirSync(s.area), []);
    assert.equal(readFileSync(join(outside, "keep"), "utf8"), "x");
  } finally {
    s.cleanup();
  }
});

test("a failed clone that left a symlink removes the link, not its target", () => {
  const s = setup();
  try {
    const outside = join(s.base, "outside");
    mkdirSync(outside);
    writeFileSync(join(outside, "keep"), "x");
    assert.throws(() =>
      importRepository(URL, {
        importsDir: s.area,
        randomId: ID,
        git: (args) => {
          symlinkSync(outside, args[args.length - 1]!, "dir");
          return { exitCode: 128, output: "fatal" };
        },
      }),
    );
    assert.deepEqual(readdirSync(s.area), []);
    assert.equal(readFileSync(join(outside, "keep"), "utf8"), "x");
  } finally {
    s.cleanup();
  }
});

test("git output is redacted before it reaches the failure line or stderr", () => {
  assert.equal(
    redact(
      "fatal: unable to access 'https://user:tok3n@evil.example/x.git/': 403",
    ),
    "fatal: unable to access '<url>': 403",
  );
  assert.equal(
    redact("redirect to user:tok3n@evil.example:x"),
    "redirect to <redacted>@evil.example:x",
  );
  const s = setup();
  try {
    const c = io();
    const code = main([URL], c.io, {
      importsDir: s.area,
      git: () => ({
        exitCode: 128,
        output:
          "warning: redirecting to https://u:tok3n@mirror.example/o/r.git/\nfatal: auth failed for ghp:tok3n@host",
      }),
    });
    assert.equal(code, 1);
    const all = [...c.out, ...c.err].join("\n");
    assert.doesNotMatch(all, /tok3n/);
    assert.match(all, /<url>/);
  } finally {
    s.cleanup();
  }
});

test("CLI rejects a malformed --nonce and echoes a valid one in the failure line", () => {
  const s = setup();
  try {
    let c = io();
    assert.equal(
      main([URL, "--nonce", "XYZ"], c.io, { importsDir: s.area }),
      2,
    );
    assert.equal(main([URL, "--nonce"], c.io, { importsDir: s.area }), 2);
    assert.equal(
      main([URL, "--other", "0011223344556677"], c.io, { importsDir: s.area }),
      2,
    );
    c = io();
    main([URL, "--nonce", "0011223344556677"], c.io, {
      importsDir: s.area,
      git: () => ({ exitCode: 128, output: "fatal" }),
    });
    assert.equal(
      JSON.parse(c.out[0]!.slice(IMPORT_FAILED_MARKER.length + 1)).nonce,
      "0011223344556677",
    );
  } finally {
    s.cleanup();
  }
});

test("the clone never follows HTTP redirects (config set before the clone subcommand)", () => {
  const args = cloneArgs(URL, "/tmp/wall-doctor-imports/patient-0123abcd");
  const at = args.indexOf("http.followRedirects=false");
  assert.ok(at > 0, "http.followRedirects=false missing");
  assert.equal(args[at - 1], "-c");
  assert.ok(at < args.indexOf("clone"));
  assert.equal(
    args.filter((a) => a.startsWith("http.followRedirects")).length,
    1,
  );
});

// ------------------------------------------------------------------- list

/** Every path under `dir` with its kind, for before/after comparisons. */
function tree(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return (readdirSync(dir, { recursive: true }) as string[])
    .map((rel) => {
      const st = lstatSync(join(dir, rel));
      return `${rel}:${st.isSymbolicLink() ? "l" : st.isDirectory() ? "d" : "f"}:${st.mtimeMs}`;
    })
    .sort();
}

function listLine(out: string[]) {
  const line = out
    .join("\n")
    .split("\n")
    .find((l) => l.startsWith(`${IMPORT_LIST_MARKER} {`))!;
  return JSON.parse(line.slice(IMPORT_LIST_MARKER.length + 1));
}

test("listImports reports a missing imports area as missing and never creates it", () => {
  const s = setup();
  try {
    assert.deepEqual(listImports({ importsDir: s.area }), {
      area: s.area,
      exists: false,
      projects: [],
    });
    assert.equal(existsSync(s.area), false);
    const c = io();
    assert.equal(
      listMain(["--nonce", "00112233445566778899aabb"], c.io, {
        importsDir: s.area,
      }),
      0,
    );
    assert.deepEqual(listLine(c.out), {
      schema: IMPORT_LIST_SCHEMA,
      nonce: "00112233445566778899aabb",
      area: s.area,
      exists: false,
      projects: [],
    });
    assert.equal(existsSync(s.area), false);
  } finally {
    s.cleanup();
  }
});

test("listImports lists an empty imports area as empty", () => {
  const s = setup();
  try {
    mkdirSync(s.area, { mode: 0o700 });
    assert.deepEqual(listImports({ importsDir: s.area }), {
      area: s.area,
      exists: true,
      projects: [],
    });
  } finally {
    s.cleanup();
  }
});

test("listImports counts only real directories directly under the area and changes nothing", () => {
  const s = setup();
  try {
    mkdirSync(s.area, { mode: 0o700 });
    mkdirSync(join(s.area, "zeta-0123abcd", "nested", "deeper"), {
      recursive: true,
    });
    mkdirSync(join(s.area, "alpha-89abcdef"));
    mkdirSync(join(s.area, ".hidden"));
    mkdirSync(join(s.area, "has space"));
    writeFileSync(join(s.area, "notes.txt"), "a file\n");
    const outside = join(s.base, "outside");
    mkdirSync(outside);
    symlinkSync(outside, join(s.area, "link-0123abcd"));
    const before = tree(s.area);
    const l = listImports({ importsDir: s.area });
    assert.deepEqual(l, {
      area: s.area,
      exists: true,
      projects: [
        { name: "alpha-89abcdef", path: join(s.area, "alpha-89abcdef") },
        { name: "zeta-0123abcd", path: join(s.area, "zeta-0123abcd") },
      ],
    });
    const c = io();
    assert.equal(listMain([], c.io, { importsDir: s.area }), 0);
    assert.deepEqual(listLine(c.out).projects, l.projects);
    assert.equal(listLine(c.out).nonce, "");
    assert.deepEqual(tree(s.area), before);
  } finally {
    s.cleanup();
  }
});

test("listImports fails closed on an unsafe imports area, and the list CLI reports it", () => {
  const s = setup();
  try {
    mkdirSync(s.area, { mode: 0o700 });
    chmodSync(s.area, 0o777);
    assert.throws(
      () => listImports({ importsDir: s.area }),
      /group- or world-writable/,
    );
    const c = io();
    assert.equal(listMain([], c.io, { importsDir: s.area }), 1);
    const line = c.out.find((l) =>
      l.startsWith(`${IMPORT_LIST_FAILED_MARKER} {`),
    )!;
    assert.match(
      JSON.parse(line.slice(IMPORT_LIST_FAILED_MARKER.length + 1)).error,
      /world-writable/,
    );
    chmodSync(s.area, 0o700);
    const link = join(s.base, "link-area");
    symlinkSync(s.area, link);
    assert.throws(() => listImports({ importsDir: link }), /symlink/);
    assert.throws(() => listImports({ importsDir: "relative" }), /absolute/);
  } finally {
    s.cleanup();
  }
});

test("list CLI rejects anything but an optional --nonce", () => {
  const c = io();
  assert.equal(listMain(["--nonce", "XYZ"], c.io, { importsDir: "/x" }), 2);
  assert.equal(listMain(["--nonce"], c.io, { importsDir: "/x" }), 2);
  assert.equal(listMain(["/some/path"], c.io, { importsDir: "/x" }), 2);
  assert.equal(listMain(["--discard", "/x/y"], c.io, { importsDir: "/x" }), 2);
});

test("a successful import also lists the imports area with the same nonce", () => {
  const s = setup();
  try {
    const c = io();
    const code = main([URL, "--nonce", "00112233445566778899aabb"], c.io, {
      importsDir: s.area,
      git: localGit(s.source),
      randomId: ID,
    });
    assert.equal(code, 0);
    assert.deepEqual(listLine(c.out), {
      schema: IMPORT_LIST_SCHEMA,
      nonce: "00112233445566778899aabb",
      area: s.area,
      exists: true,
      projects: [
        { name: "patient-0123abcd", path: join(s.area, "patient-0123abcd") },
      ],
    });
  } finally {
    s.cleanup();
  }
});

test("default imports area: stable per-user path under the home directory, not $TMPDIR (Issue #104)", () => {
  const expected = join(homedir(), ".wall-doctor", IMPORTS_DIR_NAME);
  assert.equal(defaultImportsDir({}), expected);
  assert.equal(basename(defaultImportsDir({})), IMPORTS_DIR_NAME);
  assert.equal(IMPORTS_DIR_NAME, "wall-doctor-imports");
  // A per-session $TMPDIR (as on the Crew host) does not change the area.
  assert.equal(
    defaultImportsDir({ TMPDIR: "/home/u/.kiro/crew/scratch/74f56c94" }),
    expected,
  );
});

test("default imports area: an absolute WALL_DOCTOR_IMPORTS_DIR wins", () => {
  assert.equal(IMPORTS_DIR_ENV, "WALL_DOCTOR_IMPORTS_DIR");
  assert.equal(
    defaultImportsDir({ [IMPORTS_DIR_ENV]: "/srv/wd/wall-doctor-imports" }),
    "/srv/wd/wall-doctor-imports",
  );
});

test("default imports area: an empty or relative WALL_DOCTOR_IMPORTS_DIR is ignored", () => {
  const expected = join(homedir(), ".wall-doctor", IMPORTS_DIR_NAME);
  for (const v of [
    "",
    "relative/wall-doctor-imports",
    "./wall-doctor-imports",
    "~/x",
  ])
    assert.equal(defaultImportsDir({ [IMPORTS_DIR_ENV]: v }), expected, v);
});

test("default imports area: reads process.env when no env is passed", () => {
  const saved = process.env[IMPORTS_DIR_ENV];
  try {
    process.env[IMPORTS_DIR_ENV] = "/srv/wd2/wall-doctor-imports";
    assert.equal(defaultImportsDir(), "/srv/wd2/wall-doctor-imports");
    delete process.env[IMPORTS_DIR_ENV];
    assert.equal(
      defaultImportsDir(),
      join(homedir(), ".wall-doctor", IMPORTS_DIR_NAME),
    );
  } finally {
    if (saved === undefined) delete process.env[IMPORTS_DIR_ENV];
    else process.env[IMPORTS_DIR_ENV] = saved;
  }
});

// ------------------------------------------------------- remove-import (#113)

function setupWithHome() {
  const s = setup();
  const home = join(s.base, "wd");
  return { ...s, home, area: join(home, IMPORTS_DIR_NAME) };
}

const REMOVE_NONCE = "0123456789abcdef0123456789abcdef";

function cliIO() {
  const o: string[] = [];
  const e: string[] = [];
  return {
    o,
    e,
    io: { out: (x: string) => o.push(x), err: (x: string) => e.push(x) },
  };
}

const markerJson = (lines: string[], marker: string) => {
  const all = lines
    .join("\n")
    .split("\n")
    .filter((l) => l.startsWith(`${marker} `));
  assert.equal(all.length, 1, lines.join("\n"));
  return JSON.parse(all[0]!.slice(marker.length + 1));
};

test("removeImport removes an import directory and is a no-op once it is gone", () => {
  const s = setup();
  try {
    const r = importRepository(URL, {
      importsDir: s.area,
      git: localGit(s.source),
      randomId: ID,
    });
    const area = realpathSync(s.area);
    assert.deepEqual(removeImport(r.path, { importsDir: s.area }), {
      area,
      path: r.path,
      name: "patient-0123abcd",
      removed: true,
    });
    assert.equal(existsSync(r.path), false);
    assert.equal(removeImport(r.path, { importsDir: s.area }).removed, false);
    // Still confined: traversal, outside paths and symlinks are refused.
    const outside = join(s.base, "outside");
    mkdirSync(outside);
    writeFileSync(join(outside, "keep"), "x");
    symlinkSync(outside, join(s.area, "linked-0123abcd"), "dir");
    for (const p of [
      join(s.area, "linked-0123abcd"),
      `${s.area}/../outside`,
      s.source,
      s.area,
    ])
      assert.throws(() => removeImport(p, { importsDir: s.area }), Error, p);
    assert.equal(readFileSync(join(outside, "keep"), "utf8"), "x");
  } finally {
    s.cleanup();
  }
});

test("remove-import CLI also clears the watch entry and the project's check-in records", () => {
  const s = setupWithHome();
  try {
    const r = importRepository(URL, {
      importsDir: s.area,
      git: localGit(s.source),
      randomId: ID,
    });
    const opts = { home: s.home, importsDir: s.area };
    addWatch(r.path, { ...opts, diagnosedAt: "2026-11-22T23:54:00.000Z" });
    addWatch(s.source, opts); // another project stays listed
    recordCheckin(r.path, opts);
    const otherRecord = recordCheckin(s.source, opts);

    const c = cliIO();
    assert.equal(
      removeMain([r.path, "--nonce", REMOVE_NONCE], c.io, opts),
      0,
      c.e.join("\n"),
    );
    const line = markerJson(c.o, REMOVE_IMPORT_MARKER);
    assert.deepEqual(line, {
      schema: REMOVE_IMPORT_SCHEMA,
      nonce: REMOVE_NONCE,
      area: realpathSync(s.area),
      path: r.path,
      projectKey: "patient-0123abcd",
      removed: { importDir: true, watchEntry: true, checkins: 1 },
      watchError: null,
    });
    assert.equal(existsSync(r.path), false);
    assert.deepEqual(
      readRegistry({ home: s.home }).registry!.projects.map((p) => p.path),
      [s.source],
    );
    assert.equal(
      existsSync(join(s.home, "checkins", "patient-0123abcd")),
      false,
    );
    assert.ok(existsSync(otherRecord.file));
    assert.ok(existsSync(join(s.source, "README.md")));

    // Repeating it is harmless.
    const again = cliIO();
    assert.equal(removeMain([r.path], again.io, opts), 0);
    assert.equal(markerJson(again.o, REMOVE_IMPORT_MARKER).watchError, null);
    assert.deepEqual(markerJson(again.o, REMOVE_IMPORT_MARKER).removed, {
      importDir: false,
      watchEntry: false,
      checkins: 0,
    });
  } finally {
    s.cleanup();
  }
});

test("remove-import CLI refuses anything that is not an import directory before removing anything", () => {
  const s = setupWithHome();
  try {
    const r = importRepository(URL, {
      importsDir: s.area,
      git: localGit(s.source),
      randomId: ID,
    });
    const opts = { home: s.home, importsDir: s.area };
    addWatch(r.path, opts);
    for (const p of [s.source, s.area, `${r.path}/..`, join(r.path, ".git")]) {
      const c = cliIO();
      assert.equal(removeMain([p, "--nonce", REMOVE_NONCE], c.io, opts), 2, p);
      assert.equal(
        markerJson(c.o, REMOVE_IMPORT_FAILED_MARKER).nonce,
        REMOVE_NONCE,
      );
    }
    for (const argv of [
      [],
      ["--nonce", REMOVE_NONCE],
      [r.path, "--nonce"],
      [r.path, "--nonce", "XYZ"],
      [r.path, "x"],
    ]) {
      const c = cliIO();
      assert.equal(removeMain(argv, c.io, opts), 2, argv.join(" "));
      assert.equal(c.o.length, 0);
    }
    assert.ok(existsSync(r.path));
    assert.equal(readRegistry({ home: s.home }).registry!.projects.length, 1);
  } finally {
    s.cleanup();
  }
});

test("remove-import CLI: a corrupt watch registry does not block the delete; the line carries the watch failure", () => {
  const s = setupWithHome();
  try {
    const r = importRepository(URL, {
      importsDir: s.area,
      git: localGit(s.source),
      randomId: ID,
    });
    const opts = { home: s.home, importsDir: s.area };
    addWatch(r.path, opts);
    recordCheckin(r.path, opts);
    const file = join(s.home, "watch.json");
    writeFileSync(file, "{");

    const c = cliIO();
    assert.equal(
      removeMain([r.path, "--nonce", REMOVE_NONCE], c.io, opts),
      0,
      c.e.join("\n"),
    );
    const line = markerJson(c.o, REMOVE_IMPORT_MARKER);
    assert.deepEqual(line.removed, {
      importDir: true,
      watchEntry: false,
      checkins: 1,
    });
    assert.match(line.watchError, /watch registry is not valid JSON/);
    assert.match(c.o.join("\n"), /watch registry entry: NOT dropped/);
    assert.equal(existsSync(r.path), false);
    assert.equal(
      existsSync(join(s.home, "checkins", "patient-0123abcd")),
      false,
    );
    // The registry is left as it was: never repaired or overwritten.
    assert.equal(readFileSync(file, "utf8"), "{");
  } finally {
    s.cleanup();
  }
});

test("remove-import CLI: an unsafe check-in inbox still fails closed before the directory is removed", () => {
  const s = setupWithHome();
  try {
    const r = importRepository(URL, {
      importsDir: s.area,
      git: localGit(s.source),
      randomId: ID,
    });
    const opts = { home: s.home, importsDir: s.area };
    const elsewhere = join(s.base, "elsewhere");
    mkdirSync(join(elsewhere, "patient-0123abcd"), {
      recursive: true,
      mode: 0o700,
    });
    writeFileSync(join(elsewhere, "patient-0123abcd", "keep.json"), "{}");
    symlinkSync(elsewhere, join(s.home, "checkins"), "dir");

    const c = cliIO();
    assert.equal(removeMain([r.path, "--nonce", REMOVE_NONCE], c.io, opts), 1);
    assert.match(
      markerJson(c.o, REMOVE_IMPORT_FAILED_MARKER).error,
      /check-in inbox must be a real directory/,
    );
    assert.ok(existsSync(r.path));
    assert.ok(existsSync(join(elsewhere, "patient-0123abcd", "keep.json")));

    // A group-writable inbox is refused the same way.
    rmSync(join(s.home, "checkins"));
    mkdirSync(join(s.home, "checkins"), { mode: 0o700 });
    chmodSync(join(s.home, "checkins"), 0o777);
    const w = cliIO();
    assert.equal(removeMain([r.path], w.io, opts), 1);
    assert.match(w.e.join("\n"), /writable/);
    assert.ok(existsSync(r.path));
  } finally {
    s.cleanup();
  }
});
