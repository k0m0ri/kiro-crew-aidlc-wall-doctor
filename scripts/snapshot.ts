// Snapshot format + the pure transformations shared by the measurement CLI,
// the dashboard-data generator and the tests.
//
// A snapshot is one JSON file per dataset: provenance first, then the engine's
// own output (diagnosis severity counts + `evaluate --json`), plus the
// hand-authored display text and, for dead-memo-cli, the recorded treatment.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ADOPTION_VERDICT_LABEL,
  adoptionToJson,
  runAdoptionEvaluation,
} from "../core/adoption.ts";
import type { AdoptionEvaluation } from "../core/adoption.ts";
import { capDeductions, toJson } from "../core/evaluation.ts";
import type { EvalFinding } from "../core/evaluation.ts";
import { runDiagnosis } from "../core/run.ts";
import { countBySeverity } from "../core/report.ts";
import type { DiagnosisResult, Evidence, Severity } from "../core/types.ts";
import { AXIS_KEYS, AXIS_LABELS } from "../ui/src/data/types.ts";
import {
  AIDLC_BASELINE_VERSION,
  BARRIER_KINDS,
  TARGET_HARNESS,
} from "../core/adoption.ts";
import type { AdoptionVerdictKey } from "../core/adoption.ts";
import { BARRIER_RESULT_SCHEMA } from "../core/treat-cli.ts";
import type {
  AdoptionData,
  AxisKey,
  Dataset,
  FindingDetail,
  Difficulty,
  Proposal,
  RecordedBarriers,
  Scores,
  Treatment,
  Verdict,
} from "../ui/src/data/types.ts";

