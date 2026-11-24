import type { CliIO } from "./cli.ts";
import {
  DEFAULT_MAX_CHANGED_FILES,
  DEFAULT_MIN_NEW_OPPORTUNITIES,
  DEFAULT_TIMEOUT_MINUTES,
  defineProbe,
} from "./probe.ts";
import type { DefineProbeInput, ProbeOptions } from "./probe.ts";
import { WatchInputError } from "./watch.ts";

// Owner-run from a terminal only (Issue #51, S3a), in the same family as
// freeze-rule and declare-change. The page never pins, emits or names this
// command, no agent config lists it, and the Bot never runs it
// (ui/src/agent-allowance.test.ts pins that).
export const USAGE = [
  "Usage: npm run define-probe -- <targetRepoPath> --id <experimentId> --probe <probeId>",
  "         --task <text> --reason <text>",
  `         [--min-new-opportunities <n> (default ${DEFAULT_MIN_NEW_OPPORTUNITIES})] [--max-changed-files <n> (default ${DEFAULT_MAX_CHANGED_FILES})]`,
  `         [--timeout-minutes <n> (default ${DEFAULT_TIMEOUT_MINUTES})]`,
].join("\n");

const FLAGS = new Set([
  "--id",
  "--probe",
  "--task",
  "--reason",
  "--min-new-opportunities",
  "--max-changed-files",
  "--timeout-minutes",
]);
const REQUIRED = ["--id", "--probe", "--task", "--reason"];
const INT = /^[1-9]\d{0,5}$/;

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

function parse(
  argv: string[],
): { target: string; input: DefineProbeInput } | string {
  let target: string | undefined;
  const one = new Map<string, string>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith("-")) {
      if (target !== undefined) return `unexpected extra argument: ${a}`;
      target = a;
      continue;
    }
    if (!FLAGS.has(a)) return `unknown option: ${a}`;
    const v = argv[++i];
    if (v === undefined || v.startsWith("--")) return `${a} requires a value`;
    if (one.has(a)) return `${a} given twice`;
    one.set(a, v);
  }
  if (target === undefined) return "expected a target repo path";
  for (const f of REQUIRED) if (!one.has(f)) return `${f} is required`;
  const num = (f: string): number | undefined | string => {
    const v = one.get(f);
    if (v === undefined) return undefined;
    return INT.test(v) ? Number(v) : `${f} must be a positive integer`;
  };
  const minNew = num("--min-new-opportunities");
  const maxChanged = num("--max-changed-files");
  const timeout = num("--timeout-minutes");
  for (const n of [minNew, maxChanged, timeout])
    if (typeof n === "string") return n;
  return {
    target,
    input: {
      experimentId: one.get("--id")!,
      probeId: one.get("--probe")!,
      task: one.get("--task")!,
      reason: one.get("--reason")!,
      minNewOpportunities: minNew as number | undefined,
      maxChangedFiles: maxChanged as number | undefined,
      timeoutMinutes: timeout as number | undefined,
    },
  };
}

/**
 * Define one probe task of a frozen experiment (read-only on the target).
 * Exit code: 0 = defined, 2 = usage or input the owner can fix, 1 = the
 * record could not be written (an existing probe id is never overwritten).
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
  try {
    const { record: r, file } = defineProbe(p.target, p.input, {
      ...deps,
      now: deps.now ?? io.now,
    });
    io.out(
      [
        `Wall Doctor - probe task defined: ${r.probeId} of ${r.experimentId} (${r.projectKey})`,
        `  task (${r.task.text.length} characters, sha256 ${r.task.sha256.slice(0, 12)}): ${r.task.text.split("\n")[0]}${r.task.text.includes("\n") ? " …" : ""}`,
        `  bound to the freeze's rule (sha256 ${r.binding.ruleSha256.slice(0, 12)}) and checker ${r.binding.checker.id} v${r.binding.checker.version}`,
        `  expects at least ${r.expect.minNewOpportunities} new opportunit(ies); at most ${r.limits.maxChangedFiles} changed file(s); ${r.limits.timeoutMinutes} minutes`,
        `  record: ${file}`,
        "  A probe task is not real work: it never changes the experiment's verdict. The target was only read; nothing in it was changed.",
      ].join("\n"),
    );
    return 0;
  } catch (e) {
    io.err(`error: ${msg(e)}`);
    return e instanceof WatchInputError ? 2 : 1;
  }
}
