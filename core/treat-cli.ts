import { spawnSync } from "node:child_process";
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  AIDLC_BASELINE_VERSION,
  BARRIER_KINDS,
  TARGET_HARNESS,
  countBarriers,
  runAdoptionEvaluation,
} from "./adoption.ts";
import { isInside } from "./cli.ts";
import type { CliIO } from "./cli.ts";
import { countBySeverity } from "./report.ts";
import { runDiagnosis } from "./run.ts";
import { runEvaluation } from "./evaluation.ts";
import {
  applyTreatments,
  INSTALL_ARGS,
  INSTALL_COMMAND,
  makeScratchCopy,
  planTreatments,
  rmScratch,
} from "./treat.ts";
import type { PlanOptions, Treatment, TreatmentPlan } from "./treat.ts";
import type { DiagnosisResult } from "./types.ts";
import type { EvaluationResult } from "./evaluation.ts";
import type {
  AdoptionCounts,
  AdoptionResult,
  AdoptionVerdictKey,
  Barrier,
  BarrierCounts,
} from "./adoption.ts";

export const USAGE =
  "Usage: npm run treat -- <targetRepoPath> --copy-to <dir> [--approve t1,t2] [--out <reportPath>]";

const CORE_DIR = dirname(fileURLToPath(import.meta.url));

export interface StepResult {
  name: string;
  command: string;
  exitCode: number;
  /** Tail of combined output (key output). */
  output: string;
}

export type StepRunner = (
  cwd: string,
  command: string,
  args: string[],
) => { exitCode: number; output: string };

export const defaultRunner: StepRunner = (cwd, command, args) => {
  const r = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    timeout: 600_000,
    maxBuffer: 64 * 1024 * 1024,
  });
  return {
    exitCode: r.status ?? 1,
    output: `${r.stdout ?? ""}${r.stderr ?? ""}${r.error ? String(r.error) : ""}`,
  };
};

function tail(s: string, max = 20): string {
  const lines = s.trimEnd().split(/\r?\n/);
  return lines.slice(-max).join("\n");
}

/** Build + test status steps used for BEFORE (pristine) and AFTER. */
export function runBuildSteps(dir: string, run: StepRunner): StepResult[] {
  const steps: [string, string, string[]][] = [
    ["install", INSTALL_COMMAND, INSTALL_ARGS],
    ["build", "npm", ["run", "build"]],
    ["test", "npm", ["test"]],
  ];
  return steps.map(([name, cmd, args]) => {
    const r = run(dir, cmd, args);
    return {
      name,
      command: `${cmd} ${args.join(" ")}`,
      exitCode: r.exitCode,
      output: tail(r.output),
    };
  });
}

/** AFTER verification: install, build, test, diagnosis CLI, evaluation CLI (in this order). */
export function verifyCopy(dir: string, run: StepRunner): StepResult[] {
  const steps = runBuildSteps(dir, run);
  for (const [name, script] of [
    ["diagnose", "diagnose.ts"],
    ["evaluate", "evaluate.ts"],
  ] as const) {
    const args = [join(CORE_DIR, script), dir];
    const r = run(dir, process.execPath, args);
    steps.push({
      name,
      command: `node core/${script} <copy>`,
      exitCode: r.exitCode,
      output: tail(r.output),
    });
  }
  return steps;
}

/**
 * Adoption barriers of a directory: the diagnosis is re-run (read-only) and
 * the barriers are counted by kind. Static probes only, so provisional.
 */
export function measureBarriers(
  dir: string,
  now: Date = new Date(),
): BarrierCounts {
  return countBarriers(runAdoptionEvaluation(dir, now).adoption.barriers);
}

/** The adoption verdict of one side of a treat run, as `npm run evaluate` reports it. */
export interface AdoptionVerdictJson {
  verdictKey: AdoptionVerdictKey;
  /** Engine label (Japanese), e.g. 条件付き可能. */
  verdict: string;
  /** The evaluation's own reasons for the verdict, verbatim. */
  reasons: string[];
  counts: AdoptionCounts;
}

