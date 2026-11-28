// Pure helpers for the dashboard view (kept out of App.tsx so they can be tested).
import type {
  AdoptionAsset,
  AdoptionBarrier,
  AdoptionData,
  AdoptionVerdictKey,
  Dataset,
  DisplayClassKey,
  ExperimentRecord,
  ExperimentVerdictValue,
  FindingDetail,
  FindingEvidence,
  RecordedAdoptionVerdicts,
  RecordedBarriers,
  Score,
  Verdict,
} from "./data/types.ts";
import {
  AXIS_KEYS,
  AXIS_LABELS,
  BARRIER_KINDS,
  DISPLAY_CLASS_KEYS,
} from "./data/types.ts";
import {
  OPERATOR_LABEL,
  panelStatus,
  targetName,
  type LiveDiagnosis,
  type LiveResult,
  type LiveState,
  type PanelStatus,
} from "./live-treatment.ts";

export type Tone = "green" | "gray" | "red" | "yellow" | "slate";

/**
 * Each verdict carries a symbol and a word as well as a tone, so it reads the
 * same without color (Carbon status-indicator guidance).
 */
export const ADOPTION_VERDICT_VIEW: Record<
  AdoptionVerdictKey,
  { label: string; symbol: string; tone: Tone; blurb: string }
> = {
  adoptable: {
    label: "Adoptable",
    symbol: "✓",
    tone: "green",
    blurb: "No blocking barriers and nothing target-specific left unconfirmed.",
  },
  conditional: {
    label: "Conditional",
    symbol: "!",
    tone: "yellow",
    blurb: "Adoptable once the listed barriers are removed and confirmed.",
  },
  "not-feasible": {
    label: "Not yet",
    symbol: "✕",
    tone: "red",
    blurb: "Adoption needs a rebuild of the project's rules, not a fix-up.",
  },
  undeterminable: {
    label: "Undeterminable",
    symbol: "?",
    tone: "gray",
    blurb: "Not enough material to judge adoption.",
  },
};

// --- Trust of a shown value ------------------------------------------------

/** Where a Before/After value comes from. */
export type Trust = "live" | "recorded" | "relayed";

export const TRUST_KEYS = ["live", "recorded", "relayed"] as const;

/**
 * Trust badges: a word, a symbol and a border style, not only a color.
 * Unverified stays neutral and dashed so it never reads like a measurement.
 */
export const TRUST_VIEW: Record<
  Trust,
  {
    label: string;
    symbol: string;
    line: "solid" | "dashed";
    tone: Tone;
    meaning: string;
  }
> = {
  live: {
    label: "Measured (live)",
    symbol: "●",
    line: "solid",
    tone: "green",
    meaning:
      "Read from the command's own output in the run you approved on this page.",
  },
  recorded: {
    label: "Recorded",
    symbol: "■",
    line: "solid",
    tone: "slate",
    meaning: "Taken from the treatment record committed with this dataset.",
  },
  relayed: {
    label: "Unverified (relayed)",
    symbol: "○",
    line: "dashed",
    tone: "gray",
    meaning:
      "Only the agent's reply mentions it; the command's output was not found. No values are shown.",
  },
};

// --- Verdict hero -----------------------------------------------------------

/** One item that decided the verdict: a barrier or a target-specific unknown. */
export type VerdictDriver =
  | {
      kind: "barrier";
      key: string;
      id: string;
      title: string;
      asset?: string;
      remediation: AdoptionBarrier["remediation"];
    }
  | { kind: "unconfirmed"; key: string; title: string; assets: string[] };

/**
 * The items the verdict rule looks at: every barrier, then the unknowns
 * specific to this target. Tool-side unknowns are not used in the verdict.
 */
