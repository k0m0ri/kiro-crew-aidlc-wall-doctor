// Dashboard theme: Standard (the host's own palette) or Halloween ("Witch
// Purple", Issue #130).
//
// One root attribute, data-wd-theme="halloween" on .wd-root, scopes every
// Halloween rule below; Standard sets no attribute and renders the host tokens
// exactly as before. (data-wd-theme, not data-theme: the host writes its own
// data-theme on <html>, and the page must not look like a host palette.)
//
// The Halloween palette is the one place in the UI with color literals. It
// overrides only generic tokens (page background, surfaces, borders, text,
// generic accents) plus the header decoration and the toggle. The semantic
// tokens (--ok*, --warn*, --danger*, --info*) are never set here, and the gray
// tone keeps the host's values through the --wd-gray-* pins captured on the
// root before the palette applies to its children.
//
// In a light host (data-mode="light" on <html>) the host's status text tokens
// are darkened for light surfaces and would not read on the dark Halloween
// surfaces, so there the Halloween look covers the header only and the data
// areas stay on the host palette.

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
} as const;

const P = HALLOWEEN_PALETTE;
const ON = '.wd-root[data-wd-theme="halloween"]';
/** Data areas take the palette only when the host is not in light mode. */
const DARK_HOST = ':root:not([data-mode="light"])';

/** Generic tokens only. No --ok / --warn / --danger / --info token is set. */
const PALETTE_TOKENS = `
  --bg:${P.background};--bg-accent:${P.background};--bg-elevated:${P.surfaceRaised};--bg-hover:${P.surfaceRaised};
  --card:${P.surface};--card-fg:${P.text};--card-hl:rgba(243,236,250,.04);
  --panel:${P.background};--panel-strong:${P.surface};--chrome:rgba(26,18,48,.96);
  --text:${P.text};--text-strong:${P.text};--muted:${P.subText};
  --border:${P.border};--border-strong:${P.borderStrong};--border-hover:${P.borderStrong};
  --accent:${P.primary};--accent-fg:${P.onPrimary};--accent-hover:${P.primaryHover};
  --accent-subtle:rgba(123,44,191,.22);--accent-glow:rgba(123,44,191,.4);
  --ring:${P.pumpkin};--wd-accent-text:${P.pumpkinText};
  --shadow-sm:0 1px 2px rgba(0,0,0,.45);
  --shadow-md:0 6px 18px rgba(0,0,0,.5),0 0 0 1px rgba(123,44,191,.18);
  color-scheme:dark;`;

