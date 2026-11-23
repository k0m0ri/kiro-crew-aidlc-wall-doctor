import type { CliIO } from "./cli.ts";
import { DEFAULT_THRESHOLDS, freezeRule } from "./experiment.ts";
import type { FreezeInput, FreezeOptions } from "./experiment.ts";
import { PATTERN_COUNT_ID, PRESETS, presetParams } from "./rule-checkers.ts";
import type { PatternCountParams } from "./rule-checkers.ts";
import { WatchInputError } from "./watch.ts";

// Owner-run from a terminal (Issue #51, S1). The page never pins this command
// and the agents' allowed commands do not list it.
export const USAGE = [
  "Usage: npm run freeze-rule -- <targetRepoPath> --id <experimentId>",
  "         --rule-file <path> --rule-text <excerpt> --reason <text>",
  `         (--preset ${Object.keys(PRESETS).join("|")} | --scope <glob> [--scope <glob> ...] [--exclude <glob> ...] --opportunity <regex> --violation <regex>)`,
  "         [--model <id> [--model-version <v>]] [--kiro-version <v>]",
  `         [--min-opportunities <n> (default ${DEFAULT_THRESHOLDS.minOpportunities})] [--min-drop <0-1> (default ${DEFAULT_THRESHOLDS.minDrop})]`,
].join("\n");

const SINGLE = new Set([
  "--id",
  "--rule-file",
  "--rule-text",
  "--reason",
  "--preset",
  "--opportunity",
  "--violation",
  "--model",
  "--model-version",
  "--kiro-version",
  "--min-opportunities",
  "--min-drop",
]);
const REPEATED = new Set(["--scope", "--exclude"]);
const REQUIRED = ["--id", "--rule-file", "--rule-text", "--reason"];
const CUSTOM = ["--scope", "--exclude", "--opportunity", "--violation"];

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

interface Parsed {
  target: string;
  input: FreezeInput;
}

function parse(argv: string[]): Parsed | string {
  let target: string | undefined;
  const one = new Map<string, string>();
  const many = new Map<string, string[]>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith("--")) {
      if (target !== undefined) return `unexpected extra argument: ${a}`;
      if (a.startsWith("-")) return `unknown option: ${a}`;
      target = a;
      continue;
    }
    if (!SINGLE.has(a) && !REPEATED.has(a)) return `unknown option: ${a}`;
    const v = argv[++i];
    if (v === undefined || v.startsWith("--")) return `${a} requires a value`;
    if (REPEATED.has(a)) many.set(a, [...(many.get(a) ?? []), v]);
    else if (one.has(a)) return `${a} given twice`;
    else one.set(a, v);
  }
  if (target === undefined) return "expected a target repo path";
  for (const f of REQUIRED) if (!one.has(f)) return `${f} is required`;
  let params: PatternCountParams;
  const preset = one.get("--preset");
  if (preset !== undefined) {
    if (CUSTOM.some((f) => one.has(f) || many.has(f)))
      return "--preset cannot be combined with --scope, --exclude, --opportunity or --violation";
    const p = presetParams(preset);
    if (!p) return `unknown preset: ${preset}`;
    params = p;
  } else {
    if (
      !many.has("--scope") ||
      !one.has("--opportunity") ||
      !one.has("--violation")
    )
      return "give --preset, or --scope, --opportunity and --violation";
    params = {
      preset: null,
      scope: many.get("--scope")!,
      exclude: many.get("--exclude") ?? [],
      opportunity: one.get("--opportunity")!,
      violation: one.get("--violation")!,
    };
  }
  const minO = one.get("--min-opportunities");
  const minD = one.get("--min-drop");
  if (minO !== undefined && !/^[1-9]\d{0,6}$/.test(minO))
    return "--min-opportunities must be a positive integer";
  if (minD !== undefined && !/^(0?\.\d{1,6}|1(\.0{1,6})?)$/.test(minD))
    return "--min-drop must be a decimal above 0 and at most 1, such as 0.3";
  if (minD !== undefined && Number(minD) <= 0)
    return "--min-drop must be above 0";
  const model = one.get("--model");
  const modelVersion = one.get("--model-version");
  if (modelVersion !== undefined && model === undefined)
    return "--model-version needs --model";
  return {
    target,
    input: {
      experimentId: one.get("--id")!,
      ruleFile: one.get("--rule-file")!,
      ruleText: one.get("--rule-text")!,
      reason: one.get("--reason")!,
      params,
      model:
        model === undefined
          ? null
          : { id: model, version: modelVersion ?? null },
      kiroVersion: one.get("--kiro-version") ?? null,
      thresholds: {
        minOpportunities:
          minO === undefined
            ? DEFAULT_THRESHOLDS.minOpportunities
            : Number(minO),
        minDrop: minD === undefined ? DEFAULT_THRESHOLDS.minDrop : Number(minD),
      },
    },
  };
}

/**
 * Freeze one rule of a registered live checkout (read-only on the target).
 * Exit code: 0 = frozen, 2 = usage or input the owner can fix, 1 = the record
 * could not be written (an existing record is never overwritten).
 */
export function main(
  argv: string[],
  io: CliIO,
  deps: FreezeOptions = {},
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
    const { record: r, file } = freezeRule(p.target, p.input, {
      ...deps,
      now: deps.now ?? io.now,
    });
    const b = r.baseline;
    io.out(
      [
        `Wall Doctor - rule frozen: ${r.experimentId} (${r.projectKey})`,
        `  rule: ${r.rule.file}: ${r.rule.text}`,
        `  checker: ${PATTERN_COUNT_ID} v${r.checker.version}${r.checker.params.preset ? ` (preset ${r.checker.params.preset})` : ""}`,
        `  harness: ${r.harness.files.length} file(s), hash ${r.harness.hash}${r.harness.complete ? "" : ` (${r.harness.omitted} not listed)`}`,
        `  baseline (at freeze): ${b.violations} violation(s) of ${b.opportunities} opportunit(ies) in ${b.perFile.length} scope file(s)${b.complete ? "" : `, ${b.omitted} scope file(s) not measured`}`,
        `  model: ${r.model.source === "declared" ? `${r.model.id}${r.model.version ? ` ${r.model.version}` : ""} (declared)` : "auto (concrete model not recorded)"}`,
        `  thresholds (pre-registered): at least ${r.thresholds.minOpportunities} post-change opportunities, a violation-rate drop of at least ${r.thresholds.minDrop}`,
        `  record: ${file}`,
        "  Each weekly record-checkin now also observes this experiment. The target was only read; nothing in it was changed.",
      ].join("\n"),
    );
    return 0;
  } catch (e) {
    io.err(`error: ${msg(e)}`);
    return e instanceof WatchInputError ? 2 : 1;
  }
}
