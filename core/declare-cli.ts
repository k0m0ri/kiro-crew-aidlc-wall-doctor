import type { CliIO } from "./cli.ts";
import { declareChange } from "./experiment.ts";
import type { DeclareInput } from "./experiment.ts";
import type { LocateOptions } from "./watch.ts";
import { WatchInputError } from "./watch.ts";

// Owner-run from a terminal (Issue #51, S2), in the same family as
// freeze-rule. The page never pins this command and the agents' allowed
// commands do not list it (ui/src/agent-allowance.test.ts pins that).
export const USAGE = [
  "Usage: npm run declare-change -- unrelated <targetRepoPath> --id <experimentId>",
  "         --at <check-in time | YYYY-MM-DD> --reason <text>",
  "       npm run declare-change -- model <targetRepoPath> --id <experimentId>",
  "         --model <id|auto> [--model-version <v>] [--from <ISO time> (default now)] --reason <text>",
].join("\n");

const FLAGS: Record<DeclareInput["kind"], Set<string>> = {
  "unrelated-harness-change": new Set(["--id", "--at", "--reason"]),
  "model-change": new Set([
    "--id",
    "--model",
    "--model-version",
    "--from",
    "--reason",
  ]),
};
const REQUIRED: Record<DeclareInput["kind"], string[]> = {
  "unrelated-harness-change": ["--id", "--at", "--reason"],
  "model-change": ["--id", "--model", "--reason"],
};
const KINDS: Record<string, DeclareInput["kind"]> = {
  unrelated: "unrelated-harness-change",
  model: "model-change",
};

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

function parse(
  argv: string[],
): { target: string; input: DeclareInput } | string {
  const kind = KINDS[argv[0] ?? ""];
  if (!kind) return "expected a subcommand: unrelated or model";
  let target: string | undefined;
  const one = new Map<string, string>();
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith("-")) {
      if (target !== undefined) return `unexpected extra argument: ${a}`;
      target = a;
      continue;
    }
    if (!FLAGS[kind].has(a)) return `unknown option: ${a}`;
    const v = argv[++i];
    if (v === undefined || v.startsWith("--")) return `${a} requires a value`;
    if (one.has(a)) return `${a} given twice`;
    one.set(a, v);
  }
  if (target === undefined) return "expected a target repo path";
  for (const f of REQUIRED[kind]) if (!one.has(f)) return `${f} is required`;
  const experimentId = one.get("--id")!;
  const reason = one.get("--reason")!;
  if (kind === "unrelated-harness-change")
    return {
      target,
      input: { kind, experimentId, at: one.get("--at")!, reason },
    };
  return {
    target,
    input: {
      kind,
      experimentId,
      model: {
        id: one.get("--model")!,
        version: one.get("--model-version") ?? null,
      },
      from: one.get("--from") ?? null,
      reason,
    },
  };
}

/**
 * Record one declaration for a frozen experiment (the target is only
 * located, never changed). Exit code: 0 = recorded, 2 = usage or input the
 * owner can fix, 1 = the record could not be written.
 */
export function main(
  argv: string[],
  io: CliIO,
  deps: LocateOptions & { now?: () => Date } = {},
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
    const { record: r, file } = declareChange(p.target, p.input, {
      ...deps,
      now: deps.now ?? io.now,
    });
    const what =
      r.kind === "unrelated-harness-change"
        ? `harness change at ${r.change.at} (${r.change.fromHash.slice(0, 12)} -> ${r.change.toHash.slice(0, 12)}) declared unrelated: it no longer splits a segment`
        : `model change from ${r.from}: ${r.model.source === "declared" ? `${r.model.id}${r.model.version ? ` ${r.model.version}` : ""} (declared)` : "auto (concrete model not recorded)"}; it opens a new segment`;
    io.out(
      [
        `Wall Doctor - declaration recorded: ${r.experimentId} (${r.projectKey})`,
        `  ${what}`,
        `  reason: ${r.reason}`,
        `  record: ${file}`,
        "  The next list-checkins shows it. The target was only read; nothing in it was changed.",
      ].join("\n"),
    );
    return 0;
  } catch (e) {
    io.err(`error: ${msg(e)}`);
    return e instanceof WatchInputError ? 2 : 1;
  }
}
