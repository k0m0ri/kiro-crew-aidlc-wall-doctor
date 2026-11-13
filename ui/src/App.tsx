import { useState } from "react";
import { Badge, Btn, Card, CardTitle, PageHeader } from "@kirocrew/app-sdk/ui";
import { DATASETS } from "./data/dashboard-data";
import {
  AXIS_KEYS,
  AXIS_LABELS,
  AXIS_LABELS_JA,
  type Dataset,
  type Score,
} from "./data/types";

const NO_MATERIAL = "no material (excluded)";

/** Small supplementary Japanese annotation next to an English label. */
function Ja({ children }: { children: string }) {
  return <span className="text-xs text-muted"> {children}</span>;
}

function show(score: Score | undefined): string {
  if (score === undefined) return "—";
  return score === null ? NO_MATERIAL : String(score);
}

function ScoreCards({ d, approved }: { d: Dataset; approved: boolean }) {
  const after = approved ? d.treatment?.after.scores : undefined;
  return (
    <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(200px,1fr))] mb-6">
      {AXIS_KEYS.map((axis) => (
        <Card key={axis}>
          <CardTitle>
            {AXIS_LABELS[axis]}
            <Ja>{AXIS_LABELS_JA[axis]}</Ja>
          </CardTitle>
          <p className="text-sm">
            Before: <strong>{show(d.scores[axis])}</strong>
          </p>
          {after && (
            <p className="text-sm">
              After:{" "}
              <strong>
                {axis in after ? show(after[axis]) : "— (not re-measured)"}
              </strong>
            </p>
          )}
        </Card>
      ))}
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
        After (measured on a copy, demo display)
        {t.revival.verified && (
          <>
            {" "}
            <Badge>Revival verified</Badge>
          </>
        )}
      </CardTitle>
      <p className="text-sm">
        build exit: {a.build.before} → {a.build.after}
      </p>
      <p className="text-sm">
        test exit: {a.test.before} → {a.test.after}
        {a.test.before === a.test.after ? " (unchanged)" : ""}
      </p>
      <p className="text-sm">
        conventions: {show(d.scores.conventions)} → {show(a.scores.conventions)}
      </p>
      <p className="text-sm">
        verdict: {d.verdict} → {a.verdict}
      </p>
      <p className="text-sm">
        death causes: {d.counts.death} → {a.deathCount}
      </p>
      <p className="text-sm">
        Revival:{" "}
        <Badge>{t.revival.verified ? "VERIFIED" : "NOT verified"}</Badge>
      </p>
      <p className="text-sm text-muted">{t.revival.note}</p>
    </Card>
  );
}

function Treatment({ d }: { d: Dataset }) {
  const [approved, setApproved] = useState<Record<string, boolean>>({});
  const t = d.treatment;
  if (!t) return <ScoreCards d={d} approved={false} />;
  const allApproved = t.proposals.every((p) => approved[p.id]);
  return (
    <>
      <ScoreCards d={d} approved={allApproved} />
      <Card>
        <CardTitle>Treatment proposals</CardTitle>
        {t.proposals.map((p) => (
          <div key={p.id} className="flex items-center gap-3 mb-2">
            <div className="flex-1">
              <p className="text-sm">
                <strong>{p.id}</strong> {p.name}
              </p>
              <p className="text-sm text-muted">{p.detail}</p>
            </div>
            {approved[p.id] ? (
              <Badge>Approved (demo display)</Badge>
            ) : (
              <Btn onClick={() => setApproved((s) => ({ ...s, [p.id]: true }))}>
                Approve
              </Btn>
            )}
          </div>
        ))}
        {!allApproved && (
          <p className="text-sm text-muted">
            Approve all proposals to show the After panel. (Local state only; no
            Gateway call.)
          </p>
        )}
      </Card>
      {allApproved && (
        <div className="mt-6">
          <AfterPanel d={d} />
        </div>
      )}
    </>
  );
}

function Summary({ d }: { d: Dataset }) {
  return (
    <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(200px,1fr))] mb-6">
      <Card>
        <CardTitle>Findings</CardTitle>
        <p className="text-sm">
          Death cause: {d.counts.death}
          <Ja>死因濃厚</Ja>
        </p>
        <p className="text-sm">
          Sign: {d.counts.sign}
          <Ja>兆候</Ja>
        </p>
        <p className="text-sm">
          Info: {d.counts.info}
          <Ja>情報</Ja>
        </p>
        <p className="text-sm">
          No material: {d.counts.noMaterial}
          <Ja>判定材料なし</Ja>
        </p>
        <p className="text-sm text-muted">
          Duplicates excluded from scores: {d.excluded}
        </p>
      </Card>
      <Card>
        <CardTitle>Verdict</CardTitle>
        <p className="text-sm">
          <Badge>{d.verdict}</Badge>
        </p>
        {d.migrationDifficulty && (
          <p className="text-sm">
            Migration difficulty: <Badge>{d.migrationDifficulty}</Badge>
            <Ja>移行難易度</Ja>
          </p>
        )}
      </Card>
    </div>
  );
}

export default function WallDoctor() {
  const [id, setId] = useState(DATASETS[0].id);
  const d = DATASETS.find((x) => x.id === id) ?? DATASETS[0];
  return (
    <>
      <PageHeader
        title="AI-DLC Wall Doctor"
        subtitle={`Target: ${d.targetName} — ${d.meta.join(" · ")}`}
      />
      <div className="px-6 pb-8 overflow-y-auto flex-1 min-h-0">
        <div className="flex gap-2 mb-6" role="tablist">
          {DATASETS.map((x) => (
            <Btn key={x.id} onClick={() => setId(x.id)} disabled={x.id === id}>
              {x.tabLabel}
            </Btn>
          ))}
        </div>
        <Summary d={d} />
        <p className="text-xs text-muted mb-6" data-testid="measurement">
          Measured: {d.measurement.generatedAt} · engine commit{" "}
          {d.measurement.engineCommit} · target commit{" "}
          {d.measurement.targetCommit}
        </p>
        {d.notes && (
          <Card>
            <CardTitle>Notes</CardTitle>
            {d.notes.map((n) => (
              <p key={n} className="text-sm">
                ⚠ {n}
              </p>
            ))}
          </Card>
        )}
        <div className="mt-6" key={d.id}>
          <Treatment d={d} />
        </div>
      </div>
    </>
  );
}
