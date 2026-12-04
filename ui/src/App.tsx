import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useAppApi, useAppEvents, type AppApiClient } from "@kirocrew/app-sdk";
import { Btn, PageHeader, StatCard } from "@kirocrew/app-sdk/ui";
import { DATASETS, EXPERIMENTS } from "./data/dashboard-data";
import {
  liveMarkdownFileName,
  markdownFileName,
  renderDiagnosisMarkdown,
  renderLiveEntryMarkdown,
} from "../../core/markdown-export";
import { createGateway } from "./gateway";
import {
  PANEL_STATUS_VIEW,
  createLiveTreatment,
  storageDraftStore,
  storageSessionStore,
  validateConfig,
  type LiveConfig,
  type LiveResult,
  type LiveState,
  type LiveTreatment,
  type PendingView,
} from "./live-treatment";
import {
  checkImportUrl,
  createLiveImport,
  storageImportStore,
  type ImportState,
  type LiveImport,
} from "./live-import";
import {
  createImportsList,
  storageListingStore,
  pickerView,
  type ImportsList,
  type ListState,
} from "./live-imports-list";
import {
  CANDIDATE_GROUP_LABEL,
  COPIES_DIR,
  HOME_SOURCE_LABEL,
  deriveHome,
  detectCheckout,
  effectiveCopyDir,
  generatedCopyDir,
  patientCandidates,
  runStamp,
  selectedCandidate,
  storageRecentStore,
  type CandidateGroup,
  type CheckoutDetection,
  type CopyDirView,
  type PatientCandidate,
} from "./live-form";
import {
  checkinLabel,
  checkinProjects,
  pulldownValue,
  recordedImports,
  recordedOptions,
  resolveSelection,
  rulesSinceLine,
  type RecordedImport,
  type RecordedOption,
} from "./recorded-results";
import { storageLedgerStore, type CheckinEntry } from "./checkins";
import {
  checkinFreshness,
  freshnessText,
  type CheckinFreshness,
} from "./checkin-freshness";
import {
  rulesOf,
  storageRulesStore,
  type RulesObservation,
} from "./rules-manifest";
import {
  HARNESS_OBSERVATION_TERMS,
  NO_FREEZE_LINE,
  liveObservationRows,
  storageExperimentsStore,
  type ExperimentRow,
} from "./experiments";
import {
  probeBlocks,
  storageProbesStore,
  type PanelRunRef,
  type ProbeBlock,
  type ProbeEntry,
} from "./probes";
import {
  createProbeRun,
  probeRunOffer,
  probeRunView,
  startConfirmation,
  storageProbeRunStore,
  workerCardWords,
  type ProbeAction,
  type ProbeRun,
  type ProbeRunState,
} from "./probe-run";
import {
  afterRemoval,
  createBotWatch,
  deleteConfirmation,
  importProjectKey,
  liveDeleteBlock,
  registrationSlot,
  removalMessage,
  watchStateOf,
  type BotWatch,
  type BotWatchState,
  type PinnedRun,
  type PinnedRunState,
} from "./bot-watch";
import {
  AXIS_KEYS,
  AXIS_LABELS,
  AXIS_LABELS_JA,
  DISPLAY_CLASS_KEYS,
  DISPLAY_CLASS_LABELS,
  type AdoptionAsset,
  type AdoptionBarrier,
  type Dataset,
  type DisplayClassKey,
  type ExperimentRecord,
  type FindingEvidence,
  type Score,
} from "./data/types";
import {
  ADOPTION_VERDICT_VIEW,
  ASSET_STATE_MEANING,
  CONSTRUCTION_NOTE,
  DELTA_GROUP_TITLE,
  GATEWAY_NEXT_STEP,
  RECEPTACLE_MEANING,
  UNCONFIRMED_TARGET_MEANING,
  LIVE_ENTRY_ID,
  DIRECTION_SYMBOL,
  DIRECTION_TONE,
  DIRECTION_WORD,
  REMEDIATION_VIEW,
  REFERENCE_SOURCE,
  TRUST_KEYS,
  TRUST_VIEW,
  barrierKindRows,
  classCounts,
  DELTA_GROUP_ORDER,
  deltaRows,
  evidenceFor,
  evidenceLocation,
  liveAdoptionView,
  liveEntryView,
  observationView,
  pendingIdleHint,
  originNote,
  outOfScopeCount,
  scoreBarLabel,
  scoreTone,
  targetCommitText,
  verdictDrivers,
  verdictSummary,
  type DeltaRow,
  type LiveEntryView,
  type RowSource,
  type Tone,
  type Trust,
} from "./view";
import {
  TREATMENT_LABEL_RULE,
  TREATMENT_SAFETY,
  barrierKinds,
  checkName,
  checkTitle,
  displayedTreatments,
  glossaryAreas,
  otherTreatmentKinds,
  treatmentTitle,
} from "./glossary";
import {
  HalloweenDecor,
  HalloweenTitle,
  THEME_CSS,
  ThemeToggle,
  storageThemeStore,
  type ThemeName,
} from "./theme";

const NO_MATERIAL = "no material (excluded)";

// Colors come only from the host's semantic theme tokens, so the page follows
// the dashboard's light, dark and custom palettes. No color literals here: the
// optional Halloween palette (theme.tsx) sets these tokens on the root, with
// dark-surface variants of the semantic ones. The --wd-* tokens below are set
// only by Halloween; in Standard each falls back to the token used before.
const SURFACE = "var(--card)";
const BORDER = "var(--border)";
/** Outline of an input or select. */
const FIELD_BORDER = "var(--wd-field-border, var(--border))";
const TEXT = "var(--text)";
const MUTED = "var(--muted)";
const MONO = "var(--mono, ui-monospace, monospace)";

/** Tinted border derived from a token (no literal colors). */
const tint = (token: string, pct: number) =>
  `color-mix(in srgb, var(${token}) ${pct}%, transparent)`;

/** A tone outline: Halloween's solid outline, else the tint as before. */
const toneBorder = (wd: string, token: string, pct: number) =>
  `var(${wd}, ${tint(token, pct)})`;

const TONES: Record<Tone, { fg: string; bg: string; border: string }> = {
  green: {
    fg: "var(--ok-text, var(--ok))",
    bg: "var(--ok-subtle)",
    border: toneBorder("--wd-ok-border", "--ok", 45),
  },
  // The --wd-gray-* pins are set only by the Halloween theme, to its
  // dark-surface gray; in Standard the gray tone is built from the host's
  // generic tokens as before.
  gray: {
    fg: "var(--wd-gray-fg, var(--muted))",
    bg: "var(--wd-gray-bg, var(--bg-hover))",
    border: "var(--wd-gray-border, var(--border-strong))",
  },
  red: {
    fg: "var(--danger-text, var(--danger))",
    bg: "var(--danger-subtle)",
    border: toneBorder("--wd-danger-border", "--danger", 45),
  },
  yellow: {
    fg: "var(--warn-text, var(--warn))",
    bg: "var(--warn-subtle)",
    border: toneBorder("--wd-warn-border", "--warn", 50),
  },
  slate: {
    fg: "var(--info-text, var(--info))",
    bg: tint("--info", 12),
    border: toneBorder("--wd-info-border", "--info", 40),
  },
};

/** Host utility classes for the StatCard value (the same tokens as TONES). */
const STAT_COLOR: Record<Tone, string> = {
  green: "text-ok-text",
  yellow: "text-warn-text",
  red: "text-danger-text",
  gray: "text-muted",
  slate: "text-info-text",
};

const BAR_FILL: Record<"green" | "yellow" | "red" | "gray", string> = {
  green: "var(--ok)",
  yellow: "var(--warn)",
  red: "var(--danger)",
  gray: "var(--wd-gray-fg, var(--muted))",
};

const CSS = `
.wd-root{color:${TEXT};display:flex;flex-direction:column;flex:1 1 auto;min-height:0;height:100%;}
.wd-root .wd-header{display:flex;flex-direction:column;flex:none;}
.wd-root .wd-picker-row{padding:0 24px 12px;}
.wd-card{background:${SURFACE};border:1px solid ${BORDER};border-radius:10px;padding:18px;
  box-shadow:var(--shadow-sm);}
.wd-num{font-variant-numeric:tabular-nums;letter-spacing:-.02em;}
.wd-grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));}
.wd-scroll{max-height:380px;overflow:auto;border:1px solid ${BORDER};border-radius:10px;}
.wd-table{width:100%;border-collapse:collapse;font-size:12.5px;}
.wd-table th{position:sticky;top:0;background:var(--bg-elevated);text-align:left;font-size:11px;
  letter-spacing:.05em;text-transform:uppercase;color:${MUTED};padding:8px 10px;}
.wd-table td{padding:7px 10px;border-top:1px solid ${BORDER};vertical-align:top;}
.wd-delta td.wd-n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;}
.wd-delta th.wd-n{text-align:right;}
.wd-delta tbody th{position:static;background:none;text-align:left;text-transform:none;letter-spacing:0;
  font-size:12.5px;font-weight:600;color:${TEXT};padding:7px 10px;border-top:1px solid ${BORDER};vertical-align:top;}
.wd-delta tr.wd-group td{background:var(--bg-elevated);color:${MUTED};font-size:11.5px;font-weight:600;}
.wd-root details>summary{cursor:pointer;color:${MUTED};font-size:13px;}
.wd-root details>summary:focus-visible,.wd-root button:focus-visible,.wd-root a:focus-visible{
  outline:2px solid var(--ring, var(--accent));outline-offset:2px;}
.wd-hero-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));}
.wd-hero-grid>*{margin:0;}
.wd-root .wd-verdict{grid-column:span 2;}
.wd-root .wd-verdict[data-tone="green"]{border-color:${TONES.green.border};}
.wd-root .wd-verdict[data-tone="yellow"]{border-color:${TONES.yellow.border};}
.wd-root .wd-verdict[data-tone="red"]{border-color:${TONES.red.border};}
.wd-root .wd-verdict[data-tone="gray"]{border-color:${TONES.gray.border};}
@media (max-width:520px){.wd-root .wd-verdict{grid-column:auto;}}
.wd-sticky{position:sticky;top:0;height:0;z-index:20;}
.wd-minibar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-top:6px;padding:8px 12px;
  background:var(--chrome, var(--card));border:1px solid ${BORDER};border-radius:10px;box-shadow:var(--shadow-md);
  font-size:12.5px;transition:opacity .15s ease,transform .15s ease;}
.wd-minibar[data-visible="false"]{opacity:0;transform:translateY(-6px);pointer-events:none;visibility:hidden;}
@media (prefers-reduced-motion:reduce){.wd-minibar{transition:none;}}
.wd-drivers{list-style:none;margin:0;padding:0;}
.wd-drivers>li{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:baseline;padding:8px 0;border-top:1px solid ${BORDER};font-size:13.5px;}
.wd-drivers>li:first-child{border-top:none;}
.wd-gloss{list-style:none;margin:0;padding:0;}
.wd-gloss>li{display:grid;grid-template-columns:minmax(64px,max-content) 1fr;gap:4px 12px;align-items:baseline;
  padding:8px 0;border-top:1px solid ${BORDER};font-size:13.5px;}
.wd-gloss>li:first-child{border-top:none;}
`;

function Pill({
  tone,
  children,
  big,
  symbol,
  title,
}: {
  tone: Tone;
  children: ReactNode;
  big?: boolean;
  /** Shown instead of the dot, so the state is not told by color alone. */
  symbol?: string;
  /** Hover text (e.g. what a check id means). */
  title?: string;
}) {
  const c = TONES[tone];
  return (
    <span
      title={title}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: big ? "6px 16px" : "3px 10px",
        borderRadius: 999,
        border: `1px solid ${c.border}`,
        background: c.bg,
        color: c.fg,
        fontSize: big ? 20 : 12,
        fontWeight: 700,
        lineHeight: 1.4,
        whiteSpace: "nowrap",
      }}
    >
      {symbol ? (
        <span aria-hidden="true">{symbol}</span>
      ) : (
        <span
          aria-hidden="true"
          style={{
            width: big ? 9 : 6,
            height: big ? 9 : 6,
            borderRadius: 999,
            background: "currentColor",
          }}
        />
      )}
      {children}
    </span>
  );
}

/** Measured (live) / Recorded / Unverified (relayed): word + symbol + border style. */
function TrustBadge({ trust }: { trust: Trust }) {
  const t = TRUST_VIEW[trust];
  const c = TONES[t.tone];
  return (
    <span
      data-trust={trust}
      title={t.meaning}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "2px 9px",
        borderRadius: 999,
        border: `1px ${t.line} ${c.border}`,
        background: t.line === "dashed" ? "transparent" : c.bg,
        color: c.fg,
        fontSize: 12,
        fontWeight: 700,
        lineHeight: 1.4,
        whiteSpace: "nowrap",
      }}
    >
      <span aria-hidden="true">{t.symbol}</span>
      {t.label}
    </span>
  );
}

function VerdictPill({ d, big }: { d: Dataset; big?: boolean }) {
  const v = ADOPTION_VERDICT_VIEW[d.adoption.verdictKey];
  return (
    <Pill tone={v.tone} symbol={v.symbol} big={big}>
      {v.label}
    </Pill>
  );
}

/** Who can remove a barrier, with what that means on hover (Issue 139). */
function RemediationPill({ r }: { r: AdoptionBarrier["remediation"] }) {
  const v = REMEDIATION_VIEW[r];
  return (
    <Pill tone={v.tone} title={v.meaning}>
      {v.label}
    </Pill>
  );
}

function UnconfirmedPill() {
  return (
    <Pill tone="gray" symbol="?" title={UNCONFIRMED_TARGET_MEANING}>
      target-specific unconfirmed
    </Pill>
  );
}

function ProvisionalChip() {
  return (
    <span
      data-testid="provisional"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "2px 9px",
        borderRadius: 999,
        border: `1px dashed ${TONES.yellow.border}`,
        color: TONES.yellow.fg,
        fontSize: 12,
        fontWeight: 600,
        whiteSpace: "nowrap",
      }}
    >
      <span aria-hidden="true">◔</span>
      Provisional · static evaluation
    </span>
  );
}

function Panel({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div className="wd-card" style={style}>
      {children}
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: ".06em",
        textTransform: "uppercase",
        color: MUTED,
        marginBottom: 8,
      }}
    >
      {children}
    </div>
  );
}

function Muted({
  children,
  style,
  testId,
}: {
  children: ReactNode;
  style?: CSSProperties;
  testId?: string;
}) {
  return (
    <p
      data-testid={testId}
      style={{
        fontSize: 13,
        lineHeight: 1.5,
        color: MUTED,
        margin: "6px 0 0",
        ...style,
      }}
    >
      {children}
    </p>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  barrier: "M12 3l9 16H3L12 3zM12 10v4M12 17h.01",
  assets: "M4 4h16v16H4zM4 10h16M10 10v10",
  try: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3",
  result: "M5 12l5 5 9-10",
  ref: "M4 19V5M4 19h16M8 15v-4M12 15V8M16 15v-6",
  observe:
    "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
};

function Section({
  n,
  icon,
  title,
  hint,
  children,
}: {
  n: number;
  icon: keyof typeof ICONS;
  title: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <section style={{ marginBottom: 36 }} aria-labelledby={`sec-${n}`}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 4,
          color: "var(--wd-accent-text, var(--accent))",
        }}
      >
        <Icon d={ICONS[icon]} />
        <h2
          id={`sec-${n}`}
          style={{ margin: 0, fontSize: 18, fontWeight: 650, color: TEXT }}
        >
          {n}. {title}
        </h2>
      </div>
      <Muted style={{ margin: "0 0 14px 28px" }}>{hint}</Muted>
      {children}
    </section>
  );
}

