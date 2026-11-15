import { useState, type CSSProperties, type ReactNode } from "react";
import { Btn, PageHeader } from "@kirocrew/app-sdk/ui";
import { DATASETS } from "./data/dashboard-data";
import { AXIS_KEYS, AXIS_LABELS, type Dataset, type Score } from "./data/types";

const NO_MATERIAL = "no material (excluded)";

// Design tokens. One accent (indigo) for chrome and emphasis; status colors are
// reserved for meaning (green/yellow/red/gray) so the two never compete.
const ACCENT = "#818cf8";
const SURFACE = "#111114";
const BORDER = "rgba(255,255,255,.08)";
const TEXT = "#ededef";
const MUTED = "#8b8b94";
const FONT =
  'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

type Tone = "green" | "gray" | "red" | "yellow" | "slate";

const TONES: Record<Tone, { fg: string; bg: string; border: string }> = {
  green: {
    fg: "#4ade80",
    bg: "rgba(74,222,128,.10)",
    border: "rgba(74,222,128,.35)",
  },
  gray: {
    fg: "#a1a1aa",
    bg: "rgba(161,161,170,.10)",
    border: "rgba(161,161,170,.30)",
  },
  red: {
    fg: "#f87171",
    bg: "rgba(248,113,113,.10)",
    border: "rgba(248,113,113,.35)",
  },
  yellow: {
    fg: "#facc15",
    bg: "rgba(250,204,21,.10)",
    border: "rgba(250,204,21,.35)",
  },
  slate: {
    fg: "#94a3b8",
    bg: "rgba(148,163,184,.10)",
    border: "rgba(148,163,184,.30)",
  },
};

const BAR_GRADIENTS: Record<"green" | "yellow" | "red", string> = {
  green: "linear-gradient(90deg,#16a34a,#4ade80)",
  yellow: "linear-gradient(90deg,#ca8a04,#facc15)",
  red: "linear-gradient(90deg,#dc2626,#f87171)",
};

// Hover and focus states cannot be written inline, so a few scoped classes live here.
const CSS = `
.wd-root{font-family:${FONT};color:${TEXT};-webkit-font-smoothing:antialiased;
  background:radial-gradient(900px 360px at 12% -80px,rgba(129,140,248,.14),transparent 70%),#09090b;
  min-height:100%;}
.wd-card{background:${SURFACE};border:1px solid ${BORDER};border-radius:14px;padding:18px;
  box-shadow:0 1px 0 rgba(255,255,255,.04) inset,0 8px 24px rgba(0,0,0,.35);
  transition:border-color .15s ease,transform .15s ease;}
.wd-card:hover{border-color:rgba(255,255,255,.16);}
.wd-num{font-variant-numeric:tabular-nums;letter-spacing:-.02em;}
.wd-step{position:relative;}
@media (prefers-reduced-motion:reduce){.wd-card{transition:none;}}
`;

/** Pill-shaped status badge. Colors are inline so they do not depend on host CSS. */
function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  const c = TONES[tone];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "3px 10px",
        borderRadius: 999,
        border: `1px solid ${c.border}`,
        background: c.bg,
        color: c.fg,
        fontSize: 12,
        fontWeight: 600,
        lineHeight: 1.4,
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: 999,
          background: c.fg,
        }}
      />
      {children}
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

function Muted({ children }: { children: ReactNode }) {
  return (
    <p
      style={{ fontSize: 13, lineHeight: 1.5, color: MUTED, margin: "6px 0 0" }}
    >
      {children}
    </p>
  );
}

const VERDICT_TONE: Record<string, Tone> = {
  ready: "green",
  "partial adoption": "yellow",
  "too early": "red",
  "cannot judge": "gray",
};

function show(score: Score | undefined): string {
  if (score === undefined) return "—";
  return score === null ? NO_MATERIAL : String(score);
}

function scoreTone(score: number): "green" | "yellow" | "red" {
  if (score >= 70) return "green";
  if (score >= 40) return "yellow";
  return "red";
}

function SectionHeading({
  n,
  question,
  hint,
}: {
  n: number;
  question: string;
  hint: string;
}) {
  return (
    <div style={{ margin: "44px 0 16px", display: "flex", gap: 12 }}>
      <div
        aria-hidden
        style={{
          flex: "none",
          width: 26,
          height: 26,
          borderRadius: 8,
          background: "rgba(129,140,248,.14)",
          border: "1px solid rgba(129,140,248,.4)",
          color: ACCENT,
          fontSize: 13,
          fontWeight: 700,
          display: "grid",
          placeItems: "center",
        }}
      >
        {n}
      </div>
      <div>
        <h2
          style={{
            fontSize: 20,
            fontWeight: 650,
            letterSpacing: "-.02em",
            margin: 0,
            lineHeight: 1.25,
          }}
        >
          {question}
        </h2>
        <Muted>{hint}</Muted>
      </div>
    </div>
  );
}

