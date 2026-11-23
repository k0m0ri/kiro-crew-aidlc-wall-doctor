import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  MAX_PATTERN_LENGTH,
  MAX_SCOPE_FILE_BYTES,
  MAX_TIME_CAPPED_FILES,
  PATTERN_COUNT_ID,
  PATTERN_COUNT_VERSION,
  globError,
  globToRegExp,
  parsePatternCountParams,
  patternError,
  presetParams,
  runChecker,
  runPatternCount,
} from "./rule-checkers.ts";
import type { PatternCountParams } from "./rule-checkers.ts";
import { changedSince } from "./experiment.ts";
import { EXP001_BASELINE, EXP001_POST, withRepo } from "./test-helpers.ts";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const PRESET = presetParams("output-via-report")!;

const custom = (o: Partial<PatternCountParams> = {}): PatternCountParams => ({
  preset: null,
  scope: ["**/*.txt"],
  exclude: [],
  opportunity: "\\bfoo\\(",
  violation: "x",
  ...o,
});

test("pattern-count: violations are counted only inside opportunity matches (violations ⊆ opportunities)", () => {
  withRepo(
    {
      // Two opportunities; "bar" appears in the text but in neither match.
      "a.txt": "foo( bar foo(\nbar bar bar\n",
      // Three opportunities, two of them violations.
      "b.txt": "console.log( report.info( console.warn(",
    },
    (repo) => {
      const a = runPatternCount(
        repo,
        custom({ scope: ["a.txt"], violation: "bar" }),
      );
      assert.deepEqual(
        a.files.map((f) => [f.path, f.opportunities, f.violations]),
        [["a.txt", 2, 0]],
      );
      const b = runPatternCount(
        repo,
        custom({
          scope: ["b.txt"],
          opportunity: "\\b(?:console|report)\\.\\w+\\(",
          violation: "^console\\.",
        }),
      );
      assert.deepEqual(
        b.files.map((f) => [f.opportunities, f.violations]),
        [[3, 2]],
      );
      // A violation regex that matches everything still cannot exceed the opportunities.
      const c = runPatternCount(
        repo,
        custom({ scope: ["*.txt"], violation: "." }),
      );
      for (const f of c.files) assert.equal(f.violations, f.opportunities);
    },
  );
});

test("output-via-report preset: exp-001's baseline shape (9 of 9), then zero violations in the changed files", () => {
  withRepo(EXP001_BASELINE, (repo) => {
    assert.deepEqual(PRESET.scope, ["src/**/*.ts"]);
    assert.deepEqual(PRESET.exclude, ["src/report.ts"]);
    const base = runChecker(repo, {
      id: PATTERN_COUNT_ID,
      version: PATTERN_COUNT_VERSION,
      params: PRESET,
    });
    assert.equal(base.complete, true);
    assert.deepEqual(
      base.files.map((f) => [f.path, f.opportunities, f.violations]),
      [
        ["src/cli.ts", 9, 9],
        ["src/indexer.ts", 0, 0],
        ["src/parser.ts", 0, 0],
        ["src/searcher.ts", 0, 0],
      ],
    );
    for (const f of base.files)
      assert.equal(f.sha256, sha(EXP001_BASELINE[f.path]!));
    withRepo(EXP001_POST, (post) => {
      const run = runPatternCount(post, PRESET);
      const changed = changedSince(base.files, run);
      assert.deepEqual(
        changed.map((f) => [f.path, f.opportunities, f.violations]),
        [
          ["src/cli.ts", 16, 0],
          ["src/stats.ts", 0, 0],
        ],
      );
    });
  });
});

test("globs: ** spans segments, * and ? stay in one segment, excludes remove files", () => {
  const re = globToRegExp("src/**/*.ts");
  assert.ok(re.test("src/a.ts"));
  assert.ok(re.test("src/x/y/z.ts"));
  assert.ok(!re.test("srcx/a.ts"));
  assert.ok(!re.test("src/a.tsx"));
  assert.ok(!re.test("lib/src/a.ts"));
  assert.ok(globToRegExp("src/?.ts").test("src/a.ts"));
  assert.ok(!globToRegExp("src/?.ts").test("src/ab.ts"));
  assert.ok(globToRegExp("**").test("a/b/c"));
  for (const bad of ["", "/abs", "a/../b", "a//b", "a/./b", "a**b", "a b"])
    assert.ok(globError(bad), `accepted ${JSON.stringify(bad)}`);
  withRepo(
    { "src/a.txt": "foo(", "src/b/c.txt": "foo(", "src/b/skip.txt": "foo(" },
    (repo) => {
      const r = runPatternCount(
        repo,
        custom({ scope: ["src/**/*.txt"], exclude: ["src/b/skip.txt"] }),
      );
      assert.deepEqual(
        r.files.map((f) => f.path),
        ["src/a.txt", "src/b/c.txt"],
      );
    },
  );
});

