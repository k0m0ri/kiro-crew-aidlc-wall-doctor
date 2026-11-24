import type { CliIO } from "./cli.ts";
import {
  abandonProbe,
  prepareProbe,
  probeLine,
  probePreparedLine,
  scoreProbe,
} from "./probe.ts";
import type { ProbeOptions, SessionState } from "./probe.ts";
import { WatchInputError } from "./watch.ts";

// Owner-run from a terminal only in S3a (Issue #51), in the same family as
// freeze-rule and declare-change. The page never pins, emits or names this
// command, no agent config lists it, and the Bot never runs it
// (ui/src/agent-allowance.test.ts pins that).
export const USAGE = [
  "Usage: npm run probe -- prepare <targetRepoPath> --id <experimentId> --probe <probeId> --copy-to <copyDir>",
  "       npm run probe -- score --run <runId> --session manual [--model <id|auto> [--model-version <v>]]",
  "       npm run probe -- abandon --run <runId>",
].join("\n");

type Sub = "prepare" | "score" | "abandon";
const FLAGS: Record<Sub, Set<string>> = {
  prepare: new Set(["--id", "--probe", "--copy-to"]),
  score: new Set(["--run", "--session", "--model", "--model-version"]),
  abandon: new Set(["--run"]),
};
const REQUIRED: Record<Sub, string[]> = {
  prepare: ["--id", "--probe", "--copy-to"],
  score: ["--run", "--session"],
  abandon: ["--run"],
};
const SUBS = new Set<string>(["prepare", "score", "abandon"]);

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
 * copy or a record could not be written.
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
  try {
    if (p.sub === "prepare") {
      const prepared = prepareProbe(
        p.target!,
        {
          experimentId: p.one.get("--id")!,
          probeId: p.one.get("--probe")!,
          copyTo: p.one.get("--copy-to")!,
        },
        opts,
      );
      const r = prepared.record;
      io.out(
        [
          `Wall Doctor - probe-task run prepared: ${r.runId} (${r.projectKey}/${r.experimentId}/${r.probeId})`,
          `  copy: ${r.copyDir} (${r.files.count} file(s); no .git, no node_modules, no links)`,
          `  harness in the copy: ${r.harness.hash}${prepared.harnessMatches ? " (the freeze's)" : " (not the freeze's; runs are grouped per harness and never pooled)"}`,
          `  pre-state: ${r.pre.perFile.reduce((n, f) => n + f.violations, 0)} violation(s) of ${r.pre.perFile.reduce((n, f) => n + f.opportunities, 0)} opportunit(ies) in ${r.pre.perFile.length} scope file(s)${r.pre.complete ? "" : `, ${r.pre.omitted} scope file(s) not measured: the run will be invalid (incomplete-scoring)`}`,
          `  record: ${prepared.file}`,
          `  Next: open a Kiro session whose workspace is ${r.copyDir}, do the task there by hand, then run npm run probe -- score --run ${r.runId} --session manual`,
          "  Nothing was installed, built or run. The target was only read; nothing in it was changed.",
          probePreparedLine(prepared),
        ].join("\n"),
      );
      return 0;
    }
    if (p.sub === "score") {
      const model = p.one.get("--model");
      const s = scoreProbe(
        {
          runId: p.one.get("--run")!,
          session: p.one.get("--session")! as SessionState,
          model:
            model === undefined
              ? null
              : { id: model, version: p.one.get("--model-version") ?? null },
        },
        opts,
      );
      const r = s.record;
      const c = r.changes;
      io.out(
        [
          `Wall Doctor - probe-task run scored: ${r.runId} (${r.projectKey}/${r.experimentId}/${r.probeId}), not real work`,
          `  changes in the copy: ${c.added} added, ${c.changed} changed, ${c.deleted} deleted, ${c.linksAdded} link(s) added`,
          `  net per file: ${s.score.newViolations} new violation(s) of ${s.score.newOpportunities} new opportunit(ies); ${s.score.removedViolations} existing violation(s) removed`,
          `  outcome: ${outcomeWords[s.score.outcome]}${s.score.reasons.length > 0 ? ` (${s.score.reasons.join(", ")})` : ""}`,
          `  record: ${s.file}`,
          `  The copy is kept at ${r.copyDir}; delete it by hand when done. A probe task never changes the experiment's verdict.`,
          probeLine(s),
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
      ].join("\n"),
    );
    return 0;
  } catch (e) {
    io.err(`error: ${msg(e)}`);
    return e instanceof WatchInputError ? 2 : 1;
  }
}
