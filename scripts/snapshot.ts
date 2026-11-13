// Snapshot format + the pure transformations shared by the measurement CLI,
// the dashboard-data generator and the tests.
//
// A snapshot is one JSON file per dataset: provenance first, then the engine's
// own output (diagnosis severity counts + `evaluate --json`), plus the
// hand-authored display text and, for dead-memo-cli, the recorded treatment.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runEvaluation, toJson } from "../core/evaluation.ts";
import type { EvaluationResult } from "../core/evaluation.ts";
import { runDiagnosis } from "../core/run.ts";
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

/** Stored instead of the measured directory so no absolute path is committed. */
export const TARGET_PLACEHOLDER = "<target>";

/**
 * Paths whose change can alter a measurement. scripts/ and tests are
 * deliberately excluded: they do not influence what the engine reports.
 */
export const ENGINE_PATHS = [
  "core/checks/",
  "core/evaluation.ts",
  "core/run.ts",
  "core/repo.ts",
  "core/report.ts",
  "core/types.ts",
] as const;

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
    evaluation: {
      ...(JSON.parse(JSON.stringify(toJson(evaluation))) as EvaluationJson),
      target: TARGET_PLACEHOLDER,
    },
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
    measurement: {
      generatedAt: s.provenance.measuredOn,
      engineCommit: s.provenance.engineCommit.slice(0, 7),
      targetCommit: s.provenance.targetCommit.slice(0, 7),
    },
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

// ---------------------------------------------------------------------------
// --verify: offline consistency checks (no external repository is fetched)
// ---------------------------------------------------------------------------

