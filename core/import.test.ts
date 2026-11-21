import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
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
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  IMPORT_FAILED_MARKER,
  IMPORT_MARKER,
  IMPORT_SCHEMA,
  assertImportPath,
  checkRepoUrl,
  cloneArgs,
  discardImport,
  importRepository,
  looksLikeProjectRoot,
} from "./import.ts";
import type { GitRunner } from "./import.ts";
import { main } from "./import-cli.ts";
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
    mkdirSync(s.area);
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
    mkdirSync(s.area);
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
    mkdirSync(s.area);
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
    mkdirSync(s.area);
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
    const code = main([URL], c.io, {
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
      url: URL,
      name: "patient",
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
