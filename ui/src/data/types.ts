// Hand-written types and labels for the dashboard. The numbers live in
// ui/src/data/snapshots/*.json and are turned into dashboard-data.ts by
// `npm run generate:dashboard-data`.

export const AXIS_KEYS = [
  "conventions",
  "requirements",
  "harness",
  "testFoundation",
  "review",
] as const;
export type AxisKey = (typeof AXIS_KEYS)[number];

/** Primary (English) axis names. */
export const AXIS_LABELS: Record<AxisKey, string> = {
  conventions: "Conventions",
  requirements: "Requirements",
  harness: "Harness",
  testFoundation: "Test foundation",
  review: "Review",
};

/** Small supplementary Japanese annotations. */
export const AXIS_LABELS_JA: Record<AxisKey, string> = {
  conventions: "規約",
  requirements: "要件",
  harness: "ハーネス",
  testFoundation: "テスト基盤",
  review: "レビュー体制",
};

/** Same wording as the README. */
export type Verdict =
  "ready" | "partial adoption" | "too early" | "cannot judge";
export type Difficulty = "low" | "medium" | "high";

/** A score is 0-100, or null when there was no material to judge (excluded). */
export type Score = number | null;
export type Scores = Record<AxisKey, Score>;

export interface Counts {
  death: number;
  sign: number;
  info: number;
  noMaterial: number;
}

export interface Proposal {
  id: string;
  name: string;
  detail: string;
}

export interface ExitChange {
  before: number;
  after: number;
}

/** Must match core/adoption.ts BARRIER_KINDS (drift-guarded in view.test.ts). */
export const BARRIER_KINDS = ["C2", "C3", "R3", "H4", "A2"] as const;
export type BarrierKind = (typeof BARRIER_KINDS)[number];
/** Must match core/treat-cli.ts BARRIER_RESULT_SCHEMA (drift-guarded in view.test.ts). */
export const BARRIER_RESULT_SCHEMA = "wall-doctor/treatment-barriers@1";

/** Barrier counts of one diagnosis (core/adoption.ts BarrierCounts). */
export interface BarrierCounts {
  total: number;
  auto: number;
  human: number;
  byKind: Record<BarrierKind, number>;
}

/**
 * The `barriers` block of a treat run's WALL_DOCTOR_RESULT line, recorded
 * with where it was measured. Both sides come from the same run: the
 * pristine scratch copy (before) and the treated copy (after).
 */
export interface RecordedBarriers {
  schema: typeof BARRIER_RESULT_SCHEMA;
  baseline: { version: string; harness: string };
  /** Always true: static probes, AI-DLC was not run. */
  provisional: true;
  before: BarrierCounts;
  after: BarrierCounts;
  /** The run that produced the numbers. */
  measured: {
    /** generatedAt of the result line (ISO 8601). */
    at: string;
    /** 40-char SHA of the engine commit the treat run used. */
    engineCommit: string;
    /** 40-char SHA of the patient commit the copies were made from. */
    targetCommit: string;
    /** Treatment ids applied in that run. */
    applied: string[];
  };
}

/** Must match core/treat-cli.ts ADOPTION_RESULT_SCHEMA (drift-guarded in view.test.ts). */
export const ADOPTION_RESULT_SCHEMA = "wall-doctor/treatment-adoption@1";

/** The adoption verdict of one side of a treat run (core/treat-cli.ts AdoptionVerdictJson). */
export interface AdoptionVerdictSide {
  verdictKey: AdoptionVerdictKey;
  /** Engine label (Japanese). */
  verdict: string;
  /** The evaluation's own reasons, verbatim. */
  reasons: string[];
  counts: AdoptionData["counts"];
}

/**
 * The `adoption` block of a treat run's WALL_DOCTOR_RESULT line, recorded
 * with where it was measured. Both sides come from the same run as the
 * barriers: the pristine scratch copy (before) and the treated copy (after),
 * each evaluated by the code path `npm run evaluate` uses.
 */
