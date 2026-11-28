// Dashboard theme: Standard (the host's own palette) or Halloween ("Witch
// Purple", Issue #130; full surface, Issue #135).
//
// One root attribute, data-wd-theme="halloween" on .wd-root, scopes every
// Halloween rule below; Standard sets no attribute and renders the host tokens
// exactly as before. (data-wd-theme, not data-theme: the host writes its own
// data-theme on <html>, and the page must not look like a host palette.)
//
// The Halloween palette is the one place in the UI with color literals. In
// Halloween the page brings its own dark surface in light and dark hosts
// alike: one rule on the root sets every token the page reads, the
// backgrounds together with their foregrounds (generic text, muted text,
// borders, accents, and a dark-surface variant of each semantic tone:
// --ok*, --warn*, --danger*, --info*, the gray pins and the tone borders).
// No host token is left to show through, so no light-host value lands on the
// dark surface. Every pair is listed in HALLOWEEN_PAIRS and its contrast is
// checked by theme.test.ts.

export type ThemeName = "standard" | "halloween";

export const THEME_STORE_KEY = "kiro-crew-aidlc-wall-doctor.theme.v1";
/** First load, or a stored value that is not a theme name. */
export const DEFAULT_THEME: ThemeName = "halloween";

export interface ThemeStore {
  load(): ThemeName;
  save(theme: ThemeName): void;
}

