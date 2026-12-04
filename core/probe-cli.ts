import type { CliIO } from "./cli.ts";
import {
  abandonProbe,
  prepareProbe,
  probeAbandonedLine,
  probeFailedLine,
  probeLine,
  probePreparedLine,
  scoreProbe,
} from "./probe.ts";
import type { ProbeOptions, SessionState } from "./probe.ts";
import { WatchInputError } from "./watch.ts";
import { NONCE } from "./wall-doctor-home.ts";

// Run from a terminal by the owner (S3a), or as one of the three pinned
// commands of a dashboard probe-task run (S3b): the page emits them only from
// ui/src/probe-run.ts, into wall-doctor-probe-* sessions of the probe-runner
// agent, and approves each one exactly. The diagnostician's config never
// lists this command and the Bot never runs it (ui/src/agent-allowance.test.ts
// pins that). `--nonce` marks a panel run: prepare records runner "panel",
// and every result line carries the nonce.
export const USAGE = [
  "Usage: npm run probe -- prepare <targetRepoPath> --id <experimentId> --probe <probeId> --copy-to <copyDir> [--nonce <hex>]",
  "       npm run probe -- score --run <runId> --session manual [--model <id|auto> [--model-version <v>]]",
  "       npm run probe -- score --run <runId> --session ended|stopped|throttled [--resumes <0-3>] [--outside-scope <n>] [--nonce <hex>]",
  "       npm run probe -- abandon --run <runId> [--nonce <hex>]",
].join("\n");

type Sub = "prepare" | "score" | "abandon";
const FLAGS: Record<Sub, Set<string>> = {
  prepare: new Set(["--id", "--probe", "--copy-to", "--nonce"]),
  score: new Set([
    "--run",
    "--session",
    "--model",
    "--model-version",
    "--resumes",
    "--outside-scope",
    "--nonce",
  ]),
  abandon: new Set(["--run", "--nonce"]),
};
const REQUIRED: Record<Sub, string[]> = {
  prepare: ["--id", "--probe", "--copy-to"],
  score: ["--run", "--session"],
  abandon: ["--run"],
};
const SUBS = new Set<string>(["prepare", "score", "abandon"]);
const SESSIONS = new Set<string>(["manual", "ended", "stopped", "throttled"]);
const COUNT = /^(?:0|[1-9]\d{0,5})$/;

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

function parse(
  argv: string[],
): { sub: Sub; target?: string; one: Map<string, string> } | string {
  const sub = argv[0];
  if (sub === undefined || !SUBS.has(sub))
    return "expected a subcommand: prepare, score or abandon";
  const s = sub as Sub;
  let target: string | undefined;
  const one = new Map<string, string>();
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith("-")) {
      if (s !== "prepare" || target !== undefined)
        return `unexpected extra argument: ${a}`;
      target = a;
      continue;
    }
    if (!FLAGS[s].has(a)) return `unknown option for ${s}: ${a}`;
    const v = argv[++i];
    if (v === undefined || v.startsWith("--")) return `${a} requires a value`;
    if (one.has(a)) return `${a} given twice`;
    one.set(a, v);
  }
  if (s === "prepare" && target === undefined)
    return "expected a target repo path";
  for (const f of REQUIRED[s]) if (!one.has(f)) return `${f} is required`;
  if (one.has("--model-version") && !one.has("--model"))
    return "--model-version needs --model";
  const nonce = one.get("--nonce");
  if (nonce !== undefined && !NONCE.test(nonce))
    return "--nonce must be 16-64 lowercase hex characters";
  if (s === "score") {
    const session = one.get("--session")!;
    if (!SESSIONS.has(session))
      return `--session must be manual, ended, stopped or throttled: ${session}`;
    for (const f of ["--resumes", "--outside-scope"])
      if (one.has(f) && !COUNT.test(one.get(f)!))
        return `${f} must be a non-negative integer`;
    const panelOnly = ["--resumes", "--outside-scope"].filter((f) =>
      one.has(f),
    );
    if (session === "manual" && panelOnly.length > 0)
      return `${panelOnly.join(", ")}: only with --session ended, stopped or throttled (a run started on the dashboard panel)`;
    if (session !== "manual" && one.has("--model"))
      return "--model is only for --session manual (a panel run records the model pinned in its agent definition)";
  }
  return { sub: s, target, one };
}

const outcomeWords: Record<string, string> = {
  followed: "followed the rule",
  "not-followed": "did not follow the rule",
  "no-opportunity": "gave the rule no opportunity",
  incomplete: "incomplete",
  invalid: "invalid",
};

/**
 * Prepare, score or abandon one probe-task run. Exit code: 0 = done, 2 =
 * usage or input the owner can fix (a refusal names its code), 1 = the
 * copy or a record could not be written. With --nonce, a failure also
 * prints a WALL_DOCTOR_PROBE_FAILED line the panel can read.
 */
