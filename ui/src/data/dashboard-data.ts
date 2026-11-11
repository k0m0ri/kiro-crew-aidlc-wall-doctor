// Single source of truth for every number shown in the dashboard.
// Values are verified measurements only; anything not given is left out.
// Sources: Muse-verified diagnosis/evaluation reports (dead-memo-cli demo
// fixture, real-repository read-only diagnosis run on 2026-11-11).

export const AXIS_KEYS = [
  "conventions",
  "requirements",
  "harness",
  "testFoundation",
  "review",
] as const;
export type AxisKey = (typeof AXIS_KEYS)[number];

export const AXIS_LABELS: Record<AxisKey, string> = {
  conventions: "規約 / Conventions",
  requirements: "要件 / Requirements",
  harness: "ハーネス / Harness",
  testFoundation: "テスト基盤 / Test foundation",
  review: "レビュー体制 / Review",
};

/** A score is 0-100, or null when there was no material to judge (excluded). */
export type Score = number | null;
export type Scores = Record<AxisKey, Score>;

export interface Counts {
  death: number;
  sign: number;
  info: number;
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
    verdict: string;
    build: ExitChange;
    test: ExitChange;
  };
  revival: {
    verified: boolean;
    note: string;
  };
}

export interface Dataset {
  id: string;
  tabLabel: string;
  targetName: string;
  meta: string[];
  status: string;
  counts: Counts;
  scores: Scores;
  verdict: string;
  migrationDifficulty?: string;
  notes?: string[];
  treatment?: Treatment;
}

export const DATASETS: Dataset[] = [
  {
    id: "dead-memo-cli",
    tabLabel: "dead-memo-cli (demo)",
    targetName: "dead-memo-cli",
    meta: ["Demo fixture", "Diagnosis: untreated"],
    status: "Untreated",
    counts: { death: 5, sign: 9, info: 4 },
    scores: {
      conventions: 0,
      requirements: 0,
      harness: 40,
      testFoundation: 85,
      review: 85,
    },
    verdict: "まだ早い",
    treatment: {
      proposals: [
        {
          id: "t1",
          name: "fix-rename-miss",
          detail: "src/memo.ts: formatMemoLine → renderMemoLine",
        },
        {
          id: "t2",
          name: "rewrite-steering-tech",
          detail: ".kiro/steering/tech.md rewritten from measured facts",
        },
      ],
      after: {
        scores: { conventions: 70 },
        deathCount: 2,
        verdict: "部分導入",
        build: { before: 2, after: 0 },
        test: { before: 1, after: 1 },
      },
      revival: {
        verified: false,
        note: "Revival requires build AND test exit 0. The test still fails (exit 1), so revival is NOT verified. Remaining death causes are R2/R5 (requirements axis), out of treatment scope.",
      },
    },
  },
  {
    id: "kiro-mobile-bridge",
    tabLabel: "A: kiro-mobile-bridge",
    targetName: "4regab/kiro-mobile-bridge",
    meta: ["Last commit: 2026-04-06", "Diagnosed read-only on 2026-11-11"],
    status: "Real repository",
    counts: { death: 0, sign: 3, info: 7 },
    scores: {
      conventions: 85,
      requirements: 85,
      harness: 85,
      testFoundation: 45,
      review: 85,
    },
    verdict: "部分導入",
    migrationDifficulty: "高",
  },
  {
    id: "saga-bus-navigator",
    tabLabel: "B: saga-bus-navigator",
    targetName: "midnight480/saga-bus-navigator",
    meta: [
      "Active control repository",
      "Diagnosed read-only on 2026-11-11",
      "28 specs",
    ],
    status: "Real repository",
    counts: { death: 0, sign: 32, info: 59 },
    scores: {
      conventions: 85,
      requirements: 70,
      harness: null,
      testFoundation: 100,
      review: 85,
    },
    verdict: "導入推奨",
    migrationDifficulty: "中",
    notes: [
      "Requirements score was re-measured after the 2026-11-11 scoring normalization (per-check-id deduction caps); the verdict is now 導入推奨.",
      "Harness: no material to judge (excluded from scoring).",
    ],
  },
];