function Stat({
  value,
  label,
  tone,
}: {
  value: ReactNode;
  label: string;
  tone?: Tone;
}) {
  return (
    <div>
      <div
        className="wd-num"
        style={{
          fontSize: 34,
          fontWeight: 700,
          lineHeight: 1.1,
          color: tone ? TONES[tone].fg : TEXT,
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>{label}</div>
    </div>
  );
}

// --- Verdict hero -----------------------------------------------------------

/** True while `el` is scrolled out of view (false when it cannot be observed). */
function useScrolledPast(el: Element | null): boolean {
  const [past, setPast] = useState(false);
  useEffect(() => {
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting), {
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [el]);
  return past;
}

/** Sticky summary that appears once the hero's cards scroll out of view. */
function MiniVerdictBar({ d, visible }: { d: Dataset; visible: boolean }) {
  return (
    <div className="wd-sticky">
      <div
        className="wd-minibar"
        data-testid="mini-verdict"
        data-visible={visible ? "true" : "false"}
        aria-hidden={visible ? undefined : true}
        aria-label="Adoption verdict summary"
      >
        <strong style={{ color: "var(--text-strong, var(--text))" }}>
          {d.targetName}
        </strong>
        <VerdictPill d={d} />
        <span className="wd-num">{verdictSummary(d.adoption)}</span>
        {d.adoption.provisional && (
          <span style={{ color: MUTED }}>Provisional (static)</span>
        )}
      </div>
    </div>
  );
}

function VerdictHero({
  d,
  onCards,
}: {
  d: Dataset;
  onCards: (el: HTMLDivElement | null) => void;
}) {
  const a = d.adoption;
  const v = ADOPTION_VERDICT_VIEW[a.verdictKey];
  const drivers = verdictDrivers(a);
  return (
    <section
      aria-labelledby="hero-title"
      style={{ marginBottom: 36 }}
      data-testid="verdict-hero"
    >
      <h2
        id="hero-title"
        style={{
          margin: "0 0 10px",
          fontSize: 13,
          fontWeight: 600,
          color: MUTED,
        }}
      >
        Adoption verdict for{" "}
        <span style={{ color: "var(--text-strong, var(--text))" }}>
          {d.targetName}
        </span>
      </h2>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <span
          data-testid="baseline"
          style={{
            fontSize: 12.5,
            padding: "2px 9px",
            borderRadius: 999,
            border: `1px solid ${BORDER}`,
            background: "var(--bg-elevated)",
            fontFamily: MONO,
          }}
        >
          Baseline: AI-DLC {a.baseline.version} / Target harness:{" "}
          {a.baseline.harness}
        </span>
        {a.provisional && <ProvisionalChip />}
      </div>
      <div className="wd-hero-grid" ref={onCards}>
        <StatCard
          className="wd-verdict"
          data-tone={v.tone}
          label="Adoption verdict"
          value={`${v.symbol} ${v.label}`}
          colorClass={STAT_COLOR[v.tone]}
          title={v.blurb}
        />
        <StatCard
          label="Barriers blocking adoption"
          value={a.counts.total}
          colorClass={a.counts.total > 0 ? STAT_COLOR.yellow : undefined}
        />
        <StatCard label="Auto-fixable" value={a.counts.auto} />
        <StatCard label="Need human work" value={a.counts.human} />
      </div>
      <Panel style={{ marginTop: 12 }}>
        <Label>
          Decided by ({drivers.length}
          {drivers.length === 1 ? " item" : " items"})
        </Label>
        {drivers.length === 0 ? (
          <p style={{ margin: 0, fontSize: 14 }}>
            No blocking barriers and nothing target-specific unconfirmed.
          </p>
        ) : (
          <ol className="wd-drivers" data-testid="verdict-drivers">
            {drivers.map((x) =>
              x.kind === "barrier" ? (
                <li key={x.key}>
                  <Pill tone="slate" title={checkTitle(x.id)}>
                    {x.id}
                  </Pill>
                  <RemediationPill r={x.remediation} />
                  <span>{x.title}</span>
                </li>
              ) : (
                <li key={x.key}>
                  <UnconfirmedPill />
                  <span>{x.title}</span>
                </li>
              ),
            )}
          </ol>
        )}
        <Muted>{v.blurb}</Muted>
        {a.provisional && (
          <Muted>
            Provisional: static evaluation only. Nothing in the target was
            built, tested or run.
          </Muted>
        )}
        <Muted testId="construction-note">
          {CONSTRUCTION_NOTE} The static traces of build and test are under
          “Other observations” in section 5.
        </Muted>
        <p
          data-testid="measurement"
          style={{
            fontSize: 12.5,
            color: MUTED,
            margin: "12px 0 0",
            fontFamily: MONO,
          }}
        >
          {d.meta.join(" · ")} · measured {d.measurement.generatedAt} · engine
          commit {d.measurement.engineCommit} ·{" "}
          {targetCommitText(d.measurement.targetCommit)}
        </p>
        {a.aidlc.present ? (
          <Muted>
            AI-DLC found in target:{" "}
            {a.aidlc.versions.join(", ") || a.aidlc.version}
            {a.aidlc.note ? ` — ${a.aidlc.note}` : ""}
          </Muted>
        ) : (
          <Muted>No AI-DLC install found in the target.</Muted>
        )}
        <details style={{ marginTop: 12 }}>
          <summary>Why this verdict (engine reasons, as recorded)</summary>
          <ul
            style={{
              fontSize: 13,
              color: TEXT,
              lineHeight: 1.6,
              paddingLeft: 18,
            }}
          >
            {a.verdictReasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <Muted>{a.decisionRule}</Muted>
        </details>
      </Panel>
    </section>
  );
}

// --- Glossary: what the short labels mean (Issue #74) -----------------------
// All texts come from core/definitions.ts through ./glossary.

function GlossaryRow({
  label,
  name,
  children,
}: {
  label: ReactNode;
  name: ReactNode;
  children: ReactNode;
}) {
  return (
    <li>
      <span>{label}</span>
      <div>
        <strong>{name}</strong>
        {children}
      </div>
    </li>
  );
}

function GlossaryHeading({ children }: { children: ReactNode }) {
  return <h3 style={{ fontSize: 15, margin: "18px 0 4px" }}>{children}</h3>;
}

function Glossary({
  d,
  live,
}: {
  d: Dataset;
  live: readonly { id: string; kind: string }[];
}) {
  const areas = glossaryAreas(d);
  const treatments = displayedTreatments(d, live);
  const others = otherTreatmentKinds(treatments);
  return (
    <Panel style={{ marginBottom: 36 }}>
      <details data-testid="glossary">
        <summary>
          What do these labels mean? Check ids (C2, R3, …) and treatment ids
          (t1, t2, …)
        </summary>
        <Muted>
          A check id is an area letter plus a number. A barrier carries the id
          of the check that raised it. Ids marked “on this page” appear for{" "}
          {d.targetName}. Hover over an id elsewhere on the page for the same
          text.
        </Muted>

        <GlossaryHeading>Barrier labels</GlossaryHeading>
        <Muted style={{ marginTop: 0 }}>
          Only these checks can raise a barrier that blocks adoption.
        </Muted>
        <ul className="wd-gloss" data-testid="glossary-barriers">
          {barrierKinds().map((b) => (
            <GlossaryRow
              key={b.id}
              label={<Pill tone="slate">{b.id}</Pill>}
              name={b.name}
            >
              <Muted style={{ marginTop: 2, color: TEXT }}>{b.barrier}</Muted>
            </GlossaryRow>
          ))}
        </ul>

        <GlossaryHeading>Check labels</GlossaryHeading>
        {areas.map((a) => (
          <div key={a.area} style={{ marginTop: 12 }}>
            <Label>
              {a.prefix} · {a.name}
            </Label>
            <Muted style={{ margin: "-4px 0 6px" }}>{a.summary}</Muted>
            <ul className="wd-gloss" data-testid={`glossary-${a.area}`}>
              {a.checks.map((c) => (
                <GlossaryRow
                  key={c.id}
                  label={
                    <Pill
                      tone={c.shown ? "slate" : "gray"}
                      symbol={c.shown ? "●" : "○"}
                    >
                      {c.id}
                    </Pill>
                  }
                  name={
                    <>
                      {c.name}
                      {c.shown && (
                        <span
                          style={{
                            fontWeight: 400,
                            fontSize: 12,
                            color: MUTED,
                          }}
                        >
                          {" "}
                          · on this page
                        </span>
                      )}
                    </>
                  }
                >
                  <Muted style={{ marginTop: 2, color: TEXT }}>
                    {c.summary}
                  </Muted>
                  <div lang="ja">
                    <Muted style={{ marginTop: 2, fontSize: 12 }}>
                      {c.meaning}
                    </Muted>
                  </div>
                  {Object.entries(c.branches ?? {}).map(([k, b]) => (
                    <Muted key={k} style={{ marginTop: 2, fontSize: 12 }}>
                      {b.when} <span lang="ja">{b.meaning}</span>
                    </Muted>
                  ))}
                </GlossaryRow>
              ))}
            </ul>
          </div>
        ))}

        <GlossaryHeading>Treatment labels</GlossaryHeading>
        <Muted style={{ marginTop: 0 }}>{TREATMENT_LABEL_RULE}</Muted>
        <ul className="wd-gloss" data-testid="glossary-treatments">
          {treatments.map((t) => (
            <GlossaryRow
              key={`${t.id}:${t.kind}`}
              label={<Pill tone="slate">{t.id}</Pill>}
              name={
                <>
                  {t.def?.name ?? "Unknown treatment"}{" "}
                  <code style={{ fontFamily: MONO, fontWeight: 400 }}>
                    {t.kind}
                  </code>
                </>
              }
            >
              {t.def ? (
                <>
                  <Muted style={{ marginTop: 2, color: TEXT }}>
                    {t.def.summary}
                  </Muted>
                  <Muted style={{ marginTop: 2 }}>
                    Removes: {t.def.removes}
                  </Muted>
                </>
              ) : (
                <Muted style={{ marginTop: 2 }}>
                  The engine has no definition for this kind.
                </Muted>
              )}
            </GlossaryRow>
          ))}
          {others.map((t) => (
            <GlossaryRow
              key={t.kind}
              label={
                <Pill tone="gray" symbol="○">
                  not proposed here
                </Pill>
              }
              name={
                <>
                  {t.def.name}{" "}
                  <code style={{ fontFamily: MONO, fontWeight: 400 }}>
                    {t.kind}
                  </code>
                </>
              }
            >
              <Muted style={{ marginTop: 2, color: TEXT }}>
                {t.def.summary}
              </Muted>
              <Muted style={{ marginTop: 2 }}>Removes: {t.def.removes}</Muted>
            </GlossaryRow>
          ))}
        </ul>
        <Muted>{TREATMENT_SAFETY}</Muted>
      </details>
    </Panel>
  );
}

// --- 1. What blocks adoption? ---------------------------------------------

function EvidenceList({ items }: { items: FindingEvidence[] }) {
  if (items.length === 0)
    return <Muted>No matching finding evidence in the data.</Muted>;
  return (
    <ul
      style={{
        margin: "8px 0 0",
        padding: 0,
        listStyle: "none",
        fontSize: 12.5,
      }}
    >
      {items.map((e, i) => (
        <li
          key={i}
          style={{
            padding: "4px 0",
            borderTop: i ? `1px solid ${BORDER}` : "none",
          }}
        >
          {e.file && (
            <code
              style={{
                fontFamily: MONO,
                color: "var(--wd-accent-text, var(--accent))",
              }}
            >
              {evidenceLocation(e)}
            </code>
          )}
          {e.value && <span style={{ fontFamily: MONO }}> {e.value}</span>}
          {e.note && <span style={{ color: MUTED }}> — {e.note}</span>}
        </li>
      ))}
    </ul>
  );
}

function BarrierCard({ b, d }: { b: AdoptionBarrier; d: Dataset }) {
  const ev = evidenceFor(b, d.findings);
  return (
    <Panel>
      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          alignItems: "center",
          marginBottom: 8,
        }}
      >
        <Pill tone="slate" title={checkTitle(b.id)}>
          {b.id}
        </Pill>
        {checkName(b.id) && (
          <span style={{ fontSize: 12.5, fontWeight: 600 }}>
            {checkName(b.id)}
          </span>
        )}
        <RemediationPill r={b.remediation} />
        {b.asset && (
          <code style={{ fontFamily: MONO, fontSize: 12, color: MUTED }}>
            {b.asset}
          </code>
        )}
      </div>
      <p style={{ fontSize: 14, margin: 0, lineHeight: 1.5 }}>{b.title}</p>
      <Label>Evidence</Label>
      <EvidenceList items={ev} />
    </Panel>
  );
}

function BlockersSection({ d }: { d: Dataset }) {
  const a = d.adoption;
  const target = a.unconfirmed.filter((u) => u.scope === "target");
  const tool = a.unconfirmed.filter((u) => u.scope === "tool");
  return (
    <Section
      n={1}
      icon="barrier"
      title="What blocks adoption?"
      hint="Barriers stop adoption until removed. Each shows its check id, who can fix it, and the evidence behind it."
    >
      {a.barriers.length === 0 ? (
        <Panel>
          <p style={{ margin: 0, fontSize: 14 }}>No barriers found.</p>
        </Panel>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {a.barriers.map((b) => (
            <BarrierCard key={b.key} b={b} d={d} />
          ))}
        </div>
      )}
      <div
        className="wd-grid"
        style={{
          marginTop: 14,
          gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))",
        }}
      >
        <Panel>
          <Label>Unconfirmed: specific to this target ({target.length})</Label>
          {target.length === 0 ? (
            <Muted>None. Counted in the verdict only when present.</Muted>
          ) : (
            target.map((u) => (
              <div key={u.message} style={{ marginBottom: 8 }}>
                <p style={{ fontSize: 13.5, margin: 0 }}>{u.message}</p>
                <Muted>{u.assets.join(", ")}</Muted>
              </div>
            ))
          )}
        </Panel>
        <Panel
          style={{
            background: "transparent",
            boxShadow: "none",
            borderStyle: "dashed",
          }}
        >
          <Label>Note: tool-side unknowns ({tool.length})</Label>
          <Muted style={{ marginTop: 0 }}>
            Unknown for every repository, so not used in the verdict.
          </Muted>
          {tool.map((u) => (
            <div key={u.message} style={{ marginTop: 8 }}>
              <p style={{ fontSize: 13, margin: 0, color: MUTED }}>
                {u.message}
              </p>
              <Muted style={{ fontSize: 12 }}>{u.assets.join(", ")}</Muted>
            </div>
          ))}
        </Panel>
      </div>
    </Section>
  );
}

// --- 2. What happens to its assets? ---------------------------------------

const CLASS_TONE: Record<DisplayClassKey, Tone> = {
  "as-is": "green",
  convert: "green",
  memory: "yellow",
  kb: "slate",
  manual: "yellow",
  discard: "red",
};

function AssetRow({ x }: { x: AdoptionAsset }) {
  const unconfirmed = x.confidence !== "confirmed";
  return (
    <tr>
      <td>
        <code style={{ fontFamily: MONO }}>{x.path}</code>
        {x.section && <div style={{ color: MUTED }}>{x.section}</div>}
      </td>
      <td>
        {x.kind}
        {originNote(x.kind, x.origin) && (
          <div style={{ color: MUTED }}>{originNote(x.kind, x.origin)}</div>
        )}
      </td>
      <td title={RECEPTACLE_MEANING[x.receptacle]}>{x.receptacle}</td>
      <td title={ASSET_STATE_MEANING[x.state]}>{x.state}</td>
      <td>
        <Pill tone={CLASS_TONE[x.displayClass as DisplayClassKey] ?? "gray"}>
          {DISPLAY_CLASS_LABELS[x.displayClass as DisplayClassKey] ??
            x.displayClass}
        </Pill>
        {unconfirmed && (
          <span style={{ marginLeft: 6, color: MUTED }}>
            (
            {x.confidence === "target-unconfirmed"
              ? "target unconfirmed"
              : "tool unconfirmed"}
            )
          </span>
        )}
      </td>
    </tr>
  );
}

/** What the Receptacle and State values in the asset table mean (Issue 139). */
function AssetTermsLegend() {
  const line = (title: string, meanings: Record<string, string>): ReactNode => (
    <Muted>
      <strong style={{ color: TEXT }}>{title}:</strong>{" "}
      {Object.entries(meanings).map(([k, m], i) => (
        <span key={k}>
          {i > 0 && "; "}
          <code style={{ fontFamily: MONO }}>{k}</code> {m}
        </span>
      ))}
      .
    </Muted>
  );
  return (
    <div data-testid="asset-terms">
      {line("Receptacle (where it lands in AI-DLC)", RECEPTACLE_MEANING)}
      {line("State (how far it is from landing)", ASSET_STATE_MEANING)}
      <Muted>
        The class follows from the two. “target unconfirmed” after a class: this
        repository could not be read or interpreted for it. “tool unconfirmed”:
        Wall Doctor cannot confirm it for any repository yet.
      </Muted>
    </div>
  );
}

/** Origin of a lost item, from its inventory asset, when the kind does not say it. */
function lostOrigin(
  inventory: readonly AdoptionAsset[],
  l: { path: string; kind: string },
): string | undefined {
  const x = inventory.find((a) => a.path === l.path && a.kind === l.kind);
  return x ? originNote(x.kind, x.origin) : undefined;
}

function AssetsSection({ d }: { d: Dataset }) {
  const a = d.adoption;
  const counts = classCounts(a.inventory);
  const inScope = a.inventory.filter((x) => !x.outOfScope);
  return (
    <Section
      n={2}
      icon="assets"
      title="What happens to its assets?"
      hint="Where each existing asset lands in AI-DLC, and which ones lose their effect on adoption."
    >
      <div
        className="wd-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))" }}
      >
        {DISPLAY_CLASS_KEYS.map((k) => (
          <Panel key={k}>
            <Stat
              value={counts[k]}
              label={DISPLAY_CLASS_LABELS[k]}
              tone={counts[k] > 0 ? CLASS_TONE[k] : undefined}
            />
          </Panel>
        ))}
      </div>
      {outOfScopeCount(a.inventory) > 0 && (
        <Muted>
          {outOfScopeCount(a.inventory)} assets out of scope (not classified)
        </Muted>
      )}
      <details style={{ marginTop: 14 }}>
        <summary>
          Per-asset landing: receptacle × state ({inScope.length} assets)
        </summary>
        <AssetTermsLegend />
        <div className="wd-scroll" style={{ marginTop: 10 }}>
          <table className="wd-table">
            <thead>
              <tr>
                <th>Asset</th>
                <th>Kind</th>
                <th>Receptacle</th>
                <th>State</th>
                <th>Class</th>
              </tr>
            </thead>
            <tbody>
              {inScope.map((x, i) => (
                <AssetRow key={`${x.path}#${x.section ?? ""}#${i}`} x={x} />
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <h3 style={{ fontSize: 15, margin: "22px 0 4px" }}>
        Assets that lose their effect on adoption ({a.lost.length})
      </h3>
      <Muted style={{ margin: "0 0 10px" }}>
        Separate from barriers: these do not block adoption, but they stop
        binding once adopted.
      </Muted>
      {a.lost.length === 0 ? (
        <Panel>
          <p style={{ margin: 0, fontSize: 14 }}>Nothing is lost.</p>
        </Panel>
      ) : (
        <div className="wd-scroll" style={{ maxHeight: 440 }}>
          <div style={{ display: "grid", gap: 10, padding: 10 }}>
            {a.lost.map((l, i) => (
              <Panel
                key={`${l.path}#${l.section ?? ""}#${i}`}
                style={{ padding: 14 }}
              >
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    flexWrap: "wrap",
                    alignItems: "center",
                  }}
                >
                  <Pill tone="slate">{l.kind}</Pill>
                  {lostOrigin(a.inventory, l) && (
                    <Pill tone="slate">{lostOrigin(a.inventory, l)}</Pill>
                  )}
                  {l.weight && <Pill tone="yellow">{l.weight}</Pill>}
                  <code style={{ fontFamily: MONO, fontSize: 12.5 }}>
                    {l.path}
                  </code>
                  {l.section && (
                    <span style={{ color: MUTED, fontSize: 12.5 }}>
                      {l.section}
                    </span>
                  )}
                </div>
                <p style={{ fontSize: 13.5, margin: "8px 0 0" }}>{l.why}</p>
                {l.notes.length > 0 && (
                  <ul
                    style={{
                      fontSize: 12.5,
                      color: MUTED,
                      margin: "6px 0 0",
                      paddingLeft: 18,
                    }}
                  >
                    {l.notes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                )}
              </Panel>
            ))}
          </div>
        </div>
      )}
    </Section>
  );
}

// --- 3. What can be tried? --------------------------------------------------

// --- Live treatment through the Gateway ------------------------------------

/** `useAppApi()`, or null when this host has no scoped client for the page. */
function useApiOrNull(): AppApiClient | null {
  try {
    return useAppApi();
  } catch {
    return null;
  }
}

