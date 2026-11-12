// Snapshot format + the pure transformations shared by the measurement CLI,
// the dashboard-data generator and the tests.
//
// A snapshot is one JSON file per dataset: provenance first, then the engine's
// own output (diagnosis severity counts + `evaluate --json`), plus the
// hand-authored display text and, for dead-memo-cli, the recorded treatment.

import { toJson } from "../core/evaluation.ts";
import type { EvaluationResult } from "../core/evaluation.ts";
import { countBySeverity } from "../core/report.ts";
import type { DiagnosisResult } from "../core/types.ts";
import { AXIS_KEYS, AXIS_LABELS } from "../ui/src/data/types.ts";
import type {
  AxisKey,
  Dataset,
  Difficulty,
  Proposal,
  Scores,
  Treatment,
  Verdict,
} from "../ui/src/data/types.ts";

export interface Provenance {
  /** owner/name of the measured repository. */
  repository: string;
  /** YYYY-MM-DD of the measurement. */
  measuredOn: string;
  /** Commit of this repository (the engine) the measurement ran on. */
  engineCommit: string;
  /** Commit of the measured repository (tarball of main). */
  targetCommit: string;
  /** YYYY-MM-DD committer date of targetCommit. */
  targetCommitDate: string;
  method: string;
  /** Anything a reader must know to interpret the numbers. */
  caveats?: string[];
}

export interface DiagnosisCounts {
  death: number;
  sign: number;
  info: number;
  noMaterial: number;
}

/** Shape of `evaluate --json` (see toJson in core/evaluation.ts). */
export interface EvaluationJson {
  target: string;
  timestamp: string;
  axes: {
    key: string;
    label: string;
    score: number | null;
    projected: number | null;
    excluded: number;
    findings: string[];
  }[];
  excluded: number;
  verdict: string;
  verdictKey: "adopt" | "partial" | "not-yet" | "cannot-judge";
  verdictReasons: string[];
  migration: { difficulty: string } & Record<string, unknown>;
}

export interface RecordedTreatment {
  /** Where these values come from (they are not re-measured by this PR). */
  source: string;
  proposals: Proposal[];
  after: {
    scores: Partial<Scores>;
    deathCount: number;
    verdictKey: EvaluationJson["verdictKey"];
    build: { before: number; after: number };
    test: { before: number; after: number };
  };
  revivalNote: string;
}

export interface Snapshot {
  provenance: Provenance;
  display: {
    id: string;
    tabLabel: string;
    targetName: string;
    status: string;
    /** Static meta chips; date/spec-count chips are derived. */
    meta: string[];
    notes?: string[];
  };
  diagnosis: DiagnosisCounts;
  evaluation: EvaluationJson;
  facts?: { specCount?: number };
  treatment?: RecordedTreatment;
}

/** The engine-derived part of a snapshot, from real engine results. */
export function measure(
  diagnosis: DiagnosisResult,
  evaluation: EvaluationResult,
): { diagnosis: DiagnosisCounts; evaluation: EvaluationJson } {
  const c = countBySeverity(diagnosis.findings);
  return {
    diagnosis: {
      death: c["death-cause-likely"],
      sign: c.sign,
      info: c.info,
      noMaterial: c["no-material"],
    },
    evaluation: JSON.parse(
      JSON.stringify(toJson(evaluation)),
    ) as EvaluationJson,
  };
}

const VERDICTS: Record<EvaluationJson["verdictKey"], Verdict> = {
  adopt: "ready",
  partial: "partial adoption",
  "not-yet": "too early",
  "cannot-judge": "cannot judge",
};

const DIFFICULTIES: Record<string, Difficulty> = {
  低: "low",
  中: "medium",
  高: "high",
};

const ENGINE_AXIS: Record<string, AxisKey> = {
  conventions: "conventions",
  requirements: "requirements",
  harness: "harness",
  tests: "testFoundation",
  review: "review",
};

export function scoresOf(ev: EvaluationJson): Scores {
  const out: Partial<Scores> = {};
  for (const a of ev.axes) {
    const key = ENGINE_AXIS[a.key];
    if (key === undefined) throw new Error(`unknown engine axis: ${a.key}`);
    out[key] = a.score;
  }
  for (const k of AXIS_KEYS) {
    if (!(k in out)) throw new Error(`snapshot is missing axis ${k}`);
  }
  return out as Scores;
}

export function verdictOf(key: EvaluationJson["verdictKey"]): Verdict {
  return VERDICTS[key];
}

export function difficultyOf(ja: string): Difficulty {
  const d = DIFFICULTIES[ja];
  if (d === undefined) throw new Error(`unknown difficulty: ${ja}`);
  return d;
}

function treatmentOf(t: RecordedTreatment): Treatment {
  return {
    proposals: t.proposals,
    after: {
      scores: t.after.scores,
      deathCount: t.after.deathCount,
      verdict: verdictOf(t.after.verdictKey),
      build: t.after.build,
      test: t.after.test,
    },
    revival: {
      verified: t.after.build.after === 0 && t.after.test.after === 0,
      note: t.revivalNote,
    },
  };
}

/** Snapshot → dashboard dataset. Every number comes from the snapshot. */
export function datasetFromSnapshot(s: Snapshot): Dataset {
  const scores = scoresOf(s.evaluation);
  const meta = [...s.display.meta];
  if (s.facts?.specCount !== undefined)
    meta.push(
      `${s.facts.specCount} ${s.facts.specCount === 1 ? "spec" : "specs"}`,
    );
  meta.push(`Last commit: ${s.provenance.targetCommitDate}`);
  meta.push(`Diagnosed read-only on ${s.provenance.measuredOn}`);

  const notes = [...(s.display.notes ?? [])];
  const noMaterial = AXIS_KEYS.filter((k) => scores[k] === null);
  for (const k of noMaterial)
    notes.push(
      `${AXIS_LABELS[k]}: no material to judge (excluded from scoring).`,
    );
  if (s.evaluation.excluded > 0)
    notes.push(
      `${s.evaluation.excluded} duplicate findings are reported but not counted in the scores (per-check-id deduction caps).`,
    );

  return {
    id: s.display.id,
    tabLabel: s.display.tabLabel,
    targetName: s.display.targetName,
    meta,
    status: s.display.status,
    counts: { ...s.diagnosis },
    excluded: s.evaluation.excluded,
    scores,
    verdict: verdictOf(s.evaluation.verdictKey),
    migrationDifficulty: difficultyOf(s.evaluation.migration.difficulty),
    ...(notes.length > 0 ? { notes } : {}),
    ...(s.treatment ? { treatment: treatmentOf(s.treatment) } : {}),
  };
}
