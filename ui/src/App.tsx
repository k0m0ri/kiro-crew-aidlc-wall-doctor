import { useState, type CSSProperties, type ReactNode } from "react";
import { Btn, Card, CardTitle, PageHeader } from "@kirocrew/app-sdk/ui";
import { DATASETS } from "./data/dashboard-data";
import { AXIS_KEYS, AXIS_LABELS, type Dataset, type Score } from "./data/types";

const NO_MATERIAL = "no material (excluded)";

type Tone = "green" | "gray" | "red" | "yellow" | "blue";

const TONES: Record<Tone, { fg: string; bg: string; border: string }> = {
  green: { fg: "#4ade80", bg: "rgba(74,222,128,.14)", border: "#4ade80" },
  gray: { fg: "#a1a1aa", bg: "rgba(161,161,170,.14)", border: "#71717a" },
  red: { fg: "#f87171", bg: "rgba(248,113,113,.14)", border: "#f87171" },
  yellow: { fg: "#facc15", bg: "rgba(250,204,21,.14)", border: "#facc15" },
  blue: { fg: "#60a5fa", bg: "rgba(96,165,250,.14)", border: "#60a5fa" },
};

/** Colored status pill. Colors are applied inline so they do not depend on host CSS. */
function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  const c = TONES[tone];
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 10px",
        borderRadius: 999,
        border: `1px solid ${c.border}`,
        background: c.bg,
        color: c.fg,
        fontSize: 12,
        fontWeight: 600,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </span>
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

function scoreTone(score: number): Tone {
  if (score >= 70) return "green";
  if (score >= 40) return "yellow";
  return "red";
}

function SectionHeading({ title, hint }: { title: string; hint: string }) {
  return (
    <div style={{ margin: "32px 0 12px" }}>
      <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>{title}</h2>
      <p className="text-sm text-muted" style={{ margin: "4px 0 0" }}>
        {hint}
      </p>
    </div>
  );
}

const GRID: CSSProperties = {
  display: "grid",
  gap: 16,
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
};

const FLOW = [
  ["1", "Diagnose", "Find why the target project died (read-only)."],
  ["2", "Approve", "A human reviews and approves each treatment."],
  ["3", "Treat a copy", "Fixes are applied to a copy, never the original."],
  ["4", "Prove", "Measured Before/After shows whether it revived."],
] as const;

function Flow() {
  return (
    <div style={{ ...GRID, marginTop: 16 }}>
      {FLOW.map(([n, title, text]) => (
        <div
          key={n}
          style={{
            border: "1px solid rgba(255,255,255,.12)",
            borderRadius: 10,
            padding: 14,
            background: "rgba(255,255,255,.03)",
          }}
        >
          <div style={{ color: TONES.blue.fg, fontWeight: 700, fontSize: 12 }}>
            STEP {n}
          </div>
          <div style={{ fontWeight: 600, margin: "2px 0" }}>{title}</div>
          <div className="text-sm text-muted">{text}</div>
        </div>
      ))}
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
    <Card>
      <CardTitle>Patient: {d.targetName}</CardTitle>
      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          margin: "4px 0 8px",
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
      <p className="text-sm text-muted">{d.meta.join(" · ")}</p>
    </Card>
  );
}

function Findings({ d }: { d: Dataset }) {
  const rows: [string, number, Tone][] = [
    ["Death cause", d.counts.death, "red"],
    ["Sign", d.counts.sign, "yellow"],
    ["Info", d.counts.info, "blue"],
    ["No material", d.counts.noMaterial, "gray"],
  ];
  return (
    <div style={GRID}>
      <Card>
        <CardTitle>Findings</CardTitle>
        {rows.map(([label, n, tone]) => (
          <p
            key={label}
            className="text-sm"
            style={{ display: "flex", justifyContent: "space-between" }}
          >
            <Pill tone={tone}>{label}</Pill>
            <strong>{n}</strong>
          </p>
        ))}
        <p className="text-sm text-muted">
          Duplicates excluded from scores: {d.excluded}
        </p>
      </Card>
      <Card>
        <CardTitle>Verdict</CardTitle>
        <p className="text-sm">
          <Pill tone={VERDICT_TONE[d.verdict] ?? "gray"}>{d.verdict}</Pill>
        </p>
        {d.migrationDifficulty && (
          <p className="text-sm">
            Migration difficulty:{" "}
            <Pill tone="gray">{d.migrationDifficulty}</Pill>
          </p>
        )}
      </Card>
    </div>
  );
}

function Bar({ value }: { value: Score | undefined }) {
  if (value === undefined || value === null) {
    return (
      <div className="text-sm text-muted">
        {value === null ? NO_MATERIAL : "— (not re-measured)"}
      </div>
    );
  }
  const c = TONES[scoreTone(value)];
  return (
    <div
      style={{ display: "flex", alignItems: "center", gap: 8 }}
      role="img"
      aria-label={`${value} out of 100`}
    >
      <div
        style={{
          flex: 1,
          height: 8,
          borderRadius: 4,
          background: "rgba(255,255,255,.1)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${Math.max(0, Math.min(100, value))}%`,
            height: "100%",
            background: c.fg,
          }}
        />
      </div>
      <strong className="text-sm" style={{ minWidth: 28, textAlign: "right" }}>
        {value}
      </strong>
    </div>
  );
}