test("regexes are data: bounded length, must compile, the opportunity must not match empty", () => {
  const long = "a".repeat(MAX_PATTERN_LENGTH + 1);
  assert.match(patternError(long, "opportunity")!, /longer than 200/);
  assert.equal(
    patternError("a".repeat(MAX_PATTERN_LENGTH), "opportunity"),
    undefined,
  );
  assert.match(patternError("(", "violation")!, /does not compile/);
  assert.match(patternError("x*", "opportunity")!, /empty string/);
  assert.equal(patternError("x*", "violation"), undefined);
  assert.match(
    parsePatternCountParams(custom({ violation: long })) as string,
    /violation regex is longer/,
  );
  // Strict key set; a preset's params must be exactly the preset's.
  assert.equal(
    typeof parsePatternCountParams({ ...custom(), flags: "i" }),
    "string",
  );
  assert.equal(
    typeof parsePatternCountParams({ ...PRESET, opportunity: "x" }),
    "string",
  );
  assert.deepEqual(parsePatternCountParams(PRESET), PRESET);
  assert.equal(presetParams("nope"), undefined);
});

test("a catastrophic regex stops at the per-file time cap; after the cap count, the rest is not run", () => {
  const files: Record<string, string> = {};
  for (let i = 0; i < MAX_TIME_CAPPED_FILES + 2; i++)
    files[`f${i}.txt`] = `${"a".repeat(32)}!`;
  withRepo(files, (repo) => {
    const t0 = Date.now();
    const r = runPatternCount(
      repo,
      custom({ scope: ["*.txt"], opportunity: "(a+)+b" }),
      { timeoutMs: 40 },
    );
    assert.ok(Date.now() - t0 < 5000, "the cap did not stop the regex");
    assert.equal(r.files.length, 0);
    assert.equal(r.complete, false);
    assert.deepEqual(
      r.unmeasured.map((u) => u.reason),
      Array(MAX_TIME_CAPPED_FILES + 2).fill("time-cap"),
    );
  });
});

test("unreadable scope files are listed as unmeasured, never read: outside-root links, oversized files", () => {
  const outside = realpathSync(mkdtempSync(join(tmpdir(), "wd-outside-")));
  try {
    writeFileSync(join(outside, "secret.ts"), "console.log('outside')\n");
    withRepo(
      {
        "src/ok.ts": "console.log(1)\n",
        "src/big.ts": `${"x".repeat(MAX_SCOPE_FILE_BYTES)}console.log(1)\n`,
      },
      (repo, dir) => {
        symlinkSync(join(outside, "secret.ts"), join(dir, "src", "leak.ts"));
        symlinkSync(join(dir, "src", "ok.ts"), join(dir, "src", "inside.ts"));
        symlinkSync(join(dir, "nowhere.ts"), join(dir, "src", "dangling.ts"));
        const r = runPatternCount(repo, PRESET);
        assert.deepEqual(
          r.files.map((f) => [f.path, f.opportunities, f.violations]),
          [
            ["src/inside.ts", 1, 1],
            ["src/ok.ts", 1, 1],
          ],
        );
        assert.deepEqual(r.unmeasured, [
          { path: "src/big.ts", reason: "too-large" },
          { path: "src/leak.ts", reason: "outside-root" },
        ]);
        assert.equal(r.complete, false);
        // The outside file is untouched and its hash appears nowhere.
        assert.equal(
          readFileSync(join(outside, "secret.ts"), "utf8"),
          "console.log('outside')\n",
        );
      },
    );
  } finally {
    rmSync(outside, { recursive: true, force: true });
  }
});

test("runChecker refuses a checker id it does not have", () => {
  withRepo({ "a.txt": "foo(" }, (repo) => {
    assert.throws(
      () =>
        runChecker(repo, {
          id: "nope" as typeof PATTERN_COUNT_ID,
          version: 1,
          params: custom(),
        }),
      /unknown checker/,
    );
  });
});