/** A stored value; anything that is not a theme name falls back to the default. */
export function parseTheme(raw: unknown): ThemeName {
  if (typeof raw !== "string") return DEFAULT_THEME;
  try {
    const v: unknown = JSON.parse(raw);
    return v === "standard" || v === "halloween" ? v : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function storageThemeStore(
  storage: Pick<Storage, "getItem" | "setItem"> | null,
  key = THEME_STORE_KEY,
): ThemeStore {
  return {
    load() {
      try {
        return storage ? parseTheme(storage.getItem(key)) : DEFAULT_THEME;
      } catch {
        return DEFAULT_THEME;
      }
    },
    save(theme) {
      try {
        storage?.setItem(key, JSON.stringify(theme));
      } catch {
        // storage full or blocked: the choice lives for this mount only
      }
    },
  };
}

/** The Halloween palette as shipped (Issue #130). */
export const HALLOWEEN_PALETTE = {
  background: "#0C0718",
  surface: "#1A1230",
  surfaceRaised: "#221834",
  border: "#3A2A5A",
  borderStrong: "#5B3F8C",
  primary: "#7B2CBF",
  primaryHover: "#9145D6",
  pumpkin: "#FF7518",
  pumpkinText: "#FFB877",
  text: "#F3ECFA",
  subText: "#C6B7E0",
  onPrimary: "#FFFFFF",
  onPumpkin: "#0C0718",
  moon: "#F6DFA4",
  /** Header gradient stops, top to bottom. */
  header: ["#2A1050", "#1C0B38", "#140A2A"],
  /** Form field outline (input, select): 3:1 on the page and the header. */
  fieldBorder: "#7E6AA8",
} as const;

/**
 * The dark-surface variants of the semantic tones (Issue #135). Same hues and
 * same meanings as the host's (ok green, warn amber, danger red, info blue,
 * gray for undetermined), lifted to read on the Halloween surfaces: `text` for
 * words, `fill` for bars and dots, `subtle` for chip backgrounds, `border` for
 * chip and card outlines.
 */
export const HALLOWEEN_TONES = {
  ok: {
    text: "#7CF0B4",
    fill: "#52EBA0",
    subtle: "#173A30",
    border: "#2FA872",
  },
  warn: {
    text: "#FFD970",
    fill: "#F2C94C",
    subtle: "#3A3028",
    border: "#B8932F",
  },
  danger: {
    text: "#FFA3B0",
    fill: "#FF8597",
    subtle: "#401C35",
    border: "#D65A73",
  },
  info: {
    text: "#9ACCFF",
    fill: "#7DBEFF",
    subtle: "#1E2A4A",
    border: "#4F8FD6",
  },
  gray: {
    text: "#B4B0C0",
    fill: "#B4B0C0",
    subtle: "#2A2140",
    border: "#7A7096",
  },
} as const;

/** A colour as painted: a hex, or a hex at an alpha over a hex beneath it. */
export type PaintedColor =
  string | readonly [top: string, alpha: number, beneath: string];

export interface ContrastPair {
  /** "text" pairs need 4.5:1, "indicator" pairs (non-text) 3:1. */
  kind: "text" | "indicator";
  what: string;
  fg: PaintedColor;
  bg: PaintedColor;
}

const P = HALLOWEEN_PALETTE;
const T = HALLOWEEN_TONES;
const ON = '.wd-root[data-wd-theme="halloween"]';

/** `#RRGGBB` at an alpha, as CSS. */
function rgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** Alphas the palette paints with; HALLOWEEN_PAIRS composites the same values. */
const A = {
  chrome: 0.96,
  accentSubtle: 0.22,
  toggleBorder: 0.75,
  /** TONES.slate.bg in App.tsx: --info at 12% over the surface beneath. */
  infoTint: 0.12,
} as const;

const SURFACES = [
  ["page", P.background],
  ["card", P.surface],
  ["raised surface", P.surfaceRaised],
] as const;
const HEADER = P.header.map((h, i) => [`header stop ${i + 1}`, h] as const);
const CHROME: PaintedColor = [P.surface, A.chrome, P.background];

/**
 * Every foreground/background pair the Halloween theme paints. "Status text"
 * is a tone colour used as plain text (stat values, decisions, notes);
 * "chip" is the tone text on its own chip background.
 */
export const HALLOWEEN_PAIRS: readonly ContrastPair[] = [
  ...[...SURFACES, ["mini verdict bar", CHROME] as const].flatMap(([n, bg]) =>
    [
      ["body text", P.text],
      ["muted text", P.subText],
      ["accent text (icons, paths)", P.pumpkinText],
    ].map(([w, fg]): ContrastPair => ({
      kind: "text",
      what: `${w} on ${n}`,
      fg,
      bg,
    })),
  ),
  {
    kind: "text",
    what: "body text on accent-subtle (over card)",
    fg: P.text,
    bg: [P.primary, A.accentSubtle, P.surface],
  },
  {
    kind: "text",
    what: "button label on accent",
    fg: P.onPrimary,
    bg: P.primary,
  },
  {
    kind: "text",
    what: "button label on accent-hover",
    fg: P.onPrimary,
    bg: P.primaryHover,
  },
  ...(["ok", "warn", "danger", "gray"] as const).map((k): ContrastPair => ({
    kind: "text",
    what: `${k} chip text on ${k} chip background`,
    fg: T[k].text,
    bg: T[k].subtle,
  })),
  ...SURFACES.map(([n, bg]): ContrastPair => ({
    kind: "text",
    what: `info chip text on info tint over ${n}`,
    fg: T.info.text,
    bg: [T.info.fill, A.infoTint, bg],
  })),
  ...(["ok", "warn", "danger", "info", "gray"] as const).flatMap((k) =>
    SURFACES.map(([n, bg]): ContrastPair => ({
      kind: "text",
      what: `${k} status text on ${n}`,
      fg: T[k].text,
      bg,
    })),
  ),
  ...HEADER.flatMap(([n, bg]) => [
    { kind: "text" as const, what: `header title on ${n}`, fg: P.text, bg },
    {
      kind: "text" as const,
      what: `header sub-text on ${n}`,
      fg: P.subText,
      bg,
    },
  ]),
  {
    kind: "text",
    what: "toggle active label on pumpkin",
    fg: P.onPumpkin,
    bg: P.pumpkin,
  },
  {
    kind: "text",
    what: "toggle inactive label on toggle track",
    fg: P.subText,
    bg: P.background,
  },
  {
    kind: "indicator",
    what: "toggle active fill on toggle track",
    fg: P.pumpkin,
    bg: P.background,
  },
  ...HEADER.map(([n, bg]): ContrastPair => ({
    kind: "indicator",
    what: `toggle track outline on ${n}`,
    fg: [P.pumpkin, A.toggleBorder, P.background],
    bg,
  })),
  ...[...SURFACES, ...HEADER].map(([n, bg]): ContrastPair => ({
    kind: "indicator",
    what: `focus ring on ${n}`,
    fg: P.pumpkin,
    bg,
  })),
  ...(["ok", "warn", "danger", "gray"] as const).map((k): ContrastPair => ({
    kind: "indicator",
    what: `${k} score bar fill on bar track`,
    fg: T[k].fill,
    bg: P.surfaceRaised,
  })),
  ...(["ok", "warn", "danger", "info", "gray"] as const).flatMap((k) =>
    SURFACES.map(([n, bg]): ContrastPair => ({
      kind: "indicator",
      what: `${k} chip / card outline on ${n}`,
      fg: T[k].border,
      bg,
    })),
  ),
  ...[...SURFACES, ...HEADER].map(([n, bg]): ContrastPair => ({
    kind: "indicator",
    what: `form field outline on ${n}`,
    fg: P.fieldBorder,
    bg,
  })),
];

/**
 * Every token the page reads, set in one rule on the root: each background
 * with its foreground, and a dark-surface variant of each semantic token.
 */
const ROOT_TOKENS = `
  --bg:${P.background};--bg-accent:${P.background};--bg-elevated:${P.surfaceRaised};--bg-hover:${P.surfaceRaised};
  --card:${P.surface};--card-fg:${P.text};--card-hl:rgba(243,236,250,.04);
  --panel:${P.background};--panel-strong:${P.surface};--chrome:${rgba(P.surface, A.chrome)};
  --text:${P.text};--text-strong:${P.text};--muted:${P.subText};
  --border:${P.border};--border-strong:${P.borderStrong};--border-hover:${P.borderStrong};
  --accent:${P.primary};--accent-fg:${P.onPrimary};--accent-hover:${P.primaryHover};
  --accent-subtle:${rgba(P.primary, A.accentSubtle)};--accent-glow:rgba(123,44,191,.4);
  --ring:${P.pumpkin};--wd-accent-text:${P.pumpkinText};--wd-field-border:${P.fieldBorder};
  --ok:${T.ok.fill};--ok-text:${T.ok.text};--ok-subtle:${T.ok.subtle};--wd-ok-border:${T.ok.border};
  --warn:${T.warn.fill};--warn-text:${T.warn.text};--warn-subtle:${T.warn.subtle};--wd-warn-border:${T.warn.border};
  --danger:${T.danger.fill};--danger-text:${T.danger.text};--danger-subtle:${T.danger.subtle};--wd-danger-border:${T.danger.border};
  --info:${T.info.fill};--info-text:${T.info.text};--info-subtle:${T.info.subtle};--wd-info-border:${T.info.border};
  --wd-gray-fg:${T.gray.text};--wd-gray-bg:${T.gray.subtle};--wd-gray-border:${T.gray.border};
  --shadow-sm:0 1px 2px rgba(0,0,0,.45);
  --shadow-md:0 6px 18px rgba(0,0,0,.5),0 0 0 1px rgba(123,44,191,.18);
  background-color:${P.background};color:${P.text};color-scheme:dark;scrollbar-color:${P.borderStrong} transparent;`;

const BAT =
  "M32 7 29.5 2 28.5 8C24 7 20 8 17 11 14 7 8 5 1 6c4 3 5 7 5 11 4-2 8-1 10 2 2-3 6-3 9 0 2-2 4-1 5 3l2 4 2-4c1-4 3-5 5-3 3-3 7-3 9 0 2-3 6-4 10-2 0-4 1-8 5-11-7-1-13 1-16 5-3-3-7-4-11.5-3l-1-6z";

/** Five threads from the top-right corner and four sagging rings between them. */
const WEB =
  "M88 0-12 0M88 0-4.4 38.3M88 0 17.3 70.7M88 0 49.7 92.4M88 0 88 100" +
  "M70 0Q72.8 3 71.4 6.9Q75.1 8.6 75.3 12.7Q79.4 12.9 81.1 16.6Q85 15.2 88 18" +
  "M52 0Q57.6 6 54.7 13.8Q62.3 17.2 62.5 25.5Q70.8 25.7 74.2 33.3Q82 30.4 88 36" +
  "M32 0Q40.8 9.4 36.3 21.4Q48 26.8 48.4 39.6Q61.2 40 66.6 51.7Q78.6 47.2 88 56" +
  "M10 0Q22.2 13.1 15.9 29.8Q32.2 37.3 32.8 55.2Q50.7 55.8 58.2 72.1Q74.9 65.8 88 78";

const svgUrl = (body: string, viewBox: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`,
  )}")`;

/**
 * Body motifs (Issue #135, strengthened): the header's web, mirrored into the
 * bottom-right corner of the app root, and three bats above it. They are a
 * background image of the root, so they add no node, take no pointer events
 * and change no layout. They show only from BODY_MOTIFS.minViewport of
 * viewport width, where the root is wider than the 1100px content column plus
 * the motif, so they never sit behind text.
 */
export const BODY_MOTIFS = {
  minViewport: 1680,
  web: { size: 200 },
  bats: { right: 120, bottom: 150, width: 110 },
} as const;
const BODY_WEB = svgUrl(
  `<path fill="none" stroke="${rgba(P.subText, 0.3)}" stroke-width="1" stroke-linecap="round" transform="matrix(1 0 0 -1 0 88)" d="${WEB}"/>`,
  "0 0 88 88",
);
const BODY_BATS = svgUrl(
  `<path fill="${rgba(P.subText, 0.3)}" d="${BAT}"/>` +
    `<path fill="${rgba(P.subText, 0.26)}" transform="translate(70 30) scale(.55)" d="${BAT}"/>` +
    `<path fill="${rgba(P.subText, 0.22)}" transform="translate(76 2) scale(.4)" d="${BAT}"/>`,
  "0 0 106 46",
);

/**
 * The melting title (Issue #135), Halloween only: a few static drips that hang
 * from the baseline of the header title, in the title's own colour. The name's
 * letters are not touched; the drips are an aria-hidden layer that starts at
 * the baseline and only goes down. Each entry is [centre of the drip as a
 * percentage of the name's width, length in em]. The centres sit under the
 * feet and bowls of "AI-DLC Wall Doctor" (I, L, l, D, o), placed from the
 * glyph boxes of Georgia and of a fallback font so that they land under the
 * letters in either. Few and long on purpose: many short drips under single
 * letters read as accents (C with a cedilla, L with a comma) and cost
 * legibility.
 */
export const TITLE_DRIPS: readonly (readonly [
  centre: number,
  length: number,
])[] = [
  [9.2, 0.34],
  [26.4, 0.24],
  [57, 0.4],
  [68.8, 0.22],
  [91.9, 0.3],
];
/** The longest drip: the title box grows by this much, so no drip leaves it. */
export const TITLE_DRIP_DEPTH = Math.max(...TITLE_DRIPS.map((d) => d[1]));

/**
 * Narrowest header (px) that shows the drips. The title (about 10em of name
 * plus the 32px pumpkin, inside 24px of header padding each side) fits on one
 * line here up to a 44px title font; the SDK title is far smaller.
 */
export const TITLE_MELT_MIN_HEADER = 560;

/** Width of a drip (its flare at the baseline), in em. */
const DRIP_WIDTH = 0.2;
/**
 * One drip in a 20 x 40 box: a flare that meets the baseline, a neck and a
 * round bulb. Stretched to each drip's length.
 */
export const DRIP_PATH =
  "M0 0H20C15 0 13.5 3 13.5 8V30.5A4.6 4.6 0 1 1 6.5 30.5V8C6.5 3 5 0 0 0Z";

/**
 * The header is the one query container for the Halloween header, declared
 * once here: named `wd-header` for the melting title's `@container wd-header`
 * query, and an inline-size container, so the header motifs' unnamed
 * `@container (...)` queries (which use the nearest ancestor container)
 * resolve against it too. The header is already relative and isolated; the
 * query container adds no visual change.
 */
const HEADER_CONTAINER_CSS = `${ON} .wd-header{container:wd-header / inline-size;}`;

/**
 * Drip layout. .wd-hw-melt is an empty, zero-size inline-block at the end of
 * the name, so its top sits on the baseline; .wd-hw-drips takes that static
 * top and spans the name's width (left/right against the positioned name).
 * The drips follow the last line of the name, so they are left out (and the
 * title box keeps its height) whenever the header is narrow enough for the
 * title to wrap. That is a container query on the header, not a viewport
 * query, so a narrow host panel in a wide window is covered too (the header
 * is the HEADER_CONTAINER_CSS query container).
 */
const TITLE_MELT_CSS = `
${ON} .wd-hw-title{padding-bottom:${TITLE_DRIP_DEPTH}em;}
${ON} .wd-hw-name{position:relative;}
${ON} .wd-hw-melt{display:inline-block;width:0;height:0;overflow:visible;vertical-align:baseline;}
${ON} .wd-hw-drips{position:absolute;left:0;right:0;height:${TITLE_DRIP_DEPTH}em;pointer-events:none;}
${ON} .wd-hw-drip{position:absolute;top:0;width:${DRIP_WIDTH}em;margin-left:-${DRIP_WIDTH / 2}em;}
${ON} .wd-hw-drip>svg{display:block;width:100%;height:100%;}
${TITLE_DRIPS.map(([c, len], i) => `${ON} .wd-hw-drip:nth-child(${i + 1}){left:${c}%;height:${len}em;}`).join("\n")}
@container wd-header (max-width:${TITLE_MELT_MIN_HEADER - 1}px){${ON} .wd-hw-title{padding-bottom:0;}${ON} .wd-hw-melt{display:none;}}`;

/**
 * Header motifs (Issue #135, strengthened). They live in a strip at the right
 * end of the header band. When the header itself is at least `wide` px wide
 * (a container query, so a host sidebar is accounted for), both header rows
 * (title block and picker row) keep `strip` px of right padding, and every
 * motif box, glow included, fits inside it, so no motif sits behind or under
 * header text. In a narrower header only the corner web shows, inside
 * `narrowStrip`. The padding is !important because the SDK's PageHeader may
 * pad itself with an inline style, which a plain rule would not override.
 * Offsets are from the header's right edge (and its top, or bottom).
 */
export const HEADER_MOTIFS = {
  wide: 900,
  strip: 272,
  narrowStrip: 48,
  narrowWeb: 44,
  web: { right: 0, top: 0, size: 132 },
  /** `glow`: how far the moon's box-shadow reaches past its disc. */
  moon: { right: 150, top: 12, size: 54, glow: 22 },
  bats: [
    { right: 160, top: 36, width: 30 },
    { right: 214, top: 12, width: 24 },
    { right: 244, top: 40, width: 16 },
    { right: 134, top: 6, width: 14 },
    { right: 226, top: 46, width: 12 },
  ],
  /** `glow`: how far the lantern's drop-shadow reaches past its box. */
  lantern: { right: 204, bottom: 8, size: 42, glow: 12 },
} as const;
const H = HEADER_MOTIFS;

/** Card corners: a small web in the top-right corner, inside the card's padding. */
export const CARD_MOTIFS = {
  /** The smallest padding any .wd-card is given (Panel style={{ padding: 14 }}). */
  minPadding: 14,
  web: 14,
} as const;
const CARD_WEB = svgUrl(
  `<path fill="none" stroke="${rgba(P.subText, 0.55)}" stroke-width="4" stroke-linecap="round" d="${WEB}"/>`,
  "0 0 88 88",
);

const HEADER_MOTIF_CSS = [
  `${ON} .wd-hw-web{position:absolute;top:${H.web.top}px;right:${H.web.right}px;width:${H.web.size}px;height:${H.web.size}px;color:${rgba(P.subText, 0.62)};}`,
  `${ON} .wd-hw-moon{position:absolute;top:${H.moon.top}px;right:${H.moon.right}px;width:${H.moon.size}px;height:${H.moon.size}px;border-radius:50%;
  background:radial-gradient(circle at 36% 34%,#FFF7E0 0%,${P.moon} 52%,#E2B85E 100%);
  box-shadow:0 0 10px 2px rgba(246,223,164,.5),0 0 18px 4px rgba(246,223,164,.18);}`,
  `${ON} .wd-hw-bat{position:absolute;color:#07040F;filter:drop-shadow(0 0 1.5px rgba(246,223,164,.55));}`,
  ...H.bats.map(
    (b, i) =>
      `${ON} .wd-hw-bat-${i + 1}{top:${b.top}px;right:${b.right}px;width:${b.width}px;}`,
  ),
  `${ON} .wd-hw-bat>svg{display:block;width:100%;height:auto;}`,
  `${ON} .wd-hw-lantern{position:absolute;display:block;line-height:0;bottom:${H.lantern.bottom}px;right:${H.lantern.right}px;}`,
  // The lantern pins its own look, so a restyle of the title's pumpkin mark does not carry over.
  `${ON} .wd-hw-lantern>.wd-hw-pumpkin{display:block;width:${H.lantern.size}px;height:${H.lantern.size}px;color:${P.pumpkin};
  filter:drop-shadow(0 0 4px rgba(255,117,24,.85)) drop-shadow(0 0 ${H.lantern.glow}px rgba(255,117,24,.45));transform:none;}`,
  `@container (min-width:${H.wide}px){${ON} .wd-header>:not(.wd-hw-decor){padding-right:${H.strip}px !important;}}`,
  `@container (max-width:${H.wide - 1}px){${ON} .wd-header>:not(.wd-hw-decor){padding-right:${H.narrowStrip}px !important;}` +
    `${ON} .wd-hw-moon,${ON} .wd-hw-bat,${ON} .wd-hw-lantern{display:none;}` +
    `${ON} .wd-hw-web{width:${H.narrowWeb}px;height:${H.narrowWeb}px;}}`,
].join("\n");

const CARD_MOTIF_CSS = [
  `${ON} .wd-card{position:relative;}`,
  `${ON} .wd-card::before{content:"";position:absolute;top:0;right:0;width:${CARD_MOTIFS.web}px;height:${CARD_MOTIFS.web}px;pointer-events:none;
  border-top-right-radius:9px;background:${CARD_WEB} no-repeat;background-size:100% 100%;}`,
  `${ON} .wd-card::after{content:"";position:absolute;top:0;left:${CARD_MOTIFS.minPadding}px;right:${CARD_MOTIFS.minPadding}px;height:2px;pointer-events:none;
  background:linear-gradient(90deg,rgba(255,117,24,0) 0%,rgba(255,117,24,.8) 30%,rgba(123,44,191,.8) 70%,rgba(123,44,191,0) 100%);}`,
].join("\n");

export const THEME_CSS = `
.wd-root .wd-theme{display:inline-flex;align-items:center;gap:8px;margin-left:auto;font-size:12.5px;color:var(--muted);}
.wd-root .wd-theme-seg{display:inline-flex;padding:2px;gap:2px;border:1px solid var(--border);border-radius:999px;background:var(--bg);}
.wd-root .wd-theme-seg>button{appearance:none;border:0;margin:0;background:transparent;color:var(--muted);font:inherit;
  font-size:12.5px;line-height:1.4;padding:3px 11px;border-radius:999px;cursor:pointer;}
.wd-root .wd-theme-seg>button:hover{color:var(--text);}
.wd-root .wd-theme-seg>button[aria-pressed="true"]{background:var(--bg-hover);color:var(--text-strong, var(--text));font-weight:650;cursor:default;}

${ON}{${ROOT_TOKENS}}
${ON} .wd-verdict[data-tone="gray"]{--muted:var(--wd-gray-fg);}
@media (min-width:${BODY_MOTIFS.minViewport}px){${ON}{background-image:${BODY_WEB},${BODY_BATS};background-repeat:no-repeat;
  background-position:right 0 bottom 0,right ${BODY_MOTIFS.bats.right}px bottom ${BODY_MOTIFS.bats.bottom}px;background-size:${BODY_MOTIFS.web.size}px ${BODY_MOTIFS.web.size}px,${BODY_MOTIFS.bats.width}px auto;}}

${ON} .wd-header{position:relative;isolation:isolate;overflow:hidden;color:${P.text};margin-bottom:12px;
  background:
    radial-gradient(70% 160% at 100% 0%,rgba(123,44,191,.42) 0%,rgba(123,44,191,0) 62%),
    radial-gradient(45% 120% at 0% 0%,rgba(255,117,24,.10) 0%,rgba(255,117,24,0) 70%),
    linear-gradient(180deg,${P.header[0]} 0%,${P.header[1]} 62%,${P.header[2]} 100%);
  box-shadow:0 10px 24px -14px rgba(123,44,191,.85);}
${ON} .wd-header::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;z-index:1;pointer-events:none;
  background:linear-gradient(90deg,rgba(255,117,24,0) 0%,${P.pumpkin} 18%,${P.primary} 70%,rgba(123,44,191,0) 100%);}
${ON} .wd-header>:not(.wd-hw-decor){position:relative;z-index:1;background-color:transparent;}
${ON} .wd-header .wd-theme{color:${P.subText};}
${ON} .wd-header .wd-theme-seg{background:${P.background};border-color:${rgba(P.pumpkin, A.toggleBorder)};}
${ON} .wd-header .wd-theme-seg>button{color:${P.subText};}
${ON} .wd-header .wd-theme-seg>button:hover{color:${P.text};}
${ON} .wd-header .wd-theme-seg>button[aria-pressed="true"]{background:${P.pumpkin};color:${P.onPumpkin};font-weight:700;
  box-shadow:0 0 10px rgba(255,117,24,.55);}

${ON} .wd-hw-title{display:inline-flex;align-items:center;gap:10px;
  font-family:Georgia,"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",serif;letter-spacing:.045em;}
${ON} .wd-hw-pumpkin{display:inline-block;flex:none;width:32px;height:32px;color:${P.pumpkin};
  filter:drop-shadow(0 0 4px rgba(255,117,24,.85)) drop-shadow(0 0 12px rgba(255,117,24,.45));}
${ON} .wd-hw-pumpkin>svg{display:block;width:100%;height:100%;}
${HEADER_CONTAINER_CSS}
${TITLE_MELT_CSS}

${ON} .wd-hw-decor{position:absolute;inset:0;z-index:0;pointer-events:none;}
${HEADER_MOTIF_CSS}

${CARD_MOTIF_CSS}
`;

/** "Theme: Standard | Halloween", in the picker row of the page header. */
export function ThemeToggle({
  theme,
  onChange,
}: {
  theme: ThemeName;
  onChange: (theme: ThemeName) => void;
}) {
  const option = (t: ThemeName, label: string) => (
    <button
      type="button"
      aria-pressed={theme === t}
      onClick={() => {
        if (theme !== t) onChange(t);
      }}
    >
      {label}
    </button>
  );
  return (
    <div className="wd-theme" role="group" aria-label="Theme">
      <span aria-hidden="true">Theme:</span>
      <span className="wd-theme-seg" data-testid="theme-toggle">
        {option("standard", "Standard")}
        {option("halloween", "Halloween")}
      </span>
    </div>
  );
}

/** The one jack-o'-lantern: a single-colour mark, the face cut out of it. */
function Pumpkin() {
  return (
    <span className="wd-hw-pumpkin" aria-hidden="true">
      <svg viewBox="0 0 32 32" focusable="false">
        <path
          fill="currentColor"
          d="M15 7.4C14.9 5 15.6 3.1 17.8 2l1 1.2c-1.5 1-1.9 2.4-1.8 4.2z"
        />
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M16 7C9 7 3 10.5 3 18s6 11 13 11 13-3.5 13-11S23 7 16 7z
             M7.4 11.5C5.9 15.5 5.9 21.5 7.4 25.5 6.7 21.5 6.7 15.5 7.4 11.5z
             M24.6 11.5c1.5 4 1.5 10 0 14 .7-4 .7-10 0-14z
             M9.5 16l3-3.5 1.5 4z
             M22.5 16l-3-3.5-1.5 4z
             M16 17l-1 2h2z
             M8.5 20c2.5 4.5 12.5 4.5 15 0l-2 1.2-1-.6-1.5 1.4-1.5-1-1.5 1.2-1.5-1.2-1.5 1-1.5-1.4-1 .6z"
        />
      </svg>
    </span>
  );
}

/**
 * The drips under the title (TITLE_DRIPS): decoration only, no text, hidden
 * from assistive technology. Static: no animation, no transition.
 */
function TitleDrips() {
  return (
    <span className="wd-hw-melt" aria-hidden="true">
      <span className="wd-hw-drips">
        {TITLE_DRIPS.map((_, i) => (
          <span key={i} className="wd-hw-drip">
            <svg
              viewBox="0 0 20 40"
              preserveAspectRatio="none"
              focusable="false"
            >
              <path fill="currentColor" d={DRIP_PATH} />
            </svg>
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * The header title in the Halloween theme: the pumpkin mark, then the name
 * with its drips. The name's text is exactly the children.
 */
export function HalloweenTitle({ children }: { children: string }) {
  return (
    <span className="wd-hw-title">
      <Pumpkin />
      <span className="wd-hw-name">
        {children}
        <TitleDrips />
      </span>
    </span>
  );
}

function Bat({ n }: { n: number }) {
  return (
    <span className={`wd-hw-bat wd-hw-bat-${n}`}>
      <svg viewBox="0 0 64 28" focusable="false">
        <path fill="currentColor" d={BAT} />
      </svg>
    </span>
  );
}

/**
 * Header decoration, Halloween only, all inside the HEADER_MOTIFS strip: the
 * spider web in the top-right corner, a CSS-gradient moon, one bat per
 * HEADER_MOTIFS.bats entry, and a jack-o'-lantern (the title's pumpkin mark,
 * larger) on the bottom of the band. Outside the header the motifs are the
 * BODY_WEB / BODY_BATS background of the app root and the CARD_MOTIFS corner
 * accents of each .wd-card.
 */
export function HalloweenDecor() {
  return (
    <div className="wd-hw-decor" aria-hidden="true">
      <span className="wd-hw-web">
        <svg viewBox="0 0 88 88" focusable="false" width="100%" height="100%">
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeLinecap="round"
            d={WEB}
          />
        </svg>
      </span>
      <span className="wd-hw-moon" />
      {HEADER_MOTIFS.bats.map((_, i) => (
        <Bat key={i} n={i + 1} />
      ))}
      <span className="wd-hw-lantern">
        <Pumpkin />
      </span>
    </div>
  );
}
