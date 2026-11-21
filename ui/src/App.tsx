import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useAppApi, useAppEvents, type AppApiClient } from "@kirocrew/app-sdk";
import { Btn, PageHeader } from "@kirocrew/app-sdk/ui";
import { DATASETS } from "./data/dashboard-data";
import { createGateway } from "./gateway";
import {
  LIVE_DATASET_ID,
  createLiveTreatment,
  validateConfig,
  type LiveConfig,
  type LiveResult,
  type LiveState,
  type LiveTreatment,
  type PendingView,
} from "./live-treatment";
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
  type FindingEvidence,
  type Score,
} from "./data/types";
import {
  ADOPTION_VERDICT_VIEW,
  DIRECTION_TONE,
  DIRECTION_WORD,
  REMEDIATION_VIEW,
  classCounts,
  countDirection,
  evidenceFor,
  evidenceLocation,
  outOfScopeCount,
  exitDirection,
  scoreBarLabel,
  scoreDirection,
  scoreTone,
  verdictDirection,
  type Direction,
  type Tone,
} from "./view";

const NO_MATERIAL = "no material (excluded)";

// Design tokens. One accent (indigo) for chrome; status colors only carry meaning.
const SURFACE = "#111114";
const BORDER = "rgba(255,255,255,.08)";
const TEXT = "#ededef";
const MUTED = "#8b8b94";
const FONT =
  'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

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

const BAR_GRADIENTS: Record<"green" | "yellow" | "red" | "gray", string> = {
  green: "linear-gradient(90deg,#16a34a,#4ade80)",
  yellow: "linear-gradient(90deg,#ca8a04,#facc15)",
  red: "linear-gradient(90deg,#dc2626,#f87171)",
  gray: "linear-gradient(90deg,#52525b,#a1a1aa)",
};

const CSS = `
.wd-root{font-family:${FONT};color:${TEXT};-webkit-font-smoothing:antialiased;
  background:radial-gradient(900px 360px at 12% -80px,rgba(129,140,248,.14),transparent 70%),#09090b;
  min-height:100%;}
.wd-card{background:${SURFACE};border:1px solid ${BORDER};border-radius:14px;padding:18px;
  box-shadow:0 1px 0 rgba(255,255,255,.04) inset,0 8px 24px rgba(0,0,0,.35);}
.wd-num{font-variant-numeric:tabular-nums;letter-spacing:-.02em;}
.wd-grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));}
.wd-scroll{max-height:380px;overflow:auto;border:1px solid ${BORDER};border-radius:10px;}
.wd-table{width:100%;border-collapse:collapse;font-size:12.5px;}
.wd-table th{position:sticky;top:0;background:#16161a;text-align:left;font-size:11px;
  letter-spacing:.05em;text-transform:uppercase;color:${MUTED};padding:8px 10px;}
.wd-table td{padding:7px 10px;border-top:1px solid ${BORDER};vertical-align:top;}
.wd-root details>summary{cursor:pointer;color:${MUTED};font-size:13px;}
.wd-root details>summary:focus-visible,.wd-root button:focus-visible{outline:2px solid #818cf8;outline-offset:2px;}
`;