const GRID: CSSProperties = {
  display: "grid",
  gap: 16,
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
};

// Inline SVG icons (no icon dependency).
const ICON_PATHS: Record<string, string> = {
  search: "M11 19a8 8 0 1 1 5.3-14M21 21l-4.3-4.3",
  check: "M20 6 9 17l-5-5",
  copy: "M9 9h11v11H9zM5 15V5a1 1 0 0 1 1-1h10",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
};

function Icon({ name }: { name: keyof typeof ICON_PATHS }) {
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
      aria-hidden
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

const FLOW = [
  ["search", "Diagnose", "Find why the project died, read-only."],
  ["check", "Approve", "A human approves each treatment."],
  ["copy", "Treat a copy", "Fixes touch a copy, never the original."],
  ["chart", "Prove", "Measured Before/After shows if it revived."],
] as const;

function Hero() {
  return (
    <div style={{ padding: "8px 0 4px" }}>
      <div
        style={{
          fontSize: 28,
          fontWeight: 700,
          letterSpacing: "-.03em",
          lineHeight: 1.2,
          maxWidth: 720,
        }}
      >
        Find out why your Kiro project died.{" "}
        <span style={{ color: ACCENT }}>
          Revive it only with your approval.
        </span>
      </div>
      <Muted>
        Diagnose the cause, approve the treatment, apply it to a copy, and check
        the result with measured Before/After.
      </Muted>
      <div style={{ ...GRID, marginTop: 20 }}>
        {FLOW.map(([icon, title, text], i) => (
          <div
            key={title}
            className="wd-card wd-step"
            style={{ padding: 14, display: "flex", gap: 12 }}
          >
            <div
              style={{
                flex: "none",
                width: 34,
                height: 34,
                borderRadius: 10,
                display: "grid",
                placeItems: "center",
                color: ACCENT,
                background: "rgba(129,140,248,.12)",
              }}
            >
              <Icon name={icon} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: MUTED, fontWeight: 600 }}>
                STEP {i + 1}
              </div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{title}</div>
              <div style={{ fontSize: 12.5, color: MUTED, lineHeight: 1.45 }}>
                {text}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function treatmentState(d: Dataset): { tone: Tone; label: string } {
  if (!d.treatment) return { tone: "gray", label: "Untreated" };
  return d.treatment.revival.verified
    ? { tone: "green", label: "Revival verified" }
    : { tone: "gray", label: "NOT verified" };
}

function PatientSummary({ d }: { d: Dataset }) {
  const ts = treatmentState(d);
  return (
    <Panel>
      <div style={{ fontSize: 22, fontWeight: 650, letterSpacing: "-.02em" }}>
        {d.targetName}
      </div>
      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          margin: "12px 0 10px",
        }}
      >
        <Pill tone={d.counts.death > 0 ? "red" : "green"}>
          {d.counts.death} death cause{d.counts.death === 1 ? "" : "s"}
        </Pill>
        <Pill tone={VERDICT_TONE[d.verdict] ?? "gray"}>
          Verdict: {d.verdict}
        </Pill>
        <Pill tone={ts.tone}>Treatment: {ts.label}</Pill>
      </div>
      <Muted>{d.meta.join(" · ")}</Muted>
    </Panel>
  );
}

function Findings({ d }: { d: Dataset }) {
  const rows: [string, number, Tone][] = [
    ["Death cause", d.counts.death, "red"],
    ["Sign", d.counts.sign, "yellow"],
    ["Info", d.counts.info, "slate"],
    ["No material", d.counts.noMaterial, "gray"],
  ];
  return (
    <div style={GRID}>
      <Panel>
        <Label>Findings</Label>
        {rows.map(([label, n, tone]) => (
          <div
            key={label}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "6px 0",
            }}
          >
            <Pill tone={tone}>{label}</Pill>
            <span className="wd-num" style={{ fontSize: 22, fontWeight: 700 }}>
              {n}
            </span>
          </div>
        ))}
        <Muted>Duplicates excluded from scores: {d.excluded}</Muted>
      </Panel>
      <Panel>
        <Label>Verdict</Label>
        <div style={{ margin: "4px 0 12px" }}>
          <Pill tone={VERDICT_TONE[d.verdict] ?? "gray"}>{d.verdict}</Pill>
        </div>
        {d.migrationDifficulty && (
          <div style={{ fontSize: 13, color: MUTED }}>
            Migration difficulty{" "}
            <Pill tone="slate">{d.migrationDifficulty}</Pill>
          </div>
        )}
      </Panel>
    </div>
  );
}