export function verdictDrivers(
  a: Pick<AdoptionData, "barriers" | "unconfirmed">,
): VerdictDriver[] {
  const barriers: VerdictDriver[] = a.barriers.map((b) => ({
    kind: "barrier",
    key: b.key,
    id: b.id,
    title: b.title,
    asset: b.asset,
    remediation: b.remediation,
  }));
  const unconfirmed: VerdictDriver[] = a.unconfirmed
    .filter((u) => u.scope === "target")
    .map((u, i) => ({
      kind: "unconfirmed",
      key: `unconfirmed-${i}`,
      title: u.message,
      assets: u.assets,
    }));
  return [...barriers, ...unconfirmed];
}

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** One-line summary for the sticky verdict bar. */
export function verdictSummary(a: Pick<AdoptionData, "counts">): string {
  const c = a.counts;
  const parts = [
    `${plural(c.total, "barrier")} (${c.auto} auto, ${c.human} human)`,
  ];
  if (c.unconfirmedTarget > 0)
    parts.push(`${c.unconfirmedTarget} target-specific unconfirmed`);
  return parts.join(" · ");
}

export const REMEDIATION_VIEW: Record<
  AdoptionBarrier["remediation"],
  { label: string; tone: Tone; meaning: string }
> = {
  auto: {
    label: "auto-fixable",
    tone: "green",
    meaning:
      "A Wall Doctor treatment can remove this barrier: only after you approve it, and only in a copy of the project.",
  },
  human: {
    label: "needs human judgment",
    tone: "yellow",
    meaning:
      "No treatment removes this barrier: a person has to decide or fix it in the project.",
  },
};

// --- Wording that explains a label where it first appears (Issue #139) ------

/** Hover text of the "target-specific unconfirmed" pill. */
export const UNCONFIRMED_TARGET_MEANING =
  "Wall Doctor could not check this inside the repository. Confirm it by hand; until then it counts against the verdict.";

/**
 * The verdict and Construction readiness are separate: the verdict is about
 * adopting AI-DLC, while build and test only matter later, in AI-DLC's
 * Construction phase (core/adoption.ts deriveConstruction).
 */
export const CONSTRUCTION_NOTE =
  "The verdict covers adopting AI-DLC only. Whether the project builds and its tests pass matters later, in AI-DLC's Construction phase, and is not part of the verdict.";

/** Where an asset lands on the AI-DLC side (core/inventory.ts Receptacle). */
export const RECEPTACLE_MEANING: Record<string, string> = {
  "as-is": "used by AI-DLC unchanged",
  plugin: "rebuilt as part of an AI-DLC plugin",
  memory: "rewritten as rules in the AI-DLC memory layer",
  kb: "kept in the knowledge base for reference only, binding nothing",
  none: "no place in AI-DLC",
};

/** How far an asset is from landing (core/inventory.ts AssetState). */
export const ASSET_STATE_MEANING: Record<string, string> = {
  ready: "can land now",
  "fixable-auto": "lands after a fix a Wall Doctor treatment can make",
  "fixable-human": "lands after a person decides or rewrites it",
  unconfirmed: "could not be read or interpreted",
};

/** Which harness an asset belongs to (core/inventory.ts Origin). */
export const ORIGIN_LABEL: Record<string, string> = {
  kiro: "Kiro",
  crew: "Crew app (declared in app.json)",
  claude: "Claude Code",
  codex: "Codex",
  aidlc: "AI-DLC",
};

/**
 * The origin shown under an asset's kind, when the kind does not already say
 * it: a Crew app agent has kind "agent" like a Kiro one (Issue #152). Kiro is
 * the default and is not repeated.
 */
export function originNote(kind: string, origin: string): string | undefined {
  if (origin === "kiro" || kind.startsWith(origin)) return undefined;
  return ORIGIN_LABEL[origin] ?? origin;
}

const DECIDED_KIND: Record<string, string> = {
  "dry-run": "dry run",
  apply: "treatment",
};

/**
 * What the Live panel says while no approval is waiting: after a rejection,
 * after a measured result, or while the agent works (it may also have stopped
 * or declined, which the page cannot see).
 */
export function pendingIdleHint(
  s: Pick<LiveState, "decisions" | "live" | "slot">,
): string {
  const last = s.decisions.at(-1);
  if (last?.decision === "rejected")
    return `You rejected the ${DECIDED_KIND[last.kind] ?? "command"}: it did not run and nothing was applied. If the agent asks for anything else it appears here; to try again, Discard the live result and start a new session.`;
  if (s.live)
    return "Nothing is waiting. The measured result of the treatment you approved is shown below.";
  return `Nothing is waiting for you right now; the agent may still be working. If nothing new appears, read its reply in the Crew chat${s.slot ? ` (session ${s.slot})` : ""}: it may have stopped or declined. Discard the live result to start over.`;
}