function Pill({
  tone,
  children,
  big,
}: {
  tone: Tone;
  children: ReactNode;
  big?: boolean;
}) {
  const c = TONES[tone];
  return (
    <span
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
      <span
        aria-hidden="true"
        style={{
          width: big ? 9 : 6,
          height: big ? 9 : 6,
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

function Muted({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <p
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
  project: "M3 7l9-4 9 4-9 4-9-4zM3 12l9 4 9-4M3 17l9 4 9-4",
  barrier: "M12 3l9 16H3L12 3zM12 10v4M12 17h.01",
  assets: "M4 4h16v16H4zM4 10h16M10 10v10",
  try: "M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3",
  result: "M5 12l5 5 9-10",
  ref: "M4 19V5M4 19h16M8 15v-4M12 15V8M16 15v-6",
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
          color: "#a5b4fc",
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

function show(score: Score | undefined): string {
  if (score === undefined) return "—";
  return score === null ? NO_MATERIAL : String(score);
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

// --- 1. What is this project? ---------------------------------------------

function ProjectSection({ d }: { d: Dataset }) {
  const a = d.adoption;
  const v = ADOPTION_VERDICT_VIEW[a.verdictKey];
  return (
    <Section
      n={1}
      icon="project"
      title="What is this project?"
      hint="Which project, measured when, against which baseline, and whether it can adopt AI-DLC."
    >
      <Panel style={{ borderColor: TONES[v.tone].border }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 24,
            alignItems: "flex-start",
            justifyContent: "space-between",
          }}
        >
          <div style={{ minWidth: 240 }}>
            <Label>Dataset</Label>
            <div
              style={{ fontSize: 24, fontWeight: 700, letterSpacing: "-.02em" }}
            >
              {d.targetName}
            </div>
            <Muted>{d.meta.join(" · ")}</Muted>
            <p
              data-testid="measurement"
              style={{
                fontSize: 12.5,
                color: MUTED,
                margin: "12px 0 0",
                fontFamily: MONO,
              }}
            >
              Measured: {d.measurement.generatedAt} · engine commit{" "}
              {d.measurement.engineCommit} · target commit{" "}
              {d.measurement.targetCommit}
            </p>
            <p
              data-testid="baseline"
              style={{ fontSize: 13.5, margin: "6px 0 0" }}
            >
              Baseline: AI-DLC {a.baseline.version} / Target harness:{" "}
              {a.baseline.harness}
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
          </div>
          <div style={{ minWidth: 240 }}>
            <Label>Adoption verdict</Label>
            <Pill tone={v.tone} big>
              {v.label}
            </Pill>
            <Muted>{v.blurb}</Muted>
            {a.provisional && (
              <p
                data-testid="provisional"
                style={{
                  fontSize: 12.5,
                  margin: "10px 0 0",
                  padding: "6px 10px",
                  borderRadius: 8,
                  background: TONES.yellow.bg,
                  border: `1px solid ${TONES.yellow.border}`,
                  color: TONES.yellow.fg,
                }}
              >
                Provisional: static evaluation only. Nothing in the target was
                built, tested or run.
              </p>
            )}
          </div>
        </div>
        <div
          className="wd-grid"
          style={{
            marginTop: 20,
            gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))",
          }}
        >
          <Stat
            value={a.counts.total}
            label="barriers"
            tone={a.counts.total > 0 ? "yellow" : "green"}
          />
          <Stat value={a.counts.auto} label="auto-fixable" />
          <Stat value={a.counts.human} label="need human judgment" />
          <Stat
            value={a.counts.unconfirmedTarget}
            label="target-specific unconfirmed"
          />
        </div>
        <details style={{ marginTop: 16 }}>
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
    </Section>
  );
}

// --- 2. What blocks adoption? ---------------------------------------------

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
            <code style={{ fontFamily: MONO, color: "#a5b4fc" }}>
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
  const r = REMEDIATION_VIEW[b.remediation];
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
        <Pill tone="slate">{b.id}</Pill>
        <Pill tone={r.tone}>{r.label}</Pill>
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
      n={2}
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

// --- 3. What happens to its assets? ---------------------------------------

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
      <td>{x.kind}</td>
      <td>{x.receptacle}</td>
      <td>{x.state}</td>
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

function AssetsSection({ d }: { d: Dataset }) {
  const a = d.adoption;
  const counts = classCounts(a.inventory);
  const inScope = a.inventory.filter((x) => !x.outOfScope);
  return (
    <Section
      n={3}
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

// --- 4. What can be tried? / 5. Did it work? --------------------------------

// --- Live treatment through the Gateway ------------------------------------

/** `useAppApi()`, or null when this host has no scoped client for the page. */
function useApiOrNull(): AppApiClient | null {
  try {
    return useAppApi();
  } catch {
    return null;
  }
}

function useLiveTreatment(): { live: LiveTreatment; state: LiveState } {
  const api = useApiOrNull();
  const [live] = useState(() =>
    createLiveTreatment(api ? createGateway(api) : null),
  );
  const state = useSyncExternalStore(
    live.subscribe,
    live.getState,
    live.getState,
  );
  const refresh = useCallback(() => {
    void live.refresh();
  }, [live]);
  useEffect(() => {
    void live.connect();
  }, [live]);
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
          border: `1px solid ${BORDER}`,
          background: "#0c0c0f",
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
          {p.approval.tool}
        </Pill>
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
      {!p.command.approvable && (
        <Note tone="red">
          Approve is not offered here: {p.command.reason}. Reject it, or decide
          in the Crew chat.
        </Note>
      )}
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <Btn
          onClick={() => void live.approve(p.key)}
          disabled={busy || !p.command.approvable}
        >
          Approve
        </Btn>
        <Btn onClick={() => void live.reject(p.key)} disabled={busy}>
          Reject
        </Btn>
      </div>
    </Panel>
  );
}

function GatewayPanel({
  state,
  live,
}: {
  state: LiveState;
  live: LiveTreatment;
}) {
  const [cfg, setCfg] = useState<LiveConfig>({
    appDir: "",
    target: "",
    copyDir: "",
  });
  const errors = validateConfig(cfg);
  const filled = cfg.appDir && cfg.target && cfg.copyDir;
  return (
    <Panel style={{ marginTop: 14 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <Pill tone="green">Gateway connected</Pill>
        <Label>Live treatment (Kiro Crew)</Label>
      </div>
      <Muted>
        Starts a diagnostician session that diagnoses the patient read-only and
        proposes treatments. Every command it wants to run waits here for your
        decision. Approved treatments run only in the copy directory. The
        Gateway approval mode must be interactive; this page does not change it.
      </Muted>
      <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
        <PathField
          label="Wall Doctor checkout on the Crew host"
          placeholder="/path/to/kiro-crew-aidlc-wall-doctor"
          value={cfg.appDir}
          onChange={(appDir) => setCfg({ ...cfg, appDir })}
        />
        <PathField
          label="Patient repo (read-only, never modified)"
          placeholder="/path/to/dead-memo-cli"
          value={cfg.target}
          onChange={(target) => setCfg({ ...cfg, target })}
        />
        <PathField
          label="Copy directory (empty or new; treatments run only here)"
          placeholder="/tmp/wall-doctor-dead-memo-cli-copy"
          value={cfg.copyDir}
          onChange={(copyDir) => setCfg({ ...cfg, copyDir })}
        />
      </div>
      {filled && errors.length > 0 && (
        <Note tone="red">{errors.join(". ")}</Note>
      )}
      <div style={{ marginTop: 12 }}>
        <Btn
          onClick={() => void live.start(cfg)}
          disabled={!filled || errors.length > 0 || state.phase === "starting"}
        >
          {state.phase === "active"
            ? "Start a new session"
            : "Start diagnostician session"}
        </Btn>
      </div>
      {state.slot && (
        <Muted style={{ fontFamily: MONO, fontSize: 12 }}>
          Session: {state.slot}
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
            <Muted style={{ marginTop: 0 }}>
              Nothing is waiting. The agent may still be working.
            </Muted>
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
        nothing runs. Section 5 shows the recorded result.
        {reason ? ` Reason: ${reason}` : ""}
      </Muted>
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

function LiveSection({ d, lt }: { d: Dataset; lt: LiveProps }) {
  const s = lt.state;
  if (s.connection === "checking")
    return <Muted style={{ marginTop: 14 }}>Checking the Gateway…</Muted>;
  if (s.connection === "unavailable")
    return <LocalApprovalPanel d={d} reason={s.connectionError} />;
  return <GatewayPanel state={s} live={lt.live} />;
}

interface LiveProps {
  live: LiveTreatment;
  state: LiveState;
}

function TrySection({ d, lt }: { d: Dataset; lt?: LiveProps }) {
  const t = d.treatment;
  return (
    <Section
      n={4}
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
                <Pill tone="slate">{p.id}</Pill> <strong>{p.name}</strong>
              </p>
              <Muted>{p.detail}</Muted>
            </div>
          ))}
        </Panel>
      )}
      {lt && <LiveSection d={d} lt={lt} />}
    </Section>
  );
}

function Change({
  label,
  before,
  after,
  dir,
  paired,
  source,
}: {
  label: string;
  before: string;
  after: string;
  dir: Direction;
  /** true: both values come from the treatment record (a measured pair). */
  paired?: boolean;
  /** Overrides the provenance line (used by the live run). */
  source?: string;
}) {
  const c = TONES[DIRECTION_TONE[dir]];
  return (
    <Panel style={{ padding: 14 }}>
      <Label>{label}</Label>
      <div style={{ fontSize: 11, color: MUTED, marginBottom: 4 }}>
        {source ??
          (paired
            ? "Recorded before → recorded after (treatment record)"
            : "Current diagnosis → treatment record")}
      </div>
      <div className="wd-num" style={{ fontSize: 22, fontWeight: 700 }}>
        <span style={{ color: MUTED }}>{before}</span>
        <span aria-hidden="true" style={{ margin: "0 8px", color: MUTED }}>
          →
        </span>
        <span style={{ color: c.fg }}>{after}</span>
      </div>
      <div
        data-direction={dir}
        style={{ fontSize: 12, color: c.fg, marginTop: 4 }}
      >
        <span aria-hidden="true">
          {dir === "improved"
            ? "▲ "
            : dir === "worse"
              ? "▼ "
              : dir === "changed"
                ? "◆ "
                : "= "}
        </span>
        {DIRECTION_WORD[dir]}
      </div>
    </Panel>
  );
}

function LiveResultPanel({ r }: { r: LiveResult }) {
  const x = r.result;
  const src = "Pristine copy → treated copy (live run)";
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
        <Pill tone="green">Measured (live)</Pill>
        <Pill tone={x.revivalVerified ? "green" : "red"}>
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
      <div className="wd-grid" style={{ marginTop: 12 }}>
        <Change
          label="Build exit code (live)"
          before={String(x.before.build)}
          after={String(x.after.build)}
          dir={exitDirection(x.before.build, x.after.build)}
          source={src}
        />
        <Change
          label="Test exit code (live)"
          before={String(x.before.test)}
          after={String(x.after.test)}
          dir={exitDirection(x.before.test, x.after.test)}
          source={src}
        />
      </div>
    </Panel>
  );
}

/** A result line only found in the agent's reply: shown as a claim, never as measured values. */
function RelayedResultPanel({ r }: { r: LiveResult }) {
  const x = r.result;
  return (
    <Panel style={{ marginBottom: 14, borderStyle: "dashed" }}>
      <Pill tone="gray">Unverified (relayed by agent)</Pill>
      <Muted>
        The agent's reply contains a result line for the run you approved (
        {x.applied.join(", ") || "no treatments applied"}), but the command's
        own output was not found in the session history. These are the agent's
        words, not measured values: build {x.before.build} → {x.after.build},
        test {x.before.test} → {x.after.test} (exit codes as written in the
        reply). Check the session transcript.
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
  const shown = live ?? relayed;
  return (
    <Section
      n={5}
      icon="result"
      title="Did it work?"
      hint="Current diagnosis (untreated target) vs. the recorded treatment outcome. Green = improved, red = worse, slate = no clear direction."
    >
      {live && <LiveResultPanel r={live} />}
      {!live && relayed && <RelayedResultPanel r={relayed} />}
      {shown && t && a && (
        <Label>Recorded (treatment record, not this live run)</Label>
      )}
      {!t || !a ? (
        <Panel>
          <p style={{ margin: 0, fontSize: 14 }}>
            No measurement: this dataset has no treatment record.
          </p>
        </Panel>
      ) : (
        <>
          <Panel style={{ marginBottom: 14 }}>
            <div
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <Pill tone="slate">Recorded</Pill>
              <Pill tone={t.revival.verified ? "green" : "red"}>
                {t.revival.verified
                  ? "Build + test pass (verified)"
                  : "Not verified"}
              </Pill>
              {a.build.after === 0 && a.test.after === 0 && (
                <span style={{ fontSize: 13, color: MUTED }}>
                  Legacy revival check: build and test both exit 0 on the
                  treated copy.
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
              This record was measured under the earlier (legacy axis-score)
              premise. It does not verify the adoption verdict above, which
              remains a static, provisional evaluation.
            </p>
          </Panel>
          <div className="wd-grid">
            <Change
              label="Build exit code"
              before={String(a.build.before)}
              after={String(a.build.after)}
              dir={exitDirection(a.build.before, a.build.after)}
              paired
            />
            <Change
              label="Test exit code"
              before={String(a.test.before)}
              after={String(a.test.after)}
              dir={exitDirection(a.test.before, a.test.after)}
              paired
            />
            <Change
              label="Death causes (legacy)"
              before={String(d.counts.death)}
              after={String(a.deathCount)}
              dir={countDirection(d.counts.death, a.deathCount)}
            />
            <Change
              label="Legacy verdict"
              before={d.verdict}
              after={a.verdict}
              dir={verdictDirection(d.verdict, a.verdict)}
            />
            {AXIS_KEYS.filter((k) => k in a.scores).map((k) => (
              <Change
                key={k}
                label={`${AXIS_LABELS[k]} score`}
                before={show(d.scores[k])}
                after={show(a.scores[k])}
                dir={scoreDirection(d.scores[k], a.scores[k])}
              />
            ))}
          </div>
          <Muted>
            Only the build and test exit codes are a measured pair inside the
            treatment record. Death causes, legacy verdict and scores compare
            the current untreated diagnosis with the recorded outcome. Axes not
            listed were not re-measured. Exit codes: 0 is success, so a lower
            code is better.
          </Muted>
        </>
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
          background: "rgba(255,255,255,.08)",
          marginTop: 8,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${score ?? 0}%`,
            height: "100%",
            background:
              BAR_GRADIENTS[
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
      n={6}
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
                <strong>{x.id}</strong> {x.title}{" "}
                <span style={{ color: MUTED }}>— {x.note}</span>
              </li>
            ))}
          </ul>
          <Label>Kiro follow-up (separate from adoption)</Label>
          <ul style={{ paddingLeft: 18 }}>
            {d.adoption.kiroFollow.map((x, i) => (
              <li key={i}>
                <strong>{x.id}</strong> {x.title}{" "}
                <span style={{ color: MUTED }}>— {x.note}</span>
              </li>
            ))}
          </ul>
          <Label>Construction phase notes (build/test not run)</Label>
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

export default function WallDoctor() {
  const [id, setId] = useState(DATASETS[0].id);
  const d = DATASETS.find((x) => x.id === id) ?? DATASETS[0];
  // Kept here so the session survives switching datasets.
  const lt = useLiveTreatment();
  const isLive = d.id === LIVE_DATASET_ID;
  return (
    <div className="wd-root">
      <style>{CSS}</style>
      <PageHeader
        title="AI-DLC Wall Doctor"
        subtitle={`Can ${d.targetName} adopt AI-DLC? Barriers, assets, treatment.`}
      />
      <div
        className="px-6 pb-8 overflow-y-auto flex-1 min-h-0"
        style={{ maxWidth: 1100 }}
      >
        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            margin: "0 0 28px",
          }}
          role="group"
          aria-label="Dataset"
        >
          {DATASETS.map((x) => (
            <Btn key={x.id} onClick={() => setId(x.id)} disabled={x.id === id}>
              {x.tabLabel}
            </Btn>
          ))}
        </div>
        <div key={d.id}>
          <ProjectSection d={d} />
          <BlockersSection d={d} />
          <AssetsSection d={d} />
          <TrySection d={d} lt={isLive ? lt : undefined} />
          <ResultSection
            d={d}
            live={isLive ? lt.state.live : undefined}
            relayed={isLive ? lt.state.relayed : undefined}
          />
          <ReferenceSection d={d} />
        </div>
      </div>
    </div>
  );
}