/**
 * Adoption verdict of a directory: the same runAdoptionEvaluation that
 * `npm run evaluate` uses, read as is (the verdict rule is not repeated
 * here). Static probes only, so provisional.
 */
export function measureAdoptionVerdict(
  dir: string,
  now: Date = new Date(),
): AdoptionVerdictJson {
  const a = runAdoptionEvaluation(dir, now).adoption;
  return {
    verdictKey: a.verdict.key,
    verdict: a.verdict.label,
    reasons: [...a.verdict.reasons],
    counts: { ...a.counts },
  };
}

export interface ReportInput {
  target: string;
  copyDir: string;
  generatedAt: string;
  diagnosis: DiagnosisResult;
  evaluation: EvaluationResult;
  /** Barriers of the pristine scratch copy (before any treatment); absent when not measured. */
  beforeBarriers?: BarrierCounts;
  /** Barriers of the treated copy (diagnosis re-run after treatment); absent when not measured. */
  afterBarriers?: BarrierCounts;
  /** Adoption verdict of the pristine scratch copy; absent when not measured. */
  beforeAdoption?: AdoptionVerdictJson;
  /** Adoption verdict re-evaluated on the treated copy; absent when not measured. */
  afterAdoption?: AdoptionVerdictJson;
  beforeSteps: StepResult[];
  applied: Treatment[];
  notApplied: Treatment[];
  manual: TreatmentPlan["manual"];
  afterSteps: StepResult[];
  afterDiagnosis: DiagnosisResult;
  afterEvaluation: EvaluationResult;
}

const stepTable = (steps: StepResult[]): string[] => [
  "| Step | Command | Exit code |",
  "|---|---|---|",
  ...steps.map((s) => `| ${s.name} | \`${s.command}\` | ${s.exitCode} |`),
];