/** The next step when the Kiro Crew Gateway is not connected. */
export const GATEWAY_NEXT_STEP =
  "To run a live session, open this dashboard in Kiro Crew with the Gateway running. The recorded results in the pulldown work without it.";

/** Evidence behind one barrier, taken from the findings detail. */
export function evidenceFor(
  barrier: AdoptionBarrier,
  findings: FindingDetail[],
): FindingEvidence[] {
  const sameId = findings.filter((f) => f.id === barrier.id);
  const byTitle = sameId.filter((f) => f.title === barrier.title);
  const pool = byTitle.length > 0 ? byTitle : sameId;
  const all = pool.flatMap((f) => f.evidence);
  if (byTitle.length > 0 || barrier.asset === undefined) return all;
  // A finding can span several files (e.g. C3): keep the barrier's own file.
  return all.filter((e) => e.file === barrier.asset);
}

/** Count assets per display class. Out-of-scope assets are not counted (same as the engine). */
export function classCounts(
  inventory: AdoptionAsset[],
): Record<DisplayClassKey, number> {
  const c = Object.fromEntries(DISPLAY_CLASS_KEYS.map((k) => [k, 0])) as Record<
    DisplayClassKey,
    number
  >;
  for (const a of inventory) {
    if (a.outOfScope) continue;
    if (a.displayClass in c) c[a.displayClass as DisplayClassKey]++;
  }
  return c;
}

// --- Before / After direction -------------------------------------------

export type Direction = "improved" | "worse" | "changed" | "unchanged";

/** Exit codes: 0 is success, so lower is better (2 -> 1 improved, 1 -> 2 worse). */
export function exitDirection(before: number, after: number): Direction {
  if (before === after) return "unchanged";
  return after < before ? "improved" : "worse";
}

/** Scores: higher is better. A change to or from "no material" has no direction. */
export function scoreDirection(
  before: Score | undefined,
  after: Score | undefined,
): Direction {
  if (before === after) return "unchanged";
  if (typeof before !== "number" || typeof after !== "number") return "changed";
  return after > before ? "improved" : "worse";
}

/** Counts of death causes: lower is better. */
export function countDirection(before: number, after: number): Direction {
  if (before === after) return "unchanged";
  return after < before ? "improved" : "worse";
}

const VERDICT_RANK: Partial<Record<Verdict, number>> = {
  "too early": 0,
  "partial adoption": 1,
  ready: 2,
};

/** Legacy verdict; "cannot judge" is not on the scale. */
export function verdictDirection(before: Verdict, after: Verdict): Direction {
  if (before === after) return "unchanged";
  const b = VERDICT_RANK[before];
  const a = VERDICT_RANK[after];
  if (b === undefined || a === undefined) return "changed";
  return a > b ? "improved" : "worse";
}

/** Only an improvement is green; a worsening is red; anything else is neutral. */
export const DIRECTION_TONE: Record<Direction, Tone> = {
  improved: "green",
  worse: "red",
  changed: "slate",
  unchanged: "gray",
};

export const DIRECTION_WORD: Record<Direction, string> = {
  improved: "improved",
  worse: "worse",
  changed: "changed (no clear direction)",
  unchanged: "unchanged",
};

export const DIRECTION_SYMBOL: Record<Direction, string> = {
  improved: "▲",
  worse: "▼",
  changed: "◆",
  unchanged: "=",
};

// --- Before | After | Δ table ----------------------------------------------

/** Placeholder for a value that is not shown (unverified, or not reported). */
export const NO_VALUE = "—";

/** Signed numeric difference ("+70", "−2", "±0"); empty when either side is not a number. */
export function numericDelta(before: unknown, after: unknown): string {
  if (typeof before !== "number" || typeof after !== "number") return "";
  const d = after - before;
  if (d === 0) return "±0";
  return d > 0 ? `+${d}` : `−${Math.abs(d)}`;
}