export interface Provenance {
  /**
   * owner/name of the measured repository, or the neutral label of a
   * third-party dataset whose identity is not shipped (Issue #21).
   */
  repository: string;
  /** YYYY-MM-DD of the measurement. */
  measuredOn: string;
  /** Commit of this repository (the engine) the measurement ran on. */
  engineCommit: string;
  /**
   * Commit of the measured repository (tarball of main), or
   * WITHHELD_TARGET_COMMIT for a third-party dataset whose commit is not
   * shipped (a full SHA plus content clues identifies the repository).
   */
  targetCommit: string;
  /**
   * YYYY-MM-DD committer date of targetCommit, converted to UTC (so the value
   * does not depend on the committer's time zone). The same convention for
   * every snapshot; measure-snapshot.ts rejects any other value.
   */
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

/** Shape of the `adoption` block of `evaluate --json` (see adoptionToJson in core/adoption.ts). */
export type AdoptionJson = AdoptionData;

export interface RecordedTreatment {
  /** Where these values come from (they are not re-measured by this PR). */
  source: string;
  proposals: Proposal[];
  /**
   * The `barriers` block of the WALL_DOCTOR_RESULT line of an actual treat
   * run, plus where it was measured. Absent in records made before barriers
   * were re-measured.
   */
  barriers?: RecordedBarriers;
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
  /** Legacy premise (5-axis score, "dead project revival"). Unchanged by the adoption layer. */
  evaluation: EvaluationJson;
  /** New premise: AI-DLC v2 adoption barriers (static evaluation, provisional). */
  adoption: AdoptionJson;
  /** Every finding with its evidence; duplicates not counted in the scores are marked. */
  findings: FindingDetail[];
  facts?: { specCount?: number };
  treatment?: RecordedTreatment;
}

/**
 * HEAD and UTC committer date of a target that is itself a git checkout.
 * Undefined when `dir` is not the top level of a work tree (a tarball, or a
 * directory inside some outer repository), so an outer repository's HEAD is
 * never mistaken for the target's.
 */
export function targetCheckout(
  dir: string,
): { head: string; date: string } | undefined {
  try {
    const git = (args: string[]): string =>
      execFileSync("git", ["-C", dir, ...args], {
        encoding: "utf8",
        stdio: "pipe",
        env: { ...process.env, TZ: "UTC" },
      }).trim();
    if (
      realpathSync(git(["rev-parse", "--show-toplevel"])) !== realpathSync(dir)
    )
      return undefined;
    return {
      head: git(["rev-parse", "HEAD"]),
      date: git(["log", "-1", "--format=%cd", "--date=format-local:%F"]),
    };
  } catch {
    return undefined; // not a git checkout, or no commit
  }
}

/** Stored instead of the measured directory so no absolute path is committed. */
export const TARGET_PLACEHOLDER = "<target>";

/**
 * Stored and shown instead of a third-party target's commit SHA. The SHA is
 * still checked against the checkout at measurement time (measure-snapshot.ts
 * --withhold-target-commit) and kept only in the maintainer's local records.
 */
export const WITHHELD_TARGET_COMMIT =
  "recorded commit (kept in the maintainer's local audit records)";

/** One `--redact <from>=<to>` pair: a literal substring and its replacement. */
export type Redaction = readonly [from: string, to: string];

/**
 * Parses the `--redact <from>=<to>` options of argv. A third-party dataset's
 * real names are passed on the command line from the maintainer's local
 * records, so they never have to be written into this repository.
 */
export function redactionsOf(argv: readonly string[]): Redaction[] {
  const out: Redaction[] = [];
  argv.forEach((a, i) => {
    if (a !== "--redact") return;
    const v = argv[i + 1] ?? "";
    const eq = v.indexOf("=");
    const from = v.slice(0, eq);
    const to = v.slice(eq + 1);
    // JSON-escaped characters would not match the serialized text literally.
    if (eq <= 0 || to === "" || /["\\\u0000-\u001f]/.test(v))
      throw new Error(
        `--redact needs <from>=<to> without quotes or backslashes`,
      );
    out.push([from, to]);
  });
  return out;
}

/**
 * Replaces each `from` with its `to`, in order, everywhere in a JSON value
 * (titles, evidence paths, notes). Only identity strings are meant to be
 * redacted; the structure and every number stay as measured.
 */
export function redact<T>(value: T, redactions: readonly Redaction[]): T {
  let text = JSON.stringify(value);
  for (const [from, to] of redactions) text = text.split(from).join(to);
  return JSON.parse(text) as T;
}

/**
 * Paths whose change can alter a measurement. Tests and the other scripts
 * are deliberately excluded: they do not influence what is measured.
 */
export const ENGINE_PATHS = [
  "core/checks/",
  "core/evaluation.ts",
  "core/adoption.ts",
  "core/inventory.ts",
  "core/run.ts",
  "core/repo.ts",
  "core/report.ts",
  "core/types.ts",
  // treat.ts supplies TECH_MD / splitTechSections to the inventory, so it
  // shapes the adoption block.
  "core/treat.ts",
  // The checks take Finding.meaning from the definitions (Issue #74).
  "core/definitions.ts",
  // snapshot.ts builds the findings block (findingDetails) and the adoption
  // pass-through, so it is an engine input too. Tests stay excluded.
  "scripts/snapshot.ts",
] as const;

const SCORED_AXES = new Set([
  "conventions",
  "requirements",
  "harness",
  "tests",
  "review",
]);

/** Evidence with only the fields that are set (stable, compact JSON). */
function evidenceOf(e: Evidence): FindingDetail["evidence"][number] {
  return {
    ...(e.file === undefined ? {} : { file: e.file }),
    ...(e.line === undefined ? {} : { line: e.line }),
    ...(e.lines === undefined ? {} : { lines: [...e.lines] }),
    ...(e.value === undefined ? {} : { value: e.value }),
    ...(e.note === undefined ? {} : { note: e.note }),
  };
}

const DIAGNOSIS_AXES = new Set([
  "conventions",
  "requirements",
  "harness",
  "architecture",
]);

/**
 * All findings with their evidence.
 *
 * Severity has one source: for the four diagnosis axes it is the diagnosis
 * severity, the same one `diagnosis` counts are made from; `evaluatedSeverity`
 * is set only when the evaluation reports a different one (a target with no
 * diagnostic material is demoted to no-material there). Test-foundation and
 * review findings exist only in the evaluation and are taken from it.
 *
 * Scored axes come from the evaluation (the same list the score is computed
 * from). A finding is marked `duplicate` when the per-check-id deduction cap
 * (capDeductions) leaves it out of the score. Architecture findings belong to
 * no scored axis and are marked `unscored-axis`.
 */
export function findingDetails(
  diagnosis: Pick<DiagnosisResult, "findings">,
  evaluation: {
    axes: readonly { key: string; findings: readonly EvalFinding[] }[];
  },
): FindingDetail[] {
  const out: FindingDetail[] = [];
  const mk = (
    axis: string,
    f: EvalFinding,
    scoring: FindingDetail["scoring"],
    evaluated?: Severity,
  ): FindingDetail => ({
    axis,
    id: f.id,
    severity: f.severity,
    title: f.title,
    meaning: f.meaning,
    scoring,
    evidence: f.evidence.map(evidenceOf),
    ...(f.detail === undefined ? {} : { detail: f.detail }),
    ...(evaluated === undefined || evaluated === f.severity
      ? {}
      : { evaluatedSeverity: evaluated }),
  });
  for (const a of evaluation.axes) {
    const raw = diagnosis.findings.filter((f) => f.axis === a.key);
    if (DIAGNOSIS_AXES.has(a.key) && raw.length !== a.findings.length)
      throw new Error(
        `findings out of step on axis ${a.key}: diagnosis has ${raw.length}, evaluation has ${a.findings.length}`,
      );
    let seen = 0;
    a.findings.forEach((f, i) => {
      // Reuses the engine's cap logic: the i-th finding is a duplicate when
      // adding it raises the excluded count of the prefix.
      const upto = capDeductions(a.findings.slice(0, i + 1)).excluded;
      const scoring = upto > seen ? "duplicate" : "scored";
      seen = upto;
      const source = DIAGNOSIS_AXES.has(a.key) ? raw[i] : undefined;
      if (source !== undefined && source.id !== f.id)
        throw new Error(
          `findings out of step on axis ${a.key}: ${source.id} != ${f.id}`,
        );
      out.push(
        source === undefined
          ? mk(a.key, f, scoring)
          : mk(a.key, source, scoring, f.severity),
      );
    });
  }
  for (const f of diagnosis.findings)
    if (!SCORED_AXES.has(f.axis)) out.push(mk(f.axis, f, "unscored-axis"));
  return out;
}

/** The engine-derived part of a snapshot, from real engine results. */
export function measure(
  diagnosis: DiagnosisResult,
  evaluation: AdoptionEvaluation,
): {
  diagnosis: DiagnosisCounts;
  evaluation: EvaluationJson;
  adoption: AdoptionJson;
  findings: FindingDetail[];
} {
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
    adoption: JSON.parse(
      JSON.stringify(adoptionToJson(evaluation.adoption)),
    ) as AdoptionJson,
    findings: findingDetails(diagnosis, evaluation),
  };
}

/** Same as the CLI: one diagnosis + one evaluation run on a target directory. */
export function measureTarget(
  dir: string,
  now: Date,
): ReturnType<typeof measure> {
  return measure(runDiagnosis(dir, now), runAdoptionEvaluation(dir, now));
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
    ...(t.barriers ? { barriers: t.barriers } : {}),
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

/** The adoption block as the dashboard carries it (no engine-only prose). */
export function adoptionData(a: AdoptionJson): AdoptionData {
  return {
    baseline: a.baseline,
    aidlc: a.aidlc,
    decisionRule: a.decisionRule,
    verdictKey: a.verdictKey,
    verdict: a.verdict,
    provisional: a.provisional,
    verdictReasons: a.verdictReasons,
    counts: a.counts,
    c2Statement: a.c2Statement,
    barriers: a.barriers,
    unconfirmed: a.unconfirmed,
    lost: a.lost,
    auxiliary: a.auxiliary,
    kiroFollow: a.kiroFollow,
    construction: a.construction,
    inventory: a.inventory,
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
      targetCommit:
        s.provenance.targetCommit === WITHHELD_TARGET_COMMIT
          ? WITHHELD_TARGET_COMMIT
          : s.provenance.targetCommit.slice(0, 7),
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
    verdictPremise: "legacy-axis-score",
    adoption: adoptionData(s.adoption),
    findings: s.findings,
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
  if (
    !SHA.test(pr.targetCommit ?? "") &&
    pr.targetCommit !== WITHHELD_TARGET_COMMIT
  )
    p.push(
      `${name}: provenance.targetCommit is neither a 40-char SHA nor the withheld marker`,
    );
  if (!DATE.test(pr.measuredOn ?? ""))
    p.push(`${name}: provenance.measuredOn is not YYYY-MM-DD`);
  if (!DATE.test(pr.targetCommitDate ?? ""))
    p.push(`${name}: provenance.targetCommitDate is not YYYY-MM-DD`);
  if (s.evaluation.target !== TARGET_PLACEHOLDER)
    p.push(
      `${name}: evaluation.target must be "${TARGET_PLACEHOLDER}" (found "${s.evaluation.target}")`,
    );
  p.push(...checkNewLayer(name, s));
  if (s.treatment && !(pr.caveats ?? []).some((c) => c.includes("RECORDED")))
    p.push(`${name}: has a treatment block but no caveat containing RECORDED`);
  if (s.treatment?.barriers)
    p.push(...checkRecordedBarriers(name, s, s.treatment.barriers));
  return p;
}

/** A recorded barrier delta must be a well-formed result block from a real run of this target. */
export function checkRecordedBarriers(
  name: string,
  s: Snapshot,
  b: RecordedBarriers,
): string[] {
  const p: string[] = [];
  const at = `${name}: treatment.barriers`;
  if (b.schema !== BARRIER_RESULT_SCHEMA)
    p.push(`${at}.schema must be ${BARRIER_RESULT_SCHEMA}`);
  if (b.provisional !== true) p.push(`${at}.provisional must be true`);
  if (
    b.baseline?.version !== AIDLC_BASELINE_VERSION ||
    b.baseline?.harness !== TARGET_HARNESS
  )
    p.push(
      `${at}.baseline must be AI-DLC ${AIDLC_BASELINE_VERSION} / ${TARGET_HARNESS}`,
    );
  for (const side of ["before", "after"] as const) {
    const c = b[side];
    if (!isObj(c) || !isObj(c.byKind)) {
      p.push(`${at}.${side} is not a barrier count`);
      continue;
    }
    // Same set of kinds; key order is not significant in JSON.
    const keys = Object.keys(c.byKind).sort();
    if (keys.join() !== [...BARRIER_KINDS].sort().join())
      p.push(`${at}.${side}.byKind keys must be ${BARRIER_KINDS.join(", ")}`);
    const sum = BARRIER_KINDS.reduce((n, k) => n + (c.byKind[k] ?? 0), 0);
    if (sum !== c.total) p.push(`${at}.${side}: byKind does not sum to total`);
    if (c.auto + c.human !== c.total)
      p.push(`${at}.${side}: auto + human != total`);
  }
  const m = b.measured;
  if (!SHA.test(m?.engineCommit ?? ""))
    p.push(`${at}.measured.engineCommit is not a 40-char SHA`);
  if (m?.targetCommit !== s.provenance.targetCommit)
    p.push(`${at}.measured.targetCommit must be the snapshot's targetCommit`);
  if (Number.isNaN(Date.parse(m?.at ?? "")))
    p.push(`${at}.measured.at is not a timestamp`);
  // Before is the untreated target, so it must agree with the adoption block.
  if (isObj(b.before) && b.before.total !== s.adoption?.counts?.total)
    p.push(
      `${at}.before.total (${b.before.total}) != adoption.counts.total (${s.adoption?.counts?.total}): re-record the treatment run`,
    );
  return p;
}

const ADOPTION_KEYS = [
  "adoptable",
  "conditional",
  "not-feasible",
  "undeterminable",
];
const SCORING = ["scored", "duplicate", "unscored-axis"];

const isArr = (v: unknown): v is unknown[] => Array.isArray(v);
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Consistency of the adoption block and the findings list within one snapshot. */
export function checkNewLayer(name: string, s: Snapshot): string[] {
  const p: string[] = [];
  const a: unknown = s.adoption;
  const f: unknown = s.findings;
  if (a === undefined) p.push(`${name}: adoption block is missing`);
  else if (!isObj(a)) p.push(`${name}: adoption block is not an object`);
  else
    p.push(
      ...checkAdoptionBlock(name, a as Partial<AdoptionJson>, hasNoMaterial(s)),
    );
  if (f === undefined) p.push(`${name}: findings list is missing`);
  else if (!isArr(f)) p.push(`${name}: findings is not a list`);
  else p.push(...checkFindingsBlock(name, s, f as FindingDetail[]));
  return p;
}

/**
 * True when the snapshot is of a target with no diagnostic material. The
 * evaluation then reports every axis as no-material (score null), see
 * evaluateFindings; any target with material has at least one scored axis.
 * Undefined when the evaluation block is unreadable.
 */
function hasNoMaterial(s: Snapshot): boolean | undefined {
  const axes: unknown = (
    s.evaluation as Partial<Snapshot["evaluation"]> | undefined
  )?.axes;
  if (!isArr(axes) || axes.length === 0) return undefined;
  return axes.every((x) => isObj(x) && x["score"] === null);
}

function checkAdoptionBlock(
  name: string,
  a: Partial<AdoptionJson>,
  noMaterial: boolean | undefined,
): string[] {
  const p: string[] = [];
  const missing: string[] = (
    ["counts", "barriers", "unconfirmed", "lost", "inventory", "aidlc"] as const
  ).filter((k) => a[k] === undefined || a[k] === null);
  const construction: unknown = a.construction;
  if (!isObj(construction) || !isArr(construction["notes"]))
    missing.push("construction");
  if (typeof a.decisionRule !== "string") missing.push("decisionRule");
  for (const k of missing) p.push(`${name}: adoption.${k} is missing`);
  if (
    !ADOPTION_KEYS.includes(a.verdictKey as string) // old keys (adopt/partial/not-yet) are not allowed
  )
    p.push(`${name}: adoption.verdictKey "${a.verdictKey}" is not a new key`);
  if (a.provisional !== true)
    p.push(`${name}: adoption.provisional must be true (static evaluation)`);
  const { counts, barriers, unconfirmed, lost, inventory } = a;
  if (
    !isObj(counts) ||
    !isArr(barriers) ||
    !isArr(unconfirmed) ||
    !isArr(lost) ||
    !isArr(inventory)
  ) {
    for (const k of ["barriers", "unconfirmed", "lost", "inventory"] as const)
      if (a[k] != null && !isArr(a[k]))
        p.push(`${name}: adoption.${k} is not a list`);
    if (counts != null && !isObj(counts))
      p.push(`${name}: adoption.counts is not an object`);
    return p; // the cross-checks need all five
  }
  const lists = { barriers, unconfirmed, lost, inventory };
  for (const [k, list] of Object.entries(lists))
    if (list.some((x) => !isObj(x))) {
      p.push(`${name}: adoption.${k} has an entry that is not an object`);
      return p; // the cross-checks read fields of every entry
    }
  if (counts.total !== barriers.length)
    p.push(
      `${name}: adoption.counts.total ${counts.total} != barriers ${barriers.length}`,
    );
  const auto = barriers.filter((b) => b.remediation === "auto").length;
  const human = barriers.filter((b) => b.remediation === "human").length;
  if (auto + human !== barriers.length)
    p.push(`${name}: a barrier has a remediation other than auto/human`);
  if (counts.auto !== auto || counts.human !== human)
    p.push(
      `${name}: adoption.counts auto/human (${counts.auto}/${counts.human}) != barriers (${auto}/${human})`,
    );
  const target = unconfirmed.filter((u) => u.scope === "target").length;
  const tool = unconfirmed.filter((u) => u.scope === "tool").length;
  if (target !== counts.unconfirmedTarget || tool !== counts.unconfirmedTool)
    p.push(`${name}: adoption.unconfirmed does not match counts`);
  p.push(
    ...checkVerdict(name, a, barriers as BarrierLike[], counts, noMaterial),
  );
  const lostAssets = inventory.filter((x) => x.lostOnAdoption && !x.outOfScope);
  if (lost.length !== lostAssets.length)
    p.push(
      `${name}: adoption.lost (${lost.length}) != in-scope inventory assets lost on adoption (${lostAssets.length})`,
    );
  return p;
}

interface BarrierLike {
  id: string;
  asset?: string;
  remediation: string;
}

/**
 * The verdict must follow from the barriers it is shown with (same rule as
 * computeAdoptionVerdict, see DECISION_RULE_NOTE): adoptable only with no
 * barrier and no target-specific unconfirmed item; not-feasible only when one
 * steering file has two or more human-judgement C2 barriers (and the reverse,
 * except for undeterminable, which has precedence); undeterminable exactly
 * when the target has no diagnostic material.
 */
function checkVerdict(
  name: string,
  a: Partial<AdoptionJson>,
  barriers: BarrierLike[],
  counts: Record<string, unknown>,
  noMaterial: boolean | undefined,
): string[] {
  const p: string[] = [];
  const key = a.verdictKey as AdoptionVerdictKey;
  if (!ADOPTION_KEYS.includes(key)) return p; // reported by the caller
  if (a.verdict !== ADOPTION_VERDICT_LABEL[key])
    p.push(
      `${name}: adoption.verdict "${a.verdict}" does not match verdictKey "${key}" (${ADOPTION_VERDICT_LABEL[key]})`,
    );
  if (noMaterial !== undefined) {
    if (key === "undeterminable" && !noMaterial)
      p.push(
        `${name}: verdict undeterminable but the target has diagnostic material (some axis is scored)`,
      );
    if (key !== "undeterminable" && noMaterial)
      p.push(
        `${name}: the target has no diagnostic material (every axis is no-material) but the verdict is ${key}, not undeterminable`,
      );
  }
  const perFile = new Map<string, number>();
  for (const b of barriers)
    if (
      b.id === "C2" &&
      b.remediation === "human" &&
      typeof b.asset === "string" &&
      b.asset.startsWith(".kiro/steering/")
    )
      perFile.set(b.asset, (perFile.get(b.asset) ?? 0) + 1);
  const contradicted = [...perFile.values()].some((n) => n >= 2);
  const clean = barriers.length === 0 && counts["unconfirmedTarget"] === 0;
  if (key === "adoptable" && !clean)
    p.push(
      `${name}: verdict adoptable but there are ${barriers.length} barriers / ${String(counts["unconfirmedTarget"])} target-specific unconfirmed items`,
    );
  if (key === "not-feasible" && !contradicted)
    p.push(
      `${name}: verdict not-feasible but no steering file has 2+ human C2 barriers`,
    );
  if (key === "conditional" && (clean || contradicted))
    p.push(
      `${name}: verdict conditional does not follow from the barriers (${clean ? "none" : "a steering file has 2+ human C2 barriers"})`,
    );
  if (contradicted && key !== "not-feasible" && key !== "undeterminable")
    p.push(
      `${name}: a steering file has 2+ human C2 barriers but the verdict is ${key}`,
    );
  return p;
}

function checkFindingsBlock(
  name: string,
  s: Snapshot,
  f: FindingDetail[],
): string[] {
  const p: string[] = [];
  if (f.some((x) => !isObj(x))) {
    p.push(`${name}: findings has an entry that is not an object`);
    return p;
  }
  for (const x of f)
    if (!SCORING.includes(x.scoring))
      p.push(`${name}: finding ${x.id} has unknown scoring "${x.scoring}"`);
  const dup = f.filter((x) => x.scoring === "duplicate").length;
  if (dup !== s.evaluation.excluded)
    p.push(
      `${name}: findings marked duplicate (${dup}) != evaluation.excluded (${s.evaluation.excluded})`,
    );
  const by = (sev: Severity): number =>
    f.filter((x) => DIAGNOSIS_AXES.has(x.axis) && x.severity === sev).length;
  const d = s.diagnosis;
  if (
    by("death-cause-likely") !== d.death ||
    by("sign") !== d.sign ||
    by("info") !== d.info ||
    by("no-material") !== d.noMaterial
  )
    p.push(`${name}: findings do not add up to the diagnosis counts`);
  return p;
}

/** The hand-authored/recorded parts and the provenance fields must survive a re-measurement. */
export function checkProvenanceKept(name: string, s: Snapshot): string[] {
  const p: string[] = [];
  const pr = s.provenance;
  // owner/name, or a neutral label for a third-party dataset (Issue #21).
  if (!pr.repository?.trim())
    p.push(`${name}: provenance.repository is missing`);
  if (!pr.method) p.push(`${name}: provenance.method is missing`);
  if (!(s.display?.id && s.display.targetName))
    p.push(`${name}: display block is missing`);
  return p;
}

export interface VerifyOptions {
  root: string;
  git: GitQueries;
  /** Directory holding one checkout per snapshot name, to re-measure. */
  targetsDir?: string;
  /**
   * Applied to every re-measurement before it is compared, the same as
   * measure-snapshot.ts --redact applied when the snapshot was written.
   */
  redactions?: readonly Redaction[];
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
    problems.push(...checkProvenanceKept(name, s));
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
      const m = redact(measureTarget(dir, now), opts.redactions ?? []);
      if (JSON.stringify(m.diagnosis) !== JSON.stringify(s.diagnosis))
        problems.push(
          `${name}: re-measured diagnosis differs: committed ${JSON.stringify(s.diagnosis)}, now ${JSON.stringify(m.diagnosis)}`,
        );
      if (JSON.stringify(m.evaluation) !== JSON.stringify(s.evaluation))
        problems.push(`${name}: re-measured evaluation differs from committed`);
      if (JSON.stringify(m.adoption) !== JSON.stringify(s.adoption))
        problems.push(`${name}: re-measured adoption differs from committed`);
      if (JSON.stringify(m.findings) !== JSON.stringify(s.findings))
        problems.push(`${name}: re-measured findings differ from committed`);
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
      "usage: node scripts/snapshot.ts --verify [--targets-dir <dir> [--redact <from>=<to>]...]",
    );
    return 2;
  }
  let redactions: Redaction[];
  try {
    redactions = redactionsOf(argv);
  } catch (e) {
    console.error((e as Error).message);
    return 2;
  }
  const root = fileURLToPath(new URL("..", import.meta.url));
  const problems = await verifySnapshots({
    root,
    git: gitQueries(root),
    ...(targetsDir === undefined ? {} : { targetsDir }),
    redactions,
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
