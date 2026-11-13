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

export interface Treatment {
  proposals: Proposal[];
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
  verdict: Verdict;
  migrationDifficulty?: Difficulty;
  notes?: string[];
  treatment?: Treatment;
}
