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

// --- The full-surface palette (Issue #135) ------------------------------------------
//
// The palette, its contrast pairs and THEME_CSS are the plain TypeScript after
// the store and before the components, so they load the same way.

const COMPONENTS_START = '/** "Theme: Standard | Halloween"';

function paletteSource(): string {
  const src = readFileSync(new URL("./theme.tsx", import.meta.url), "utf8");
  const end = src.indexOf(COMPONENTS_START);
  assert.ok(end > 0, "theme.tsx no longer has the components marker");
  return src.slice(0, end);
}

const palette = (await import(
  `data:text/javascript,${encodeURIComponent(stripTypes(paletteSource()))}`
)) as Pick<
  typeof Theme,
  "HALLOWEEN_PALETTE" | "HALLOWEEN_TONES" | "HALLOWEEN_PAIRS" | "THEME_CSS"
>;
const { HALLOWEEN_PALETTE, HALLOWEEN_TONES, HALLOWEEN_PAIRS, THEME_CSS } =
  palette;
const ON = '.wd-root[data-wd-theme="halloween"]';

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => {
  assert.match(hex, /^#[0-9A-F]{6}$/, `palette colour ${hex}`);
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const painted = (c: Theme.PaintedColor): Rgb =>
  typeof c === "string"
    ? rgb(c)
    : (rgb(c[0]).map((v, i) => v * c[1] + rgb(c[2])[i] * (1 - c[1])) as Rgb);
/** WCAG 2 relative luminance and contrast ratio. */
const luminance = (c: Rgb) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: Theme.PaintedColor, b: Theme.PaintedColor) => {
  const [x, y] = [luminance(painted(a)), luminance(painted(b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const hue = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  const h =
    max === r
      ? ((g - b) / d) % 6
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};

/** The one rule on the root that carries the palette. */
function rootRule(): string {
  const start = THEME_CSS.indexOf(`\n${ON}{`);
  assert.ok(start >= 0, "THEME_CSS has no root rule");
  const body = THEME_CSS.slice(start + ON.length + 2);
  return body.slice(0, body.indexOf("}"));
}

test("every Halloween pair meets its floor: text 4.5:1, indicators 3:1", () => {
  const failing = HALLOWEEN_PAIRS.filter(
    (p) => ratio(p.fg, p.bg) < (p.kind === "text" ? 4.5 : 3),
  ).map((p) => `${p.what}: ${ratio(p.fg, p.bg).toFixed(2)}`);
  assert.deepEqual(failing, []);
});

test("the pair list covers every tone, surface, chip and indicator", () => {
  const whats = HALLOWEEN_PAIRS.map((p) => p.what);
  for (const k of ["ok", "warn", "danger", "info", "gray"]) {
    for (const s of ["page", "card", "raised surface"]) {
      assert.ok(whats.includes(`${k} status text on ${s}`), `${k} on ${s}`);
      assert.ok(whats.includes(`${k} chip / card outline on ${s}`));
    }
  }
  for (const k of ["ok", "warn", "danger", "gray"])
    assert.ok(whats.includes(`${k} chip text on ${k} chip background`));
  for (const w of [
    "body text on card",
    "muted text on card",
    "focus ring on card",
    "toggle active fill on toggle track",
    "form field outline on page",
  ])
    assert.ok(whats.includes(w), w);
});

test("the root rule sets every background with its foreground, light host included", () => {
  const rule = rootRule();
  const P = HALLOWEEN_PALETTE;
  const T = HALLOWEEN_TONES;
  const expected: Record<string, string> = {
    "--bg": P.background,
    "--card": P.surface,
    "--card-fg": P.text,
    "--bg-elevated": P.surfaceRaised,
    "--bg-hover": P.surfaceRaised,
    "--text": P.text,
    "--text-strong": P.text,
    "--muted": P.subText,
    "--border": P.border,
    "--border-strong": P.borderStrong,
    "--accent": P.primary,
    "--accent-fg": P.onPrimary,
    "--ring": P.pumpkin,
    "--wd-accent-text": P.pumpkinText,
    "--wd-field-border": P.fieldBorder,
    "--wd-gray-fg": T.gray.text,
    "--wd-gray-bg": T.gray.subtle,
    "--wd-gray-border": T.gray.border,
    "background-color": P.background,
    color: P.text,
    "color-scheme": "dark",
  };
  for (const k of ["ok", "warn", "danger", "info"] as const) {
    expected[`--${k}`] = T[k].fill;
    expected[`--${k}-text`] = T[k].text;
    expected[`--${k}-subtle`] = T[k].subtle;
    expected[`--wd-${k}-border`] = T[k].border;
  }
  for (const [prop, value] of Object.entries(expected))
    assert.match(
      rule,
      new RegExp(`(^|[;\\s])${prop}:${value}(;|$)`),
      `${prop}:${value}`,
    );
  // No host-mode condition: the same palette in light and dark hosts.
  assert.doesNotMatch(THEME_CSS, /data-mode/);
});

test("every --wd-* token App.tsx reads falls back to a host token and is set by Halloween", () => {
  const app = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  const reads = new Set(
    [...app.matchAll(/var\(\$?\{?[^)]*?(--wd-[a-z-]+)/g)].map((m) => m[1]),
  );
  // toneBorder("--wd-ok-border", ...) builds var(--wd-ok-border, <tint>).
  for (const m of app.matchAll(/toneBorder\("(--wd-[a-z-]+)"/g))
    reads.add(m[1]);
  assert.ok(reads.size >= 8, [...reads].join(" "));
  const rule = rootRule();
  for (const t of reads) {
    assert.match(rule, new RegExp(`${t}:`), `${t} is set by Halloween`);
    if (!app.includes(`toneBorder("${t}"`))
      assert.match(app, new RegExp(`var\\(${t}, var\\(--`), `${t} fallback`);
  }
  assert.match(
    app,
    /const toneBorder = \(wd: string, token: string, pct: number\) =>\s*`var\(\$\{wd\}, \$\{tint\(token, pct\)\}\)`/,
  );
});

test("Standard rules are unchanged and every other rule is scoped to Halloween", () => {
  const lines = THEME_CSS.split("\n").filter((l) => l.trim() !== "");
  const standard = lines.filter((l) => l.startsWith(".wd-root "));
  assert.deepEqual(standard, [
    ".wd-root .wd-theme{display:inline-flex;align-items:center;gap:8px;margin-left:auto;font-size:12.5px;color:var(--muted);}",
    ".wd-root .wd-theme-seg{display:inline-flex;padding:2px;gap:2px;border:1px solid var(--border);border-radius:999px;background:var(--bg);}",
    ".wd-root .wd-theme-seg>button{appearance:none;border:0;margin:0;background:transparent;color:var(--muted);font:inherit;",
    ".wd-root .wd-theme-seg>button:hover{color:var(--text);}",
    '.wd-root .wd-theme-seg>button[aria-pressed="true"]{background:var(--bg-hover);color:var(--text-strong, var(--text));font-weight:650;cursor:default;}',
  ]);
  // Every rule start other than the Standard ones is under the root attribute.
  const starts = lines.filter((l) => /^[.@:]/.test(l) && !standard.includes(l));
  for (const l of starts)
    assert.ok(
      l.startsWith(ON) || (l.startsWith("@media") && l.includes(`{${ON}`)),
      l,
    );
});

test("tones keep their hues and meanings and stay apart from the pumpkin accent", () => {
  const T = HALLOWEEN_TONES;
  const within = (h: number, lo: number, hi: number) =>
    lo <= hi ? h >= lo && h <= hi : h >= lo || h <= hi;
  for (const part of ["text", "fill", "border"] as const) {
    assert.ok(within(hue(T.ok[part]), 120, 170), `ok ${part} is green`);
    assert.ok(within(hue(T.warn[part]), 38, 56), `warn ${part} is amber`);
    assert.ok(within(hue(T.danger[part]), 335, 10), `danger ${part} is red`);
    assert.ok(within(hue(T.info[part]), 195, 225), `info ${part} is blue`);
  }
  const texts = [T.ok, T.warn, T.danger, T.info, T.gray].map((t) => t.text);
  assert.equal(new Set(texts).size, texts.length);
  assert.ok(!texts.includes(HALLOWEEN_PALETTE.pumpkinText));
  // The orange accent sits between amber warn and red danger, apart from both.
  const accent = hue(HALLOWEEN_PALETTE.pumpkin);
  assert.ok(accent > 15 && accent < hue(T.warn.fill) - 10, `accent ${accent}`);
});

test("body motifs are a faint root background, only where the content column ends", () => {
  const media = THEME_CSS.match(
    /@media \(min-width:(\d+)px\)\{(\.wd-root\[data-wd-theme="halloween"\])\{background-image:([^;]+);/,
  );
  assert.ok(media, "body motifs sit in one min-width media rule on the root");
  // 1100px content column + motif width, with room for a host sidebar.
  assert.ok(Number(media[1]) >= 1600);
  assert.equal(media[3].match(/url\("data:image\/svg\+xml,/g)?.length, 2);
  // Outside that rule no background image reaches the root.
  const outside = THEME_CSS.replace(media[0], "");
  assert.doesNotMatch(outside, /background-image/);
  // Faint: every paint in the motif SVGs is a low-alpha colour.
  const svgs = decodeURIComponent(media[3]);
  const alphas = [...svgs.matchAll(/rgba\(\d+,\d+,\d+,([\d.]+)\)/g)].map((m) =>
    Number(m[1]),
  );
  assert.ok(alphas.length >= 3);
  for (const a of alphas) assert.ok(a <= 0.2, `alpha ${a}`);
  assert.doesNotMatch(svgs, /#[0-9A-Fa-f]{3,8}\b/);
});
