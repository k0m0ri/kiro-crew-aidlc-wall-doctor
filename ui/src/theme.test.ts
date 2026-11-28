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
  | "HALLOWEEN_PALETTE"
  | "HALLOWEEN_TONES"
  | "HALLOWEEN_PAIRS"
  | "THEME_CSS"
  | "TITLE_DRIPS"
  | "TITLE_DRIP_DEPTH"
  | "DRIP_PATH"
  | "TITLE_MELT_MIN_HEADER"
  | "BODY_MOTIFS"
  | "HEADER_MOTIFS"
  | "CARD_MOTIFS"
>;
const {
  HALLOWEEN_PALETTE,
  HALLOWEEN_TONES,
  HALLOWEEN_PAIRS,
  THEME_CSS,
  TITLE_DRIPS,
  TITLE_DRIP_DEPTH,
  DRIP_PATH,
  TITLE_MELT_MIN_HEADER,
  BODY_MOTIFS,
  HEADER_MOTIFS,
  CARD_MOTIFS,
} = palette;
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
      l.startsWith(ON) ||
        (/^@(media|container) /.test(l) && l.includes(`{${ON}`)),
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

test("body motifs are a root background, stronger than before, only where the content column ends", () => {
  const media = THEME_CSS.match(
    /@media \(min-width:(\d+)px\)\{(\.wd-root\[data-wd-theme="halloween"\])\{background-image:([^;]+);/,
  );
  assert.ok(media, "body motifs sit in one min-width media rule on the root");
  assert.equal(Number(media[1]), BODY_MOTIFS.minViewport);
  // 1100px content column + the widest motif, with room for a 300px host sidebar.
  const B = BODY_MOTIFS;
  const reach = Math.max(B.web.size, B.bats.right + B.bats.width);
  assert.ok(B.minViewport - 300 - 1100 >= reach, `motif reach ${reach}`);
  // Larger than the first cut (132px web, 92px bats).
  assert.ok(B.web.size > 132 && B.bats.width > 92);
  assert.equal(media[3].match(/url\("data:image\/svg\+xml,/g)?.length, 2);
  // Outside that rule no background image reaches the root.
  const outside = THEME_CSS.replace(media[0], "");
  assert.doesNotMatch(outside, /background-image/);
  // Every paint is a translucent colour, stronger than the first cut's 0.16
  // and still well short of opaque; three bats.
  const svgs = decodeURIComponent(media[3]);
  const alphas = [...svgs.matchAll(/rgba\(\d+,\d+,\d+,([\d.]+)\)/g)].map((m) =>
    Number(m[1]),
  );
  assert.equal(alphas.length, 4);
  for (const a of alphas) assert.ok(a >= 0.2 && a <= 0.35, `alpha ${a}`);
  assert.doesNotMatch(svgs, /#[0-9A-Fa-f]{3,8}\b/);
});

// --- The melting title (Issue #135) -------------------------------------------------

const THEME_SRC = readFileSync(new URL("./theme.tsx", import.meta.url), "utf8");
const APP_SRC = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");

/** The source of one top-level function in theme.tsx. */
function fnSource(name: string): string {
  const start = THEME_SRC.search(
    new RegExp(`\\nfunction ${name}\\(|\\nexport function ${name}\\(`),
  );
  assert.ok(start >= 0, `theme.tsx has no function ${name}`);
  const end = THEME_SRC.indexOf("\n}\n", start);
  return THEME_SRC.slice(start, end + 2);
}

/** Every THEME_CSS line that names a melt class. */
const meltLines = () =>
  THEME_CSS.split("\n").filter((l) =>
    /wd-hw-(melt|drips?|name)\b|wd-hw-title\{padding/.test(l),
  );

test("melting title: the drips are present under Halloween only", () => {
  const lines = meltLines();
  assert.ok(lines.length >= 6 + TITLE_DRIPS.length);
  for (const l of lines)
    assert.ok(
      l.startsWith(ON) || (l.startsWith("@container") && l.includes(`{${ON}`)),
      l,
    );
  // One rule per drip, each placing it inside the name's width.
  for (const [i, [c, len]] of TITLE_DRIPS.entries()) {
    assert.ok(
      THEME_CSS.includes(
        `${ON} .wd-hw-drip:nth-child(${i + 1}){left:${c}%;height:${len}em;}`,
      ),
      `drip ${i + 1}`,
    );
    assert.ok(c > 0 && c < 100 && len > 0);
  }
  // The title renders HalloweenTitle only when the Halloween theme is on.
  assert.match(
    APP_SRC,
    /halloween \? \(\s*<HalloweenTitle>AI-DLC Wall Doctor<\/HalloweenTitle>\s*\) : \(\s*"AI-DLC Wall Doctor"\s*\)/,
  );
  assert.equal(APP_SRC.match(/<HalloweenTitle>/g)?.length, 1);
  assert.equal(APP_SRC.match(/TitleDrips|wd-hw-drip|wd-hw-melt/g), null);
});

test("melting title: Standard gets no melt rule, the Standard title stays a plain string", () => {
  const standard = THEME_CSS.split("\n").filter((l) =>
    l.startsWith(".wd-root "),
  );
  for (const l of standard)
    assert.doesNotMatch(l, /wd-hw-(title|name|melt|drip)/);
  assert.match(APP_SRC, /\) : \(\s*"AI-DLC Wall Doctor"\s*\)/);
});

test("melting title: static, no animation or transition anywhere in the theme", () => {
  assert.doesNotMatch(THEME_CSS, /animation|transition|@keyframes/);
  assert.doesNotMatch(fnSource("TitleDrips"), /animat|transition|<animate/i);
});

test("melting title: drips start at the baseline and stay inside the title box", () => {
  // The marker is an empty zero-size inline-block on the baseline; the drips
  // take its static top (no top offset on the layer) and only go down.
  assert.ok(
    THEME_CSS.includes(
      `${ON} .wd-hw-melt{display:inline-block;width:0;height:0;overflow:visible;vertical-align:baseline;}`,
    ),
  );
  const layer = THEME_CSS.match(/\.wd-hw-drips\{([^}]*)\}/);
  assert.ok(layer);
  assert.doesNotMatch(layer[1], /(^|;)(top|bottom|transform):/);
  assert.match(THEME_CSS, /\.wd-hw-drip\{position:absolute;top:0;/);
  // The title box grows by the longest drip, so no drip reaches the line below.
  assert.equal(TITLE_DRIP_DEPTH, Math.max(...TITLE_DRIPS.map((d) => d[1])));
  assert.ok(
    THEME_CSS.includes(
      `${ON} .wd-hw-title{padding-bottom:${TITLE_DRIP_DEPTH}em;}`,
    ),
  );
  assert.ok(TITLE_DRIP_DEPTH <= 0.4, `depth ${TITLE_DRIP_DEPTH}em`);
  // The drip shape starts on y=0 (the baseline) and never goes above it.
  const ys = [...DRIP_PATH.matchAll(/-?\d+(\.\d+)?/g)].map((m) => Number(m[0]));
  assert.ok(DRIP_PATH.startsWith("M0 0H20"));
  assert.ok(ys.every((v) => v >= 0));
});

test("melting title: left out when the header is narrow enough to wrap the title", () => {
  // A container query on the header (Halloween only), not a viewport query,
  // so a narrow host panel inside a wide window also drops the drips.
  assert.ok(
    THEME_CSS.includes(`${ON} .wd-header{container:wd-header / inline-size;}`),
  );
  assert.ok(
    THEME_CSS.includes(
      `@container wd-header (max-width:${TITLE_MELT_MIN_HEADER - 1}px){${ON} .wd-hw-title{padding-bottom:0;}${ON} .wd-hw-melt{display:none;}}`,
    ),
  );
  // Wide enough that the one-line title fits: ~10em name + pumpkin + padding
  // at a 32px title font, well above the SDK's title size.
  assert.ok(TITLE_MELT_MIN_HEADER >= 10 * 32 + 32 + 10 + 48);
  // No viewport query decides the drips.
  assert.doesNotMatch(THEME_CSS, /@media[^\n]*wd-hw-(melt|drip|title)/);
});

test("melting title: the name keeps its text, colour and font; the drips are aria-hidden decoration", () => {
  const title = fnSource("HalloweenTitle");
  // The name is exactly the children; the drips follow inside the same span.
  assert.match(
    title,
    /<span className="wd-hw-name">\s*\{children\}\s*<TitleDrips \/>\s*<\/span>/,
  );
  const drips = fnSource("TitleDrips");
  assert.match(
    drips,
    /^\s*function TitleDrips\(\) \{\s*return \(\s*<span className="wd-hw-melt" aria-hidden="true">/,
  );
  // No text in the drips: apart from the one map over TITLE_DRIPS, there is
  // only whitespace between the tags.
  const jsx = drips
    .slice(drips.indexOf("<span"), drips.lastIndexOf("</span>"))
    .replace("{TITLE_DRIPS.map((_, i) => (", "")
    .replace("))}", "");
  for (const between of jsx.split(/<[^>]*>/))
    assert.match(between, /^\s*$/, JSON.stringify(between));
  // Same colour as the title text: drips paint currentColor, and no melt rule
  // sets a colour, font, size, spacing or transform on the name.
  assert.match(drips, /fill="currentColor"/);
  for (const l of meltLines())
    assert.doesNotMatch(
      l,
      /(^|[{;])(color|font[a-z-]*|letter-spacing|transform|filter|text-[a-z-]+|opacity):/,
      l,
    );
  assert.ok(THEME_CSS.includes(`${ON} .wd-hw-name{position:relative;}`));
});

// --- Strengthened motifs (Issue #135 follow-up) -----------------------------------

/** The source of the component section (after the palette). */
function componentsSource(): string {
  const src = readFileSync(new URL("./theme.tsx", import.meta.url), "utf8");
  return src.slice(src.indexOf(COMPONENTS_START));
}

test("header motifs are larger and more numerous than the first cut", () => {
  const M = HEADER_MOTIFS;
  assert.ok(M.web.size >= 120, `web ${M.web.size}`); // was 88
  assert.ok(M.moon.size >= 48, `moon ${M.moon.size}`); // was 34
  assert.ok(M.bats.length >= 5, `bats ${M.bats.length}`); // was 3
  assert.ok(M.lantern.size >= 40, `lantern ${M.lantern.size}`); // new
  const css = THEME_CSS;
  assert.ok(
    css.includes(
      `${ON} .wd-hw-web{position:absolute;top:0px;right:0px;width:${M.web.size}px;height:${M.web.size}px;`,
    ),
  );
  assert.ok(
    css.includes(
      `${ON} .wd-hw-moon{position:absolute;top:${M.moon.top}px;right:${M.moon.right}px;width:${M.moon.size}px;height:${M.moon.size}px;`,
    ),
  );
  M.bats.forEach((b, i) =>
    assert.ok(
      css.includes(
        `${ON} .wd-hw-bat-${i + 1}{top:${b.top}px;right:${b.right}px;width:${b.width}px;}`,
      ),
      `bat ${i + 1}`,
    ),
  );
  assert.ok(
    css.includes(
      `${ON} .wd-hw-lantern>.wd-hw-pumpkin{display:block;width:${M.lantern.size}px;height:${M.lantern.size}px;`,
    ),
  );
  // The decor renders one bat per entry and the lantern, reusing the pumpkin mark.
  const src = componentsSource();
  const decor = src.slice(src.indexOf("export function HalloweenDecor"));
  assert.match(
    decor,
    /HEADER_MOTIFS\.bats\.map\(\(_, i\) => \(\s*<Bat key=\{i\} n=\{i \+ 1\} \/>/,
  );
  assert.match(
    decor,
    /<span className="wd-hw-lantern">\s*<Pumpkin \/>\s*<\/span>/,
  );
});

test("every header motif, glow included, fits in the strip both header rows keep free", () => {
  const M = HEADER_MOTIFS;
  const boxes: [string, number][] = [
    ["web", M.web.right + M.web.size],
    ["moon", M.moon.right + M.moon.size + M.moon.glow],
    ["lantern", M.lantern.right + M.lantern.size + M.lantern.glow],
    ...M.bats.map((b, i): [string, number] => [
      `bat ${i + 1}`,
      b.right + b.width,
    ]),
  ];
  for (const [what, reach] of boxes)
    assert.ok(reach <= M.strip, `${what} reaches ${reach}px > ${M.strip}px`);
  // The glows in the CSS stay within the declared reach (blur + spread).
  const moonRule = THEME_CSS.slice(THEME_CSS.indexOf(`${ON} .wd-hw-moon{`));
  for (const m of moonRule
    .slice(0, moonRule.indexOf("}"))
    .matchAll(/0 0 (\d+)px (\d+)px/g))
    assert.ok(Number(m[1]) + Number(m[2]) <= M.moon.glow, m[0]);
  // The lantern's glow is set on the lantern itself, not inherited from the title mark.
  const lantern = THEME_CSS.slice(
    THEME_CSS.indexOf(`${ON} .wd-hw-lantern>.wd-hw-pumpkin{`),
  );
  const lanternRule = lantern.slice(0, lantern.indexOf("}"));
  const blurs = [...lanternRule.matchAll(/drop-shadow\(0 0 (\d+)px/g)].map(
    (m) => Number(m[1]),
  );
  assert.equal(blurs.length, 2);
  assert.ok(Math.max(...blurs) <= M.lantern.glow);
  for (const pin of [
    "display:block;",
    `color:${HALLOWEEN_PALETTE.pumpkin};`,
    "transform:none;",
  ])
    assert.ok(lanternRule.includes(pin), pin);
  // The strip follows the header's own width (a container query), not the viewport.
  // One header container serves both this strip (unnamed queries, nearest
  // container) and the melting title (named wd-header).
  assert.ok(
    THEME_CSS.includes(`${ON} .wd-header{container:wd-header / inline-size;}`),
  );
  assert.equal(THEME_CSS.match(/\bcontainer(-type|-name)?:/g)?.length, 1);
  // Both rows (PageHeader and the picker row) are every header child but the decor.
  assert.ok(
    THEME_CSS.includes(
      `@container (min-width:${M.wide}px){${ON} .wd-header>:not(.wd-hw-decor){padding-right:${M.strip}px !important;}}`,
    ),
  );
  // Narrow: only the web shows, inside its own reserved strip.
  const narrow = THEME_CSS.match(
    /@container \(max-width:(\d+)px\)\{([^\n]*)\}/,
  );
  assert.ok(narrow);
  assert.equal(Number(narrow[1]), M.wide - 1);
  assert.ok(
    narrow[2].includes(
      `.wd-header>:not(.wd-hw-decor){padding-right:${M.narrowStrip}px !important;}`,
    ),
  );
  assert.ok(
    narrow[2].includes(
      `${ON} .wd-hw-moon,${ON} .wd-hw-bat,${ON} .wd-hw-lantern{display:none;}`,
    ),
  );
  assert.ok(M.narrowWeb <= M.narrowStrip);
  assert.ok(
    narrow[2].includes(
      `.wd-hw-web{width:${M.narrowWeb}px;height:${M.narrowWeb}px;}`,
    ),
  );
});

test("card corner motifs stay inside every card's padding", () => {
  const app = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  // .wd-card's own padding, and every Panel padding override.
  const base = app.match(/\n\.wd-card\{background:[^\n]*padding:(\d+)px;/);
  assert.ok(base);
  const pads = [
    Number(base[1]),
    ...[...app.matchAll(/<Panel style=\{\{[^}]*\bpadding: (\d+)/g)].map((m) =>
      Number(m[1]),
    ),
  ];
  assert.ok(pads.length >= 3, pads.join(" "));
  assert.equal(Math.min(...pads), CARD_MOTIFS.minPadding);
  // No Panel takes a padding the test cannot read (a string or a variable).
  assert.doesNotMatch(
    app,
    /<Panel style=\{\{[^}]*\bpadding(Top|Right|Bottom|Left)?: [^\d]/,
  );
  assert.ok(CARD_MOTIFS.web <= CARD_MOTIFS.minPadding);
  const css = THEME_CSS;
  assert.ok(
    css.includes(
      `${ON} .wd-card::before{content:"";position:absolute;top:0;right:0;width:${CARD_MOTIFS.web}px;height:${CARD_MOTIFS.web}px;pointer-events:none;`,
    ),
  );
  // The edge line: 2px tall at the very top, inside the padding.
  assert.ok(
    css.includes(
      `${ON} .wd-card::after{content:"";position:absolute;top:0;left:${CARD_MOTIFS.minPadding}px;right:${CARD_MOTIFS.minPadding}px;height:2px;pointer-events:none;`,
    ),
  );
});

test("Standard gets no motif: decor only when Halloween, every motif rule scoped", () => {
  const app = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  assert.match(app, /\{halloween && <HalloweenDecor \/>\}/);
  assert.equal(app.match(/<HalloweenDecor/g)?.length, 1);
  assert.match(app, /data-wd-theme=\{halloween \? "halloween" : undefined\}/);
  // Every rule that names a motif selector starts under the root attribute.
  const rules = THEME_CSS.split("\n").filter((l) => /^[.@]/.test(l));
  const motif = /wd-hw-|wd-card|background-image/;
  const named = rules.filter((l) => motif.test(l));
  assert.ok(named.length >= 15, `${named.length} motif rules`);
  for (const l of named)
    assert.ok(l.startsWith(ON) || /^@(media|container) /.test(l), l);
  for (const l of named.filter((l) => l.startsWith("@")))
    for (const sel of l.matchAll(/[{,](\.wd-root[^{,]*)[{,]/g))
      assert.ok(sel[1].startsWith(ON), sel[1]);
});
