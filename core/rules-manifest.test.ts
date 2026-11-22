import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { conventionSources, ruleFileCandidates } from "./checks/conventions.ts";
import { openRepo } from "./repo.ts";
import type { Repo } from "./repo.ts";
import {
  MAX_RULE_FILES,
  MAX_RULE_PATH,
  MAX_RULES_EVENTS,
  MAX_RULES_HISTORY,
  RULES_ALGORITHM,
  RULES_MANIFEST_SCHEMA,
  captureRulesManifest,
  degradeRulesManifest,
  deriveRulesObservation,
  isRulePath,
  parseRulesManifest,
} from "./rules-manifest.ts";
import type {
  RulesFileEntry,
  RulesManifest,
  RulesRecord,
} from "./rules-manifest.ts";
import { makeRepo, withRepo } from "./test-helpers.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURE = join(ROOT, "fixtures", "healthy-mini");
const sha = (b: Buffer | string) =>
  createHash("sha256").update(b).digest("hex");
const STEER = ".kiro/steering";

// ------------------------------------------------------------------ capture

describe("captureRulesManifest", () => {
  test("healthy-mini: its three steering files, sorted, hashed over the raw fixture bytes", () => {
    const m = captureRulesManifest(openRepo(FIXTURE));
    assert.equal(m.schema, RULES_MANIFEST_SCHEMA);
    assert.equal(m.algorithm, RULES_ALGORITHM);
    assert.equal(m.complete, true);
    assert.equal(m.omitted, 0);
    const paths = ["product.md", "structure.md", "tech.md"].map(
      (f) => `${STEER}/${f}`,
    );
    assert.deepEqual(
      m.files,
      paths.map((path) => {
        const raw = readFileSync(join(FIXTURE, path));
        return {
          path,
          origin: "steering",
          bytes: raw.length,
          sha256: sha(raw),
        };
      }),
    );
    assert.deepEqual(parseRulesManifest(m), m);
    assert.deepEqual(Object.keys(m), [
      "schema",
      "algorithm",
      "complete",
      "omitted",
      "files",
    ]);
  });

  test("no rule files: files [] and complete (a real, empty baseline)", () => {
    withRepo({ "README.md": "# x\n" }, (repo) => {
      const m = captureRulesManifest(repo);
      assert.deepEqual(m, {
        schema: RULES_MANIFEST_SCHEMA,
        algorithm: RULES_ALGORITHM,
        complete: true,
        omitted: 0,
        files: [],
      });
      assert.deepEqual(parseRulesManifest(m), m);
    });
  });

  test("root CLAUDE.md / AGENTS.md carry their origin; a blank root file is in the set; code-unit order", () => {
    withRepo(
      {
        "CLAUDE.md": "# rules\n",
        "AGENTS.md": "\n  \n",
        [`${STEER}/b.md`]: "b",
        [`${STEER}/B.md`]: "B",
        [`${STEER}/notes.txt`]: "not markdown",
        "docs/CLAUDE.md": "nested: not read",
      },
      (repo) => {
        const m = captureRulesManifest(repo);
        assert.deepEqual(
          m.files.map((f) => [f.path, f.origin]),
          [
            [`${STEER}/B.md`, "steering"],
            [`${STEER}/b.md`, "steering"],
            ["AGENTS.md", "AGENTS.md"],
            ["CLAUDE.md", "CLAUDE.md"],
          ],
        );
        const agents = m.files.find((f) => f.path === "AGENTS.md")!;
        assert.equal("bytes" in agents && agents.bytes, 4);
        // The C checks keep their non-blank rule: the blank AGENTS.md is not a source.
        assert.deepEqual(
          conventionSources(repo).map((s) => s.file),
          [`${STEER}/B.md`, `${STEER}/b.md`, "CLAUDE.md"],
        );
        // One definition: the candidates are the sources plus the blank file.
        assert.deepEqual(
          ruleFileCandidates(repo).map((s) => s.file),
          [`${STEER}/B.md`, `${STEER}/b.md`, "CLAUDE.md", "AGENTS.md"],
        );
      },
    );
  });

  test(`over MAX_RULE_FILES (${MAX_RULE_FILES}): complete false with the omitted count`, () => {
    const files: Record<string, string> = {};
    for (let i = 0; i < MAX_RULE_FILES + 3; i++)
      files[`${STEER}/r${String(i).padStart(4, "0")}.md`] = `rule ${i}\n`;
    withRepo(files, (repo) => {
      const m = captureRulesManifest(repo);
      assert.equal(m.files.length, MAX_RULE_FILES);
      assert.equal(m.omitted, 3);
      assert.equal(m.complete, false);
      assert.equal(m.files.at(-1)!.path, `${STEER}/r0499.md`);
      assert.deepEqual(parseRulesManifest(m), m);
    });
  });

  test("a path the manifest cannot carry (control or bidi characters) is omitted, never listed", () => {
    withRepo(
      {
        [`${STEER}/ok.md`]: "ok",
        [`${STEER}/evil\u202egnp.md`]: "x",
        [`${STEER}/tab\there.md`]: "x",
      },
      (repo) => {
        const m = captureRulesManifest(repo);
        assert.deepEqual(
          m.files.map((f) => f.path),
          [`${STEER}/ok.md`],
        );
        assert.equal(m.omitted, 2);
        assert.equal(m.complete, false);
      },
    );
  });

  test("the same bytes give the same manifest on every run", () => {
    withRepo({ "CLAUDE.md": "a\n", [`${STEER}/x.md`]: "x\n" }, (repo) => {
      assert.deepEqual(captureRulesManifest(repo), captureRulesManifest(repo));
      assert.deepEqual(
        captureRulesManifest(repo),
        captureRulesManifest(openRepo(repo.root)),
      );
    });
  });

  test("raw bytes: LF vs CRLF and with vs without a BOM hash differently", () => {
    const hashOf = (text: string) =>
      withRepo({ "CLAUDE.md": text }, (repo) => {
        const f = captureRulesManifest(repo).files[0]!;
        assert.ok("sha256" in f);
        return f;
      });
    const lf = hashOf("a\nb\n");
    const crlf = hashOf("a\r\nb\r\n");
    const bom = hashOf("\uFEFFa\nb\n");
    assert.notEqual(lf.sha256, crlf.sha256);
    assert.notEqual(lf.sha256, bom.sha256);
    assert.equal(lf.sha256, sha("a\nb\n"));
    assert.equal(bom.sha256, sha(Buffer.from("\uFEFFa\nb\n", "utf8")));
    assert.deepEqual([lf.bytes, crlf.bytes, bom.bytes], [4, 6, 7]);
  });

  test("an in-root symlink hashes its target's bytes and carries symlink: true", () => {
    withRepo({ "CLAUDE.md": "# shared rules\n" }, (repo, dir) => {
      symlinkSync("CLAUDE.md", join(dir, "AGENTS.md"));
      const [agents, claude] = captureRulesManifest(repo).files;
      assert.deepEqual(agents, {
        path: "AGENTS.md",
        origin: "AGENTS.md",
        bytes: claude && "bytes" in claude ? claude.bytes : -1,
        sha256: claude && "sha256" in claude ? claude.sha256 : "",
        symlink: true,
      });
      assert.equal(claude && "symlink" in claude, false);
    });
  });

  test("a symlink out of the root is unreadable: outside-root, with no bytes and no hash", () => {
    const outside = mkdtempSync(join(tmpdir(), "wall-doctor-outside-"));
    try {
      writeFileSync(join(outside, "secret.md"), "do not hash me\n");
      withRepo({ [`${STEER}/ok.md`]: "ok" }, (repo, dir) => {
        symlinkSync(join(outside, "secret.md"), join(dir, STEER, "x.md"));
        symlinkSync(join(outside, "secret.md"), join(dir, "CLAUDE.md"));
        // A symlinked directory out of the root is not descended into either.
        symlinkSync(outside, join(dir, STEER, "linked"));
        const m = captureRulesManifest(repo);
        assert.deepEqual(m.files, [
          {
            path: `${STEER}/ok.md`,
            origin: "steering",
            bytes: 2,
            sha256: sha("ok"),
          },
          {
            path: `${STEER}/x.md`,
            origin: "steering",
            unreadable: "outside-root",
          },
          {
            path: "CLAUDE.md",
            origin: "CLAUDE.md",
            unreadable: "outside-root",
          },
        ]);
        assert.doesNotMatch(
          JSON.stringify(m),
          new RegExp(sha("do not hash me\n")),
        );
        assert.deepEqual(parseRulesManifest(m), m);
      });
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });

  test("a directory loop under steering does not multiply entries", () => {
    withRepo(
      { [`${STEER}/a.md`]: "a", [`${STEER}/sub/b.md`]: "b" },
      (repo, dir) => {
        symlinkSync(".", join(dir, STEER, "loop"));
        symlinkSync("..", join(dir, STEER, "sub", "up"));
        const m = captureRulesManifest(repo);
        assert.deepEqual(
          m.files.map((f) => f.path),
          [`${STEER}/a.md`, `${STEER}/sub/b.md`],
        );
        assert.equal(m.complete, true);
      },
    );
  });

  test("a non-regular .md is not-regular; a dangling link is left out", () => {
    withRepo({ [`${STEER}/a.md`]: "a" }, (repo, dir) => {
      mkdirSync(join(dir, "CLAUDE.md"));
      symlinkSync("missing.md", join(dir, STEER, "gone.md"));
      assert.deepEqual(captureRulesManifest(repo).files, [
        {
          path: `${STEER}/a.md`,
          origin: "steering",
          bytes: 1,
          sha256: sha("a"),
        },
        { path: "CLAUDE.md", origin: "CLAUDE.md", unreadable: "not-regular" },
      ]);
    });
  });

  test("a file that cannot be read is io-error and the rest is still hashed", () => {
    withRepo({ [`${STEER}/a.md`]: "a", [`${STEER}/b.md`]: "b" }, (repo) => {
      const failing: Repo = {
        ...repo,
        digest: (rel) =>
          rel.endsWith("a.md")
            ? { ok: false, reason: "io-error" }
            : repo.digest(rel),
      };
      assert.deepEqual(captureRulesManifest(failing).files, [
        { path: `${STEER}/a.md`, origin: "steering", unreadable: "io-error" },
        {
          path: `${STEER}/b.md`,
          origin: "steering",
          bytes: 1,
          sha256: sha("b"),
        },
      ]);
    });
  });

  test(
    "a chmod 000 file is io-error (real permissions)",
    {
      skip: process.getuid?.() === 0 ? "root can read a chmod 000 file" : false,
    },
    () => {
      const { repo, dir, cleanup } = makeRepo({ "CLAUDE.md": "x" });
      try {
        chmodSync(join(dir, "CLAUDE.md"), 0o000);
        assert.deepEqual(captureRulesManifest(repo).files, [
          { path: "CLAUDE.md", origin: "CLAUDE.md", unreadable: "io-error" },
        ]);
      } finally {
        chmodSync(join(dir, "CLAUDE.md"), 0o600);
        cleanup();
      }
    },
  );

  test("degradeRulesManifest keeps the count and drops the entries", () => {
    const m = captureRulesManifest(openRepo(FIXTURE));
    assert.deepEqual(degradeRulesManifest(m), {
      schema: RULES_MANIFEST_SCHEMA,
      algorithm: RULES_ALGORITHM,
      complete: false,
      omitted: 3,
      files: [],
    });
    assert.ok(parseRulesManifest(degradeRulesManifest(m)));
  });
});

// --------------------------------------------------------------- validation

describe("parseRulesManifest", () => {
  const H = "a".repeat(64);
  const base = (files: unknown[], extra: object = {}) => ({
    schema: RULES_MANIFEST_SCHEMA,
    algorithm: RULES_ALGORITHM,
    complete: true,
    omitted: 0,
    files,
    ...extra,
  });
  const entry = (path: string, o: object = {}) => ({
    path,
    origin: path.startsWith(".kiro/") ? "steering" : path,
    bytes: 1,
    sha256: H,
    ...o,
  });

  test("accepts the exact shape, with and without symlink: true and unreadable entries", () => {
    const ok = base([
      entry(`${STEER}/a.md`),
      entry("AGENTS.md", { symlink: true }),
      { path: "CLAUDE.md", origin: "CLAUDE.md", unreadable: "io-error" },
    ]);
    assert.deepEqual(parseRulesManifest(ok), ok);
    assert.ok(parseRulesManifest(base([], { complete: false, omitted: 7 })));
  });

  test("rejects unknown keys, bad values, bad paths, unsorted or duplicate paths and an inconsistent count", () => {
    const bads: unknown[] = [
      null,
      [],
      base([], { extra: 1 }),
      base([], { schema: "wall-doctor/rules-manifest@2" }),
      base([], { algorithm: "sha1" }),
      base([], { complete: false }),
      base([], { omitted: 1 }),
      base([], { omitted: -1 }),
      base(
        Array.from({ length: MAX_RULE_FILES + 1 }, (_, i) =>
          entry(`${STEER}/r${String(i).padStart(4, "0")}.md`),
        ),
      ),
      base([entry(`${STEER}/a.md`, { content: "# leaked" })]),
      base([entry(`${STEER}/a.md`, { text: "x" })]),
      base([entry(`${STEER}/a.md`, { symlink: false })]),
      base([entry(`${STEER}/a.md`, { sha256: "A".repeat(64) })]),
      base([entry(`${STEER}/a.md`, { sha256: "a".repeat(63) })]),
      base([entry(`${STEER}/a.md`, { bytes: 1.5 })]),
      base([entry(`${STEER}/a.md`, { unreadable: "io-error" })]),
      base([{ path: "CLAUDE.md", origin: "CLAUDE.md", unreadable: "gone" }]),
      base([{ path: "CLAUDE.md", origin: "CLAUDE.md" }]),
      base([entry(`${STEER}/a.md`, { origin: "CLAUDE.md" })]),
      base([entry("CLAUDE.md", { origin: "steering" })]),
      base([entry("README.md", { origin: "steering" })]),
      base([entry(`${STEER}/a.txt`)]),
      base([entry(`/${STEER}/a.md`, { origin: "steering" })]),
      base([entry(`${STEER}/../a.md`)]),
      base([entry(`${STEER}//a.md`)]),
      base([entry(`${STEER}/\u202ea.md`)]),
      base([entry(`${STEER}/a\u0007.md`)]),
      base([entry(`${STEER}/a\u0085.md`)]),
      base([entry(`${STEER}/${"x".repeat(MAX_RULE_PATH)}.md`)]),
      base([entry(`${STEER}/b.md`), entry(`${STEER}/a.md`)]),
      base([entry(`${STEER}/a.md`), entry(`${STEER}/a.md`)]),
    ];
    for (const b of bads)
      assert.equal(
        parseRulesManifest(b),
        null,
        JSON.stringify(b)?.slice(0, 200),
      );
  });

  test("isRulePath: repo-relative POSIX, at most MAX_RULE_PATH, no control or bidi characters", () => {
    assert.ok(isRulePath("CLAUDE.md"));
    assert.ok(isRulePath(`${STEER}/日本語.md`));
    assert.ok(isRulePath("a".repeat(MAX_RULE_PATH)));
    for (const bad of [
      "",
      "/abs.md",
      "a/../b.md",
      "./a.md",
      "a//b.md",
      "a/",
      "a".repeat(MAX_RULE_PATH + 1),
      "a\nb",
      "a\u200fb",
      "a\u2066b",
      "a\u061cb",
      1,
    ])
      assert.equal(isRulePath(bad), false, JSON.stringify(bad));
  });
});

// --------------------------------------------------------------- derivation

const KEY = "patient-0123abcd";
const h = (c: string) => sha(c);
const file = (path: string, content: string, o: object = {}): RulesFileEntry =>
  ({
    path,
    origin: path.startsWith(".kiro/") ? "steering" : path,
    bytes: Buffer.byteLength(content),
    sha256: h(content),
    ...o,
  }) as RulesFileEntry;
const unreadable = (path: string): RulesFileEntry =>
  ({
    path,
    origin: path.startsWith(".kiro/") ? "steering" : path,
    unreadable: "io-error",
  }) as RulesFileEntry;
const manifest = (files: RulesFileEntry[], omitted = 0): RulesManifest => ({
  schema: RULES_MANIFEST_SCHEMA,
  algorithm: RULES_ALGORITHM,
  complete: omitted === 0,
  omitted,
  files: [...files].sort((a, b) => (a.path < b.path ? -1 : 1)),
});
const day = (n: number) =>
  new Date(Date.UTC(2026, 10, 2) + n * 7 * 86400000).toISOString();
const rec = (n: number, rules?: RulesManifest): RulesRecord => ({
  projectKey: KEY,
  diagnosis: { generatedAt: day(n) },
  ...(rules ? { rules } : {}),
});

describe("deriveRulesObservation", () => {
  const T = `${STEER}/tech.md`;

  test("no manifest-bearing record: no observation", () => {
    assert.equal(deriveRulesObservation([]), null);
    assert.equal(deriveRulesObservation([rec(0), rec(1)]), null);
  });

  test("the baseline alone produces no events, also an empty one", () => {
    const o = deriveRulesObservation([rec(0, manifest([]))])!;
    assert.deepEqual(o, {
      projectKey: KEY,
      manifestSchema: RULES_MANIFEST_SCHEMA,
      observedSince: day(0),
      lastAt: day(0),
      observations: 1,
      ruleFiles: 0,
      events: [],
      eventsOmitted: 0,
      incomplete: false,
      definitionChangedAt: null,
    });
    assert.deepEqual(
      deriveRulesObservation([
        rec(0, manifest([file(T, "t"), file("CLAUDE.md", "c")])),
      ])!.events,
      [],
    );
  });

  test("two records: one each of added, changed and removed, seen in the second", () => {
    const o = deriveRulesObservation([
      rec(0, manifest([file(T, "t1"), file(`${STEER}/old.md`, "o")])),
      rec(1, manifest([file(T, "t2"), file("CLAUDE.md", "c")])),
    ])!;
    assert.deepEqual(
      o.events,
      [
        { path: `${STEER}/old.md`, change: "removed", seenAt: day(1) },
        { path: T, change: "changed", seenAt: day(1) },
        { path: "CLAUDE.md", change: "added", seenAt: day(1) },
      ].sort((a, b) => (a.path < b.path ? -1 : 1)),
    );
    assert.equal(o.observations, 2);
    assert.equal(o.ruleFiles, 2);
    assert.equal(o.lastAt, day(1));
  });

  test("three records: add, then change, then remove of one file, each with its seenAt", () => {
    const o = deriveRulesObservation([
      rec(0, manifest([])),
      rec(1, manifest([file("CLAUDE.md", "v1")])),
      rec(2, manifest([file("CLAUDE.md", "v2")])),
      rec(3, manifest([])),
    ])!;
    assert.deepEqual(o.events, [
      { path: "CLAUDE.md", change: "added", seenAt: day(1) },
      { path: "CLAUDE.md", change: "changed", seenAt: day(2) },
      { path: "CLAUDE.md", change: "removed", seenAt: day(3) },
    ]);
    assert.equal(o.observedSince, day(0));
    assert.equal(o.ruleFiles, 0);
  });

  test("changed and restored to the baseline hash: both changes are events", () => {
    const o = deriveRulesObservation([
      rec(0, manifest([file(T, "a")])),
      rec(1, manifest([file(T, "b")])),
      rec(2, manifest([file(T, "a")])),
    ])!;
    assert.deepEqual(
      o.events.map((e) => [e.change, e.seenAt]),
      [
        ["changed", day(1)],
        ["changed", day(2)],
      ],
    );
  });

  test("a different size with the same hash is never a change", () => {
    const o = deriveRulesObservation([
      rec(0, manifest([file(T, "a")])),
      rec(1, manifest([file(T, "a", { bytes: 99 })])),
    ])!;
    assert.deepEqual(o.events, []);
  });

  test("unreadable between two equal hashes gives no event; the last known hash carries forward", () => {
    const same = deriveRulesObservation([
      rec(0, manifest([file(T, "a")])),
      rec(1, manifest([unreadable(T)])),
      rec(2, manifest([file(T, "a")])),
    ])!;
    assert.deepEqual(same.events, []);
    assert.equal(same.incomplete, true);
    const diff = deriveRulesObservation([
      rec(0, manifest([file(T, "a")])),
      rec(1, manifest([unreadable(T)])),
      rec(2, manifest([file(T, "b")])),
    ])!;
    assert.deepEqual(diff.events, [
      { path: T, change: "changed", seenAt: day(2) },
    ]);
  });

  test("an incomplete later manifest reports no removals; the next complete one does", () => {
    const o = deriveRulesObservation([
      rec(0, manifest([file(T, "a"), file("CLAUDE.md", "c")])),
      rec(1, manifest([file("CLAUDE.md", "c")], 1)),
      rec(2, manifest([file(T, "a"), file("CLAUDE.md", "c")])),
    ])!;
    assert.deepEqual(o.events, []);
    assert.equal(o.incomplete, true);
    const gone = deriveRulesObservation([
      rec(0, manifest([file(T, "a"), file("CLAUDE.md", "c")])),
      rec(1, manifest([], 2)),
      rec(2, manifest([file("CLAUDE.md", "c")])),
    ])!;
    assert.deepEqual(gone.events, [
      { path: T, change: "removed", seenAt: day(2) },
    ]);
  });

  test("before any complete manifest an unknown path is not called added", () => {
    const o = deriveRulesObservation([
      rec(0, manifest([], 3)),
      rec(1, manifest([file(T, "a"), file("CLAUDE.md", "c")])),
      rec(
        2,
        manifest([
          file(T, "a"),
          file("CLAUDE.md", "c"),
          file("AGENTS.md", "g"),
        ]),
      ),
    ])!;
    assert.deepEqual(o.events, [
      { path: "AGENTS.md", change: "added", seenAt: day(2) },
    ]);
    assert.equal(o.incomplete, true);
  });

  test("records without a manifest are not observations: the baseline is the first manifest-bearing record", () => {
    const o = deriveRulesObservation([
      rec(0),
      rec(1),
      rec(2, manifest([file(T, "a")])),
      rec(3),
      rec(4, manifest([file(T, "a"), file("CLAUDE.md", "c")])),
    ])!;
    assert.equal(o.observedSince, day(2));
    assert.equal(o.observations, 2);
    assert.deepEqual(o.events, [
      { path: "CLAUDE.md", change: "added", seenAt: day(4) },
    ]);
    // An empty baseline followed by CLAUDE.md: added.
    assert.deepEqual(
      deriveRulesObservation([
        rec(0, manifest([])),
        rec(1, manifest([file("CLAUDE.md", "c")])),
      ])!.events,
      [{ path: "CLAUDE.md", change: "added", seenAt: day(1) }],
    );
  });

  test(`events are capped at ${MAX_RULES_EVENTS}, newest kept`, () => {
    const recs = Array.from({ length: 26 }, (_, i) =>
      rec(i, manifest([file(T, `v${i}`)])),
    );
    const o = deriveRulesObservation(recs)!;
    assert.equal(o.events.length, MAX_RULES_EVENTS);
    assert.equal(o.eventsOmitted, 25 - MAX_RULES_EVENTS);
    assert.equal(o.events.at(-1)!.seenAt, day(25));
    assert.equal(o.events[0]!.seenAt, day(25 - MAX_RULES_EVENTS + 1));
  });

  test(`over MAX_RULES_HISTORY (${MAX_RULES_HISTORY}) manifests, or a truncated read: incomplete`, () => {
    const recs = Array.from({ length: MAX_RULES_HISTORY + 1 }, (_, i) =>
      rec(i, manifest([file(T, "a")])),
    );
    const o = deriveRulesObservation(recs)!;
    assert.equal(o.incomplete, true);
    assert.equal(o.observations, MAX_RULES_HISTORY);
    assert.equal(o.observedSince, day(1));
    assert.equal(
      deriveRulesObservation([rec(0, manifest([]))], { truncated: true })!
        .incomplete,
      true,
    );
    assert.equal(deriveRulesObservation(recs.slice(0, 2))!.incomplete, false);
  });

  test("another manifest schema ends the comparison there and marks the observation", () => {
    const v2 = {
      ...manifest([file(T, "z"), file("AGENTS.md", "g")]),
      schema: "wall-doctor/rules-manifest@2",
    } as unknown as RulesManifest;
    const o = deriveRulesObservation([
      rec(0, manifest([file(T, "a")])),
      rec(1, manifest([file(T, "b")])),
      rec(2, v2),
      rec(3, v2),
    ])!;
    assert.deepEqual(o.events, [
      { path: T, change: "changed", seenAt: day(1) },
    ]);
    assert.equal(o.definitionChangedAt, day(2));
    assert.equal(o.incomplete, true);
    assert.equal(o.lastAt, day(1));
    assert.equal(o.observations, 2);
  });
});