function ScoreCards({ d, approved }: { d: Dataset; approved: boolean }) {
  const after = approved ? d.treatment?.after.scores : undefined;
  return (
    <div style={GRID}>
      {AXIS_KEYS.map((axis) => (
        <Card key={axis}>
          <CardTitle>{AXIS_LABELS[axis]}</CardTitle>
          <div className="text-xs text-muted">Before</div>
          <Bar value={d.scores[axis]} />
          {after && (
            <>
              <div className="text-xs text-muted" style={{ marginTop: 8 }}>
                After
              </div>
              <Bar value={axis in after ? after[axis] : undefined} />
            </>
          )}
        </Card>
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
        gridTemplateColumns: "1fr 1fr 1fr",
        gap: 8,
        padding: "6px 0",
        borderBottom: "1px solid rgba(255,255,255,.08)",
        alignItems: "center",
      }}
    >
      <span className="text-sm text-muted">{label}</span>
      <span className="text-sm">{before}</span>
      <span
        className="text-sm"
        style={{
          fontWeight: 600,
          color: changed ? TONES.green.fg : undefined,
        }}
      >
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
  return (
    <Card>
      <CardTitle>
        Before vs After (measured on a copy, demo display){" "}
        <Pill tone={t.revival.verified ? "green" : "gray"}>
          {t.revival.verified ? "Revival verified" : "NOT verified"}
        </Pill>
      </CardTitle>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 8,
          paddingBottom: 4,
          borderBottom: "1px solid rgba(255,255,255,.2)",
        }}
      >
        <span className="text-xs text-muted">Metric</span>
        <span className="text-xs text-muted">Before</span>
        <span className="text-xs text-muted">After</span>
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
      <p className="text-sm text-muted" style={{ marginTop: 10 }}>
        {t.revival.note}
      </p>
    </Card>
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
      <Card>
        <p className="text-sm text-muted">
          No treatment has been proposed for this target. Nothing can be
          approved or applied.
        </p>
      </Card>
    );
  }
  const allApproved = t.proposals.every((p) => approved[p.id]);
  return (
    <Card>
      {t.proposals.map((p) => (
        <div
          key={p.id}
          style={{ display: "flex", alignItems: "center", gap: 12 }}
          className="mb-2"
        >
          <div style={{ flex: 1 }}>
            <p className="text-sm">
              <strong>{p.id}</strong> {p.name}
            </p>
            <p className="text-sm text-muted">{p.detail}</p>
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
        <p className="text-sm text-muted">
          Approve all proposals to show the measured Before/After below. (Local
          state only; no Gateway call.)
        </p>
      )}
    </Card>
  );
}

function Outcome({ d, allApproved }: { d: Dataset; allApproved: boolean }) {
  const t = d.treatment;
  if (!t) {
    return (
      <Card>
        <p className="text-sm text-muted">
          Not treated, so there is nothing to compare yet.
        </p>
      </Card>
    );
  }
  if (!allApproved) {
    return (
      <Card>
        <p className="text-sm text-muted">
          Pending: the comparison is shown once every proposal is approved.
        </p>
      </Card>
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
        subtitle="Diagnoses why a Kiro project died, needs your approval before treating a copy, and proves the result with measured Before/After."
      />
      <div className="px-6 pb-8 overflow-y-auto flex-1 min-h-0">
        <Flow />

        <SectionHeading
          title="1. What is this patient?"
          hint="Which project you are looking at and its current state. Pick a target."
        />
        <div className="flex gap-2 mb-4" role="tablist">
          {DATASETS.map((x) => (
            <Btn key={x.id} onClick={() => setId(x.id)} disabled={x.id === id}>
              {x.tabLabel}
            </Btn>
          ))}
        </div>
        <PatientSummary d={d} />
        <p className="text-xs text-muted mt-2" data-testid="measurement">
          Measured: {d.measurement.generatedAt} · engine commit{" "}
          {d.measurement.engineCommit} · target commit{" "}
          {d.measurement.targetCommit}
        </p>

        <SectionHeading
          title="2. Why did it die?"
          hint="Findings by severity: death causes are the strongest evidence of why work stalled, signs are weaker hints."
        />
        <Findings d={d} />
        {d.notes && (
          <div className="mt-4">
            <Card>
              <CardTitle>Notes</CardTitle>
              {d.notes.map((n) => (
                <p key={n} className="text-sm">
                  ⚠ {n}
                </p>
              ))}
            </Card>
          </div>
        )}

        <SectionHeading
          title="3. How strong is the harness?"
          hint="Measured maturity on five axes, 0–100 (higher is healthier). Axes with no material are excluded, not scored zero. Use this to decide whether reviving is worth the investment."
        />
        <ScoreCards d={d} approved={allApproved} />

        <SectionHeading
          title="4. What can be done?"
          hint="Proposed fixes. They run on a copy only, and nothing happens until a human approves each one."
        />
        <Proposals d={d} approved={scoped} setApproved={setScoped} />

        <SectionHeading
          title="5. Did the treatment work?"
          hint="Measured Before/After on the copy, with an honest verified / NOT verified verdict."
        />
        <Outcome d={d} allApproved={allApproved} />
      </div>
    </>
  );
}