export function main(
  argv: string[],
  io: CliIO,
  deps: ProbeOptions = {},
): number {
  if (argv.length === 1 && (argv[0] === "--help" || argv[0] === "-h")) {
    io.out(USAGE);
    return 0;
  }
  const p = parse(argv);
  if (typeof p === "string") {
    io.err(`error: ${p}\n${USAGE}`);
    return 2;
  }
  const opts = { ...deps, now: deps.now ?? io.now };
  const nonce = p.one.get("--nonce") ?? "";
  try {
    if (p.sub === "prepare") {
      const prepared = prepareProbe(
        p.target!,
        {
          experimentId: p.one.get("--id")!,
          probeId: p.one.get("--probe")!,
          copyTo: p.one.get("--copy-to")!,
          runner: nonce ? "panel" : "terminal",
        },
        opts,
      );
      const r = prepared.record;
      io.out(
        [
          `Wall Doctor - probe-task run prepared: ${r.runId} (${r.projectKey}/${r.experimentId}/${r.probeId})${nonce ? ", started from the dashboard panel" : ""}`,
          `  copy: ${r.copyDir} (${r.files.count} file(s); no .git, no node_modules, no links)`,
          `  harness in the copy: ${r.harness.hash}${prepared.harnessMatches ? " (the freeze's)" : " (not the freeze's; runs are grouped per harness and never pooled)"}`,
          `  pre-state: ${r.pre.perFile.reduce((n, f) => n + f.violations, 0)} violation(s) of ${r.pre.perFile.reduce((n, f) => n + f.opportunities, 0)} opportunit(ies) in ${r.pre.perFile.length} scope file(s)${r.pre.complete ? "" : `, ${r.pre.omitted} scope file(s) not measured: the run will be invalid (incomplete-scoring)`}`,
          `  record: ${prepared.file}`,
          nonce
            ? "  Next: start the task session from the dashboard panel; the panel scores the run when it ends."
            : `  Next: open a Kiro session whose workspace is ${r.copyDir}, do the task there by hand, then run npm run probe -- score --run ${r.runId} --session manual`,
          "  Nothing was installed, built or run. The target was only read; nothing in it was changed.",
          probePreparedLine(prepared, nonce),
        ].join("\n"),
      );
      return 0;
    }
    if (p.sub === "score") {
      const model = p.one.get("--model");
      const num = (f: string) =>
        p.one.has(f) ? Number(p.one.get(f)) : undefined;
      const s = scoreProbe(
        {
          runId: p.one.get("--run")!,
          session: p.one.get("--session")! as SessionState,
          model:
            model === undefined
              ? null
              : { id: model, version: p.one.get("--model-version") ?? null },
          resumes: num("--resumes"),
          outsideScope: num("--outside-scope"),
        },
        opts,
      );
      const r = s.record;
      const c = r.changes;
      io.out(
        [
          `Wall Doctor - probe-task run scored: ${r.runId} (${r.projectKey}/${r.experimentId}/${r.probeId}), not real work`,
          `  changes in the copy: ${c.added} added, ${c.changed} changed, ${c.deleted} deleted, ${c.linksAdded} link(s) added`,
          ...(r.runner === "panel"
            ? [
                `  task session: ${r.session.state}, ${r.session.resumes} resume(s); ${c.outsideScope} write request(s) outside the copy rejected (recorded, not scored)`,
              ]
            : []),
          `  net per file: ${s.score.newViolations} new violation(s) of ${s.score.newOpportunities} new opportunit(ies); ${s.score.removedViolations} existing violation(s) removed`,
          `  outcome: ${outcomeWords[s.score.outcome]}${s.score.reasons.length > 0 ? ` (${s.score.reasons.join(", ")})` : ""}`,
          `  record: ${s.file}`,
          `  The copy is kept at ${r.copyDir}; delete it by hand when done. A probe task never changes the experiment's verdict.`,
          probeLine(s, nonce),
        ].join("\n"),
      );
      return 0;
    }
    const a = abandonProbe(p.one.get("--run")!, opts);
    io.out(
      [
        `Wall Doctor - probe-task run abandoned: ${a.record.runId} (${a.record.projectKey}/${a.record.experimentId}/${a.record.probeId})`,
        `  marker: ${a.file}`,
        `  The copy is kept at ${a.copyDir}; delete it by hand.`,
        probeAbandonedLine(a, nonce),
      ].join("\n"),
    );
    return 0;
  } catch (e) {
    if (nonce) io.out(probeFailedLine(p.sub, e, nonce));
    io.err(`error: ${msg(e)}`);
    return e instanceof WatchInputError ? 2 : 1;
  }
}