function Bar({ value }: { value: Score | undefined }) {
  if (value === undefined || value === null) {
    return (
      <div style={{ fontSize: 13, color: MUTED }}>
        {value === null ? NO_MATERIAL : "— (not re-measured)"}
      </div>
    );
  }
  const pct = Math.max(0, Math.min(100, value));
  const tone = scoreTone(value);
  return (
    <div
      style={{ display: "flex", alignItems: "center", gap: 12 }}
      role="img"
      aria-label={`${value} out of 100`}
    >
      <span
        className="wd-num"
        style={{
          fontSize: 30,
          fontWeight: 700,
          minWidth: 52,
          color: TONES[tone].fg,
        }}
      >
        {value}
      </span>
      <div
        style={{
          flex: 1,
          height: 8,
          borderRadius: 999,
          background: "rgba(255,255,255,.07)",
          boxShadow: "inset 0 1px 2px rgba(0,0,0,.5)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            borderRadius: 999,
            background: BAR_GRADIENTS[tone],
            boxShadow: `0 0 10px ${TONES[tone].border}`,
          }}
        />
      </div>
    </div>
  );
}

function ScoreCards({ d, approved }: { d: Dataset; approved: boolean }) {
  const after = approved ? d.treatment?.after.scores : undefined;
  return (
    <div style={GRID}>
      {AXIS_KEYS.map((axis) => (
        <Panel key={axis}>
          <Label>{AXIS_LABELS[axis]}</Label>
          <div style={{ fontSize: 11, color: MUTED, marginBottom: 4 }}>
            Before
          </div>
          <Bar value={d.scores[axis]} />
          {after && (
            <>
              <div style={{ fontSize: 11, color: MUTED, margin: "12px 0 4px" }}>
                After
              </div>
              <Bar value={axis in after ? after[axis] : undefined} />
            </>
          )}
        </Panel>
      ))}
    </div>
  );
}

function Compare({
  label,
  before,
  after,
}: {
  label: string;
  before: string;
  after: string;
}) {
  const changed = before !== after;
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1.2fr 1fr 1fr",
        gap: 12,
        padding: "12px 0",
        borderTop: `1px solid ${BORDER}`,
        alignItems: "center",
      }}
    >
      <span style={{ fontSize: 13, color: MUTED }}>{label}</span>
      <span className="wd-num" style={{ fontSize: 18, color: MUTED }}>
        {before}
      </span>
      <span
        className="wd-num"
        style={{
          fontSize: 18,
          fontWeight: 700,
          color: changed ? TONES.green.fg : TEXT,
        }}
      >
        {changed ? "→ " : ""}
        {after}
        {changed ? "" : " (unchanged)"}
      </span>
    </div>
  );
}

function AfterPanel({ d }: { d: Dataset }) {
  const t = d.treatment;
  if (!t) return null;
  const a = t.after;
  const ok = t.revival.verified;
  return (
    <Panel
      style={{
        borderColor: ok ? TONES.green.border : TONES.gray.border,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 14,
        }}
      >
        <Label>Before vs After · measured on a copy (demo display)</Label>
        <Pill tone={ok ? "green" : "gray"}>
          {ok ? "Revival verified" : "NOT verified"}
        </Pill>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.2fr 1fr 1fr",
          gap: 12,
          paddingBottom: 8,
        }}
      >
        <span style={{ fontSize: 11, color: MUTED }}>METRIC</span>
        <span style={{ fontSize: 11, color: MUTED }}>BEFORE</span>
        <span style={{ fontSize: 11, color: MUTED }}>AFTER</span>
      </div>
      <Compare
        label="Build exit code"
        before={String(a.build.before)}
        after={String(a.build.after)}
      />
      <Compare
        label="Test exit code"
        before={String(a.test.before)}
        after={String(a.test.after)}
      />
      <Compare
        label="Conventions score"
        before={show(d.scores.conventions)}
        after={show(a.scores.conventions)}
      />
      <Compare label="Verdict" before={d.verdict} after={a.verdict} />
      <Compare
        label="Death causes"
        before={String(d.counts.death)}
        after={String(a.deathCount)}
      />
      <Muted>{t.revival.note}</Muted>
    </Panel>
  );
}

function Proposals({
  d,
  approved,
  setApproved,
}: {
  d: Dataset;
  approved: Record<string, boolean>;
  setApproved: (
    f: (s: Record<string, boolean>) => Record<string, boolean>,
  ) => void;
}) {
  const t = d.treatment;
  if (!t) {
    return (
      <Panel>
        <Muted>
          No treatment has been proposed for this target. Nothing can be
          approved or applied.
        </Muted>
      </Panel>
    );
  }
  const allApproved = t.proposals.every((p) => approved[p.id]);
  return (
    <Panel>
      {t.proposals.map((p, i) => (
        <div
          key={p.id}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "12px 0",
            borderTop: i === 0 ? "none" : `1px solid ${BORDER}`,
          }}
        >
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>
              <span style={{ color: ACCENT }}>{p.id}</span> {p.name}
            </div>
            <Muted>{p.detail}</Muted>
          </div>
          {approved[p.id] ? (
            <Pill tone="green">Approved (demo display)</Pill>
          ) : (
            <Btn onClick={() => setApproved((s) => ({ ...s, [p.id]: true }))}>
              Approve
            </Btn>
          )}
        </div>
      ))}
      {!allApproved && (
        <Muted>
          Approve all proposals to show the measured Before/After below. (Local
          state only; no Gateway call.)
        </Muted>
      )}
    </Panel>
  );
}