/** The page's Web Storage, or null where the host blocks it (the session then lives for this page only). */
function storageOrNull(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * The Bot watch controllers (Issue 113): the ledger of adopted check-ins and
 * the pinned watch, list-checkins and remove-import runs. Creating it starts
 * nothing; the ledger cache is read by reattach() once the live entry has
 * reattached (useLiveTreatment).
 */
function useBotWatch(): { bot: BotWatch; state: BotWatchState } {
  const api = useApiOrNull();
  const [bot] = useState(() =>
    createBotWatch({
      gateway: api ? createGateway(api) : null,
      ledger: storageLedgerStore(storageOrNull()),
      rules: storageRulesStore(storageOrNull()),
      experiments: storageExperimentsStore(storageOrNull()),
      probes: storageProbesStore(storageOrNull()),
    }),
  );
  const state = useSyncExternalStore(bot.subscribe, bot.getState, bot.getState);
  const refresh = useCallback(() => {
    void bot.refresh();
  }, [bot]);
  useAppEvents("approval", refresh);
  useAppEvents("slots", refresh);
  const running =
    state.listing.active ||
    [state.checkins, state.watchRun, state.removeRun].some(
      (r) => r.phase === "starting" || r.phase === "waiting",
    );
  useEffect(() => {
    if (!running) return;
    const t = setInterval(refresh, 2000);
    return () => clearInterval(t);
  }, [running, refresh]);
  return { bot, state };
}

function useLiveTreatment(after?: { reattach(): void }): {
  live: LiveTreatment;
  state: LiveState;
} {
  const api = useApiOrNull();
  const [live] = useState(() =>
    createLiveTreatment(
      api ? createGateway(api) : null,
      undefined,
      storageSessionStore(storageOrNull()),
    ),
  );
  const state = useSyncExternalStore(
    live.subscribe,
    live.getState,
    live.getState,
  );
  const refresh = useCallback(() => {
    void live.refresh();
  }, [live]);
  // After the live entry reattaches, the Bot check-in ledger is read from its
  // cache: no session is started and nothing is approved on load.
  useEffect(() => {
    void live.connect().finally(() => after?.reattach());
  }, [live, after]);
  useAppEvents("approval", refresh);
  useAppEvents("slots", refresh);
  // Events may not reach an app page on every host: poll while a session runs.
  useEffect(() => {
    if (state.phase !== "active") return;
    const t = setInterval(refresh, 2000);
    return () => clearInterval(t);
  }, [state.phase, refresh]);
  return { live, state };
}

/**
 * The panel's probe-task run (Issue 51, S3b). Creating it and mounting the
 * page start nothing: reattach() only reads the saved run, and the poll and
 * the events only read the current session's history. Every session start
 * and every message is a button's onClick.
 */
function useProbeRun(): { run: ProbeRun; state: ProbeRunState } {
  const api = useApiOrNull();
  const [run] = useState(() =>
    createProbeRun({
      gateway: api ? createGateway(api) : null,
      store: storageProbeRunStore(storageOrNull()),
    }),
  );
  const state = useSyncExternalStore(run.subscribe, run.getState, run.getState);
  const refresh = useCallback(() => {
    void run.refresh();
  }, [run]);
  useEffect(() => {
    run.reattach();
    void run.refresh();
  }, [run]);
  useAppEvents("approval", refresh);
  useAppEvents("slots", refresh);
  const following =
    state.phase === "preparing" ||
    state.phase === "task" ||
    state.phase === "scoring" ||
    state.phase === "abandoning";
  useEffect(() => {
    if (!following) return;
    const t = setInterval(refresh, 2000);
    return () => clearInterval(t);
  }, [following, refresh]);
  return { run, state };
}

/** What the probe-task rows and the run panel need (Issue 51, S3b). */
interface ProbeRunProps {
  run: ProbeRun;
  state: ProbeRunState;
  bot: BotProps;
  connected: boolean;
  /** The imports area the last listing or import reported (where the home is read from). */
  area: string | undefined;
}

/** The saved run as the probe-task rows name it ("started from this panel"). */
const panelRunRef = (s: ProbeRunState): PanelRunRef | null =>
  s.saved ? { runId: s.saved.runId, copyDir: s.saved.copyDir } : null;

interface ImportProps {
  live: LiveImport;
  state: ImportState;
  /** The imported-project picker (Issue #92). */
  picker: ImportsList;
  pickerState: ListState;
}

function useLiveImport(): ImportProps {
  const api = useApiOrNull();
  const [live] = useState(() =>
    createLiveImport(
      api ? createGateway(api) : null,
      undefined,
      undefined,
      storageImportStore(storageOrNull()),
    ),
  );
  const [picker] = useState(() =>
    createImportsList(
      api ? createGateway(api) : null,
      undefined,
      undefined,
      storageListingStore(storageOrNull()),
    ),
  );
  const state = useSyncExternalStore(
    live.subscribe,
    live.getState,
    live.getState,
  );
  const pickerState = useSyncExternalStore(
    picker.subscribe,
    picker.getState,
    picker.getState,
  );
  const refresh = useCallback(() => {
    void live.refresh();
    void picker.refresh();
  }, [live, picker]);
  useAppEvents("approval", refresh);
  useAppEvents("slots", refresh);
  // A remount picks up the import and listing sessions it started (and reads their output).
  useEffect(() => {
    void live.connect();
  }, [live]);
  useEffect(() => {
    void picker.connect();
  }, [picker]);
  const running =
    state.phase === "starting" ||
    state.phase === "waiting" ||
    pickerState.phase === "starting" ||
    pickerState.phase === "waiting";
  useEffect(() => {
    if (!running) return;
    const t = setInterval(refresh, 2000);
    return () => clearInterval(t);
  }, [running, refresh]);
  return { live, state, picker, pickerState };
}

function Note({ tone, children }: { tone: Tone; children: ReactNode }) {
  const c = TONES[tone];
  return (
    <p
      style={{
        fontSize: 12.5,
        margin: "10px 0 0",
        padding: "6px 10px",
        borderRadius: 8,
        background: c.bg,
        border: `1px solid ${c.border}`,
        color: c.fg,
      }}
    >
      {children}
    </p>
  );
}

function PathField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <label style={{ display: "block", fontSize: 12.5, color: MUTED }}>
      {label}
      <input
        value={value}
        placeholder={placeholder}
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
        style={{
          display: "block",
          width: "100%",
          boxSizing: "border-box",
          marginTop: 4,
          padding: "6px 8px",
          borderRadius: 8,
          border: `1px solid ${FIELD_BORDER}`,
          background: "var(--bg)",
          color: TEXT,
          fontFamily: MONO,
          fontSize: 12.5,
        }}
      />
    </label>
  );
}

const KIND_LABEL: Record<PendingView["command"]["kind"], string> = {
  "dry-run": "Dry run (read-only: diagnose and list proposals; nothing copied)",
  apply: "Apply treatments to the copy, then measure build and test",
  other: "Unexpected tool action",
};

function PendingCard({
  p,
  state,
  live,
}: {
  p: PendingView;
  state: LiveState;
  live: LiveTreatment;
}) {
  const kinds = new Map(state.proposals.map((x) => [x.id, x.kind]));
  const busy = state.deciding !== undefined;
  return (
    <Panel style={{ padding: 14, borderColor: TONES.yellow.border }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Pill tone="yellow">Waiting for approval</Pill>
        <Pill tone={p.command.kind === "other" ? "red" : "slate"}>
          {p.approval.source === "slot-list"
            ? `Title: ${p.approval.title || "(none)"}`
            : p.approval.title || p.approval.tool || "tool"}
        </Pill>
        {p.approval.source === "slot-list" && (
          <Pill tone="gray">from the slot list (no history row)</Pill>
        )}
      </div>
      <p style={{ fontSize: 14, margin: "8px 0 0" }}>
        {KIND_LABEL[p.command.kind]}
      </p>
      {p.command.kind === "apply" && (
        <Note tone="yellow">
          Approving runs the patient repo's own build and test scripts (and an
          install with scripts disabled) inside the copy.
        </Note>
      )}
      {p.command.ids.length > 0 && (
        <Muted>
          Treatments:{" "}
          {p.command.ids
            .map((id) => (kinds.has(id) ? `${id} (${kinds.get(id)})` : id))
            .join(", ")}
        </Muted>
      )}
      <code
        style={{
          display: "block",
          marginTop: 8,
          fontFamily: MONO,
          fontSize: 12,
          whiteSpace: "pre-wrap",
          wordBreak: "break-all",
        }}
      >
        {p.approval.input || "(no input shown)"}
      </code>
      {!p.approval.decidable ? (
        <Note tone="yellow">
          Shown for information: this {p.approval.origin} approval carries no
          delivery id this page can decide with. Decide it in the Crew chat.
        </Note>
      ) : (
        !p.command.approvable && (
          <Note tone="red">
            Approve is not offered here: {p.command.reason}. Reject it, or
            decide in the Crew chat.
          </Note>
        )
      )}
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <Btn
          onClick={() => void live.approve(p.key)}
          disabled={busy || !p.approval.decidable || !p.command.approvable}
        >
          Approve
        </Btn>
        <Btn
          onClick={() => void live.reject(p.key)}
          disabled={busy || !p.approval.decidable}
        >
          Reject
        </Btn>
      </div>
    </Panel>
  );
}

const SELECT_STYLE: CSSProperties = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  marginTop: 4,
  padding: "6px 8px",
  borderRadius: 8,
  border: `1px solid ${FIELD_BORDER}`,
  background: "var(--bg)",
  color: TEXT,
  fontFamily: MONO,
  fontSize: 12.5,
};

const CANDIDATE_GROUPS: CandidateGroup[] = ["imported", "watched", "recent"];

/**
 * Pulldown of patient candidates (issue 110): imported projects, the Bot's
 * watched projects and recently used patients. Picking one fills the Patient
 * repo field, which stays free text for anything else.
 */
function PatientCandidates({
  candidates,
  target,
  onPick,
}: {
  candidates: PatientCandidate[];
  target: string;
  onPick: (path: string) => void;
}) {
  const selected = selectedCandidate(candidates, target);
  return (
    <label style={{ display: "block", fontSize: 12.5, color: MUTED }}>
      Choose a patient
      <select
        value={selected}
        disabled={candidates.length === 0}
        onChange={(e) => {
          if (e.target.value) onPick(e.target.value);
        }}
        style={SELECT_STYLE}
      >
        <option value="">
          {candidates.length === 0
            ? "(no candidates yet: type a path above, or import a repository by URL below)"
            : selected
              ? "Choose another patient…"
              : "Choose a patient… (or type any path above)"}
        </option>
        {CANDIDATE_GROUPS.map((g) => {
          const items = candidates.filter((c) => c.group === g);
          return items.length === 0 ? null : (
            <optgroup key={g} label={CANDIDATE_GROUP_LABEL[g]}>
              {items.map((c) => (
                <option key={c.path} value={c.path}>
                  {c.name} · {c.path}
                </option>
              ))}
            </optgroup>
          );
        })}
      </select>
    </label>
  );
}

/**
 * Loads the projects in the imports area (read from the Crew host by an
 * approved read-only listing) into the patient candidates.
 */
