import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { isInside } from "./cli.ts";
import {
  BASELINE_LINE,
  evaluationJson,
  classCounts,
  runAdoptionEvaluation,
} from "./adoption.ts";
import { renderEvaluationReport } from "./evaluate-report.ts";
import { DISPLAY_CLASS_LABEL } from "./inventory.ts";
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
    result = runAdoptionEvaluation(target, io.now?.() ?? new Date());
  } catch (e) {
    io.err(
      `error: evaluation failed: ${e instanceof Error ? e.message : String(e)}`,
    );
    return 1;
  }
  const ad = result.adoption;
  const cc = classCounts(ad.inventory);
  const inScope = ad.inventory.filter((x) => !x.outOfScope).length;
  const outOfScope = ad.inventory.length - inScope;
  const lines = [
    `Wall Doctor — AI-DLC 導入障壁（report-only）: ${result.repoName}`,
    `  ${BASELINE_LINE}`,
    `  path   : ${result.target}`,
    `  verdict: ${ad.verdict.label}（暫定・未実測）`,
    ...ad.verdict.reasons.map((x) => `    - ${x}`),
    `  障壁: 総数 ${ad.counts.total} / 自動 ${ad.counts.auto} / 人判断 ${ad.counts.human} / 未確認（対象固有）${ad.counts.unconfirmedTarget} / 未確認（ツール側）${ad.counts.unconfirmedTool}`,
    `  失われるもの: ${ad.lost.length} 件（障壁には数えない）`,
    ...(ad.aidlc.note ? [`  注記: ${ad.aidlc.note}`] : []),
    "  axes（補助表示）:",
    ...result.axes.map(
      (a) => `    ${a.label}: ${a.score === null ? "判定材料なし" : a.score}`,
    ),
    `  資産: ${inScope} 件 ` +
      (Object.keys(cc) as (keyof typeof cc)[])
        .map((k) => `${DISPLAY_CLASS_LABEL[k]}=${cc[k]}`)
        .join(" / ") +
      (outOfScope > 0 ? `（別に対象外の検出 ${outOfScope} 件）` : ""),
    "  ※ 判定は障壁・対象固有の未確認が 0 件か、人判断の C2 障壁が同一 steering に 2 件以上かで決める。件数の閾値は使わない",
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
      writeFileSync(
        p,
        JSON.stringify(evaluationJson(result), null, 2) + "\n",
        "utf8",
      );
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
