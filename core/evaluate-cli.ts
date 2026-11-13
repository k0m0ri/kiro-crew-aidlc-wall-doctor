import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { isInside } from "./cli.ts";
import { renderEvaluationReport } from "./evaluate-report.ts";
import { CLASS_LABEL, runEvaluation, toJson } from "./evaluation.ts";
import type { CliIO } from "./cli.ts";

export const USAGE =
  "Usage: npm run evaluate -- <targetRepoPath> [--out <reportPath>] [--json <jsonPath>]";

interface Args {
  target?: string;
  out?: string;
  json?: string;
  help: boolean;
}

function parseArgs(argv: string[]): Args | string {
  const args: Args = { help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (a === "--help" || a === "-h") args.help = true;
    else if (a === "--out" || a === "--json") {
      const v = argv[++i];
      if (v === undefined || v.startsWith("--")) return `${a} requires a path`;
      args[a === "--out" ? "out" : "json"] = v;
    } else if (a.startsWith("--out=")) args.out = a.slice(6);
    else if (a.startsWith("--json=")) args.json = a.slice(7);
    else if (a.startsWith("-")) return `unknown option: ${a}`;
    else if (args.target === undefined) args.target = a;
    else return `unexpected extra argument: ${a}`;
  }
  return args;
}

/** Exit code: 0 = evaluation ran, 2 = usage error, 1 = IO error. */
export function main(argv: string[], io: CliIO): number {
  const args = parseArgs(argv);
  if (typeof args === "string") {
    io.err(`error: ${args}\n${USAGE}`);
    return 2;
  }
  if (args.help) {
    io.out(USAGE);
    return 0;
  }
  if (args.target === undefined) {
    io.err(`error: missing <targetRepoPath>\n${USAGE}`);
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
    ["--out", args.out],
    ["--json", args.json],
  ] as const) {
    if (p !== undefined && isInside(target, p)) {
      io.err(
        `error: ${flag} must be outside the target repo (read-only guarantee): ${resolve(p)}`,
      );
      return 2;
    }
  }
  let result;
  try {
    result = runEvaluation(target, io.now?.() ?? new Date());
  } catch (e) {
    io.err(
      `error: evaluation failed: ${e instanceof Error ? e.message : String(e)}`,
    );
    return 1;
  }
  const lines = [
    `Wall Doctor — ハーネス評価（report-only）: ${result.repoName}`,
    `  path   : ${result.target}`,
    `  verdict: ${result.verdict.label}`,
    ...result.verdict.reasons.map((x) => `    - ${x}`),
    "  axes:",
    ...result.axes.map(
      (a) => `    ${a.label}: ${a.score === null ? "判定材料なし" : a.score}`,
    ),
    `  移行難易度: ${result.migration.difficulty}（${result.migration.difficultyRationale}）`,
    `  資産: ${result.migration.assets.length} 件 ` +
      (["keep", "auto", "manual", "discard"] as const)
        .map(
          (c) =>
            `${CLASS_LABEL[c]}=${result.migration.assets.filter((a) => a.classification === c).length}`,
        )
        .join(" / "),
    "  ※ 対象リポジトリには何も変更していない",
    "  ※ 静的プローブのみ。対象のコード・build・test は実行しておらず成否は未検証（治療ループの Revival verified とは別物）",
  ];
  io.out(lines.join("\n"));
  try {
    if (args.out !== undefined) {
      const p = resolve(args.out);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, renderEvaluationReport(result), "utf8");
      io.out(`\nreport written: ${p}`);
    }
    if (args.json !== undefined) {
      const p = resolve(args.json);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, JSON.stringify(toJson(result), null, 2) + "\n", "utf8");
      io.out(`json written: ${p}`);
    }
  } catch (e) {
    io.err(
      `error: cannot write output: ${e instanceof Error ? e.message : String(e)}`,
    );
    return 1;
  }
  return 0;
}