export type DeltaGroup =
  "live" | "relayed" | "record" | "adoption" | "barriers" | "legacy";

/**
 * Source shown on a Results row: one of the three trust badges, or
 * "reference" for legacy rows whose two sides come from different places
 * (Before: current diagnosis, After: treatment record). Not a trust badge.
 */
export type RowSource = Trust | "reference";

export const REFERENCE_SOURCE = {
  label: "Reference",
  meaning:
    "Legacy rows: Before is the current diagnosis, After is the treatment record. Not a measured pair.",
} as const;

export interface DeltaRow {
  key: string;
  group: DeltaGroup;
  metric: string;
  source: RowSource;
  before: string;
  after: string;
  /** Absent for unverified rows: no direction is claimed. */
  direction?: Direction;
  /** Signed difference, "" when not numeric, NO_VALUE when unverified. */
  delta: string;
  /** Where the values come from (snapshot date and target commit, or the live run), on the same row. */
  provenance: string;
  /**
   * The evaluation's own reasons for each side, verbatim (adoption verdict
   * rows only). Shown under the row, also when the verdict did not change.
   */
  reasons?: { before: string[]; after: string[] };
}

/** Display order of the groups (dashboard table and Markdown export). */
export const DELTA_GROUP_ORDER: readonly DeltaGroup[] = [
  "live",
  "relayed",
  "record",
  "adoption",
  "barriers",
  "legacy",
];

export const DELTA_GROUP_TITLE: Record<DeltaGroup, string> = {
  live: "Live run on this page: pristine copy → treated copy",
  relayed: "Agent reply only: not measured",
  record: "Treatment record: recorded before → recorded after",
  adoption:
    "Treatment record: adoption verdict, evaluation re-run on the treated copy (static, provisional)",
  barriers:
    "Treatment record: adoption barriers, diagnosis re-run on the treated copy (static, provisional)",
  legacy: "Legacy comparison (reference): current diagnosis → recorded outcome",
};

function scoreText(score: Score | undefined): string {
  if (score === undefined) return NO_VALUE;
  return score === null ? "no material" : String(score);
}

/**
 * Rows of the Results table. A live measurement wins over a relayed claim for
 * the same run; relayed rows never carry numbers or a direction.
 */
export function deltaRows(
  d: Dataset,
  live?: LiveResult,
  relayed?: LiveResult,
): DeltaRow[] {
  const rows: DeltaRow[] = [];
  const exitRow = (
    group: DeltaGroup,
    source: RowSource,
    name: "build" | "test",
    before: number,
    after: number,
    provenance: string,
  ): DeltaRow => ({
    key: `${group}-${name}`,
    group,
    metric: name === "build" ? "Build exit code" : "Test exit code",
    source,
    before: String(before),
    after: String(after),
    direction: exitDirection(before, after),
    delta: numericDelta(before, after),
    provenance,
  });

  if (live) {
    const x = live.result;
    // The run reports no target commit, so none is claimed here.
    const p = `copy ${x.copyDir} · target commit not reported · measured ${x.generatedAt || "time not reported"}`;
    rows.push(
      exitRow("live", "live", "build", x.before.build, x.after.build, p),
    );
    rows.push(exitRow("live", "live", "test", x.before.test, x.after.test, p));
  } else if (relayed) {
    for (const name of ["build", "test"] as const)
      rows.push({
        key: `relayed-${name}`,
        group: "relayed",
        metric: name === "build" ? "Build exit code" : "Test exit code",
        source: "relayed",
        before: NO_VALUE,
        after: NO_VALUE,
        delta: NO_VALUE,
        provenance: "agent reply · command output not found",
      });
  }

  const t = d.treatment;
  if (!t) return rows;
  const a = t.after;
  // The treatment record has no date or commit of its own. It is generated and
  // committed together with the diagnosis snapshot, so the snapshot's date and
  // target commit are shown, labelled as the snapshot's (not as "recorded at").
  const snap = `snapshot ${d.measurement.generatedAt} · target ${d.measurement.targetCommit}`;
  const p = snap;
  // Legacy rows compare two sources: name both sides.
  const lp = `current diagnosis → treatment record · ${snap}`;
  rows.push(
    exitRow("record", "recorded", "build", a.build.before, a.build.after, p),
  );
  rows.push(
    exitRow("record", "recorded", "test", a.test.before, a.test.after, p),
  );
  rows.push(...adoptionVerdictRows(t.adoption));
  rows.push(...barrierRows(t.barriers));
  rows.push({
    key: "legacy-death",
    group: "legacy",
    metric: "Death causes (legacy)",
    source: "reference",
    before: String(d.counts.death),
    after: String(a.deathCount),
    direction: countDirection(d.counts.death, a.deathCount),
    delta: numericDelta(d.counts.death, a.deathCount),
    provenance: lp,
  });
  rows.push({
    key: "legacy-verdict",
    group: "legacy",
    metric: "Legacy verdict",
    source: "reference",
    before: d.verdict,
    after: a.verdict,
    direction: verdictDirection(d.verdict, a.verdict),
    delta: "",
    provenance: lp,
  });
  for (const k of AXIS_KEYS.filter((k) => k in a.scores))
    rows.push({
      key: `legacy-${k}`,
      group: "legacy",
      metric: `${AXIS_LABELS[k]} score (legacy)`,
      source: "reference",
      before: scoreText(d.scores[k]),
      after: scoreText(a.scores[k]),
      direction: scoreDirection(d.scores[k], a.scores[k]),
      delta: numericDelta(d.scores[k], a.scores[k]),
      provenance: lp,
    });
  return rows;
}