export interface RecordedAdoptionVerdicts {
  schema: typeof ADOPTION_RESULT_SCHEMA;
  baseline: { version: string; harness: string };
  /** Always true: a static evaluation, AI-DLC was not run. */
  provisional: true;
  before: AdoptionVerdictSide;
  after: AdoptionVerdictSide;
  measured: RecordedBarriers["measured"];
}

export interface Treatment {
  proposals: Proposal[];
  /** Adoption barriers re-measured on the treated copy (absent in older records). */
  barriers?: RecordedBarriers;
  /** Adoption verdict re-evaluated on the treated copy (absent in older records). */
  adoption?: RecordedAdoptionVerdicts;
  after: {
    /** Only the axes actually re-measured After. */
    scores: Partial<Scores>;
    deathCount: number;
    verdict: Verdict;
    build: ExitChange;
    test: ExitChange;
  };
  revival: {
    verified: boolean;
    note: string;
  };
}

/** Where a dataset's numbers come from (short 7-char SHAs). */
export interface Measurement {
  /** YYYY-MM-DD the snapshot was measured. */
  generatedAt: string;
  engineCommit: string;
  targetCommit: string;
}

// ---------------------------------------------------------------------------
// New premise: AI-DLC v2 adoption barriers (static evaluation, provisional).
// Values are the engine's own strings (core/adoption.ts, core/inventory.ts).
// ---------------------------------------------------------------------------

export type AdoptionVerdictKey =
  "adoptable" | "conditional" | "not-feasible" | "undeterminable";

export interface AdoptionBarrier {
  key: string;
  /** Source check id (C2, C3, R3, H4, A2). */
  id: string;
  title: string;
  asset?: string;
  /** auto: the tool can fix it; human: a person must decide. */
  remediation: "auto" | "human";
}

export interface AdoptionLost {
  path: string;
  section?: string;
  kind: string;
  why: string;
  weight?: string;
  notes: string[];
}

export interface AdoptionUnconfirmed {
  /** tool: unknown for every repository; target: specific to this repository. */
  scope: "tool" | "target";
  message: string;
  assets: string[];
}

export interface AdoptionAuxiliary {
  id: string;
  severity: string;
  title: string;
  note: string;
}

/** One asset: where it lands (receptacle) x its state, plus the derived class. */
export interface AdoptionAsset {
  path: string;
  section: string | null;
  kind: string;
  origin: string;
  readByAidlc: boolean;
  receptacle: string;
  state: string;
  confidence: string;
  confidenceDetail: { tool: string[]; target: string[] };
  displayClass: string;
  findings: string[];
  detail: string[];
  lines: [number, number] | null;
  ruleLines: number | null;
  conflictCandidate: boolean | null;
  spec: unknown;
  outOfScope: boolean;
  lostOnAdoption: boolean;
}

export interface AdoptionData {
  baseline: { version: string; harness: string };
  /** AI-DLC install found in the target; `note` explains a version mismatch with the baseline. */
  aidlc: {
    present: boolean;
    version: string | null;
    versions: string[];
    mismatch: boolean;
    note: string | null;
  };
  /** What decides the verdict, in the engine's words. */
  decisionRule: string;
  verdictKey: AdoptionVerdictKey;
  /** Engine label (Japanese). */
  verdict: string;
  /** Always true: static probes only, nothing was executed. */
  provisional: boolean;
  verdictReasons: string[];
  counts: {
    total: number;
    auto: number;
    human: number;
    unconfirmedTarget: number;
    unconfirmedTool: number;
  };
  c2Statement: string | null;
  barriers: AdoptionBarrier[];
  unconfirmed: AdoptionUnconfirmed[];
  lost: AdoptionLost[];
  auxiliary: AdoptionAuxiliary[];
  kiroFollow: AdoptionAuxiliary[];
  /** Notes for the Construction phase (build/test were not run). */
  construction: { notes: string[] };
  inventory: AdoptionAsset[];
}

