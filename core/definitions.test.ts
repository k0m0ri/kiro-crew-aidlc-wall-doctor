// Drift guard (Issue #74): every check id and treatment kind the engine can
// emit has exactly one definition in core/definitions.ts, and the definitions
// hold the very text the engine emits.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CHECK_AREAS,
  CHECK_DEFINITIONS,
  CHECK_IDS,
  TREATMENT_DEFINITIONS,
  TREATMENT_KINDS,
  checkDefinition,
  type CheckDefinition,
} from "./definitions.ts";
import { checkTestFoundation } from "./evaluation.ts";
import { makeRepo } from "./test-helpers.ts";

const CORE = fileURLToPath(new URL(".", import.meta.url));
const SNAPSHOTS = join(CORE, "..", "ui", "src", "data", "snapshots");
const read = (rel: string): string => readFileSync(join(CORE, rel), "utf8");

/**
 * Helpers in core/checks that read the target for the checks but create no
 * finding themselves (Issue #152: agent discovery, front matter parser).
 */
const CHECK_HELPERS = ["checks/agents.ts", "checks/frontmatter.ts"];

/** The sources that create findings (diagnosis checks + evaluation checks). */
const CHECK_SOURCES = [
  ...readdirSync(join(CORE, "checks"))
    .filter((f) => f.endsWith(".ts"))
    .map((f) => `checks/${f}`)
    .filter((f) => !CHECK_HELPERS.includes(f)),
  "evaluation.ts",
];

test("the check helpers create no finding (so they are rightly outside CHECK_SOURCES)", () => {
  for (const f of CHECK_HELPERS) {
    const text = read(f);
    assert.doesNotMatch(text, /\bseverity\s*:/, f);
    assert.doesNotMatch(text, /CHECK_DEFINITIONS/, f);
  }
});

/** The main meaning plus any branch-specific ones. */
const definedMeanings = (c: CheckDefinition): string[] => [
  c.meaning,
  ...Object.values(c.branches ?? {}).map((b) => b.meaning),
];

const idsIn = (text: string, re: RegExp): Set<string> =>
  new Set([...text.matchAll(re)].map((m) => m[1] as string));

test("every check id literal in the check sources has a definition, and none is stale", () => {
  const emitted = idsIn(CHECK_SOURCES.map(read).join("\n"), /"([A-Z][0-9]+)"/g);
  assert.ok(emitted.size >= 20, `found only ${emitted.size} ids`);
  const missing = [...emitted].filter((id) => !checkDefinition(id));
  assert.deepEqual(missing, [], "check ids without a definition");
  const stale = CHECK_IDS.filter((id) => !emitted.has(id));
  assert.deepEqual(stale, [], "definitions no check emits");
});

test("every check source takes its meaning from the definitions", () => {
  for (const f of CHECK_SOURCES) {
    const text = read(f);
    assert.match(text, /CHECK_DEFINITIONS\.[A-Z][0-9]+\.meaning/, f);
    for (const id of CHECK_IDS)
      for (const m of definedMeanings(CHECK_DEFINITIONS[id]))
        assert.ok(
          !text.includes(JSON.stringify(m)),
          `${f} restates a ${id} meaning instead of importing it`,
        );
  }
});

test("barrier kinds: exactly the checks adoption.ts turns into barriers have barrier text", () => {
  const src = read("adoption.ts");
  const body = src.slice(src.indexOf("function deriveBarriers"));
  const cases = idsIn(
    body.slice(0, body.indexOf("\n}\n")),
    /case "([A-Z][0-9]+)":/g,
  );
  assert.ok(cases.size > 0);
  const withText = new Set(
    CHECK_IDS.filter(
      (id) => (CHECK_DEFINITIONS[id] as { barrier?: string }).barrier,
    ),
  );
  assert.deepEqual([...withText].sort(), [...cases].sort());
});

test("every treatment kind treat.ts proposes has a definition, and none is stale", () => {
  const kinds = idsIn(read("treat.ts"), /kind: "([a-z-]+)"/g);
  assert.deepEqual([...kinds].sort(), [...TREATMENT_KINDS].sort());
  for (const k of TREATMENT_KINDS) {
    const t = TREATMENT_DEFINITIONS[k];
    assert.ok(t.name && t.summary && t.removes, k);
  }
});

test("every definition has non-empty texts and a known area", () => {
  for (const id of CHECK_IDS) {
    const c = CHECK_DEFINITIONS[id];
    assert.ok(c.name && c.summary && c.meaning, id);
    assert.ok(c.area in CHECK_AREAS, id);
    assert.equal(id[0], CHECK_AREAS[c.area].prefix, `${id} prefix vs area`);
  }
});

test("recorded engine output matches the definitions (meaning and area)", () => {
  let n = 0;
  for (const f of readdirSync(SNAPSHOTS).filter((x) => x.endsWith(".json"))) {
    const s = JSON.parse(readFileSync(join(SNAPSHOTS, f), "utf8")) as {
      findings: { id: string; axis: string; meaning: string }[];
    };
    for (const x of s.findings) {
      const c = checkDefinition(x.id);
      assert.ok(c, `${f}: ${x.id} has no definition`);
      assert.ok(
        definedMeanings(c).includes(x.meaning),
        `${f}: ${x.id} meaning is not a defined one`,
      );
      assert.equal(x.axis, c.area, `${f}: ${x.id} axis`);
      n++;
    }
  }
  assert.ok(n > 0);
});

test("T2 emits the defined meaning in each of its branches", () => {
  const t2 = CHECK_DEFINITIONS.T2;
  const cases: [string, Record<string, string>, string][] = [
    [
      "no package.json, no test files",
      { "README.md": "x\n" },
      t2.branches.noMaterial.meaning,
    ],
    [
      "no package.json, test files",
      { "tests/a.test.ts": "x\n" },
      t2.branches.filesOnly.meaning,
    ],
    [
      "test script, no test files",
      { "package.json": JSON.stringify({ scripts: { test: "node --test" } }) },
      t2.meaning,
    ],
  ];
  for (const [name, files, meaning] of cases) {
    const r = makeRepo(files);
    try {
      const f = checkTestFoundation(r.repo).find((x) => x.id === "T2");
      assert.ok(f, `${name}: no T2 finding`);
      assert.equal(f.meaning, meaning, name);
    } finally {
      r.cleanup();
    }
  }
});