/**
 * Barrier rows of the treatment record: one total row, then one row per kind
 * that is non-zero on either side. Both sides come from the same treat run
 * (pristine scratch copy → treated copy), so they are a recorded pair; the
 * provenance names that run, not the snapshot. Lower is better.
 */
export function barrierRows(b: RecordedBarriers | undefined): DeltaRow[] {
  if (!b) return [];
  const m = b.measured;
  const p = `treat run ${m.at} · applied ${m.applied.join(", ") || "none"} · engine ${m.engineCommit.slice(0, 7)} · target ${m.targetCommit.slice(0, 7)} · static probes, provisional · baseline AI-DLC ${b.baseline.version}, harness ${b.baseline.harness}`;
  const row = (key: string, metric: string, before: number, after: number) => ({
    key: `barriers-${key}`,
    group: "barriers" as const,
    metric,
    source: "recorded" as const,
    before: String(before),
    after: String(after),
    direction: countDirection(before, after),
    delta: numericDelta(before, after),
    provenance: p,
  });
  return [
    row(
      "total",
      "Adoption barriers (provisional)",
      b.before.total,
      b.after.total,
    ),
    ...BARRIER_KINDS.filter(
      (k) => b.before.byKind[k] !== 0 || b.after.byKind[k] !== 0,
    ).map((k) =>
      row(k, `${k} barriers`, b.before.byKind[k], b.after.byKind[k]),
    ),
  ];
}

/**
 * Display order of the adoption verdicts, for the direction arrow only (the
 * verdict itself comes from the engine). Undeterminable is not on the scale.
 */
const ADOPTION_VERDICT_RANK: Partial<Record<AdoptionVerdictKey, number>> = {
  "not-feasible": 0,
  conditional: 1,
  adoptable: 2,
};

export function adoptionVerdictDirection(
  before: AdoptionVerdictKey,
  after: AdoptionVerdictKey,
): Direction {
  if (before === after) return "unchanged";
  const b = ADOPTION_VERDICT_RANK[before];
  const a = ADOPTION_VERDICT_RANK[after];
  if (b === undefined || a === undefined) return "changed";
  return a > b ? "improved" : "worse";
}

/** "Conditional (条件付き可能)": the dashboard word and the engine label. */
export function adoptionVerdictText(
  key: AdoptionVerdictKey,
  label: string,
): string {
  return `${ADOPTION_VERDICT_VIEW[key].label} (${label})`;
}

/**
 * The adoption verdict row of the treatment record: the pristine scratch copy
 * → the treated copy, both evaluated in the same treat run. It is shown also
 * when the verdict did not change, with the evaluation's reasons.
 */