export interface FindingEvidence {
  file?: string;
  line?: number;
  lines?: number[];
  value?: string;
  note?: string;
}

/** One diagnosis finding with its evidence (Issue #50). */
export interface FindingDetail {
  /** Evaluation axis key, or "architecture" (not scored). */
  axis: string;
  id: string;
  severity: "death-cause-likely" | "sign" | "info" | "no-material";
  title: string;
  meaning: string;
  /**
   * scored: counted by the axis score; duplicate: reported but left out of the
   * score by the per-check-id cap; unscored-axis: the axis has no score.
   */
  scoring: "scored" | "duplicate" | "unscored-axis";
  /**
   * Present only when the evaluation reports a different severity than
   * `severity` (a target with no diagnostic material is demoted to no-material).
   */
  evaluatedSeverity?: "death-cause-likely" | "sign" | "info" | "no-material";
  evidence: FindingEvidence[];
  detail?: string;
}

export interface Dataset {
  id: string;
  measurement: Measurement;
  tabLabel: string;
  targetName: string;
  meta: string[];
  status: string;
  counts: Counts;
  /** Duplicate findings reported but not counted in any axis score. */
  excluded: number;
  scores: Scores;
  /** Legacy premise (5-axis score, "dead project revival"); see `adoption` for the new premise. */
  verdict: Verdict;
  verdictPremise: "legacy-axis-score";
  adoption: AdoptionData;
  findings: FindingDetail[];
  migrationDifficulty?: Difficulty;
  notes?: string[];
  treatment?: Treatment;
}

// ---------------------------------------------------------------------------
// Display-only labels for the adoption view (English UI; data values stay as is).
// ---------------------------------------------------------------------------

export const ADOPTION_VERDICT_KEYS = [
  "adoptable",
  "conditional",
  "not-feasible",
  "undeterminable",
] as const;

/** Mirrors core/inventory.ts DisplayClass (the six display classes). */
export const DISPLAY_CLASS_KEYS = [
  "as-is",
  "convert",
  "memory",
  "kb",
  "manual",
  "discard",
] as const;
export type DisplayClassKey = (typeof DISPLAY_CLASS_KEYS)[number];

export const DISPLAY_CLASS_LABELS: Record<DisplayClassKey, string> = {
  "as-is": "Lands as is",
  convert: "Lands after conversion",
  memory: "Move to memory layer",
  kb: "Park in KB (reference only)",
  manual: "Manual work",
  discard: "Discard",
};

// ---------------------------------------------------------------------------
// Harness observation (Issue #100): a recorded rule-effect experiment.
// Mirrors ui/src/data/experiments/*.json, the experiment record of a run made
// outside the app; checked by scripts/experiment-record.ts.
// ---------------------------------------------------------------------------

export const EXPERIMENT_VERDICTS = [
  "working",
  "not-working",
  "undetermined",
] as const;
export type ExperimentVerdictValue = (typeof EXPERIMENT_VERDICTS)[number];

/** Output call sites (opportunities) and rule violations in one file. */
export interface ObservationFile {
  path: string;
  opportunities: number;
  violations: number;
}

/** One measurement of the code against the rule's deterministic checker. */
export interface ObservationMeasurement {
  opportunities: number;
  violations: number;
  /** As recorded: 1 - violations / opportunities, or 0 when there are none. */
  complianceRate: number;
  /** True when the code predates the rule and was measured afterwards. */
  measuredRetrospectively: boolean;
  perFile: ObservationFile[];
}

export interface ExperimentRecord {
  experimentId: string;
  rule: { checkerId: string; text: string; placedIn: string };
  context: {
    project: string;
    aidlcVersion: string;
    harness: string;
    model: string;
    /** sha256 (hex) of the harness at the freeze. */
    harnessHash: string;
  };
  frozenAt: string;
  baseline: ObservationMeasurement;
  postChange: ObservationMeasurement;
  verdict: {
    value: ExperimentVerdictValue;
    reason: string;
    computedAt: string;
  };
  honestyNote: string;
}