const stepOutput = (steps: StepResult[]): string[] =>
  steps.flatMap((s) => [
    "",
    `<details><summary>${s.name} output (tail)</summary>`,
    "",
    "```",
    s.output.replace(/```/g, "'''"),
    "```",
    "",
    "</details>",
  ]);

function summary(d: DiagnosisResult, e: EvaluationResult): string[] {
  const c = countBySeverity(d.findings);
  return [
    `- Findings: death-cause-likely=${c["death-cause-likely"]}, sign=${c.sign}, info=${c.info}, no-material=${c["no-material"]}`,
    `- Evaluation verdict: ${e.verdict.label}`,
    ...e.axes.map(
      (a) => `- ${a.label}: ${a.score === null ? "no material" : a.score}`,
    ),
  ];
}

function barrierLine(c: BarrierCounts | undefined): string {
  if (c === undefined)
    return "- Adoption barriers: not measured (the barrier measurement failed; see the warning on stderr)";
  const kinds = BARRIER_KINDS.map((k) => `${k}=${c.byKind[k]}`).join(", ");
  return `- Adoption barriers (static probes, provisional; baseline AI-DLC ${AIDLC_BASELINE_VERSION}, harness ${TARGET_HARNESS}): total=${c.total} (auto=${c.auto}, human=${c.human}; ${kinds})`;
}

function adoptionVerdictLines(v: AdoptionVerdictJson | undefined): string[] {
  if (v === undefined)
    return [
      "- Adoption verdict: not measured (the adoption re-evaluation failed; see the warning on stderr)",
    ];
  return [
    `- Adoption verdict (static re-evaluation, provisional): ${v.verdict} (${v.verdictKey})`,
    ...v.reasons.map((r) => `  - ${r}`),
  ];
}

export function renderTreatmentReport(r: ReportInput): string {
  const L: string[] = [
    "# Treatment Report",
    "",
    `- Target (never modified): ${r.target}`,
    `- Treated copy: ${r.copyDir}`,
    `- Generated: ${r.generatedAt}`,
    "",
    "## Before",
    "",
    "Measured on a pristine scratch copy of the target (before any treatment).",
    "",
    ...summary(r.diagnosis, r.evaluation),
    barrierLine(r.beforeBarriers),
    ...adoptionVerdictLines(r.beforeAdoption),
    "",
    ...stepTable(r.beforeSteps),
    ...stepOutput(r.beforeSteps),
    "",
    "## Applied treatments",
    "",
  ];
  if (r.applied.length === 0) L.push("No treatments were applied.", "");
  for (const t of r.applied) {
    L.push(
      `### ${t.id} (${t.kind})`,
      "",
      t.description,
      "",
      `- Source findings: ${t.sourceFindingIds.join(", ")}`,
      `- Target files: ${t.targetFiles.join(", ")}`,
      "",
      "```diff",
      t.diff || "(no diff preview)",
      "```",
      "",
    );
    if (t.steeringSections) {
      const list = (xs: { heading: string }[]): string[] =>
        xs.length === 0 ? ["  - (none)"] : xs.map((x) => `  - ${x.heading}`);
      L.push(
        "- Kept sections (human-written, no claim about the measured facts):",
        ...list(t.steeringSections.kept),
        "- Replaced sections (superseded by measured facts):",
        ...list(t.steeringSections.replaced),
        "- Preserved rule lines (extracted from replaced sections, kept verbatim; only what the rule-line extractor recognizes):",
        ...(t.steeringSections.preserved.length === 0
          ? ["  - (none)"]
          : t.steeringSections.preserved.flatMap((p) =>
              p.rules.map((r) => `  - [${p.heading}] ${r}`),
            )),
        "- Superseded lines (claim a measured fact, replaced by the measured facts; re-add after fixing if still needed):",
        ...(t.steeringSections.superseded.length === 0
          ? ["  - (none)"]
          : t.steeringSections.superseded.flatMap((d) =>
              d.lines.map((l) => `  - [${d.heading}] ${l}`),
            )),
        "- Deleted lines (neither a measured-fact claim nor an extracted rule):",
        ...(t.steeringSections.dropped.length === 0
          ? ["  - (none)"]
          : t.steeringSections.dropped.flatMap((d) =>
              d.lines.map((l) => `  - [${d.heading}] ${l}`),
            )),
        "",
      );
    }
  }
  if (r.notApplied.length > 0)
    L.push(
      "Proposed but not approved (not applied): " +
        r.notApplied.map((t) => t.id).join(", "),
      "",
    );
  if (r.manual.length > 0)
    L.push(
      "Manual items (no deterministic treatment):",
      ...r.manual.map((m) => `- ${m.kind}: ${m.reason}`),
      "",
    );
  L.push(
    "## After",
    "",
    "Measured by running the commands below inside the treated copy. Values are measured results only; nothing here is a projection.",
    "",
    ...summary(r.afterDiagnosis, r.afterEvaluation),
    barrierLine(r.afterBarriers),
    ...adoptionVerdictLines(r.afterAdoption),
    "",
    ...stepTable(r.afterSteps),
    ...stepOutput(r.afterSteps),
    "",
  );
  const bt = r.afterSteps.filter(
    (s) => s.name === "build" || s.name === "test",
  );
  L.push(
    bt.length === 2 && bt.every((s) => s.exitCode === 0)
      ? "Revival verified: build and test both exited 0 in the treated copy."
      : "Revival NOT verified: build and/or test did not exit 0 in the treated copy.",
    "",
  );
  return L.join("\n");
}

// ------------------------------------------------------- machine-readable result

/** Prefix of the one-line JSON result printed after an applied run (read by the dashboard). */
export const RESULT_MARKER = "WALL_DOCTOR_RESULT";
export const RESULT_SCHEMA = "wall-doctor/treatment-result@1";
/**
 * Version of the `barriers` block inside the result. It is versioned on its
 * own so the envelope (RESULT_SCHEMA) stays readable by consumers that only
 * know build/test: the block is additive and they ignore unknown keys.
 */
export const BARRIER_RESULT_SCHEMA = "wall-doctor/treatment-barriers@1";

/** Barrier state before and after treatment, from the same run. */
export interface TreatmentBarriersJson {
  schema: typeof BARRIER_RESULT_SCHEMA;
  /** The reference the barriers are judged against. */
  baseline: { version: string; harness: string };
  /** Always true: the barriers come from static probes, not from running AI-DLC. */
  provisional: true;
  /** Diagnosis of the pristine scratch copy (before any treatment). */
  before: BarrierCounts;
  /** Diagnosis re-run on the treated copy. */
  after: BarrierCounts;
}

/**
 * Version of the `adoption` block inside the result, versioned on its own
 * like BARRIER_RESULT_SCHEMA (additive; the envelope stays @1).
 */
export const ADOPTION_RESULT_SCHEMA = "wall-doctor/treatment-adoption@1";

/** Adoption verdict before and after treatment, from the same run. */
export interface TreatmentAdoptionJson {
  schema: typeof ADOPTION_RESULT_SCHEMA;
  /** The reference the verdict is judged against. */
  baseline: { version: string; harness: string };
  /** Always true: a static evaluation; AI-DLC was not run. */
  provisional: true;
  /** Evaluation of the pristine scratch copy (before any treatment). */
  before: AdoptionVerdictJson;
  /** Evaluation re-run on the treated copy. */
  after: AdoptionVerdictJson;
}

export interface TreatmentResultJson {
  schema: typeof RESULT_SCHEMA;
  target: string;
  copyDir: string;
  applied: string[];
  notApplied: string[];
  /** Exit codes measured on a pristine scratch copy (before any treatment). */
  before: { build: number; test: number };
  /** Exit codes measured inside the treated copy. */
  after: { build: number; test: number };
  /** Omitted when the barrier measurement failed (the run still reports build/test). */
  barriers?: TreatmentBarriersJson;
  /** Omitted when the adoption re-evaluation failed (the run still reports build/test). */
  adoption?: TreatmentAdoptionJson;
  revivalVerified: boolean;
  generatedAt: string;
}

function exitOf(steps: StepResult[], name: string): number {
  return steps.find((s) => s.name === name)?.exitCode ?? 1;
}

/** `WALL_DOCTOR_RESULT {json}`: measured exit codes of one applied run, on a single line. */
export function treatmentResultLine(r: {
  target: string;
  copyDir: string;
  applied: Treatment[];
  notApplied: Treatment[];
  beforeSteps: StepResult[];
  afterSteps: StepResult[];
  /** Both present, or the barriers block is omitted. */
  barriers?: { before: BarrierCounts; after: BarrierCounts };
  /** Both present, or the adoption block is omitted. */
  adoption?: { before: AdoptionVerdictJson; after: AdoptionVerdictJson };
  generatedAt: string;
}): string {
  const after = {
    build: exitOf(r.afterSteps, "build"),
    test: exitOf(r.afterSteps, "test"),
  };
  const json: TreatmentResultJson = {
    schema: RESULT_SCHEMA,
    target: r.target,
    copyDir: r.copyDir,
    applied: r.applied.map((t) => t.id),
    notApplied: r.notApplied.map((t) => t.id),
    before: {
      build: exitOf(r.beforeSteps, "build"),
      test: exitOf(r.beforeSteps, "test"),
    },
    after,
    ...(r.barriers
      ? {
          barriers: {
            schema: BARRIER_RESULT_SCHEMA,
            baseline: {
              version: AIDLC_BASELINE_VERSION,
              harness: TARGET_HARNESS,
            },
            provisional: true as const,
            before: r.barriers.before,
            after: r.barriers.after,
          },
        }
      : {}),
    ...(r.adoption
      ? {
          adoption: {
            schema: ADOPTION_RESULT_SCHEMA,
            baseline: {
              version: AIDLC_BASELINE_VERSION,
              harness: TARGET_HARNESS,
            },
            provisional: true as const,
            before: r.adoption.before,
            after: r.adoption.after,
          },
        }
      : {}),
    revivalVerified: after.build === 0 && after.test === 0,
    generatedAt: r.generatedAt,
  };
  return `${RESULT_MARKER} ${JSON.stringify(json)}`;
}

// --------------------------------------------------- machine-readable diagnosis

/** Prefix of the one-line JSON adoption diagnosis printed before the proposals (read by the dashboard). */
export const DIAGNOSIS_MARKER = "WALL_DOCTOR_DIAGNOSIS";
export const DIAGNOSIS_SCHEMA = "wall-doctor/diagnosis-result@1";

export interface DiagnosisResultJson {
  schema: typeof DIAGNOSIS_SCHEMA;
  /** Absolute path of the patient repository (read-only). */
  target: string;
  /** Repository name the engine reports for the target. */
  targetName: string;
  verdictKey: AdoptionVerdictKey;
  /** Always true: a static evaluation, not a measurement. */
  provisional: true;
  /** What produced the verdict: static probes only (nothing was built, tested or run). */
  evaluation: "static";
  baseline: { version: string; harness: string };
  counts: AdoptionCounts;
  /** Barrier count per source check id (C2, C3, R3, H4, A2, ...). */
  barriersByKind: Record<string, number>;
  barriers: Barrier[];
  /** Messages of the unknowns specific to this target (they count in the verdict). */
  unconfirmedTarget: { message: string; assets: string[] }[];
  verdictReasons: string[];
  aidlc: { present: boolean; versions: string[] };
  generatedAt: string;
}

/** `WALL_DOCTOR_DIAGNOSIS {json}`: the static adoption verdict and its barriers, on a single line. */
export function diagnosisResultLine(r: {
  target: string;
  targetName: string;
  adoption: AdoptionResult;
  generatedAt: string;
}): string {
  const a = r.adoption;
  const byKind: Record<string, number> = {};
  for (const b of a.barriers) byKind[b.id] = (byKind[b.id] ?? 0) + 1;
  const json: DiagnosisResultJson = {
    schema: DIAGNOSIS_SCHEMA,
    target: r.target,
    targetName: r.targetName,
    verdictKey: a.verdict.key,
    provisional: true,
    evaluation: "static",
    baseline: { ...a.baseline },
    counts: { ...a.counts },
    barriersByKind: byKind,
    barriers: a.barriers.map((b) => ({
      key: b.key,
      id: b.id,
      title: b.title,
      ...(b.asset !== undefined ? { asset: b.asset } : {}),
      remediation: b.remediation,
    })),
    unconfirmedTarget: a.unconfirmed
      .filter((u) => u.scope === "target")
      .map((u) => ({ message: u.message, assets: [...u.assets] })),
    verdictReasons: [...a.verdict.reasons],
    aidlc: { present: a.aidlc.present, versions: [...a.aidlc.versions] },
    generatedAt: r.generatedAt,
  };
  // JSON.stringify escapes newlines inside strings, so this stays one line.
  return `${DIAGNOSIS_MARKER} ${JSON.stringify(json)}`;
}

// -------------------------------------------------------------------- CLI

interface Args {
  target?: string;
  copyTo?: string;
  approve?: string[];
  out?: string;
  help: boolean;
}

function parseArgs(argv: string[]): Args | string {
  const args: Args = { help: false };
  const val = (i: number): string | undefined => {
    const v = argv[i];
    return v === undefined || v.startsWith("--") ? undefined : v;
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    const eq = a.startsWith("--") ? a.indexOf("=") : -1;
    const flag = eq > 0 ? a.slice(0, eq) : a;
    if (a === "--help" || a === "-h") args.help = true;
    else if (["--copy-to", "--approve", "--out"].includes(flag)) {
      const v = eq > 0 ? a.slice(eq + 1) : val(++i);
      if (v === undefined) return `${flag} requires a value`;
      if (flag === "--copy-to") args.copyTo = v;
      else if (flag === "--out") args.out = v;
      else
        args.approve = v
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
    } else if (a.startsWith("-")) return `unknown option: ${a}`;
    else if (args.target === undefined) args.target = a;
    else return `unexpected extra argument: ${a}`;
  }
  return args;
}

export interface TreatDeps {
  run?: StepRunner;
  plan?: PlanOptions;
  /** Adoption evaluation behind the diagnosis line (tests inject a failing one). */
  adoption?: (target: string, now: Date) => AdoptionResult;
  /** Barrier measurement of a copy (tests inject a failing one). */
  barriers?: (dir: string, now: Date) => BarrierCounts;
  /** Adoption verdict of a copy (tests inject a failing one). */
  adoptionVerdict?: (dir: string, now: Date) => AdoptionVerdictJson;
}

/** Exit code: 0 = ok (dry-run or applied), 2 = usage error, 1 = IO/other error. */
export function main(argv: string[], io: CliIO, deps: TreatDeps = {}): number {
  const args = parseArgs(argv);
  if (typeof args === "string") {
    io.err(`error: ${args}\n${USAGE}`);
    return 2;
  }
  if (args.help) {
    io.out(USAGE);
    return 0;
  }
  if (args.target === undefined || args.copyTo === undefined) {
    io.err(
      `error: missing ${args.target === undefined ? "<targetRepoPath>" : "--copy-to"}\n${USAGE}`,
    );
    return 2;
  }
  const target = resolve(args.target);
  try {
    if (!statSync(target).isDirectory()) throw new Error("not a directory");
  } catch {
    io.err(`error: target repo path is not a readable directory: ${target}`);
    return 1;
  }
  for (const [flag, p] of [
    ["--copy-to", args.copyTo],
    ["--out", args.out],
  ] as const) {
    if (p !== undefined && isInside(target, p)) {
      io.err(
        `error: ${flag} must be outside the target repo (it is never modified): ${resolve(p)}`,
      );
      return 2;
    }
  }
  const now = io.now?.() ?? new Date();
  const run = deps.run ?? defaultRunner;

  let diagnosis: DiagnosisResult;
  let plan: TreatmentPlan;
  try {
    diagnosis = runDiagnosis(target, now);
    plan = planTreatments(diagnosis, deps.plan);
  } catch (e) {
    io.err(
      `error: planning failed: ${e instanceof Error ? e.message : String(e)}`,
    );
    return 1;
  }

  // The adoption diagnosis comes first, before any proposal (read by the
  // dashboard). It is a reporting line only: if it cannot be produced, the run
  // goes on without it and says so on stderr.
  try {
    const adoption = (
      deps.adoption ?? ((t, n) => runAdoptionEvaluation(t, n).adoption)
    )(target, now);
    io.out(
      diagnosisResultLine({
        target,
        targetName: diagnosis.repoName,
        adoption,
        generatedAt: now.toISOString(),
      }),
    );
  } catch (e) {
    io.err(
      `warning: ${DIAGNOSIS_MARKER} line skipped (adoption evaluation failed: ${e instanceof Error ? e.message : String(e)})`,
    );
  }
  const lines = [`Wall Doctor - treatment proposals: ${diagnosis.repoName}`];
  if (plan.proposals.length === 0) lines.push("  (no deterministic proposals)");
  for (const t of plan.proposals)
    lines.push(
      "",
      `  ${t.id} [${t.kind}] findings: ${t.sourceFindingIds.join(", ")}`,
      `    files: ${t.targetFiles.join(", ")}`,
      `    ${t.description}`,
      ...t.diff.split("\n").map((l) => `    ${l}`),
    );
  for (const m of plan.manual)
    lines.push("", `  manual: ${m.kind}: ${m.reason}`);
  io.out(lines.join("\n"));

  if (args.approve === undefined || args.approve.length === 0) {
    io.out(
      "\nDry-run: nothing was applied and no copy was created. Re-run with --approve <ids> to apply.",
    );
    return 0;
  }

  let scratch: string | undefined;
  try {
    const result = applyTreatments(plan, args.approve, target, args.copyTo);
    io.out(
      `\nApplied ${result.applied.map((t) => t.id).join(", ")} to copy: ${result.copyDir}`,
    );
    const evaluation = runEvaluation(target, now);
    scratch = makeScratchCopy(target);
    // Both sides are diagnosed on a copy made by the same copyRepo, before
    // any install, so only the approved edits differ between them.
    // Reporting only: the treatment is already applied, so a failure here must
    // not lose the build/test result. Both sides or neither.
    let barriers: { before: BarrierCounts; after: BarrierCounts } | undefined;
    try {
      const measure = deps.barriers ?? measureBarriers;
      barriers = {
        before: measure(scratch, now),
        after: measure(result.copyDir, now),
      };
    } catch (e) {
      io.err(
        `warning: barrier measurement skipped; the result line has no barriers block (${e instanceof Error ? e.message : String(e)})`,
      );
    }
    // The adoption verdict of the same two copies, at the same point (before
    // any install), from the evaluation `npm run evaluate` runs. Reporting
    // only, both sides or neither, like the barriers.
    let adoption:
      { before: AdoptionVerdictJson; after: AdoptionVerdictJson } | undefined;
    try {
      const evaluate = deps.adoptionVerdict ?? measureAdoptionVerdict;
      adoption = {
        before: evaluate(scratch, now),
        after: evaluate(result.copyDir, now),
      };
    } catch (e) {
      io.err(
        `warning: adoption re-evaluation skipped; the result line has no adoption block (${e instanceof Error ? e.message : String(e)})`,
      );
    }
    const beforeSteps = runBuildSteps(scratch, run);
    const afterSteps = verifyCopy(result.copyDir, run);
    for (const s of afterSteps) io.out(`  after: ${s.name} exit ${s.exitCode}`);
    if (barriers)
      io.out(
        `  barriers (static, provisional): before ${barriers.before.total} -> after ${barriers.after.total}`,
      );
    if (adoption)
      io.out(
        `  adoption verdict (static, provisional): before ${adoption.before.verdictKey} -> after ${adoption.after.verdictKey}`,
      );
    io.out(
      treatmentResultLine({
        target,
        copyDir: result.copyDir,
        applied: result.applied,
        notApplied: result.notApplied,
        beforeSteps,
        afterSteps,
        barriers,
        adoption,
        generatedAt: now.toISOString(),
      }),
    );
    if (args.out !== undefined) {
      const report = renderTreatmentReport({
        target,
        copyDir: result.copyDir,
        generatedAt: now.toISOString(),
        diagnosis,
        evaluation,
        beforeBarriers: barriers?.before,
        afterBarriers: barriers?.after,
        beforeAdoption: adoption?.before,
        afterAdoption: adoption?.after,
        beforeSteps,
        applied: result.applied,
        notApplied: result.notApplied,
        manual: plan.manual,
        afterSteps,
        afterDiagnosis: runDiagnosis(result.copyDir, now),
        afterEvaluation: runEvaluation(result.copyDir, now),
      });
      const p = resolve(args.out);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, report, "utf8");
      io.out(`report written: ${p}`);
    }
  } catch (e) {
    io.err(`error: ${e instanceof Error ? e.message : String(e)}`);
    return e instanceof Error && /unknown treatment id/.test(e.message) ? 2 : 1;
  } finally {
    if (scratch) rmScratch(scratch);
  }
  return 0;
}