export function adoptionVerdictRows(
  a: RecordedAdoptionVerdicts | undefined,
): DeltaRow[] {
  if (!a) return [];
  const m = a.measured;
  return [
    {
      key: "adoption-verdict",
      group: "adoption",
      metric: "Adoption verdict (provisional)",
      source: "recorded",
      before: adoptionVerdictText(a.before.verdictKey, a.before.verdict),
      after: adoptionVerdictText(a.after.verdictKey, a.after.verdict),
      direction: adoptionVerdictDirection(
        a.before.verdictKey,
        a.after.verdictKey,
      ),
      delta: "",
      provenance: `treat run ${m.at} · applied ${m.applied.join(", ") || "none"} · engine ${m.engineCommit.slice(0, 7)} · target ${m.targetCommit.slice(0, 7)} · static evaluation, provisional · baseline AI-DLC ${a.baseline.version}, harness ${a.baseline.harness}`,
      reasons: { before: [...a.before.reasons], after: [...a.after.reasons] },
    },
  ];
}

// --- Score bars -----------------------------------------------------------

export function scoreBarLabel(axisLabel: string, score: Score): string {
  return score === null
    ? `${axisLabel}: no material (excluded)`
    : `${axisLabel}: ${score} out of 100`;
}

export function scoreTone(score: Score): Tone {
  if (score === null) return "gray";
  if (score >= 70) return "green";
  if (score >= 40) return "yellow";
  return "red";
}

/** Assets the engine left out of classification. */
export function outOfScopeCount(inventory: AdoptionAsset[]): number {
  return inventory.filter((a) => a.outOfScope).length;
}

/** "file:12", "file:15-19" (two-element lines = range) or "file:3,8,21". */
export function evidenceLocation(e: FindingEvidence): string {
  const file = e.file ?? "";
  if (e.lines && e.lines.length > 0) {
    const l = e.lines;
    const range = l.length === 2 ? `${l[0]}-${l[1]}` : l.join(",");
    return `${file}:${range}`;
  }
  return e.line !== undefined ? `${file}:${e.line}` : file;
}

// --- Live diagnosis entry ----------------------------------------------------

/** Selection id of the live entry in the dataset switcher (no static dataset uses it). */
export const LIVE_ENTRY_ID = "live-session";

/** What the dashboard shows for the live entry. */
export interface LiveEntryView {
  tabLabel: string;
  /** Name and path of the patient typed into the panel (absent before a session). */
  targetName?: string;
  targetPath?: string;
  status: PanelStatus;
  operator: string;
  /** Present only when read from the command's own output (never from a relayed line). */
  diagnosis?: LiveDiagnosis;
  /** A diagnosis line only the agent's reply carries: shown as unverified, without values. */
  relayedOnly: boolean;
  /** When the diagnosis was produced (the line's own generatedAt), else when the session started. */
  timestamp?: string;
  /** The entry holds a result record that Discard would remove. */
  discardable: boolean;
}

export function liveEntryView(s: LiveState): LiveEntryView {
  const name = s.config ? targetName(s.config.target) : undefined;
  const diagnosis = s.diagnosis?.diagnosis;
  return {
    tabLabel: !name
      ? "Live session"
      : diagnosis
        ? `Live diagnosis: ${name}`
        : `Live session: ${name}`,
    targetName: name,
    targetPath: s.config?.target,
    status: panelStatus(s),
    operator: OPERATOR_LABEL,
    diagnosis,
    relayedOnly: !diagnosis && s.relayedDiagnosis !== undefined,
    timestamp: diagnosis?.generatedAt ?? s.startedAt,
    discardable: s.slot !== undefined,
  };
}

/** Barrier counts per check id, split by who can fix them, in check-id order. */
export function barrierKindRows(
  d: Pick<LiveDiagnosis, "barriers" | "barriersByKind">,
): { id: string; count: number; auto: number; human: number }[] {
  const ids = new Set([
    ...Object.keys(d.barriersByKind),
    ...d.barriers.map((b) => b.id),
  ]);
  return [...ids].sort().map((id) => {
    const bs = d.barriers.filter((b) => b.id === id);
    return {
      id,
      count: d.barriersByKind[id] ?? bs.length,
      auto: bs.filter((b) => b.remediation === "auto").length,
      human: bs.filter((b) => b.remediation === "human").length,
    };
  });
}