export const THEME_CSS = `
.wd-root .wd-theme{display:inline-flex;align-items:center;gap:8px;margin-left:auto;font-size:12.5px;color:var(--muted);}
.wd-root .wd-theme-seg{display:inline-flex;padding:2px;gap:2px;border:1px solid var(--border);border-radius:999px;background:var(--bg);}
.wd-root .wd-theme-seg>button{appearance:none;border:0;margin:0;background:transparent;color:var(--muted);font:inherit;
  font-size:12.5px;line-height:1.4;padding:3px 11px;border-radius:999px;cursor:pointer;}
.wd-root .wd-theme-seg>button:hover{color:var(--text);}
.wd-root .wd-theme-seg>button[aria-pressed="true"]{background:var(--bg-hover);color:var(--text-strong, var(--text));font-weight:650;cursor:default;}

${ON}{--wd-gray-fg:var(--muted);--wd-gray-bg:var(--bg-hover);--wd-gray-border:var(--border-strong);}
${DARK_HOST} ${ON}{background:${P.background};color:${P.text};color-scheme:dark;scrollbar-color:${P.borderStrong} transparent;}
${DARK_HOST} ${ON}>*{${PALETTE_TOKENS}}
${DARK_HOST} ${ON} .wd-verdict[data-tone="gray"]{--muted:var(--wd-gray-fg);}

${ON} .wd-header{${PALETTE_TOKENS}
  position:relative;isolation:isolate;overflow:hidden;color:${P.text};margin-bottom:12px;
  background:
    radial-gradient(70% 160% at 100% 0%,rgba(123,44,191,.42) 0%,rgba(123,44,191,0) 62%),
    radial-gradient(45% 120% at 0% 0%,rgba(255,117,24,.10) 0%,rgba(255,117,24,0) 70%),
    linear-gradient(180deg,#2A1050 0%,#1C0B38 62%,#140A2A 100%);
  box-shadow:0 10px 24px -14px rgba(123,44,191,.85);}
${ON} .wd-header::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;z-index:1;pointer-events:none;
  background:linear-gradient(90deg,rgba(255,117,24,0) 0%,${P.pumpkin} 18%,${P.primary} 70%,rgba(123,44,191,0) 100%);}
${ON} .wd-header>:not(.wd-hw-decor){position:relative;z-index:1;background-color:transparent;}
${ON} .wd-header .wd-theme{color:${P.subText};}
${ON} .wd-header .wd-theme-seg{background:${P.background};border-color:rgba(255,117,24,.5);}
${ON} .wd-header .wd-theme-seg>button{color:${P.subText};}
${ON} .wd-header .wd-theme-seg>button:hover{color:${P.text};}
${ON} .wd-header .wd-theme-seg>button[aria-pressed="true"]{background:${P.pumpkin};color:${P.onPumpkin};font-weight:700;
  box-shadow:0 0 10px rgba(255,117,24,.55);}

${ON} .wd-hw-title{display:inline-flex;align-items:center;gap:10px;
  font-family:Georgia,"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",serif;letter-spacing:.045em;}
${ON} .wd-hw-pumpkin{display:inline-block;flex:none;width:32px;height:32px;color:${P.pumpkin};
  filter:drop-shadow(0 0 4px rgba(255,117,24,.85)) drop-shadow(0 0 12px rgba(255,117,24,.45));}
${ON} .wd-hw-pumpkin>svg{display:block;width:100%;height:100%;}

${ON} .wd-hw-decor{position:absolute;inset:0;z-index:0;pointer-events:none;}
${ON} .wd-hw-web{position:absolute;top:0;right:0;width:88px;height:88px;color:rgba(198,183,224,.42);}
${ON} .wd-hw-moon{position:absolute;top:14px;right:112px;width:34px;height:34px;border-radius:50%;
  background:radial-gradient(circle at 36% 34%,#FFF7E0 0%,${P.moon} 52%,#E2B85E 100%);
  box-shadow:0 0 16px 3px rgba(246,223,164,.38),0 0 42px 10px rgba(246,223,164,.12);}
${ON} .wd-hw-bat{position:absolute;color:#07040F;}
${ON} .wd-hw-bat-1{top:24px;right:116px;width:26px;}
${ON} .wd-hw-bat-2{top:10px;right:168px;width:22px;opacity:.9;}
${ON} .wd-hw-bat-3{top:38px;right:212px;width:16px;opacity:.85;}
${ON} .wd-hw-bat>svg{display:block;width:100%;height:auto;}
@media (max-width:760px){${ON} .wd-hw-moon,${ON} .wd-hw-bat{display:none;}${ON} .wd-hw-web{width:64px;height:64px;}}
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

/** The header title in the Halloween theme: the pumpkin mark, then the name. */
export function HalloweenTitle({ children }: { children: string }) {
  return (
    <span className="wd-hw-title">
      <Pumpkin />
      <span>{children}</span>
    </span>
  );
}

const BAT =
  "M32 7 29.5 2 28.5 8C24 7 20 8 17 11 14 7 8 5 1 6c4 3 5 7 5 11 4-2 8-1 10 2 2-3 6-3 9 0 2-2 4-1 5 3l2 4 2-4c1-4 3-5 5-3 3-3 7-3 9 0 2-3 6-4 10-2 0-4 1-8 5-11-7-1-13 1-16 5-3-3-7-4-11.5-3l-1-6z";

function Bat({ n }: { n: 1 | 2 | 3 }) {
  return (
    <span className={`wd-hw-bat wd-hw-bat-${n}`}>
      <svg viewBox="0 0 64 28" focusable="false">
        <path fill="currentColor" d={BAT} />
      </svg>
    </span>
  );
}

/** Five threads from the top-right corner and four sagging rings between them. */
const WEB =
  "M88 0-12 0M88 0-4.4 38.3M88 0 17.3 70.7M88 0 49.7 92.4M88 0 88 100" +
  "M70 0Q72.8 3 71.4 6.9Q75.1 8.6 75.3 12.7Q79.4 12.9 81.1 16.6Q85 15.2 88 18" +
  "M52 0Q57.6 6 54.7 13.8Q62.3 17.2 62.5 25.5Q70.8 25.7 74.2 33.3Q82 30.4 88 36" +
  "M32 0Q40.8 9.4 36.3 21.4Q48 26.8 48.4 39.6Q61.2 40 66.6 51.7Q78.6 47.2 88 56" +
  "M10 0Q22.2 13.1 15.9 29.8Q32.2 37.3 32.8 55.2Q50.7 55.8 58.2 72.1Q74.9 65.8 88 78";

/**
 * Header decoration, Halloween only: one spider web in the top-right corner,
 * a CSS-gradient moon and three small bats. Nothing else is placed, and
 * nothing outside the header.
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
      <Bat n={1} />
      <Bat n={2} />
      <Bat n={3} />
    </div>
  );
}
