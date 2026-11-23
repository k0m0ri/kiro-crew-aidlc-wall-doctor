import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import type * as Theme from "./theme.tsx";

// The theme store (Issue #130) lives in theme.tsx, which also holds JSX, and
// node --test cannot load .tsx. The store is the plain TypeScript at the head
// of the file, before the palette and the components, so the test cuts that
// section out of the real source, strips its types and imports it. Nothing is
// copied: an edit to the store in theme.tsx is what this file tests.

const STORE_END = "/** The Halloween palette as shipped (Issue #130). */";

function storeSource(): string {
  const src = readFileSync(new URL("./theme.tsx", import.meta.url), "utf8");
  const end = src.indexOf(STORE_END);
  assert.ok(
    end > 0,
    "theme.tsx no longer has the palette marker after the store",
  );
  return src.slice(0, end);
}

/** stripTypeScriptTypes is experimental in Node 22; keep its one-time warning out of the test output. */
function stripTypes(code: string): string {
  const emit = process.emitWarning;
  process.emitWarning = (() => {}) as typeof process.emitWarning;
  try {
    return stripTypeScriptTypes(code);
  } finally {
    process.emitWarning = emit;
  }
}

const store = (await import(
  `data:text/javascript,${encodeURIComponent(stripTypes(storeSource()))}`
)) as Pick<
  typeof Theme,
  "DEFAULT_THEME" | "THEME_STORE_KEY" | "parseTheme" | "storageThemeStore"
>;
const { DEFAULT_THEME, THEME_STORE_KEY, parseTheme, storageThemeStore } = store;

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    raw: m,
  };
}

const throwingStorage = {
  getItem: (): string | null => {
    throw new Error("blocked");
  },
  setItem: (): void => {
    throw new Error("blocked");
  },
};

// --- The section under test -------------------------------------------------------

test("the store section of theme.tsx loads on its own and exports the store", () => {
  assert.equal(typeof parseTheme, "function");
  assert.equal(typeof storageThemeStore, "function");
});

test("the default theme is Halloween and the store key is versioned", () => {
  assert.equal(DEFAULT_THEME, "halloween");
  assert.equal(THEME_STORE_KEY, "kiro-crew-aidlc-wall-doctor.theme.v1");
});

// --- parseTheme -------------------------------------------------------------------

test("parseTheme reads a stored theme name", () => {
  assert.equal(parseTheme(JSON.stringify("halloween")), "halloween");
  assert.equal(parseTheme(JSON.stringify("standard")), "standard");
});

test("parseTheme falls back to Halloween for a non-string input", () => {
  for (const raw of [null, undefined, 42, true, {}, ["standard"]])
    assert.equal(parseTheme(raw), "halloween", `input ${String(raw)}`);
});

test("parseTheme falls back to Halloween for invalid JSON", () => {
  for (const raw of ["", "standard", "{", "'standard'", '"standard'])
    assert.equal(parseTheme(raw), "halloween", `input ${raw}`);
});

test("parseTheme falls back to Halloween for JSON that is not a theme name", () => {
  for (const v of ["purple", "Standard", "", 42, null, true, {}, ["standard"]])
    assert.equal(
      parseTheme(JSON.stringify(v)),
      "halloween",
      `value ${JSON.stringify(v)}`,
    );
});

// --- storageThemeStore ------------------------------------------------------------

test("storageThemeStore: nothing stored loads Halloween", () => {
  assert.equal(storageThemeStore(memoryStorage()).load(), "halloween");
});

test("storageThemeStore: a saved theme round-trips, also across instances", () => {
  const s = memoryStorage();
  const a = storageThemeStore(s);
  a.save("standard");
  assert.equal(a.load(), "standard");
  assert.equal(storageThemeStore(s).load(), "standard");
  a.save("halloween");
  assert.equal(storageThemeStore(s).load(), "halloween");
});

test("storageThemeStore: save writes the JSON form under the versioned key", () => {
  const s = memoryStorage();
  storageThemeStore(s).save("standard");
  assert.deepEqual(
    [...s.raw],
    [["kiro-crew-aidlc-wall-doctor.theme.v1", '"standard"']],
  );
});

test("storageThemeStore: a stored value that is not a theme name loads Halloween", () => {
  const s = memoryStorage();
  s.setItem(THEME_STORE_KEY, JSON.stringify("purple"));
  assert.equal(storageThemeStore(s).load(), "halloween");
  s.setItem(THEME_STORE_KEY, "{");
  assert.equal(storageThemeStore(s).load(), "halloween");
});

test("storageThemeStore: without storage, load gives Halloween and save does not throw", () => {
  const none = storageThemeStore(null);
  assert.equal(none.load(), "halloween");
  assert.doesNotThrow(() => none.save("standard"));
  assert.equal(none.load(), "halloween");
});

test("storageThemeStore: when storage throws, load gives Halloween and save does not throw", () => {
  const blocked = storageThemeStore(throwingStorage);
  assert.equal(blocked.load(), "halloween");
  assert.doesNotThrow(() => blocked.save("standard"));
  assert.doesNotThrow(() => blocked.save("halloween"));
});