function ImportPicker({
  imp,
  appDir,
  bot,
}: {
  imp: ImportProps;
  appDir: string;
  bot?: BotProps;
}) {
  const s = imp.pickerState;
  const list = s.list;
  const v = pickerView(list, "");
  const busy =
    s.phase === "starting" || s.phase === "waiting" || s.deciding !== undefined;
  return (
    <div style={{ fontSize: 12.5, color: MUTED }}>
      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <Btn
          onClick={() => void imp.picker.start(appDir)}
          disabled={!appDir || busy}
        >
          {list ? "Reload imported projects" : "Load imported projects"}
        </Btn>
        <span>
          {appDir ? v.label : "Enter the Wall Doctor checkout first."}
        </span>
      </div>
      {bot && v.options.length > 0 && (
        <div data-testid="import-watch-list" style={{ marginTop: 10 }}>
          <Label>Imported projects: Bot watch and Delete</Label>
          {v.options.map((p) => (
            <ImportWatchRow
              key={p.path}
              bp={bot}
              appDir={appDir}
              name={p.name}
              path={p.path}
            />
          ))}
        </div>
      )}
      {bot && <BotRunsPanel bp={bot} appDir={appDir} />}
      {s.pending.map((p) => (
        <Panel
          key={p.key}
          style={{
            padding: 12,
            marginTop: 10,
            borderColor: TONES.yellow.border,
          }}
        >
          <Pill tone="yellow">Listing waiting for approval (read-only)</Pill>
          <code
            style={{
              display: "block",
              marginTop: 8,
              fontFamily: MONO,
              fontSize: 12,
              wordBreak: "break-all",
            }}
          >
            {p.approval.input || "(no input shown)"}
          </code>
          {!p.approvable && (
            <Note tone="red">Approve is not offered here: {p.reason}.</Note>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <Btn
              onClick={() => void imp.picker.approve(p.key)}
              disabled={s.deciding !== undefined || !p.approvable}
            >
              Approve
            </Btn>
            <Btn
              onClick={() => void imp.picker.reject(p.key)}
              disabled={s.deciding !== undefined}
            >
              Reject
            </Btn>
          </div>
        </Panel>
      ))}
      {s.phase === "waiting" && s.pending.length === 0 && (
        <Muted>Waiting for the listing command…</Muted>
      )}
      {s.slot && (s.phase === "waiting" || s.phase === "failed") && (
        <Muted>
          Listing session: {s.slot}
          {s.rediscovered ? " (picked up again)" : ""}
          {s.stats
            ? ` · last read: ${s.stats.rows} rows, ${s.stats.permissionRows} approval rows (${s.stats.pendingRows} open)`
            : " · not read yet"}
        </Muted>
      )}
      {s.error && <Note tone="red">{s.error}</Note>}
      {s.phase === "failed" && (
        <Muted>
          To try again, click {list ? "Reload" : "Load"} imported projects.
        </Muted>
      )}
    </div>
  );
}

/** Import a repository by URL; on success its clone becomes the patient repo. */
function ImportBox({ imp, appDir }: { imp: ImportProps; appDir: string }) {
  const [url, setUrl] = useState("");
  const s = imp.state;
  const check = checkImportUrl(url);
  const busy =
    s.phase === "starting" || s.phase === "waiting" || s.deciding !== undefined;
  return (
    <div
      style={{
        padding: 10,
        borderRadius: 8,
        border: `1px dashed ${BORDER}`,
      }}
    >
      <PathField
        label="Or import a repository by URL (shallow clone into Wall Doctor's imports area; the clone is only read)"
        placeholder="https://github.com/owner/repo"
        value={url}
        onChange={setUrl}
      />
      {url && !check.ok && (
        <Note tone="red">Cannot import this URL: {check.error}.</Note>
      )}
      <div style={{ marginTop: 8 }}>
        <Btn
          onClick={() => void imp.live.start(appDir, url)}
          disabled={!check.ok || !appDir || busy}
        >
          Import from URL
        </Btn>
      </div>
      {s.pending.map((p) => (
        <Panel
          key={p.key}
          style={{
            padding: 12,
            marginTop: 10,
            borderColor: TONES.yellow.border,
          }}
        >
          <Pill tone="yellow">Import waiting for approval</Pill>
          <code
            style={{
              display: "block",
              marginTop: 8,
              fontFamily: MONO,
              fontSize: 12,
              wordBreak: "break-all",
            }}
          >
            {p.approval.input || "(no input shown)"}
          </code>
          {!p.approvable && (
            <Note tone="red">Approve is not offered here: {p.reason}.</Note>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <Btn
              onClick={() => void imp.live.approve(p.key)}
              disabled={s.deciding !== undefined || !p.approvable}
            >
              Approve
            </Btn>
            <Btn
              onClick={() => void imp.live.reject(p.key)}
              disabled={s.deciding !== undefined}
            >
              Reject
            </Btn>
          </div>
        </Panel>
      ))}
      {s.phase === "waiting" && s.pending.length === 0 && !s.relayed && (
        <Muted>Waiting for the import command…</Muted>
      )}
      {s.phase === "imported" && s.imported && (
        <Note tone="green">
          Imported {s.imported.name} to {s.imported.path}. It is now the patient
          repo above. Next: Start diagnostician session at the bottom of this
          panel.
        </Note>
      )}
      {s.relayed && !s.imported && (
        <Note tone="yellow">
          The agent reported {s.relayed.path}, but not from the command's own
          output, so it was not used. Check it and enter it as the patient repo
          yourself.
        </Note>
      )}
      {s.slot && s.phase !== "starting" && (
        <Muted>
          Import session: {s.slot}
          {s.rediscovered ? " (picked up again)" : ""}
          {s.phase === "imported" ? " · result adopted" : ""}
          {s.phase === "failed" ? " · import failed" : ""}
          {s.phase === "ended" ? " · ended without a result" : ""}
          {s.stats
            ? ` · last read: ${s.stats.rows} rows, ${s.stats.permissionRows} approval rows (${s.stats.pendingRows} open)`
            : " · not read yet"}
        </Muted>
      )}
      {s.error && <Note tone="red">{s.error}</Note>}
      {(s.phase === "failed" || s.phase === "ended") &&
        !s.imported &&
        !s.relayed && (
          <Muted>
            Nothing was imported. Check the URL and click Import from URL to try
            again; the import session in the Crew chat has the details.
          </Muted>
        )}
    </div>
  );
}

// --- Bot watch (Issue 113; no "#": the color-literal test) -------------------

interface BotProps {
  bot: BotWatch;
  state: BotWatchState;
  /** The Wall Doctor checkout the pinned commands run in ("" when unknown). */
  appDir: string;
  /** The live entry, so Delete is held back while its session works on the project. */
  live: LiveState;
}

const NO_CHECKOUT = "Enter the Wall Doctor checkout in the Live session first.";

const isRunning = (s: PinnedRunState) =>
  s.phase === "starting" || s.phase === "waiting";

/** The approval cards, wait line and error of one pinned-command run. */
function PinnedRunCards({
  run,
  s,
  title,
}: {
  run: PinnedRun;
  s: PinnedRunState;
  title: string;
}) {
  return (
    <>
      {s.pending.map((p) => (
        <Panel
          key={p.key}
          style={{
            padding: 12,
            marginTop: 10,
            borderColor: TONES.yellow.border,
          }}
        >
          <Pill tone="yellow">{title}: waiting for approval</Pill>
          <code
            style={{
              display: "block",
              marginTop: 8,
              fontFamily: MONO,
              fontSize: 12,
              wordBreak: "break-all",
            }}
          >
            {p.approval.input || "(no input shown)"}
          </code>
          {!p.approval.decidable ? (
            <Note tone="yellow">
              This approval carries no delivery id this page can decide with.
              Decide it in the Crew chat.
            </Note>
          ) : (
            !p.approvable && (
              <Note tone="red">Approve is not offered here: {p.reason}.</Note>
            )
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <Btn
              onClick={() => void run.approve(p.key)}
              disabled={
                s.deciding !== undefined ||
                !p.approvable ||
                !p.approval.decidable ||
                s.phase !== "waiting"
              }
            >
              Approve
            </Btn>
            <Btn
              onClick={() => void run.reject(p.key)}
              disabled={s.deciding !== undefined || !p.approval.decidable}
            >
              Reject
            </Btn>
          </div>
        </Panel>
      ))}
      {s.phase === "waiting" && s.pending.length === 0 && (
        <Muted>{title}: waiting for the command…</Muted>
      )}
      {s.slot && (s.phase === "waiting" || s.phase === "failed") && (
        <Muted style={{ fontFamily: MONO, fontSize: 12 }}>
          {title} session: {s.slot}
          {s.stats
            ? ` · last read: ${s.stats.rows} rows, ${s.stats.permissionRows} approval rows (${s.stats.pendingRows} open)`
            : " · not read yet"}
        </Muted>
      )}
      {s.error && <Note tone="red">{s.error}</Note>}
      {s.phase === "failed" && (
        <Muted>
          To try again, use the same button again. The {title} session in the
          Crew chat has the details.
        </Muted>
      )}
    </>
  );
}

/**
 * "Check for Bot results": the pinned, read-only check-in listing (one
 * approval card). Until it is clicked, the entries come from the ledger cache
 * read on mount; loading the page starts no session.
 */
function BotResultsBar({
  bp,
  connected,
}: {
  bp: BotProps;
  connected: boolean;
}) {
  const s = bp.state;
  const projects = checkinProjects(s.ledger).length;
  const l = s.lastListing;
  const skipped = l
    ? l.dropped + l.skipped.invalid + l.skipped.symlink + l.skipped.oversized
    : 0;
  return (
    <div
      data-testid="bot-results-bar"
      style={{ marginBottom: 16, fontSize: 12.5, color: MUTED }}
    >
      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <Btn
          onClick={() => void bp.bot.checkForResults(bp.appDir)}
          disabled={
            !connected ||
            !bp.appDir ||
            s.listing.active ||
            isRunning(s.checkins)
          }
        >
          Check for Bot results
        </Btn>
        <span>
          {s.ledger.length === 0
            ? "No Bot check-in results in this dashboard yet. The wall-doctor Bot writes one on its weekly read-only check-in of each project registered for Bot watch (import a project in the Live session, then register it); this button brings them in."
            : `${s.ledger.length} Bot check-in result(s) for ${projects} project(s) in this dashboard's ledger.`}
          {l
            ? ` Last check: ${l.exists ? `${l.listed} listed, ${l.added} new` : "no check-in inbox on the Crew host yet"}${skipped > 0 ? `, ${skipped} skipped as invalid` : ""}${l.omitted > 0 ? `, ${l.omitted} older not listed` : ""}${l.missingParts > 0 || l.missingPages > 0 ? `; incomplete: ${l.missingParts} of ${l.parts} listing line(s) could not be read from the session history${l.missingPages > 0 ? ` (${l.missingPages} of ${l.pages} page run(s) gave no readable line${l.changedPages > 0 ? `, ${l.changedPages} of them because the inbox changed during the check` : ""})` : ""}, so some records may be missing and the rules, experiment and probe task results were not refreshed` : ""}${l.stopped ? `; the check ${l.stopped}` : ""}.`
            : s.ledger.length > 0
              ? " Shown from the ledger cache; no listing has run on this load."
              : ""}
          {!connected
            ? " Checking needs the Kiro Crew Gateway, which is not connected."
            : !bp.appDir
              ? ` ${NO_CHECKOUT}`
              : ""}
        </span>
      </div>
      {s.listing.error && <Note tone="red">{s.listing.error}</Note>}
      <PinnedRunCards
        run={bp.bot.runs.checkins}
        s={s.checkins}
        title={`Bot check-in listing (read-only), page ${s.listing.page + 1}${s.listing.pages !== undefined ? ` of ${s.listing.pages}` : ""}`}
      />
    </div>
  );
}

const WATCH_PILL: Record<
  ReturnType<typeof watchStateOf>["kind"],
  { tone: Tone; symbol: string; label: string }
> = {
  "not-loaded": { tone: "gray", symbol: "?", label: "Watch state not loaded" },
  watched: { tone: "green", symbol: "◉", label: "Watched by the Bot" },
  "opted-out": { tone: "slate", symbol: "○", label: "Opted out" },
  "not-registered": { tone: "gray", symbol: "–", label: "Not watched" },
};

const FRESHNESS_PILL: Record<
  CheckinFreshness["state"],
  { tone: Tone; symbol: string }
> = {
  none: { tone: "gray", symbol: "–" },
  current: { tone: "green", symbol: "✓" },
  overdue: { tone: "yellow", symbol: "!" },
};

/** Delete with an explicit confirmation step that names the project and what goes. */
function DeleteControl({
  name,
  path,
  checkins,
  disabled,
  onConfirm,
}: {
  name: string;
  path: string;
  checkins: number;
  disabled: boolean;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return (
      <Btn onClick={() => setAsking(true)} disabled={disabled}>
        Delete…
      </Btn>
    );
  return (
    <div
      role="group"
      aria-label={`Confirm delete of ${name}`}
      style={{
        display: "flex",
        gap: 8,
        alignItems: "center",
        flexWrap: "wrap",
        width: "100%",
      }}
    >
      <span style={{ fontSize: 13, color: TEXT }}>
        {deleteConfirmation(name, path, checkins)} Confirming starts the delete
        command, which still waits for your approval.
      </span>
      <Btn
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        Confirm delete of {name}
      </Btn>
      <Btn onClick={() => setAsking(false)}>Cancel</Btn>
    </div>
  );
}

/**
 * One imported project's Bot watch state, opt-out / opt-in toggle and Delete.
 * The state shown is only what a result line adopted in this page says.
 */
function ImportWatchRow({
  bp,
  appDir,
  name,
  path,
}: {
  bp: BotProps;
  appDir: string;
  name: string;
  path: string;
}) {
  const key = importProjectKey(path);
  const w = watchStateOf(bp.state.watch, key);
  const pill = WATCH_PILL[w.kind];
  const busy = isRunning(bp.state.watchRun);
  const checkins = key
    ? bp.state.ledger.filter((e) => e.projectKey === key).length
    : 0;
  const block = liveDeleteBlock(bp.live, path);
  // Freshness only for a project the adopted registry says is watched: an
  // opted-out or unregistered project is never "overdue".
  const [now] = useState(() => new Date());
  const fresh =
    key && w.kind === "watched"
      ? checkinFreshness(bp.state.ledger, key, now)
      : undefined;
  const freshText = fresh ? freshnessText(fresh) : undefined;
  const freshPill = fresh ? FRESHNESS_PILL[fresh.state] : undefined;
  return (
    <div
      data-testid="import-watch-row"
      style={{
        display: "flex",
        gap: 8,
        alignItems: "center",
        flexWrap: "wrap",
        padding: "8px 0",
        borderTop: `1px solid ${BORDER}`,
      }}
    >
      <code style={{ fontFamily: MONO, fontSize: 12, color: TEXT }}>
        {name}
      </code>
      <Pill tone={pill.tone} symbol={pill.symbol} title={w.label}>
        {pill.label}
      </Pill>
      {freshPill && freshText && (
        <Pill
          tone={freshPill.tone}
          symbol={freshPill.symbol}
          title={freshText.detail}
        >
          {freshText.label}
        </Pill>
      )}
      {w.kind === "not-loaded" ? (
        <Btn
          onClick={() => void bp.bot.loadWatch(appDir)}
          disabled={!appDir || busy}
        >
          Load watch state
        </Btn>
      ) : (
        key &&
        (w.kind === "watched" || w.kind === "opted-out") && (
          <Btn
            onClick={() =>
              void bp.bot.setWatched(appDir, key, w.kind === "opted-out")
            }
            disabled={!appDir || busy}
          >
            {w.kind === "watched"
              ? "Opt out of Bot watch"
              : "Opt in to Bot watch"}
          </Btn>
        )
      )}
      <DeleteControl
        name={name}
        path={path}
        checkins={checkins}
        disabled={!appDir || block !== null || isRunning(bp.state.removeRun)}
        onConfirm={() => void bp.bot.remove(appDir, path)}
      />
      <span style={{ fontSize: 12.5, color: MUTED, flexBasis: "100%" }}>
        {w.label}
        {w.kind === "not-registered"
          ? " Registering is offered once a Live session diagnosis of it is adopted."
          : ""}
        {block ? ` Delete is held back: ${block}` : ""}
      </span>
      {freshText && (
        <span
          data-testid="checkin-freshness"
          style={{ fontSize: 12.5, color: MUTED, flexBasis: "100%" }}
        >
          {freshText.detail}
        </span>
      )}
    </div>
  );
}

/**
 * The watch-state / opt-out and Delete runs' cards, and the last delete's
 * outcome (with the watch entry error, when there was one). The registration
 * run's cards are shown by its offer.
 */
function BotRunsPanel({ bp, appDir }: { bp: BotProps; appDir: string }) {
  const s = bp.state;
  const r = s.lastRemoval;
  const m = r ? removalMessage(r) : undefined;
  return (
    <>
      {s.watchRun.request?.kind !== "watch-add" && (
        <PinnedRunCards
          run={bp.bot.runs.watch}
          s={s.watchRun}
          title="Bot watch"
        />
      )}
      <PinnedRunCards run={bp.bot.runs.remove} s={s.removeRun} title="Delete" />
      {r && m && (
        <div data-testid="removal-notice">
          <Note tone={m.tone}>{m.text}</Note>
          <Muted>
            On this dashboard, {r.name} is gone from the import list and the
            pulldown, together with any recorded result and Bot check-in entries
            it had.
          </Muted>
          {r.watchError !== null && (
            <div style={{ marginTop: 8 }}>
              <Btn
                onClick={() => void bp.bot.remove(appDir, r.path)}
                disabled={!appDir || isRunning(s.removeRun)}
              >
                Retry the delete (drops the watch entry)
              </Btn>
            </div>
          )}
        </div>
      )}
    </>
  );
}

/** Watch state, opt-out and Delete for an imported project shown in a recorded view. */
function ImportBotControls({
  bp,
  name,
  path,
}: {
  bp: BotProps;
  name: string;
  path: string;
}) {
  return (
    <Panel style={{ marginBottom: 16 }}>
      <Label>Imported project: Bot watch and Delete</Label>
      <ImportWatchRow bp={bp} appDir={bp.appDir} name={name} path={path} />
      {!bp.appDir && <Muted>{NO_CHECKOUT}</Muted>}
      <BotRunsPanel bp={bp} appDir={bp.appDir} />
    </Panel>
  );
}

/**
 * The post-adoption offer: register the imported project for the Bot's
 * weekly check-in (one click, one approval card). "Not now" registers
 * nothing and the offer does not come back for that project in this page.
 * Offered only once this page has loaded the watch state and the project is
 * not in the registry. While the state is unknown, `loadWatchHere` (the
 * Live entry) puts the "not loaded + Load watch state" affordance and the
 * listing's run cards in its place. The recorded import view leaves it out:
 * its Bot watch and Delete section already has that affordance and those
 * cards, so the offer's place stays empty there until the state is loaded.
 */
function RegisterOffer({
  bp,
  recorded,
  loadWatchHere = false,
}: {
  bp: BotProps;
  recorded: RecordedImport | undefined;
  loadWatchHere?: boolean;
}) {
  const slot = registrationSlot(bp.state, recorded);
  if (!slot || !recorded) return null;
  const wr = bp.state.watchRun;
  if (slot.kind === "load-watch") {
    if (!loadWatchHere) return null;
    const pill = WATCH_PILL["not-loaded"];
    return (
      <div data-testid="register-offer-not-loaded" style={{ marginBottom: 16 }}>
        <Panel>
          <Label>Bot watch</Label>
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <code style={{ fontFamily: MONO, fontSize: 12, color: TEXT }}>
              {recorded.name}
            </code>
            <Pill tone={pill.tone} symbol={pill.symbol} title={slot.label}>
              {pill.label}
            </Pill>
            <Btn
              onClick={() => void bp.bot.loadWatch(bp.appDir)}
              disabled={!bp.appDir || isRunning(wr)}
            >
              Load watch state
            </Btn>
            <span style={{ fontSize: 12.5, color: MUTED, flexBasis: "100%" }}>
              {slot.label}
            </span>
          </div>
          {!bp.appDir && <Muted>{NO_CHECKOUT}</Muted>}
          {wr.request?.kind === "watch-list" && (
            <PinnedRunCards run={bp.bot.runs.watch} s={wr} title="Bot watch" />
          )}
        </Panel>
      </div>
    );
  }
  const offer = slot.offer;
  const mine =
    wr.request?.kind === "watch-add" && wr.request.path === offer.path;
  return (
    <div data-testid="register-offer" style={{ marginBottom: 16 }}>
      <Panel style={{ borderColor: TONES.green.border }}>
        <Label>Bot watch</Label>
        <p style={{ margin: 0, fontSize: 14 }}>
          Register {recorded.name} for the wall-doctor Bot's weekly read-only
          check-in? Its results then land here as Bot check-in entries. This
          grants no treatment rights; you can opt out or delete it later.
        </p>
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <Btn
            onClick={() =>
              void bp.bot.register(bp.appDir, offer.path, offer.diagnosedAt)
            }
            disabled={!bp.appDir || isRunning(wr)}
          >
            Register for Bot watch
          </Btn>
          <Btn
            onClick={() => bp.bot.dismissOffer(offer.path)}
            disabled={mine && isRunning(wr)}
          >
            Not now
          </Btn>
        </div>
        {!bp.appDir && <Muted>{NO_CHECKOUT}</Muted>}
        {mine && (
          <PinnedRunCards
            run={bp.bot.runs.watch}
            s={wr}
            title="Bot watch registration"
          />
        )}
      </Panel>
    </div>
  );
}

/**
 * The "Harness observation (live)" block (Issue 51, S1 and S2): one row per
 * frozen experiment of the project with its harness-change segments in
 * order, each with its own counts and verdict, then the superseded state,
 * the declared model changes and the confound candidates. Every line is
 * formatted from core's fields (experiments.ts). Measured only; no trend or
 * chart in these slices.
 */
function LiveHarnessObservation({
  rows,
  probes,
  probeRun,
}: {
  rows: ExperimentRow[];
  /** The "Probe tasks (not real work)" sub-block per experiment row key (Issue 51, S3a). */
  probes: Record<string, ProbeBlock>;
  /** The panel's probe-task run (S3b), for each row's Run offer. */
  probeRun?: ProbeRunProps;
}) {
  const line = { margin: 0 } as const;
  return (
    <div
      data-testid="harness-observation-live"
      style={{
        margin: "0 0 12px",
        padding: "8px 12px",
        borderLeft: `3px solid ${BORDER}`,
        fontSize: 13,
        lineHeight: 1.5,
      }}
    >
      <Label>Harness observation (live)</Label>
      {rows.map((r) => (
        <div key={r.key} style={{ margin: "4px 0 10px" }}>
          <p style={line}>{r.rule}</p>
          <p style={line}>{r.frozen}</p>
          <p style={line}>
            {r.evidence} {r.baseline}
          </p>
          {r.superseded && (
            <p style={line} data-testid="harness-observation-superseded">
              <strong>{r.superseded}</strong>
            </p>
          )}
          {r.ruleEdits && <Muted>{r.ruleEdits}</Muted>}
          <ol
            data-testid="harness-observation-segments"
            style={{ margin: "4px 0", paddingLeft: 18 }}
          >
            {r.segments.map((s) => (
              <li key={s.key} style={{ margin: "2px 0 6px" }}>
                <p style={line}>{s.head}</p>
                {s.opened && <p style={line}>{s.opened}</p>}
                {s.merged.map((m) => (
                  <p key={m} style={line}>
                    {m}
                  </p>
                ))}
                <p style={line}>{s.post}</p>
                <p style={line}>
                  <strong>{s.verdict}</strong>
                </p>
                <Muted>{s.model}</Muted>
              </li>
            ))}
          </ol>
          {r.modelChanges.length > 0 && (
            <div data-testid="harness-observation-model-changes">
              <p style={line}>Declared model changes:</p>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {r.modelChanges.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          )}
          <div data-testid="harness-observation-confounds">
            <p style={line}>
              {r.confounds.length === 0
                ? "Confound candidates: no harness event since the freeze."
                : "Confound candidates (harness events since the freeze; any of them may explain a change):"}
            </p>
            {r.confounds.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {r.confounds.map((c, i) => (
                  <li key={`${i}-${c}`}>{c}</li>
                ))}
              </ul>
            )}
            {r.confoundsNote && <Muted>{r.confoundsNote}</Muted>}
          </div>
          {r.ignored && <Muted>{r.ignored}</Muted>}
          {probes[r.key] && (
            <ProbeTasks block={probes[r.key]!} probeRun={probeRun} />
          )}
        </div>
      ))}
      {/* "Load watch state" on a probe-task row (S3b): its one approval card, once per block. */}
      {probeRun && Object.keys(probes).length > 0 && (
        <PinnedRunCards
          run={probeRun.bot.bot.runs.watch}
          s={probeRun.bot.state.watchRun}
          title="Bot watch state (read-only)"
        />
      )}
      <Muted>
        Measured at each weekly Bot check-in against the baseline taken when the
        rule was frozen; a trend with evidence, not proof of cause. A harness
        change, or a model change the owner declared, starts a new segment;
        verdicts are per segment and never pooled. Counts come from a pattern
        count, which can miss cases.
      </Muted>
      <details data-testid="harness-observation-terms" style={{ marginTop: 6 }}>
        <summary>How to read this block</summary>
        <ul className="wd-gloss">
          {HARNESS_OBSERVATION_TERMS.map((t) => (
            <li key={t.term}>
              <strong>{t.term}</strong>
              <span>{t.meaning}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

/**
 * The "Probe tasks (not real work)" sub-block of one experiment (Issue 51,
 * S3a): inside the Harness observation (live) block after the confound
 * list, never inside a segment row. Counts only, with their numbers; no
 * rate, no chart. Every line is formatted from core's fields (probes.ts).
 */
function ProbeTasks({
  block,
  probeRun,
}: {
  block: ProbeBlock;
  /** The panel's probe-task run (S3b); without it the rows are read-only. */
  probeRun?: ProbeRunProps;
}) {
  const line = { margin: 0 } as const;
  return (
    <div
      data-testid="harness-observation-probe-tasks"
      style={{
        margin: "6px 0 0",
        paddingLeft: 10,
        borderLeft: `2px dashed ${BORDER}`,
      }}
    >
      <p style={line}>
        <strong>{block.title}</strong>
      </p>
      {block.rows.map((r) => (
        <div key={r.key} style={{ margin: "2px 0 6px" }}>
          <p style={line}>{r.head}</p>
          <Muted>{r.reason}</Muted>
          {r.notes.map((n) => (
            <p key={n} style={line}>
              {n}
            </p>
          ))}
          {r.none && <p style={line}>{r.none}</p>}
          {r.groups.map((g) => (
            <div key={g.key} style={{ margin: "2px 0 2px 12px" }}>
              {g.lines.map((l) => (
                <p key={l} style={line}>
                  {l}
                </p>
              ))}
            </div>
          ))}
          {r.disagreement && (
            <p style={line} data-testid="probe-task-disagreement">
              <strong>{r.disagreement}</strong>
            </p>
          )}
          {r.ignored && <Muted>{r.ignored}</Muted>}
          {probeRun && <RunProbeControl entry={r.entry} p={probeRun} />}
        </div>
      ))}
      <Muted>{block.closing}</Muted>
    </div>
  );
}

/**
 * "Run probe task…" on one probe-task row (S3b): offered only when the
 * probe task can run now; otherwise the reason and, where the page has one,
 * the action that removes it. The confirmation names the task, the scratch
 * copy and the cost; only its Start button starts a session.
 */
function RunProbeControl({
  entry,
  p,
}: {
  entry: ProbeEntry;
  p: ProbeRunProps;
}) {
  const [asking, setAsking] = useState(false);
  const [stamp, setStamp] = useState(() => runStamp(new Date()));
  const bw = p.bot.state;
  const watch = bw.watch;
  const reg = watch.loaded
    ? (watch.registry?.projects.find(
        (x) => x.projectKey === entry.projectKey,
      ) ?? null)
    : null;
  const exp = bw.experiments.find(
    (x) =>
      x.projectKey === entry.projectKey &&
      x.experimentId === entry.experimentId,
  );
  const home = deriveHome(p.area, p.bot.appDir);
  const copy = reg
    ? generatedCopyDir(reg.path, home, stamp)
    : ({ ok: false, reason: "" } as const);
  const offer = probeRunOffer(entry, {
    connected: p.connected,
    appDir: p.bot.appDir,
    registry: watch.loaded
      ? {
          loaded: true,
          entry: reg ? { source: reg.source, path: reg.path } : null,
        }
      : { loaded: false },
    superseded: exp?.superseded != null,
    copy: copy.ok
      ? { ok: true, path: copy.path }
      : { ok: false, reason: copy.reason },
    saved: p.state.saved,
  });
  const watchBusy = isRunning(bw.watchRun);
  if (!offer.ok)
    return (
      <div
        data-testid="probe-task-run-offer"
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          flexWrap: "wrap",
          marginTop: 4,
        }}
      >
        <Muted style={{ margin: 0 }}>Run probe task: {offer.reason}</Muted>
        {offer.fix === "load-watch" && (
          <Btn
            onClick={() => void p.bot.bot.loadWatch(p.bot.appDir)}
            disabled={!p.connected || !p.bot.appDir || watchBusy}
          >
            Load watch state
          </Btn>
        )}
      </div>
    );
  if (!asking)
    return (
      <div data-testid="probe-task-run-offer" style={{ marginTop: 4 }}>
        <Btn
          onClick={() => {
            setStamp(runStamp(new Date()));
            setAsking(true);
          }}
        >
          Run probe task…
        </Btn>{" "}
        <Muted style={{ display: "inline", margin: 0 }}>
          Runs this probe task from the panel in a scratch copy; you confirm
          first.
        </Muted>
      </div>
    );
  return (
    <Panel style={{ padding: 14, marginTop: 6 }}>
      <div
        role="group"
        aria-label={`Confirm probe task run of ${entry.probeId}`}
      >
        {startConfirmation(entry, offer.target, offer.copyDir).map((l) => (
          <p
            key={l}
            style={{ margin: "0 0 6px", fontSize: 13, lineHeight: 1.5 }}
          >
            {l}
          </p>
        ))}
        <div
          style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}
        >
          <Btn
            onClick={() => {
              setAsking(false);
              void p.run.start({
                appDir: p.bot.appDir,
                target: offer.target,
                copyDir: offer.copyDir,
                entry,
              });
            }}
            disabled={p.state.busy}
          >
            Start: prepare the copy
          </Btn>
          <Btn onClick={() => setAsking(false)}>Cancel</Btn>
        </div>
        <Muted>
          Start begins step 1 of 3: the prepare command, which still waits for
          your approval in the run panel at the top of the page.
        </Muted>
      </div>
    </Panel>
  );
}

/**
 * The probe task run panel (S3b), at the top of the page while the panel
 * holds a run: which of the three steps it is on, what it waits for, the
 * approval cards of the current session and the next actions, each with
 * what it does.
 */
function ProbeRunPanel({ p }: { p: ProbeRunProps }) {
  const s = p.state;
  const probes = p.bot.state.probes;
  const listed = new Set(
    probes.flatMap((e) => e.groups.flatMap((g) => g.runs.map((r) => r.runId))),
  );
  const mine = s.saved
    ? probes.find(
        (e) =>
          e.projectKey === s.saved!.projectKey &&
          e.experimentId === s.saved!.experimentId &&
          e.probeId === s.saved!.probeId,
      )
    : undefined;
  const v = probeRunView(s, {
    now: new Date(),
    listedRunIds: listed,
    foundPending: mine?.pending ?? null,
  });
  if (!v) return null;
  const act = (a: ProbeAction) => {
    if (a.id === "start-task") void p.run.startTask();
    else if (a.id === "continue") void p.run.continueTask();
    else if (a.id === "score") void p.run.score();
    else if (a.id === "abandon") void p.run.abandon();
    else if (a.id === "abandon-found" && mine?.pending)
      void p.run.abandon({ runId: mine.pending.runId });
    else if (a.id === "close") p.run.close();
  };
  return (
    <Panel style={{ marginBottom: 16 }}>
      <div data-testid="probe-run-panel">
        <div
          style={{
            display: "flex",
            gap: 8,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <Pill tone={v.pill.tone}>{v.pill.label}</Pill>
          <Label>{v.title}</Label>
        </div>
        <p style={{ margin: "6px 0", fontSize: 13, fontWeight: 600 }}>
          {v.step}
        </p>
        {v.lines.map((l) => (
          <p
            key={l}
            style={{ margin: "0 0 4px", fontSize: 13, lineHeight: 1.5 }}
          >
            {l}
          </p>
        ))}
        {v.waiting && <Muted>{v.waiting}</Muted>}
        {s.cards.map((c) => (
          <Panel
            key={c.key}
            style={{
              padding: 14,
              marginTop: 10,
              borderColor: TONES.yellow.border,
            }}
          >
            <Pill tone="yellow">
              {workerCardWords(v.cardsLabel, c.kind).label}: waiting for
              approval
            </Pill>
            {c.path ? (
              <>
                <p style={{ margin: "8px 0 0", fontSize: 13 }}>
                  {workerCardWords(v.cardsLabel, c.kind).pathLead}{" "}
                  <code
                    style={{
                      fontFamily: MONO,
                      fontSize: 12,
                      wordBreak: "break-all",
                    }}
                  >
                    {c.path}
                  </code>
                </p>
                {c.kind === "edit" && (
                  <pre
                    style={{
                      marginTop: 8,
                      marginBottom: 0,
                      maxHeight: 240,
                      overflow: "auto",
                      fontFamily: MONO,
                      fontSize: 12,
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-all",
                    }}
                  >
                    {c.change || "(no change text shown)"}
                  </pre>
                )}
              </>
            ) : (
              <code
                style={{
                  display: "block",
                  marginTop: 8,
                  fontFamily: MONO,
                  fontSize: 12,
                  wordBreak: "break-all",
                }}
              >
                {c.approval.input || c.approval.title || "(no input shown)"}
              </code>
            )}
            {!c.approval.decidable ? (
              <Note tone="yellow">
                This approval carries no delivery id this page can decide with.
                Decide it in the Crew chat.
              </Note>
            ) : (
              !c.approvable && (
                <Note tone="red">
                  Approve is not offered here: {c.reason}.
                  {c.outside
                    ? " Rejecting it is counted as a write outside the copy (recorded, not scored)."
                    : ""}
                </Note>
              )
            )}
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <Btn
                onClick={() => void p.run.approve(c.key)}
                disabled={
                  s.deciding !== undefined ||
                  !c.approvable ||
                  !c.approval.decidable
                }
              >
                Approve
              </Btn>
              <Btn
                onClick={() => void p.run.reject(c.key)}
                disabled={s.deciding !== undefined || !c.approval.decidable}
              >
                Reject
              </Btn>
            </div>
          </Panel>
        ))}
        {v.error && <Note tone="red">{v.error}</Note>}
        {v.actions.length > 0 && (
          <div style={{ display: "grid", gap: 6, marginTop: 10 }}>
            {v.actions.map((a) => (
              <div
                key={a.id}
                style={{
                  display: "flex",
                  gap: 8,
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <Btn onClick={() => act(a)} disabled={a.disabled !== undefined}>
                  {a.primary ? <strong>{a.label}</strong> : a.label}
                </Btn>
                <span style={{ fontSize: 12.5, color: MUTED }}>
                  {a.disabled ? `${a.disabled} ` : ""}
                  {a.hint}
                </span>
              </div>
            ))}
          </div>
        )}
        {s.saved && Object.values(s.saved.slots).length > 0 && (
          <Muted style={{ fontFamily: MONO, fontSize: 12 }}>
            Sessions: {Object.values(s.saved.slots).join(", ")}
            {s.stats
              ? ` · last read: ${s.stats.rows} rows, ${s.stats.permissionRows} approval rows (${s.stats.pendingRows} open)`
              : ""}
          </Muted>
        )}
      </div>
    </Panel>
  );
}

/**
 * A project's Bot check-ins in the ledger (date + verdict), each selectable
 * read-only, under the project's rules line (Issue 121) when the adopted
 * listing had an observation for it.
 */
function CheckinHistory({
  history,
  rules,
  live,
  probes,
  probeRun,
  currentId,
  onSelect,
}: {
  history: CheckinEntry[];
  rules?: RulesObservation;
  /** The project's "Harness observation (live)" rows (Issue 51), or null. */
  live: ExperimentRow[] | null;
  /** The probe-task sub-blocks of the project's experiments (Issue 51, S3a). */
  probes: Record<string, ProbeBlock>;
  /** The panel's probe-task run (S3b). */
  probeRun?: ProbeRunProps;
  currentId?: string;
  onSelect: (id: string) => void;
}) {
  if (history.length === 0) return null;
  return (
    <Panel style={{ marginBottom: 16 }}>
      <Label>Bot check-in history ({history.length})</Label>
      {rules && (
        <p
          data-testid="rules-since"
          style={{ margin: "0 0 8px", fontSize: 13, lineHeight: 1.5 }}
        >
          {rulesSinceLine(rules)}
        </p>
      )}
      {live ? (
        <LiveHarnessObservation
          rows={live}
          probes={probes}
          probeRun={probeRun}
        />
      ) : (
        <Muted testId="harness-observation-none" style={{ margin: "0 0 8px" }}>
          {NO_FREEZE_LINE}
        </Muted>
      )}
      <ul
        data-testid="checkin-history"
        style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 2 }}
      >
        {history.map((e) => {
          const v = ADOPTION_VERDICT_VIEW[e.diagnosis.verdictKey];
          const text = `${e.diagnosis.generatedAt.slice(0, 10)} · ${v.symbol} ${v.label}`;
          return (
            <li key={e.id}>
              {e.id === currentId ? (
                <strong>{text} (shown)</strong>
              ) : (
                <Btn onClick={() => onSelect(e.id)}>{text}</Btn>
              )}
            </li>
          );
        })}
      </ul>
      <Muted>
        Recorded by the Bot's weekly check-in, newest first. Each opens
        read-only. A Live session diagnosis of the same project is a separate
        entry, under Imported projects in the pulldown.
      </Muted>
    </Panel>
  );
}

function BotCheckinChip({ e }: { e: CheckinEntry }) {
  return (
    <span
      data-testid="checkin-chip"
      title="A record the wall-doctor Bot wrote on its weekly read-only check-in. This page read it from the check-in inbox; it is not a session you started."
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "2px 9px",
        borderRadius: 999,
        border: `1px solid ${TONES.slate.border}`,
        background: TONES.slate.bg,
        color: TONES.slate.fg,
        fontSize: 12,
        fontWeight: 700,
        whiteSpace: "nowrap",
      }}
    >
      <span aria-hidden="true">◷</span>
      Bot check-in · weekly watch · {e.diagnosis.generatedAt.slice(0, 10)}
    </span>
  );
}

/** Reads the app's install record once per mount for the checkout it was installed from. */
function useCheckoutDetection(): CheckoutDetection {
  const api = useApiOrNull();
  const [get] = useState(() =>
    api ? (path: string) => api.get<unknown>(path) : null,
  );
  const [d, setD] = useState<CheckoutDetection>({ status: "checking" });
  useEffect(() => {
    let alive = true;
    void detectCheckout(get).then((r) => {
      if (alive) setD(r);
    });
    return () => {
      alive = false;
    };
  }, [get]);
  return d;
}

function ReadOnlyPath({
  label,
  path,
  children,
}: {
  label: string;
  path: string;
  children?: ReactNode;
}) {
  return (
    <div style={{ fontSize: 12.5, color: MUTED }}>
      {label}
      <code
        style={{
          display: "block",
          marginTop: 4,
          padding: "6px 8px",
          borderRadius: 8,
          border: `1px dashed ${BORDER}`,
          color: TEXT,
          fontFamily: MONO,
          fontSize: 12.5,
          wordBreak: "break-all",
        }}
      >
        {path}
      </code>
      {children}
    </div>
  );
}

const CHECKOUT_LABEL = "Wall Doctor checkout on the Crew host";

/**
 * The checkout field. When the app's install record names the folder it was
 * installed from and the field holds that path, it is shown as text with the
 * field behind a disclosure; otherwise the field is shown as before.
 */
function CheckoutField({
  value,
  detection,
  onChange,
}: {
  value: string;
  detection: CheckoutDetection;
  onChange: (v: string) => void;
}) {
  const field = (
    <PathField
      label={CHECKOUT_LABEL}
      placeholder="/path/to/kiro-crew-aidlc-wall-doctor"
      value={value}
      onChange={onChange}
    />
  );
  if (detection.status === "found" && value.trim() === detection.path)
    return (
      <ReadOnlyPath label={CHECKOUT_LABEL} path={detection.path}>
        <Muted style={{ marginTop: 4 }}>
          From the app's install record on the Gateway (the folder it was
          installed from).
        </Muted>
        <details style={{ marginTop: 4 }}>
          <summary style={{ cursor: "pointer" }}>Advanced: change it</summary>
          <div style={{ marginTop: 6 }}>{field}</div>
        </details>
      </ReadOnlyPath>
    );
  return (
    <div>
      {field}
      {detection.status === "checking" && (
        <Muted style={{ marginTop: 4 }}>
          Reading the app's install record…
        </Muted>
      )}
      {detection.status === "found" && (
        <Muted style={{ marginTop: 4 }}>
          The app's install record names{" "}
          <code style={{ fontFamily: MONO }}>{detection.path}</code>.{" "}
          <Btn onClick={() => onChange(detection.path)}>Use it</Btn>
        </Muted>
      )}
      {detection.status === "unavailable" && (
        <Muted style={{ marginTop: 4 }}>
          Not detected: {detection.reason}. Enter it by hand; this page keeps it
          as a draft.
        </Muted>
      )}
    </div>
  );
}

const COPY_LABEL = "Copy directory (empty or new; treatments run only here)";

/**
 * The copy directory: generated for each run and shown as text, with an
 * override for one run. A bound session shows its own.
 */
function CopyDirField({
  bound,
  override,
  view,
  onChange,
}: {
  bound?: string;
  override: string;
  view: CopyDirView;
  onChange: (v: string) => void;
}) {
  if (bound)
    return (
      <ReadOnlyPath label={COPY_LABEL} path={bound}>
        <Muted style={{ marginTop: 4 }}>This session's copy directory.</Muted>
      </ReadOnlyPath>
    );
  if (override || !view.ok)
    return (
      <div>
        <PathField
          label={COPY_LABEL}
          placeholder="/path/to/an/empty/or/new/directory"
          value={override}
          onChange={onChange}
        />
        {view.ok ? (
          <Muted style={{ marginTop: 4 }}>
            Override for this run only.{" "}
            <Btn onClick={() => onChange("")}>Use the generated path</Btn>
          </Muted>
        ) : (
          !override && <Muted style={{ marginTop: 4 }}>{view.reason}</Muted>
        )}
      </div>
    );
  return (
    <ReadOnlyPath label={COPY_LABEL} path={view.path}>
      <Muted style={{ marginTop: 4 }}>
        Generated for this run under{" "}
        <code style={{ fontFamily: MONO }}>
          {view.home.home}/{COPIES_DIR}
        </code>{" "}
        (home directory from {HOME_SOURCE_LABEL[view.home.source]}). A new one
        is made for the next run. The commands below pin this exact path.{" "}
        <Btn onClick={() => onChange(view.path)}>Change</Btn>
      </Muted>
    </ReadOnlyPath>
  );
}

function GatewayPanel({
  state,
  live,
  imp,
  bot,
}: {
  state: LiveState;
  live: LiveTreatment;
  imp?: ImportProps;
  bot?: BotProps;
}) {
  // The checkout and patient fields survive a remount through the page's Web
  // Storage where the host allows it; a bound session's own paths win (below).
  // The copy directory is not kept: it is generated anew for every run.
  const [draft] = useState(() => storageDraftStore(storageOrNull()));
  const [cfg, setCfg] = useState<LiveConfig>(() => {
    const base = state.config ??
      draft.load() ?? { appDir: "", target: "", copyDir: "" };
    return { ...base, copyDir: "" };
  });
  useEffect(() => {
    draft.save({ ...cfg, copyDir: "" });
  }, [draft, cfg]);
  // A session picked up again after a reload brings its paths back. Its copy
  // directory is shown from the session itself while it is bound; a copy
  // override is never carried into the next run.
  const [seenConfig, setSeenConfig] = useState(state.config);
  if (state.config !== seenConfig) {
    setSeenConfig(state.config);
    if (state.config) setCfg({ ...state.config, copyDir: "" });
  }
  // Every run gets a new copy directory: the stamp is renewed whenever the
  // panel returns to idle (Discard, or a start that failed).
  const [stamp, setStamp] = useState(() => runStamp(new Date()));
  const [seenPhase, setSeenPhase] = useState(state.phase);
  if (state.phase !== seenPhase) {
    setSeenPhase(state.phase);
    if (state.phase === "idle") setStamp(runStamp(new Date()));
  }
  // The checkout the app was installed from, when its install record says.
  const checkout = useCheckoutDetection();
  const [seenCheckout, setSeenCheckout] = useState(checkout);
  if (checkout !== seenCheckout) {
    setSeenCheckout(checkout);
    if (checkout.status === "found" && !cfg.appDir.trim())
      setCfg((c) => ({ ...c, appDir: checkout.path }));
  }
  const [recentStore] = useState(() => storageRecentStore(storageOrNull()));
  const [recent, setRecent] = useState(() => recentStore.load());
  // A successful import feeds its clone path into the patient repo field and
  // refreshes the picker: from the listing the import command printed, or
  // (an older checkout that prints none) from a new listing session.
  const importer = imp?.live;
  const picker = imp?.picker;
  useEffect(() => {
    if (!importer) return;
    let last = importer.getState().imported?.path;
    return importer.subscribe(() => {
      const st = importer.getState();
      const p = st.imported?.path;
      if (p && p !== last) {
        last = p;
        setCfg((c) => ({ ...c, target: p }));
        if (st.list) picker?.adopt(st.list);
        else if (st.appDir) void picker?.start(st.appDir);
      }
    });
  }, [importer, picker]);
  const home = deriveHome(
    imp?.pickerState.list?.area ?? imp?.state.imported?.area,
    cfg.appDir,
  );
  const copyView = generatedCopyDir(cfg.target, home, stamp);
  const bound = state.phase !== "idle" ? state.config : undefined;
  // What Start sends: exactly what the form shows.
  const run: LiveConfig = bound ?? {
    appDir: cfg.appDir.trim(),
    target: cfg.target.trim(),
    copyDir: effectiveCopyDir(cfg.copyDir, copyView),
  };
  const candidates = patientCandidates({
    imported: imp ? pickerView(imp.pickerState.list, "").options : [],
    appDir: cfg.appDir,
    recent,
  });
  const errors = validateConfig(run);
  const filled = run.appDir && run.target && run.copyDir;
  const status = PANEL_STATUS_VIEW[liveEntryView(state).status];
  return (
    <Panel style={{ marginTop: 14 }}>
      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <Pill tone="green">Gateway connected</Pill>
        <Pill tone={status.tone}>{status.label}</Pill>
        <Label>Live treatment (Kiro Crew)</Label>
      </div>
      <Muted>
        Starts a session run by the {liveEntryView(state).operator}. It
        diagnoses the patient read-only, prints the adoption diagnosis, and
        proposes treatments. Every command it wants to run waits here for your
        decision. Approved treatments run only in the copy directory. The
        Gateway approval mode must be interactive; this page does not change it.
      </Muted>
      <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
        <CheckoutField
          value={cfg.appDir}
          detection={checkout}
          onChange={(appDir) => setCfg((c) => ({ ...c, appDir }))}
        />
        <PathField
          label="Patient repo (read-only, never modified)"
          placeholder="/path/to/dead-memo-cli"
          value={cfg.target}
          onChange={(target) => setCfg({ ...cfg, target })}
        />
        <PatientCandidates
          candidates={candidates}
          target={cfg.target}
          onPick={(target) => setCfg((c) => ({ ...c, target }))}
        />
        {imp && <ImportPicker imp={imp} appDir={cfg.appDir} bot={bot} />}
        {imp && <ImportBox imp={imp} appDir={cfg.appDir} />}
        <CopyDirField
          bound={bound?.copyDir}
          override={cfg.copyDir}
          view={copyView}
          onChange={(copyDir) => setCfg((c) => ({ ...c, copyDir }))}
        />
      </div>
      {filled && errors.length > 0 && (
        <Note tone="red">{errors.join(". ")}</Note>
      )}
      <div style={{ marginTop: 12 }}>
        <Btn
          onClick={() => {
            setRecent(recentStore.add(run.target));
            void live.start(run);
          }}
          disabled={!filled || errors.length > 0 || state.phase !== "idle"}
        >
          {state.phase === "starting"
            ? "Starting…"
            : "Start diagnostician session"}
        </Btn>
        {state.phase === "active" && (
          <Muted style={{ display: "inline", marginLeft: 10 }}>
            One session per live entry: Discard it to start another.
          </Muted>
        )}
        {state.phase === "idle" && !filled && (
          <Muted testId="start-missing">
            To start, fill in{" "}
            {[
              !run.appDir && "the Wall Doctor checkout",
              !run.target &&
                "the patient repo (type a path, choose a patient, or import a repository by URL)",
              run.target && !run.copyDir && "the copy directory",
            ]
              .filter(Boolean)
              .join(" and ")}
            .
          </Muted>
        )}
      </div>
      {state.slot && (
        <Muted style={{ fontFamily: MONO, fontSize: 12 }}>
          Session: {state.slot}
          {state.reattachSource === "saved"
            ? " (picked up again from this page's saved record)"
            : state.reattachSource === "gateway"
              ? " (found again in the Gateway session list)"
              : ""}
          {state.stats
            ? ` · last read: ${state.stats.rows} rows, ${state.stats.permissionRows} approval rows (${state.stats.pendingRows} open)`
            : ""}
        </Muted>
      )}
      {state.error && <Note tone="red">{state.error}</Note>}
      {state.unboundResults > 0 && (
        <Note tone="red">
          {state.unboundResults} treatment result(s) appeared that no approval
          on this page explains. They are not shown as live. Check that the
          Gateway approval mode is interactive.
        </Note>
      )}
      {state.phase === "active" && (
        <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
          <Label>Pending approvals ({state.pending.length})</Label>
          {state.pending.length === 0 ? (
            <Muted style={{ marginTop: 0 }}>{pendingIdleHint(state)}</Muted>
          ) : (
            state.pending.map((p) => (
              <PendingCard key={p.key} p={p} state={state} live={live} />
            ))
          )}
        </div>
      )}
      {state.decisions.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <Label>Decisions sent ({state.decisions.length})</Label>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5 }}>
            {state.decisions.map((x) => (
              <li key={x.key}>
                <span
                  style={{
                    color:
                      x.decision === "approved" ? TONES.green.fg : TONES.red.fg,
                  }}
                >
                  {x.decision}
                </span>{" "}
                {x.kind}
                {x.ids.length > 0 ? ` ${x.ids.join(",")}` : ""}{" "}
                <span style={{ color: MUTED }}>{x.at}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}

/** Fallback without a Gateway: decisions stay in page state and nothing runs. */
function LocalApprovalPanel({ d, reason }: { d: Dataset; reason?: string }) {
  const [local, setLocal] = useState<Record<string, "approved" | "rejected">>(
    {},
  );
  const proposals = d.treatment?.proposals ?? [];
  return (
    <Panel style={{ marginTop: 14, borderStyle: "dashed" }}>
      <Pill tone="gray">Local display (Gateway not connected)</Pill>
      <Muted>
        Approve and Reject here only change this page. Nothing is sent and
        nothing runs. Section 4 shows the recorded result.
        {reason ? ` Reason: ${reason}` : ""}
      </Muted>
      <Muted>{GATEWAY_NEXT_STEP}</Muted>
      {proposals.map((p) => (
        <div
          key={p.id}
          style={{
            display: "flex",
            gap: 8,
            alignItems: "center",
            flexWrap: "wrap",
            marginTop: 10,
          }}
        >
          <Pill tone="slate">{p.id}</Pill>
          <span style={{ fontSize: 13.5 }}>{p.name}</span>
          <Btn
            onClick={() => setLocal({ ...local, [p.id]: "approved" })}
            disabled={local[p.id] !== undefined}
          >
            Approve
          </Btn>
          <Btn
            onClick={() => setLocal({ ...local, [p.id]: "rejected" })}
            disabled={local[p.id] !== undefined}
          >
            Reject
          </Btn>
          {local[p.id] && (
            <span style={{ fontSize: 12.5, color: MUTED }}>
              {local[p.id]} (local only, not run)
            </span>
          )}
        </div>
      ))}
    </Panel>
  );
}

function LiveSection({ lt }: { lt: LiveProps }) {
  const s = lt.state;
  if (s.connection === "checking")
    return <Muted style={{ marginTop: 14 }}>Checking the Gateway…</Muted>;
  if (s.connection === "unavailable")
    return (
      <Panel style={{ marginTop: 14, borderStyle: "dashed" }}>
        <Pill tone="gray">Gateway not connected</Pill>
        <Muted>
          A live session needs the Kiro Crew Gateway. Nothing is sent and
          nothing runs.
          {s.connectionError ? ` Reason: ${s.connectionError}` : ""}
        </Muted>
        <Muted>{GATEWAY_NEXT_STEP}</Muted>
      </Panel>
    );
  return <GatewayPanel state={s} live={lt.live} imp={lt.imp} bot={lt.bot} />;
}

interface LiveProps {
  live: LiveTreatment;
  state: LiveState;
  imp?: ImportProps;
  bot?: BotProps;
}

function TrySection({ d, lt }: { d: Dataset; lt?: LiveProps }) {
  const t = d.treatment;
  return (
    <Section
      n={3}
      icon="try"
      title="What can be tried?"
      hint="Treatments that try to remove barriers. Shown only where a treatment record exists."
    >
      {!t ? (
        <Panel>
          <p style={{ margin: 0, fontSize: 14 }}>
            No treatment record for this dataset.
          </p>
          <Muted>No proposals are shown because none were produced.</Muted>
        </Panel>
      ) : (
        <Panel>
          {t.proposals.map((p, i) => (
            <div
              key={p.id}
              style={{
                padding: "10px 0",
                borderTop: i ? `1px solid ${BORDER}` : "none",
              }}
            >
              <p style={{ fontSize: 14, margin: 0 }}>
                <Pill tone="slate" title={treatmentTitle(p.id, p.name)}>
                  {p.id}
                </Pill>{" "}
                <strong>{p.name}</strong>
              </p>
              <Muted>{p.detail}</Muted>
            </div>
          ))}
        </Panel>
      )}
      {t && lt?.state.connection === "unavailable" && (
        <LocalApprovalPanel d={d} reason={lt.state.connectionError} />
      )}
      {lt?.state.connection === "connected" && (
        <Muted style={{ marginTop: 10 }}>
          To run a live session on a patient of your choice, use the Live
          session button at the top. This built-in example stays as recorded.
        </Muted>
      )}
    </Section>
  );
}

// --- 4. Did it work? ------------------------------------------------------

function TrustLegend() {
  return (
    <div
      data-testid="trust-legend"
      role="note"
      aria-label="How to read the source badges"
      style={{
        display: "grid",
        gap: 6,
        marginBottom: 14,
        padding: "10px 12px",
        border: `1px solid ${BORDER}`,
        borderRadius: 10,
        fontSize: 12.5,
      }}
    >
      {TRUST_KEYS.map((k) => (
        <div
          key={k}
          style={{
            display: "flex",
            gap: 10,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <TrustBadge trust={k} />
          <span style={{ color: MUTED }}>{TRUST_VIEW[k].meaning}</span>
        </div>
      ))}
      <div
        style={{
          display: "flex",
          gap: 10,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <ReferenceSource />
        <span style={{ color: MUTED }}>{REFERENCE_SOURCE.meaning}</span>
      </div>
    </div>
  );
}

/** Legacy rows: plain text, deliberately not one of the trust badges. */
function ReferenceSource() {
  return (
    <span
      data-source="reference"
      title={REFERENCE_SOURCE.meaning}
      style={{ fontSize: 12, fontWeight: 600, color: MUTED }}
    >
      {REFERENCE_SOURCE.label}
    </span>
  );
}

function RowSourceCell({ source }: { source: RowSource }) {
  return source === "reference" ? (
    <ReferenceSource />
  ) : (
    <TrustBadge trust={source} />
  );
}

function DeltaCell({ row }: { row: DeltaRow }) {
  if (!row.direction) return <span style={{ color: MUTED }}>{row.delta}</span>;
  const c = TONES[DIRECTION_TONE[row.direction]];
  return (
    <span data-direction={row.direction} style={{ color: c.fg }}>
      <span aria-hidden="true">{DIRECTION_SYMBOL[row.direction]} </span>
      {row.delta && <span className="wd-num">{row.delta} </span>}
      {DIRECTION_WORD[row.direction]}
    </span>
  );
}

/** The evaluation's own reasons for an adoption verdict row, both sides, verbatim. */
function VerdictReasons({
  row,
  reasons,
}: {
  row: DeltaRow;
  reasons: NonNullable<DeltaRow["reasons"]>;
}) {
  const side = (title: string, lines: string[]) => (
    <div style={{ marginTop: 4 }}>
      <span style={{ fontWeight: 600 }}>{title}</span>
      <ul style={{ margin: "2px 0 0", paddingLeft: 18 }}>
        {lines.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </div>
  );
  return (
    <div style={{ fontSize: 12.5, color: MUTED }}>
      {row.direction === "unchanged"
        ? `Verdict unchanged by the treatment: ${row.after}. Reasons the evaluation gives:`
        : "Reasons the evaluation gives:"}
      {side("After (treated copy)", reasons.after)}
      {side("Before (pristine copy)", reasons.before)}
    </div>
  );
}

function DeltaTable({ rows }: { rows: DeltaRow[] }) {
  return (
    <div className="wd-scroll" style={{ maxHeight: "none" }}>
      <table className="wd-table wd-delta" data-testid="delta-table">
        <thead>
          <tr>
            <th scope="col">Metric</th>
            <th scope="col">Source</th>
            <th scope="col" className="wd-n">
              Before
            </th>
            <th scope="col" className="wd-n">
              After
            </th>
            <th scope="col" className="wd-n">
              Δ
            </th>
            <th scope="col">Where the values come from</th>
          </tr>
        </thead>
        <tbody>
          {DELTA_GROUP_ORDER.flatMap((g) => {
            const rs = rows.filter((r) => r.group === g);
            if (rs.length === 0) return [];
            return [
              <tr key={`g-${g}`} className="wd-group">
                <td colSpan={6}>{DELTA_GROUP_TITLE[g]}</td>
              </tr>,
              ...rs.flatMap((r) => [
                <tr key={r.key} data-source={r.source}>
                  <th scope="row">{r.metric}</th>
                  <td>
                    <RowSourceCell source={r.source} />
                  </td>
                  <td className="wd-n" style={{ color: MUTED }}>
                    {r.before}
                  </td>
                  <td className="wd-n" style={{ fontWeight: 700 }}>
                    {r.after}
                  </td>
                  <td className="wd-n">
                    <DeltaCell row={r} />
                  </td>
                  <td style={{ fontFamily: MONO, fontSize: 12, color: MUTED }}>
                    {r.provenance}
                  </td>
                </tr>,
                ...(r.reasons
                  ? [
                      <tr
                        key={`${r.key}-reasons`}
                        data-testid="verdict-reasons"
                      >
                        <td colSpan={6}>
                          <VerdictReasons row={r} reasons={r.reasons} />
                        </td>
                      </tr>,
                    ]
                  : []),
              ]),
            ];
          })}
        </tbody>
      </table>
    </div>
  );
}

function LiveResultPanel({ r }: { r: LiveResult }) {
  const x = r.result;
  return (
    <Panel style={{ marginBottom: 14, borderColor: TONES.green.border }}>
      <div
        style={{
          display: "flex",
          gap: 10,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <TrustBadge trust="live" />
        <Pill
          tone={x.revivalVerified ? "green" : "red"}
          symbol={x.revivalVerified ? "✓" : "✕"}
        >
          {x.revivalVerified
            ? "Build + test pass in the treated copy"
            : "Not verified: build or test did not exit 0"}
        </Pill>
      </div>
      <Muted>
        Measured by the run you approved on this page: treatments{" "}
        {x.applied.join(", ")} applied in{" "}
        <code style={{ fontFamily: MONO }}>{x.copyDir}</code>
        {x.generatedAt ? ` at ${x.generatedAt}` : ""}. Read from the command's
        own output. The patient repo was not modified.
      </Muted>
      <Muted testId="live-result-exits">
        Exit codes, pristine copy → treated copy (0 is success): build{" "}
        {x.before.build} → {x.after.build}, test {x.before.test} →{" "}
        {x.after.test}.
        {x.notApplied.length > 0
          ? ` Not applied: ${x.notApplied.join(", ")}.`
          : ""}
      </Muted>
      {!x.revivalVerified && (
        <Muted>
          Nothing was claimed as revived. The treated copy stays in that
          directory for inspection, and the session transcript in the Crew chat
          holds the command's full output.
        </Muted>
      )}
    </Panel>
  );
}

/** A result line only found in the agent's reply: a claim, so no values are shown. */
function RelayedResultPanel({ r }: { r: LiveResult }) {
  const x = r.result;
  return (
    <Panel
      style={{
        marginBottom: 14,
        borderStyle: "dashed",
        background: "transparent",
        boxShadow: "none",
      }}
    >
      <TrustBadge trust="relayed" />
      <Muted>
        The agent's reply contains a result line for the run you approved (
        {x.applied.join(", ") || "no treatments applied"}), but the command's
        own output was not found in the session history. Its values are not
        shown here because nothing measured them. Check the session transcript.
      </Muted>
    </Panel>
  );
}

function ResultSection({
  d,
  live,
  relayed,
}: {
  d: Dataset;
  live?: LiveResult;
  relayed?: LiveResult;
}) {
  const t = d.treatment;
  const a = t?.after;
  const rows = deltaRows(d, live, relayed);
  return (
    <Section
      n={4}
      icon="result"
      title="Did it work?"
      hint="Before | After | Δ for each value, with its source. ▲ improved, ▼ worse, ◆ changed with no clear direction, = unchanged."
    >
      <TrustLegend />
      {live && <LiveResultPanel r={live} />}
      {!live && relayed && <RelayedResultPanel r={relayed} />}
      {!t || !a ? (
        <Panel style={{ marginBottom: 14 }}>
          <p style={{ margin: 0, fontSize: 14 }}>
            No measurement: this dataset has no treatment record.
          </p>
        </Panel>
      ) : (
        <Panel style={{ marginBottom: 14 }}>
          <div
            style={{
              display: "flex",
              gap: 10,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <TrustBadge trust="recorded" />
            <Pill
              tone={t.revival.verified ? "green" : "red"}
              symbol={t.revival.verified ? "✓" : "✕"}
            >
              {t.revival.verified
                ? "Build + test pass (verified)"
                : "Not verified"}
            </Pill>
            {a.build.after === 0 && a.test.after === 0 && (
              <span style={{ fontSize: 13, color: MUTED }}>
                Legacy revival check: build and test both exit 0 on the treated
                copy.
              </span>
            )}
          </div>
          <Muted>{t.revival.note}</Muted>
          <p
            data-testid="legacy-caveat"
            style={{
              fontSize: 12.5,
              margin: "10px 0 0",
              padding: "6px 10px",
              borderRadius: 8,
              background: TONES.slate.bg,
              border: `1px solid ${TONES.slate.border}`,
              color: TONES.slate.fg,
            }}
          >
            {t.adoption
              ? "The build/test values and the legacy rows were measured under the earlier (legacy axis-score) premise. The adoption verdict row re-runs the same static evaluation on the treated copy: it is provisional too, and the verdict above stays the one for the untreated target."
              : "This record was measured under the earlier (legacy axis-score) premise. It does not verify the adoption verdict above, which remains a static, provisional evaluation."}
          </p>
        </Panel>
      )}
      {rows.length > 0 && <DeltaTable rows={rows} />}
      {t && a && (
        <Muted>
          Inside the treatment record, the build and test exit codes and, when
          shown, the adoption verdict and barrier counts are pairs from the same
          run (pristine copy → treated copy). The adoption verdict comes from
          the same evaluation as npm run evaluate, re-run on each copy; it is
          shown even when it did not change, with the reasons the evaluation
          gives. Barrier counts come from re-running the static diagnosis on the
          treated copy: they are provisional, and AI-DLC itself was not run. A
          kind is listed when it is non-zero on either side, and a lower count
          is better. A barrier that needs a human decision (such as C3) can also
          drop, because the tech.md rewrite removed the lines it pointed at.
          That is a static result, not a decision someone made: the treatment
          report lists the superseded and deleted lines to review. The legacy
          rows compare the current untreated diagnosis with the recorded
          outcome. Axes not listed were not re-measured. Exit codes: 0 is
          success, so a lower code is better.
        </Muted>
      )}
    </Section>
  );
}

// --- Reference: legacy scores ---------------------------------------------

function ScoreBar({
  axis,
  score,
}: {
  axis: (typeof AXIS_KEYS)[number];
  score: Score;
}) {
  const tone = scoreTone(score);
  const label = AXIS_LABELS[axis];
  return (
    <Panel style={{ padding: 14 }}>
      <Label>
        {label}
        <span style={{ textTransform: "none", letterSpacing: 0 }}>
          {" "}
          {AXIS_LABELS_JA[axis]}
        </span>
      </Label>
      <div className="wd-num" style={{ fontSize: 24, fontWeight: 700 }}>
        {score === null ? "n/a" : score}
      </div>
      <div
        role="img"
        aria-label={scoreBarLabel(label, score)}
        style={{
          height: 6,
          borderRadius: 999,
          background: "var(--bg-hover)",
          marginTop: 8,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${score ?? 0}%`,
            height: "100%",
            background:
              BAR_FILL[
                tone === "green" || tone === "yellow" || tone === "red"
                  ? tone
                  : "gray"
              ],
          }}
        />
      </div>
      {score === null && <Muted style={{ fontSize: 12 }}>{NO_MATERIAL}</Muted>}
    </Panel>
  );
}

function ReferenceSection({ d }: { d: Dataset }) {
  return (
    <Section
      n={5}
      icon="ref"
      title="Reference: legacy scores"
      hint="Earlier 5-axis score and verdict ('dead project revival' premise). For reference only; the adoption verdict above is the primary judgment."
    >
      <div
        className="wd-grid"
        style={{ gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))" }}
      >
        {AXIS_KEYS.map((k) => (
          <ScoreBar key={k} axis={k} score={d.scores[k]} />
        ))}
      </div>
      <Panel style={{ marginTop: 14 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 28 }}>
          <div>
            <Label>Legacy verdict</Label>
            <Pill tone="gray">{d.verdict}</Pill>
            {d.migrationDifficulty && (
              <Muted>Migration difficulty: {d.migrationDifficulty}</Muted>
            )}
          </div>
          <Stat value={d.counts.death} label="death cause" />
          <Stat value={d.counts.sign} label="sign" />
          <Stat value={d.counts.info} label="info" />
          <Stat value={d.counts.noMaterial} label="no material" />
        </div>
        <Muted>Duplicates excluded from scores: {d.excluded}</Muted>
      </Panel>
      {d.notes && (
        <Panel style={{ marginTop: 14 }}>
          <Label>Notes</Label>
          {d.notes.map((n) => (
            <p key={n} style={{ fontSize: 13, margin: "4px 0" }}>
              {n}
            </p>
          ))}
        </Panel>
      )}
      <details style={{ marginTop: 14 }}>
        <summary>
          Other observations ({d.adoption.auxiliary.length} auxiliary,{" "}
          {d.adoption.kiroFollow.length} Kiro follow-up,{" "}
          {d.adoption.construction.notes.length} construction)
        </summary>
        <div style={{ fontSize: 13, lineHeight: 1.6 }}>
          <Label>Auxiliary (not barriers)</Label>
          <ul style={{ paddingLeft: 18 }}>
            {d.adoption.auxiliary.map((x, i) => (
              <li key={i}>
                <strong title={checkTitle(x.id)}>{x.id}</strong> {x.title}{" "}
                <span style={{ color: MUTED }}>— {x.note}</span>
              </li>
            ))}
          </ul>
          <Label>Kiro follow-up (separate from adoption)</Label>
          <ul style={{ paddingLeft: 18 }}>
            {d.adoption.kiroFollow.map((x, i) => (
              <li key={i}>
                <strong title={checkTitle(x.id)}>{x.id}</strong> {x.title}{" "}
                <span style={{ color: MUTED }}>— {x.note}</span>
              </li>
            ))}
          </ul>
          <Label>
            Construction phase notes (build/test not run; not part of the
            verdict)
          </Label>
          <ul style={{ paddingLeft: 18 }}>
            {d.adoption.construction.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      </details>
    </Section>
  );
}

// --- Live diagnosis entry ---------------------------------------------------

function DiscardControl({ onDiscard }: { onDiscard: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking)
    return <Btn onClick={() => setAsking(true)}>Discard live result</Btn>;
  return (
    <div
      role="group"
      aria-label="Confirm discard"
      style={{
        display: "flex",
        gap: 8,
        alignItems: "center",
        flexWrap: "wrap",
      }}
    >
      <span style={{ fontSize: 13 }}>
        Remove this live entry from the dashboard? Only the result record is
        removed: the patient repo, the copy directory and the Crew session are
        not touched.
      </span>
      <Btn
        onClick={() => {
          setAsking(false);
          onDiscard();
        }}
      >
        Confirm discard
      </Btn>
      <Btn onClick={() => setAsking(false)}>Cancel</Btn>
    </div>
  );
}

/**
 * "Copy as Markdown" / "Download .md" for the live entry (Issue #86): the core
 * live renderer, fed the session state this entry shows.
 */
function LiveExportActions({ s }: { s: LiveState }) {
  const [status, setStatus] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(renderLiveEntryMarkdown(s));
      setStatus("Copied as Markdown.");
    } catch (e) {
      setStatus(
        `Copy failed (${e instanceof Error ? e.message : String(e)}). Use Download .md instead.`,
      );
    }
  };
  const download = () => {
    try {
      const url = URL.createObjectURL(
        new Blob([renderLiveEntryMarkdown(s)], {
          type: "text/markdown;charset=utf-8",
        }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = liveMarkdownFileName(s);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      setStatus(`Downloaded ${a.download}.`);
    } catch (e) {
      setStatus(
        `Download failed (${e instanceof Error ? e.message : String(e)}).`,
      );
    }
  };
  return (
    <div
      role="group"
      aria-label="Export this live entry"
      data-testid="live-export-actions"
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 8,
        alignItems: "center",
      }}
    >
      <Btn onClick={() => void copy()}>Copy as Markdown</Btn>
      <Btn onClick={download}>Download .md</Btn>
      {status && (
        <span role="status" style={{ fontSize: 12.5, color: MUTED }}>
          {status}
        </span>
      )}
    </div>
  );
}

function LiveChip({ v }: { v: LiveEntryView }) {
  return (
    <span
      data-testid="live-chip"
      title="A diagnosis from a Live session started on this page, read from the command's own output."
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "2px 9px",
        borderRadius: 999,
        border: `1px solid ${TONES.green.border}`,
        background: TONES.green.bg,
        color: TONES.green.fg,
        fontSize: 12,
        fontWeight: 700,
        whiteSpace: "nowrap",
      }}
    >
      <span aria-hidden="true">●</span>
      Live · Gateway session{v.timestamp ? ` · ${v.timestamp}` : ""}
    </span>
  );
}

/** Where a diagnosis shown by LiveDiagnosisHero came from, when it is not the panel session. */
interface HeroOrigin {
  heading: string;
  chip: ReactNode;
  provenance: string;
}

function LiveDiagnosisHero({
  v,
  lt,
  origin,
}: {
  v: LiveEntryView;
  lt: LiveProps;
  origin?: HeroOrigin;
}) {
  const dx = v.diagnosis;
  if (!dx) return null;
  const a = liveAdoptionView(dx);
  const verdict = ADOPTION_VERDICT_VIEW[dx.verdictKey];
  const drivers = verdictDrivers(a);
  const kinds = barrierKindRows(dx);
  return (
    <>
      <section
        aria-labelledby="live-hero-title"
        style={{ marginBottom: 36 }}
        data-testid="live-verdict-hero"
      >
        <h2
          id="live-hero-title"
          style={{
            margin: "0 0 10px",
            fontSize: 13,
            fontWeight: 600,
            color: MUTED,
          }}
        >
          {origin ? origin.heading : "Live adoption verdict for"}{" "}
          <span style={{ color: "var(--text-strong, var(--text))" }}>
            {v.targetName}
          </span>{" "}
          <code style={{ fontFamily: MONO, fontSize: 12 }}>{v.targetPath}</code>
        </h2>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          {origin ? origin.chip : <LiveChip v={v} />}
          <span
            data-testid="baseline"
            style={{
              fontSize: 12.5,
              padding: "2px 9px",
              borderRadius: 999,
              border: `1px solid ${BORDER}`,
              background: "var(--bg-elevated)",
              fontFamily: MONO,
            }}
          >
            Baseline: AI-DLC {dx.baseline.version} / Target harness:{" "}
            {dx.baseline.harness}
          </span>
          {dx.provisional && <ProvisionalChip />}
        </div>
        <div className="wd-hero-grid">
          <StatCard
            className="wd-verdict"
            data-tone={verdict.tone}
            label="Adoption verdict"
            value={`${verdict.symbol} ${verdict.label}`}
            colorClass={STAT_COLOR[verdict.tone]}
            title={verdict.blurb}
          />
          <StatCard
            label="Barriers blocking adoption"
            value={dx.counts.total}
            colorClass={dx.counts.total > 0 ? STAT_COLOR.yellow : undefined}
          />
          <StatCard label="Auto-fixable" value={dx.counts.auto} />
          <StatCard label="Need human work" value={dx.counts.human} />
        </div>
        <Panel style={{ marginTop: 12 }}>
          <Label>
            Decided by ({drivers.length}
            {drivers.length === 1 ? " item" : " items"})
          </Label>
          {drivers.length === 0 ? (
            <p style={{ margin: 0, fontSize: 14 }}>
              No blocking barriers and nothing target-specific unconfirmed.
            </p>
          ) : (
            <ol className="wd-drivers">
              {drivers.map((x) =>
                x.kind === "barrier" ? (
                  <li key={x.key}>
                    <Pill tone="slate" title={checkTitle(x.id)}>
                      {x.id}
                    </Pill>
                    <RemediationPill r={x.remediation} />
                    <span>{x.title}</span>
                  </li>
                ) : (
                  <li key={x.key}>
                    <UnconfirmedPill />
                    <span>{x.title}</span>
                  </li>
                ),
              )}
            </ol>
          )}
          <Muted>{verdict.blurb}</Muted>
          <Muted>
            Provisional: static evaluation only. Nothing in the target was
            built, tested or run to reach this verdict.
          </Muted>
          <Muted testId="construction-note">{CONSTRUCTION_NOTE}</Muted>
          <p
            data-testid="live-provenance"
            style={{
              fontSize: 12.5,
              color: MUTED,
              margin: "12px 0 0",
              fontFamily: MONO,
            }}
          >
            {origin ? (
              origin.provenance
            ) : (
              <>
                Run by the {v.operator} · read from the treat command's own
                output · diagnosed {dx.generatedAt}
                {lt.state.slot ? ` · session ${lt.state.slot}` : ""}
              </>
            )}
          </p>
          {dx.aidlc.present ? (
            <Muted>
              AI-DLC found in target: {dx.aidlc.versions.join(", ")}
            </Muted>
          ) : (
            <Muted>No AI-DLC install found in the target.</Muted>
          )}
          <details style={{ marginTop: 12 }}>
            <summary>Why this verdict (engine reasons, as printed)</summary>
            <ul
              style={{
                fontSize: 13,
                color: TEXT,
                lineHeight: 1.6,
                paddingLeft: 18,
              }}
            >
              {dx.verdictReasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </details>
        </Panel>
      </section>
      <Section
        n={1}
        icon="barrier"
        title="What blocks adoption?"
        hint="Barriers from the live diagnosis, by check id and by who can fix them."
      >
        <Panel>
          <Label>Barriers by kind</Label>
          {kinds.length === 0 ? (
            <p style={{ margin: 0, fontSize: 14 }}>No barriers found.</p>
          ) : (
            <table className="wd-table" data-testid="live-barrier-kinds">
              <thead>
                <tr>
                  <th>Check</th>
                  <th>Barriers</th>
                  <th>Auto-fixable</th>
                  <th>Need human work</th>
                </tr>
              </thead>
              <tbody>
                {kinds.map((k) => (
                  <tr key={k.id}>
                    <td>
                      <Pill tone="slate" title={checkTitle(k.id)}>
                        {k.id}
                      </Pill>
                    </td>
                    <td className="wd-num">{k.count}</td>
                    <td className="wd-num">{k.auto}</td>
                    <td className="wd-num">{k.human}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
        <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
          {dx.barriers.map((b) => (
            <Panel key={b.key}>
              <div
                style={{
                  display: "flex",
                  gap: 8,
                  flexWrap: "wrap",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <Pill tone="slate" title={checkTitle(b.id)}>
                  {b.id}
                </Pill>
                <RemediationPill r={b.remediation} />
                {b.asset && (
                  <code
                    style={{ fontFamily: MONO, fontSize: 12, color: MUTED }}
                  >
                    {b.asset}
                  </code>
                )}
              </div>
              <p style={{ fontSize: 14, margin: 0, lineHeight: 1.5 }}>
                {b.title}
              </p>
            </Panel>
          ))}
        </div>
        <Muted>
          The live line carries no finding evidence. Run{" "}
          <code style={{ fontFamily: MONO }}>npm run evaluate</code> on the
          patient for file and line evidence.
        </Muted>
      </Section>
    </>
  );
}

function LiveEntry({ lt }: { lt: LiveProps }) {
  const v = liveEntryView(lt.state);
  const s = lt.state;
  return (
    <div data-testid="live-entry">
      <div
        style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <Muted style={{ margin: 0 }}>
          Live entry: run by the {v.operator} in a Kiro Crew session on the
          patient you name below. The built-in datasets are recorded examples
          and do not change.
        </Muted>
        {v.discardable && (
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <LiveExportActions s={s} />
            <DiscardControl onDiscard={() => lt.live.discard()} />
          </div>
        )}
      </div>
      {lt.bot && (
        <RegisterOffer
          bp={lt.bot}
          recorded={recordedImports(s)[0]}
          loadWatchHere
        />
      )}
      <LiveDiagnosisHero v={v} lt={lt} />
      {!v.diagnosis && v.relayedOnly && (
        <Note tone="gray">
          ○ Unverified (relayed): a diagnosis line appears only in the agent's
          reply, not in the command's own output. Its values are not shown.
        </Note>
      )}
      {!v.diagnosis && !v.relayedOnly && s.slot && (
        <Muted>Waiting for the session's diagnosis line.</Muted>
      )}
      {s.ignoredDiagnoses > 0 && (
        <Note tone="red">
          {s.ignoredDiagnoses} diagnosis line(s) were ignored: another schema
          version, a malformed line, or another patient than the one configured.
        </Note>
      )}
      <Section
        n={v.diagnosis ? 2 : 1}
        icon="try"
        title="Live session"
        hint="Start the session, follow its approvals, and see the measured result."
      >
        <LiveSection lt={lt} />
        {s.live && <LiveResultPanel r={s.live} />}
        {!s.live && s.relayed && <RelayedResultPanel r={s.relayed} />}
      </Section>
    </div>
  );
}

// --- Harness observation (issue 100; no "#": the color-literal test) -------

/** One recorded rule-effect experiment, shown exactly as recorded. */
function ObservationRecord({ e }: { e: ExperimentRecord }) {
  // Formatting only: the verdict and every number come from the record.
  const v = observationView(e);
  return (
    <Panel style={{ marginBottom: 14 }}>
      <div
        data-testid="observation-experiment"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <TrustBadge trust="recorded" />
        <code style={{ fontFamily: MONO, fontSize: 12.5 }}>
          {v.experimentId}
        </code>
        <span
          data-testid="observation-small-n"
          style={{
            fontSize: 12,
            padding: "2px 9px",
            borderRadius: 999,
            border: `1px dashed ${TONES.yellow.border}`,
            color: TONES.yellow.fg,
            fontWeight: 600,
          }}
        >
          Small-n demonstration of the mechanism: one rule, one toy project
        </span>
      </div>
      <table className="wd-table wd-delta" data-testid="observation-record">
        <tbody>
          <tr>
            <th scope="row">Rule</th>
            <td colSpan={4}>
              <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>
                {v.rule.text}
              </div>
              <Muted style={{ margin: "4px 0 0" }}>
                Placed in: {v.rule.placedIn} · checker{" "}
                <code style={{ fontFamily: MONO }}>{v.rule.checkerId}</code>
              </Muted>
            </td>
          </tr>
          <tr>
            <th scope="row">Frozen</th>
            <td colSpan={4}>
              <code style={{ fontFamily: MONO }}>{v.frozenAt}</code> · harness
              hash{" "}
              <code style={{ fontFamily: MONO }} title={v.harnessHash}>
                {v.harnessHashShort}
              </code>
            </td>
          </tr>
          <tr>
            <th scope="row">Measurement</th>
            <th className="wd-n">Opportunities</th>
            <th className="wd-n">Violations</th>
            <th className="wd-n">Compliance rate</th>
            <th>Measured retrospectively</th>
          </tr>
          {v.rows.map((r) => (
            <tr key={r.key} data-testid={`observation-${r.key}`}>
              <th scope="row">{r.label}</th>
              <td className="wd-n">{r.opportunities}</td>
              <td className="wd-n">{r.violations}</td>
              <td className="wd-n">{r.complianceRate}</td>
              <td>{r.measuredRetrospectively}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">Verdict</th>
            <td colSpan={4} data-testid="observation-verdict">
              <Pill tone={v.verdict.tone} symbol={v.verdict.symbol} big>
                {v.verdict.label}
              </Pill>
              <p
                data-testid="observation-reason"
                style={{ fontSize: 13.5, lineHeight: 1.55, margin: "10px 0 0" }}
              >
                {v.verdict.reason}
              </p>
              <Muted style={{ margin: "4px 0 0" }}>
                Recorded verdict <code>{v.verdict.value}</code>, computed{" "}
                {v.verdict.computedAt}. Shown as recorded, not recomputed here.
              </Muted>
            </td>
          </tr>
        </tbody>
      </table>
      <div
        className="wd-grid"
        style={{ marginTop: 14 }}
        data-testid="observation-per-file"
      >
        {v.rows.map((r) => (
          <div key={r.key}>
            <Label>{r.label}: per file</Label>
            <table className="wd-table wd-delta">
              <thead>
                <tr>
                  <th>Path</th>
                  <th className="wd-n">Opportunities</th>
                  <th className="wd-n">Violations</th>
                </tr>
              </thead>
              <tbody>
                {r.perFile.map((f) => (
                  <tr key={f.path}>
                    <td>
                      <code style={{ fontFamily: MONO }}>{f.path}</code>
                    </td>
                    <td className="wd-n">{f.opportunities}</td>
                    <td className="wd-n">{f.violations}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 14 }} data-testid="observation-honesty">
        <Label>Honesty note (as recorded)</Label>
        <p style={{ fontSize: 13.5, lineHeight: 1.55, margin: 0 }}>
          {v.honestyNote}
        </p>
      </div>
      <p
        data-testid="observation-provenance"
        style={{
          fontSize: 12.5,
          color: MUTED,
          margin: "12px 0 0",
          fontFamily: MONO,
        }}
      >
        {v.provenance}
      </p>
    </Panel>
  );
}

function HarnessObservationSection({
  experiments,
}: {
  experiments: ExperimentRecord[];
}) {
  return (
    <Section
      n={6}
      icon="observe"
      title="Harness observation (recorded experiment)"
      hint="A rule frozen into a project's harness, the code generated afterwards measured against it by a deterministic checker, and the recorded outcome. Static: recorded outside the app, not run here, and the same for every dataset."
    >
      {experiments.length === 0 && (
        <Panel style={{ marginBottom: 14 }}>
          <p style={{ margin: 0, fontSize: 14 }}>
            No recorded experiment is bundled with this build.
          </p>
        </Panel>
      )}
      {experiments.map((e) => (
        <ObservationRecord key={e.experimentId} e={e} />
      ))}
      <Muted>
        Live counterpart: a rule frozen on a watched live checkout is measured
        at each weekly Bot check-in and judged in the &quot;Harness observation
        (live)&quot; block of that project&apos;s Bot check-in view.
      </Muted>
      <Muted>
        Future work, not in this slice: repeated observation of the rule over
        time, probe tasks that exercise the rule on purpose, and sampled agent
        evaluation. This section shows one recorded experiment; it runs nothing.
      </Muted>
    </Section>
  );
}

// --- Export as Markdown (Issue #80) ----------------------------------------

/** "Copy as Markdown" / "Download .md": the core renderer, fed the data shown on this view. */
function ExportActions({
  d,
  live,
  relayed,
}: {
  d: Dataset;
  live?: LiveResult;
  relayed?: LiveResult;
}) {
  const [status, setStatus] = useState("");
  const markdown = () => renderDiagnosisMarkdown(d, { live, relayed });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(markdown());
      setStatus("Copied as Markdown.");
    } catch (e) {
      setStatus(
        `Copy failed (${e instanceof Error ? e.message : String(e)}). Use Download .md instead.`,
      );
    }
  };
  const download = () => {
    try {
      const url = URL.createObjectURL(
        new Blob([markdown()], { type: "text/markdown;charset=utf-8" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = markdownFileName(d, { live, relayed });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      setStatus(`Downloaded ${a.download}.`);
    } catch (e) {
      setStatus(
        `Download failed (${e instanceof Error ? e.message : String(e)}).`,
      );
    }
  };
  return (
    <div
      role="group"
      aria-label="Export this diagnosis"
      data-testid="export-actions"
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 8,
        alignItems: "center",
        margin: "12px 0 20px",
      }}
    >
      <Btn onClick={() => void copy()}>Copy as Markdown</Btn>
      <Btn onClick={download}>Download .md</Btn>
      <span role="status" style={{ fontSize: 12.5, color: MUTED }}>
        {status ||
          (live || relayed
            ? "Includes the live result shown below."
            : "Exports what this view shows.")}
      </span>
    </div>
  );
}

/**
 * The one pulldown of recorded results (issue 111; no "#": the color-literal test): the built-in datasets and
 * the imported projects with an adopted diagnosis. The Live session is not an
 * option (it is the separate button); while it is shown, the pulldown shows a
 * placeholder.
 */
function RecordedPulldown({
  options,
  value,
  onSelect,
}: {
  options: RecordedOption[];
  value: string;
  onSelect: (id: string) => void;
}) {
  const datasets = options.filter((o) => o.group === "dataset");
  const imports = options.filter((o) => o.group === "import");
  const checkins = options.filter((o) => o.group === "checkin");
  const item = (o: RecordedOption) => (
    <option key={o.value} value={o.value}>
      {o.label}
    </option>
  );
  return (
    <select
      aria-label="Recorded result"
      title="Recorded result: built-in datasets, imported projects with a diagnosis, and Bot check-ins. Each opens read-only."
      data-testid="recorded-pulldown"
      value={value}
      onChange={(e) => {
        if (e.target.value) onSelect(e.target.value);
      }}
      style={{
        maxWidth: 320,
        padding: "4px 8px",
        borderRadius: 8,
        border: `1px solid ${FIELD_BORDER}`,
        background: "var(--bg)",
        color: TEXT,
        fontSize: 13,
      }}
    >
      {value === "" && (
        <option value="" disabled>
          Recorded result…
        </option>
      )}
      <optgroup label="Built-in datasets">{datasets.map(item)}</optgroup>
      {imports.length > 0 && (
        <optgroup label="Imported projects">{imports.map(item)}</optgroup>
      )}
      {checkins.length > 0 && (
        <optgroup label="Bot check-ins">{checkins.map(item)}</optgroup>
      )}
    </select>
  );
}

/**
 * A Bot check-in from the ledger, read-only, through the live diagnosis view.
 * Its provenance is the Bot's weekly check-in (source: bot-checkin), never a
 * panel session. The project's other check-ins are listed above it.
 */
function CheckinView({
  entry,
  history,
  rules,
  live,
  probes,
  probeRun,
  lt,
  onSelect,
}: {
  entry: CheckinEntry;
  history: CheckinEntry[];
  rules?: RulesObservation;
  live: ExperimentRow[] | null;
  probes: Record<string, ProbeBlock>;
  /** The panel's probe-task run (S3b): the Run offer on each probe-task row. */
  probeRun?: ProbeRunProps;
  lt: LiveProps;
  onSelect: (id: string) => void;
}) {
  const dx = entry.diagnosis;
  const v: LiveEntryView = {
    ...liveEntryView(lt.state),
    targetName: dx.targetName,
    targetPath: dx.target,
    diagnosis: dx,
  };
  return (
    <div data-testid="recorded-checkin">
      <Muted style={{ margin: "0 0 16px" }}>
        Recorded result: {checkinLabel(entry)}. The wall-doctor Bot's weekly
        check-in diagnosed {dx.targetName} read-only and wrote this record to
        the check-in inbox on the Crew host; this dashboard adopted it from a
        listing. It did not come from a panel session. Read-only here.
      </Muted>
      <CheckinHistory
        history={history}
        rules={rules}
        live={live}
        probes={probes}
        probeRun={probeRun}
        currentId={entry.id}
        onSelect={onSelect}
      />
      <LiveDiagnosisHero
        v={v}
        lt={lt}
        origin={{
          heading: "Bot check-in adoption verdict for",
          chip: <BotCheckinChip e={entry} />,
          provenance: `Recorded by the wall-doctor Bot's weekly check-in (source: ${entry.source}), not a panel session · project key ${entry.projectKey} · diagnosed ${dx.generatedAt} · recorded ${entry.recordedAt}`,
        }}
      />
      {/* No watch or Delete controls here: their path would come from the
          inbox record, and inbox content never becomes a path a command
          runs on. They are on the import's own entry and the Live panel's
          import list, where the path is the page's own. */}
    </div>
  );
}

/** An imported project's recorded result: the adopted live entry, read-only. */
function RecordedImportView({
  r,
  lt,
  bp,
  onSelect,
}: {
  r: RecordedImport;
  lt: LiveProps;
  bp: BotProps;
  onSelect: (id: string) => void;
}) {
  const v: LiveEntryView = {
    ...liveEntryView(lt.state),
    targetName: r.name,
    targetPath: r.path,
    diagnosis: r.diagnosis,
  };
  const key = importProjectKey(r.path);
  const history =
    checkinProjects(bp.state.ledger).find((l) => l[0]!.projectKey === key) ??
    [];
  return (
    <div data-testid="recorded-import">
      <Muted style={{ margin: "0 0 16px" }}>
        Recorded result: the adopted Live session diagnosis of the imported
        project {r.name}. Read-only here. Run a new diagnosis or a treatment
        from the Live session button; Discard there removes this record.
      </Muted>
      <RegisterOffer bp={bp} recorded={r} />
      {history.length === 0 && (
        <Muted testId="checkin-history-none" style={{ margin: "0 0 16px" }}>
          No Bot check-ins for {r.name} in this dashboard yet. Once it is
          registered for Bot watch and the Bot has run its weekly check-in,
          Check for Bot results at the top brings them in, with their history
          here.
        </Muted>
      )}
      <CheckinHistory
        history={history}
        rules={rulesOf(bp.state.rules, key)}
        live={liveObservationRows(bp.state.experiments, key)}
        probes={probeBlocks(bp.state.probes, bp.state.experiments, key)}
        onSelect={onSelect}
      />
      <LiveDiagnosisHero v={v} lt={lt} />
      <ImportBotControls bp={bp} name={r.name} path={r.path} />
    </div>
  );
}

/** The checkout the Bot watch commands run in: the bound session's, the form draft's, or the detected one. */
function botAppDir(
  s: LiveState,
  draft: LiveConfig | null,
  checkout: CheckoutDetection,
): string {
  return (
    s.config?.appDir ||
    draft?.appDir.trim() ||
    (checkout.status === "found" ? checkout.path : "")
  );
}

export default function WallDoctor() {
  const [id, setId] = useState(DATASETS[0].id);
  // The Bot check-in ledger and the watch / delete runs (Issue 113).
  const bw = useBotWatch();
  // Kept here so the session survives switching datasets. The ledger cache is
  // read once the live entry has reattached.
  const lt = useLiveTreatment(bw.bot);
  const ledger = bw.state.ledger;
  const liveView = liveEntryView(lt.state);
  const sel = resolveSelection(id, DATASETS, lt.state, ledger);
  const onLive = sel.kind === "live";
  const d = sel.kind === "dataset" ? sel.dataset : DATASETS[0];
  // One listing for the Live panel's picker.
  const imp = useLiveImport();
  const checkout = useCheckoutDetection();
  const [draft] = useState(() => storageDraftStore(storageOrNull()));
  const bot: BotProps = {
    ...bw,
    appDir: botAppDir(lt.state, draft.load(), checkout),
    live: lt.state,
  };
  // The probe-task run (Issue 51, S3b): reattached from its saved record on
  // mount; every session it starts is a click in its panel or a probe row.
  const pr = useProbeRun();
  const probeRun: ProbeRunProps = {
    ...pr,
    bot,
    connected: lt.state.connection === "connected",
    area: imp.pickerState.list?.area ?? imp.state.imported?.area,
  };
  // A Delete whose result line was adopted: drop the project from the import
  // list and, when the live entry is that project, its recorded import entry.
  // (Its check-in entries left the ledger when the line was adopted.)
  const removal = bw.state.lastRemoval;
  const picker = imp.picker;
  const live = lt.live;
  useEffect(() => {
    if (!removal) return;
    const r = afterRemoval(
      removal,
      picker.getState().list,
      live.getState().config?.target,
    );
    if (r.list) picker.adopt(r.list);
    if (r.discardLive) live.discard();
  }, [removal, picker, live]);
  const [cards, setCards] = useState<HTMLDivElement | null>(null);
  const pastHero = useScrolledPast(cards);
  // Standard or Halloween (Issue 130); Halloween on first load.
  const [themeStore] = useState(() => storageThemeStore(storageOrNull()));
  const [theme, setTheme] = useState<ThemeName>(() => themeStore.load());
  const halloween = theme === "halloween";
  const pickTheme = (t: ThemeName) => {
    setTheme(t);
    themeStore.save(t);
  };
  return (
    <div
      className="wd-root"
      data-wd-theme={halloween ? "halloween" : undefined}
    >
      <style>{CSS}</style>
      <style>{THEME_CSS}</style>
      {/* Header: the title block on the first row and the dataset picker row
          always on its own row under it, at every width (never beside the
          title, so the SDK header's actions slot is not used). */}
      <div className="wd-header">
        {halloween && <HalloweenDecor />}
        <PageHeader
          title={
            halloween ? (
              <HalloweenTitle>AI-DLC Wall Doctor</HalloweenTitle>
            ) : (
              "AI-DLC Wall Doctor"
            )
          }
          subtitle={
            sel.kind === "live"
              ? `Live session${liveView.targetName ? ` on ${liveView.targetName}` : ""}: barriers, approvals, treatment.`
              : sel.kind === "import"
                ? `Recorded result for ${sel.entry.name}: barriers from its Live session diagnosis.`
                : sel.kind === "checkin"
                  ? `Bot check-in for ${sel.entry.diagnosis.targetName}: barriers from the Bot's weekly check-in.`
                  : `Built-in dataset: can ${d.targetName} adopt AI-DLC? To diagnose your own repository, open Live session.`
          }
        />
        <div
          className="wd-picker-row"
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              alignItems: "center",
            }}
            role="group"
            aria-label="Dataset"
          >
            <RecordedPulldown
              options={recordedOptions(DATASETS, lt.state, ledger)}
              value={pulldownValue(sel)}
              onSelect={setId}
            />
            <Btn onClick={() => setId(LIVE_ENTRY_ID)} disabled={onLive}>
              {liveView.tabLabel}
            </Btn>
          </div>
          {/* The theme toggle sits at the end of the picker row (Issue 130). */}
          <ThemeToggle theme={theme} onChange={pickTheme} />
        </div>
      </div>
      <div
        className="px-6 pb-8 overflow-y-auto flex-1 min-h-0"
        style={{ maxWidth: 1100 }}
      >
        <BotResultsBar
          bp={bot}
          connected={lt.state.connection === "connected"}
        />
        <ProbeRunPanel p={probeRun} />
        {/* A Delete started on the recorded import view drops that view when
            its result lands (the page falls back to a built-in dataset), so
            its outcome is confirmed here, where no Bot watch and Delete
            section is shown (Issue 139). */}
        {removal && (sel.kind === "dataset" || sel.kind === "checkin") && (
          <Panel style={{ marginBottom: 16 }}>
            <Label>Imported project deleted</Label>
            <BotRunsPanel bp={bot} appDir={bot.appDir} />
          </Panel>
        )}
        {sel.kind === "live" ? (
          <LiveEntry lt={{ ...lt, imp, bot }} />
        ) : sel.kind === "import" ? (
          <RecordedImportView
            key={sel.entry.id}
            r={sel.entry}
            lt={lt}
            bp={bot}
            onSelect={setId}
          />
        ) : sel.kind === "checkin" ? (
          <CheckinView
            key={sel.entry.id}
            entry={sel.entry}
            history={sel.history}
            rules={rulesOf(bw.state.rules, sel.entry.projectKey)}
            live={liveObservationRows(
              bw.state.experiments,
              sel.entry.projectKey,
            )}
            probes={probeBlocks(
              bw.state.probes,
              bw.state.experiments,
              sel.entry.projectKey,
              panelRunRef(pr.state),
            )}
            probeRun={probeRun}
            lt={lt}
            onSelect={setId}
          />
        ) : (
          <>
            <MiniVerdictBar d={d} visible={pastHero} />
            <div key={d.id}>
              <ExportActions d={d} />
              <VerdictHero d={d} onCards={setCards} />
              {/* Live proposals belong to the Live session entry, not to a built-in dataset. */}
              <Glossary d={d} live={[]} />
              <BlockersSection d={d} />
              <AssetsSection d={d} />
              <TrySection d={d} lt={lt} />
              <ResultSection d={d} />
              <ReferenceSection d={d} />
            </div>
            <HarnessObservationSection experiments={EXPERIMENTS} />
          </>
        )}
      </div>
    </div>
  );
}
