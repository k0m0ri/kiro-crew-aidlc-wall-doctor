// GENERATED — do not edit.
// Source: ui/src/data/snapshots/*.json (engine output + provenance).
// Regenerate with `npm run generate:dashboard-data`; a test fails if this
// file differs from what the generator produces.

import type { Dataset } from "./types";

export const DATASETS: Dataset[] = [
  {
    id: "dead-memo-cli",
    measurement: {
      generatedAt: "2026-11-13",
      engineCommit: "acf841a",
      targetCommit: "b59c49a",
    },
    tabLabel: "dead-memo-cli (demo)",
    targetName: "dead-memo-cli",
    meta: [
      "Demo fixture",
      "Diagnosis: untreated",
      "1 spec",
      "Last commit: 2026-11-10",
      "Diagnosed read-only on 2026-11-13",
    ],
    status: "Untreated",
    counts: {
      death: 5,
      sign: 9,
      info: 4,
      noMaterial: 4,
    },
    excluded: 2,
    scores: {
      conventions: 0,
      requirements: 0,
      harness: 40,
      testFoundation: 85,
      review: 85,
    },
    verdict: "too early",
    migrationDifficulty: "high",
    notes: [
      "2 duplicate findings are reported but not counted in the scores (per-check-id deduction caps).",
    ],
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
        scores: {
          conventions: 70,
        },
        deathCount: 2,
        verdict: "partial adoption",
        build: {
          before: 2,
          after: 0,
        },
        test: {
          before: 1,
          after: 1,
        },
      },
      revival: {
        verified: false,
        note: "Revival requires build AND test exit 0. The test still fails (exit 1), so revival is NOT verified. Remaining death causes are R2/R5 (requirements axis), out of treatment scope.",
      },
    },
  },
  {
    id: "kiro-mobile-bridge",
    measurement: {
      generatedAt: "2026-11-13",
      engineCommit: "acf841a",
      targetCommit: "b4c49bd",
    },
    tabLabel: "A: kiro-mobile-bridge",
    targetName: "4regab/kiro-mobile-bridge",
    meta: [
      "1 spec",
      "Last commit: 2026-04-05",
      "Diagnosed read-only on 2026-11-13",
    ],
    status: "Real repository",
    counts: {
      death: 0,
      sign: 4,
      info: 7,
      noMaterial: 7,
    },
    excluded: 0,
    scores: {
      conventions: 85,
      requirements: 85,
      harness: 70,
      testFoundation: 45,
      review: 85,
    },
    verdict: "partial adoption",
    migrationDifficulty: "high",
  },
  {
    id: "saga-bus-navigator",
    measurement: {
      generatedAt: "2026-11-13",
      engineCommit: "acf841a",
      targetCommit: "e04b183",
    },
    tabLabel: "B: saga-bus-navigator",
    targetName: "midnight480/saga-bus-navigator",
    meta: [
      "Active control repository",
      "28 specs",
      "Last commit: 2026-11-01",
      "Diagnosed read-only on 2026-11-13",
    ],
    status: "Real repository",
    counts: {
      death: 0,
      sign: 34,
      info: 61,
      noMaterial: 31,
    },
    excluded: 29,
    scores: {
      conventions: 85,
      requirements: 70,
      harness: null,
      testFoundation: 100,
      review: 85,
    },
    verdict: "ready",
    migrationDifficulty: "medium",
    notes: [
      "Harness: no material to judge (excluded from scoring).",
      "29 duplicate findings are reported but not counted in the scores (per-check-id deduction caps).",
    ],
  },
  {
    id: "dead-link-cli",
    measurement: {
      generatedAt: "2026-11-13",
      engineCommit: "acf841a",
      targetCommit: "12b0933",
    },
    tabLabel: "dead-link-cli (revived)",
    targetName: "dead-link-cli",
    meta: [
      "Demo fixture",
      "Diagnosis: untreated",
      "Treatment: revival verified",
      "1 spec",
      "Last commit: 2026-11-12",
      "Diagnosed read-only on 2026-11-13",
    ],
    status: "Revival verified",
    counts: {
      death: 4,
      sign: 5,
      info: 1,
      noMaterial: 10,
    },
    excluded: 1,
    scores: {
      conventions: 0,
      requirements: 30,
      harness: null,
      testFoundation: 85,
      review: 85,
    },
    verdict: "too early",
    migrationDifficulty: "medium",
    notes: [
      "Harness: no material to judge (excluded from scoring).",
      "1 duplicate findings are reported but not counted in the scores (per-check-id deduction caps).",
    ],
    treatment: {
      proposals: [
        {
          id: "t1",
          name: "fix-rename-miss",
          detail: "src/links.ts: formatLinkLine → renderLinkLine",
        },
        {
          id: "t2",
          name: "rewrite-steering-tech",
          detail: ".kiro/steering/tech.md rewritten from measured facts",
        },
      ],
      after: {
        scores: {
          conventions: 70,
          requirements: 30,
          harness: null,
          testFoundation: 85,
          review: 85,
        },
        deathCount: 1,
        verdict: "partial adoption",
        build: {
          before: 1,
          after: 0,
        },
        test: {
          before: 1,
          after: 0,
        },
      },
      revival: {
        verified: true,
        note: "Revival verified: build AND test exit 0 on the treated copy (7 tests passed). After findings: death 1 / sign 4 / info 3 / no material 6. The remaining death cause is R2 (requirements axis), out of treatment scope.",
      },
    },
  },
];