const ABSOLUTE_PATH =
  /(?:^|[\s"'`(=:])(?:\/(?:home|Users|projects|tmp|var|opt|root|mnt|private|workspace|usr|etc)\/|[A-Za-z]:[\\/])[^\s"'`]*/g;

/** Absolute filesystem paths (POSIX home-like roots or Windows drives) in text. */
export function findAbsolutePaths(text: string): string[] {
  return [...text.matchAll(ABSOLUTE_PATH)].map((m) =>
    m[0].replace(/^[\s"'`(=:]/, ""),
  );
}

/** Git queries the freshness check needs; injected so tests need no repo. */
export interface GitQueries {
  commitExists(sha: string): boolean;
  /** Last commit touching ENGINE_PATHS, or undefined when none is found. */
  lastEngineCommit(): string | undefined;
  /** True when `ancestor` is an ancestor of (or equal to) `descendant`. */
  isAncestor(ancestor: string, descendant: string): boolean;
}

/** Problems with one snapshot's engineCommit; empty when fresh. */
export function checkFreshness(
  name: string,
  engineCommit: string,
  git: GitQueries,
): string[] {
  if (!git.commitExists(engineCommit))
    return [
      `${name}: engineCommit ${engineCommit.slice(0, 7)} is not in this clone's history (use a full clone, e.g. actions/checkout fetch-depth: 0, or a commit that is part of this repository)`,
    ];
  const last = git.lastEngineCommit();
  if (last === undefined)
    return [
      `${name}: cannot determine the last commit touching the engine (${ENGINE_PATHS.join(", ")})`,
    ];
  if (last === engineCommit || git.isAncestor(last, engineCommit)) return [];
  return [
    `${name}: stale. The engine changed in ${last.slice(0, 7)} after the measured engineCommit ${engineCommit.slice(0, 7)}; re-measure with scripts/measure-snapshot.ts`,
  ];
}

export function gitQueries(cwd: string): GitQueries {
  const run = (args: string[]): string =>
    execFileSync("git", args, { cwd, encoding: "utf8", stdio: "pipe" }).trim();
  const ok = (args: string[]): boolean => {
    try {
      execFileSync("git", args, { cwd, stdio: "pipe" });
      return true;
    } catch {
      return false;
    }
  };
  return {
    commitExists: (sha) => ok(["cat-file", "-e", `${sha}^{commit}`]),
    lastEngineCommit: () => {
      try {
        return (
          run(["log", "-1", "--format=%H", "--", ...ENGINE_PATHS]) || undefined
        );
      } catch {
        return undefined;
      }
    },
    isAncestor: (a, d) => ok(["merge-base", "--is-ancestor", a, d]),
  };
}

const SHA = /^[0-9a-f]{40}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Static checks on one parsed snapshot (no git, no filesystem). */
export function checkSnapshot(name: string, s: Snapshot): string[] {
  const p: string[] = [];
  const pr = s.provenance;
  if (!SHA.test(pr.engineCommit ?? ""))
    p.push(`${name}: provenance.engineCommit is not a 40-char SHA`);
  if (!SHA.test(pr.targetCommit ?? ""))
    p.push(`${name}: provenance.targetCommit is not a 40-char SHA`);
  if (!DATE.test(pr.measuredOn ?? ""))
    p.push(`${name}: provenance.measuredOn is not YYYY-MM-DD`);
  if (!DATE.test(pr.targetCommitDate ?? ""))
    p.push(`${name}: provenance.targetCommitDate is not YYYY-MM-DD`);
  if (s.evaluation.target !== TARGET_PLACEHOLDER)
    p.push(
      `${name}: evaluation.target must be "${TARGET_PLACEHOLDER}" (found "${s.evaluation.target}")`,
    );
  if (s.treatment && !(pr.caveats ?? []).some((c) => c.includes("RECORDED")))
    p.push(`${name}: has a treatment block but no caveat containing RECORDED`);
  return p;
}

export interface VerifyOptions {
  root: string;
  git: GitQueries;
  /** Directory holding one checkout per snapshot name, to re-measure. */
  targetsDir?: string;
}

/** All problems found; empty means the committed snapshots are consistent. */
export async function verifySnapshots(opts: VerifyOptions): Promise<string[]> {
  // Dynamic import: generate-dashboard-data.ts imports this module.
  const gen = await import("./generate-dashboard-data.ts");
  const problems: string[] = [];
  const snapshots = gen.readSnapshots();
  gen.SNAPSHOT_ORDER.forEach((name, i) => {
    const s = snapshots[i] as Snapshot;
    problems.push(...checkSnapshot(name, s));
    const raw = readFileSync(join(gen.SNAPSHOT_DIR, `${name}.json`), "utf8");
    for (const a of findAbsolutePaths(raw))
      problems.push(`${name}.json: absolute path "${a}"`);
    problems.push(...checkFreshness(name, s.provenance.engineCommit, opts.git));
    if (opts.targetsDir !== undefined) {
      const dir = resolve(opts.targetsDir, name);
      if (!existsSync(dir)) {
        problems.push(`${name}: --targets-dir has no directory ${dir}`);
        return;
      }
      const now = new Date(`${s.provenance.measuredOn}T00:00:00Z`);
      const m = measure(runDiagnosis(dir, now), runEvaluation(dir, now));
      if (JSON.stringify(m.diagnosis) !== JSON.stringify(s.diagnosis))
        problems.push(
          `${name}: re-measured diagnosis differs: committed ${JSON.stringify(s.diagnosis)}, now ${JSON.stringify(m.diagnosis)}`,
        );
      if (JSON.stringify(m.evaluation) !== JSON.stringify(s.evaluation))
        problems.push(`${name}: re-measured evaluation differs from committed`);
    }
  });
  const text = await gen.renderDashboardData(snapshots);
  const current = readFileSync(gen.OUTPUT, "utf8");
  for (const a of findAbsolutePaths(current))
    problems.push(`dashboard-data.ts: absolute path "${a}"`);
  if (current !== text)
    problems.push(
      "dashboard-data.ts differs from the generator output; run `npm run generate:dashboard-data`",
    );
  return problems;
}

async function main(argv: string[]): Promise<number> {
  const i = argv.indexOf("--targets-dir");
  const targetsDir = i >= 0 ? argv[i + 1] : undefined;
  if (i >= 0 && !targetsDir) {
    console.error("--targets-dir needs a directory");
    return 2;
  }
  if (!argv.includes("--verify")) {
    console.error(
      "usage: node scripts/snapshot.ts --verify [--targets-dir <dir>]",
    );
    return 2;
  }
  const root = fileURLToPath(new URL("..", import.meta.url));
  const problems = await verifySnapshots({
    root,
    git: gitQueries(root),
    ...(targetsDir === undefined ? {} : { targetsDir }),
  });
  if (problems.length === 0) {
    console.log("snapshots verified");
    return 0;
  }
  console.error(`snapshot verification failed (${problems.length}):`);
  for (const x of problems) console.error(`- ${x}`);
  return 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // Not awaited at top level: generate-dashboard-data.ts imports this module
  // back, and a pending top-level await here would deadlock that import.
  void main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