function Outcome({ d, allApproved }: { d: Dataset; allApproved: boolean }) {
  const t = d.treatment;
  if (!t) {
    return (
      <Panel>
        <Muted>Not treated, so there is nothing to compare yet.</Muted>
      </Panel>
    );
  }
  if (!allApproved) {
    return (
      <Panel>
        <Pill tone="gray">Pending</Pill>
        <Muted>The comparison is shown once every proposal is approved.</Muted>
      </Panel>
    );
  }
  return <AfterPanel d={d} />;
}

export default function WallDoctor() {
  const [id, setId] = useState(DATASETS[0].id);
  const [approved, setApproved] = useState<Record<string, boolean>>({});
  const d = DATASETS.find((x) => x.id === id) ?? DATASETS[0];
  const allApproved = d.treatment
    ? d.treatment.proposals.every((p) => approved[`${d.id}:${p.id}`])
    : false;
  // Approval state is kept per target so switching tabs never leaks it.
  const scoped = Object.fromEntries(
    Object.entries(approved)
      .filter(([k]) => k.startsWith(`${d.id}:`))
      .map(([k]) => [k.slice(d.id.length + 1), true]),
  );
  const setScoped = (
    f: (s: Record<string, boolean>) => Record<string, boolean>,
  ) =>
    setApproved((all) => {
      const next = f(scoped);
      const others = Object.fromEntries(
        Object.entries(all).filter(([k]) => !k.startsWith(`${d.id}:`)),
      );
      return {
        ...others,
        ...Object.fromEntries(
          Object.entries(next).map(([k, v]) => [`${d.id}:${k}`, v]),
        ),
      };
    });
  return (
    <>
      <PageHeader
        title="AI-DLC Wall Doctor"
        subtitle="Diagnose why a Kiro project died, approve the treatment, prove the revival."
      />
      <div className="px-6 pb-8 overflow-y-auto flex-1 min-h-0">
        <style>{CSS}</style>
        <div
          className="wd-root"
          style={{ padding: "24px 20px 48px", borderRadius: 16 }}
        >
          <Hero />

          <SectionHeading
            n={1}
            question="What is this patient?"
            hint="Which project you are looking at and its current state. Pick a target."
          />
          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              marginBottom: 16,
            }}
            role="tablist"
          >
            {DATASETS.map((x) => (
              <Btn
                key={x.id}
                onClick={() => setId(x.id)}
                disabled={x.id === id}
              >
                {x.tabLabel}
              </Btn>
            ))}
          </div>
          <PatientSummary d={d} />
          <p
            style={{ fontSize: 12, color: MUTED, margin: "10px 2px 0" }}
            data-testid="measurement"
          >
            Measured: {d.measurement.generatedAt} · engine commit{" "}
            {d.measurement.engineCommit} · target commit{" "}
            {d.measurement.targetCommit}
          </p>

          <SectionHeading
            n={2}
            question="Why did it die?"
            hint="Findings by severity: death causes are the strongest evidence of why work stalled, signs are weaker hints."
          />
          <Findings d={d} />
          {d.notes && (
            <div style={{ marginTop: 16 }}>
              <Panel>
                <Label>Notes</Label>
                {d.notes.map((n) => (
                  <p
                    key={n}
                    style={{ fontSize: 13, lineHeight: 1.5, margin: "4px 0" }}
                  >
                    ⚠ {n}
                  </p>
                ))}
              </Panel>
            </div>
          )}

          <SectionHeading
            n={3}
            question="How strong is the harness?"
            hint="Measured maturity on five axes, 0–100 (higher is healthier). Axes with no material are excluded, not scored zero. Use this to decide whether reviving is worth the investment."
          />
          <ScoreCards d={d} approved={allApproved} />

          <SectionHeading
            n={4}
            question="What can be done?"
            hint="Proposed fixes. They run on a copy only, and nothing happens until a human approves each one."
          />
          <Proposals d={d} approved={scoped} setApproved={setScoped} />

          <SectionHeading
            n={5}
            question="Did the treatment work?"
            hint="Measured Before/After on the copy, with an honest verified / NOT verified verdict."
          />
          <Outcome d={d} allApproved={allApproved} />
        </div>
      </div>
    </>
  );
}