/** The live diagnosis in the shape the verdict helpers read. */
export function liveAdoptionView(
  d: LiveDiagnosis,
): Pick<AdoptionData, "barriers" | "unconfirmed" | "counts"> {
  return {
    barriers: d.barriers,
    unconfirmed: d.unconfirmedTarget.map((u) => ({
      scope: "target",
      message: u.message,
      assets: u.assets,
    })),
    counts: d.counts,
  };
}

// --- Harness observation (Issue #100) ---------------------------------------

/**
 * Each recorded experiment verdict reads the same without color. The label is
 * looked up from the recorded value; nothing here derives a verdict.
 */
export const EXPERIMENT_VERDICT_VIEW: Record<
  ExperimentVerdictValue,
  { label: string; symbol: string; tone: Tone }
> = {
  working: { label: "Working", symbol: "✓", tone: "green" },
  "not-working": { label: "Not working", symbol: "✕", tone: "red" },
  undetermined: { label: "Undetermined", symbol: "?", tone: "gray" },
};

/** One measurement row, every value printed as recorded (no rounding). */
export interface ObservationRow {
  key: "baseline" | "postChange";
  label: string;
  opportunities: string;
  violations: string;
  complianceRate: string;
  measuredRetrospectively: string;
  perFile: { path: string; opportunities: string; violations: string }[];
}

export interface ObservationView {
  experimentId: string;
  rule: ExperimentRecord["rule"];
  frozenAt: string;
  harnessHash: string;
  harnessHashShort: string;
  provenance: string;
  rows: ObservationRow[];
  verdict: {
    value: ExperimentVerdictValue;
    label: string;
    symbol: string;
    tone: Tone;
    reason: string;
    computedAt: string;
  };
  honestyNote: string;
}

const OBSERVATION_ROW_LABEL: Record<ObservationRow["key"], string> = {
  baseline: "Baseline",
  postChange: "Post-change",
};

/** Formats a recorded experiment for the dashboard. It formats only. */
export function observationView(e: ExperimentRecord): ObservationView {
  const row = (key: ObservationRow["key"]): ObservationRow => {
    const m = e[key];
    return {
      key,
      label: OBSERVATION_ROW_LABEL[key],
      opportunities: String(m.opportunities),
      violations: String(m.violations),
      complianceRate: String(m.complianceRate),
      measuredRetrospectively: m.measuredRetrospectively ? "yes" : "no",
      perFile: m.perFile.map((f) => ({
        path: f.path,
        opportunities: String(f.opportunities),
        violations: String(f.violations),
      })),
    };
  };
  const c = e.context;
  return {
    experimentId: e.experimentId,
    rule: e.rule,
    frozenAt: e.frozenAt,
    harnessHash: c.harnessHash,
    harnessHashShort: c.harnessHash.slice(0, 12),
    provenance: `recorded experiment ${e.experimentId} · ${c.project} · AI-DLC ${c.aidlcVersion}, harness ${c.harness} · model ${c.model} · verdict computed ${e.verdict.computedAt}`,
    rows: [row("baseline"), row("postChange")],
    verdict: {
      value: e.verdict.value,
      ...EXPERIMENT_VERDICT_VIEW[e.verdict.value],
      reason: e.verdict.reason,
      computedAt: e.verdict.computedAt,
    },
    honestyNote: e.honestyNote,
  };
}

/**
 * True when a target-commit value is a note in words rather than a commit:
 * a third-party dataset's commit is not shipped (Issue #21), and its snapshot
 * carries a note instead of the SHA. A SHA or a blank value is not a note.
 */
export function isCommitNote(s: string): boolean {
  return s.trim() !== "" && !/^[0-9a-f]{7,40}$/.test(s);
}

/** The target-commit part of a dataset's measurement line. */
export function targetCommitText(targetCommit: string): string {
  return isCommitNote(targetCommit)
    ? `target: ${targetCommit}`
    : `target commit ${targetCommit}`;
}
