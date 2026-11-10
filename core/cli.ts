import { mkdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve, sep } from "node:path";
import {
  axisVerdict,
  countBySeverity,
  renderReport,
  topDeathCauseAxes,
} from "./report.ts";
import { runDiagnosis } from "./run.ts";
import { AXES, AXIS_LABEL, SEVERITY_LABEL, SEVERITY_ORDER } from "./types.ts";

export const USAGE =
  "Usage: npm run diagnose -- <targetRepoPath> [--out <reportPath>]";

export interface CliIO {
  out: (s: string) => void;
  err: (s: string) => void;
  now?: () => Date;
}

interface Args {
  target?: string;
  out?: string;
  help: boolean;
}

function parseArgs(argv: string[]): Args | string {
  const args: Args = { help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (a === "--help" || a === "-h") args.help = true;
    else if (a === "--out") {
      const v = argv[++i];
      if (v === undefined || v.startsWith("--")) return "--out requires a path";
      args.out = v;
    } else if (a.startsWith("--out=")) args.out = a.slice(6);
    else if (a.startsWith("-")) return `unknown option: ${a}`;
    else if (args.target === undefined) args.target = a;
    else return `unexpected extra argument: ${a}`;
  }
  return args;
}

function realOrResolved(p: string): string {
  let cur = resolve(p);
  const tail: string[] = [];
  for (;;) {
    try {
      return join(realpathSync(cur), ...tail.reverse());
    } catch {
      const parent = dirname(cur);
      if (parent === cur) return resolve(p);
      tail.push(basename(cur));
      cur = parent;
    }
  }
}

/** True when `out` would land inside (or be) the target repo directory. */
export function isInside(target: string, out: string): boolean {
  const t = realOrResolved(target);
  const o = realOrResolved(out);
  return o === t || o.startsWith(t.endsWith(sep) ? t : t + sep);
}

/** Returns the process exit code: 0 = checks ran, 2 = usage error, 1 = IO error. */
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
  if (args.out !== undefined && isInside(target, args.out)) {
    io.err(
      `error: --out must be outside the target repo (read-only guarantee): ${resolve(args.out)}`,
    );
    return 2;
  }

  let result;
  try {
    result = runDiagnosis(target, io.now?.() ?? new Date());
  } catch (e) {
    io.err(
      `error: diagnosis failed: ${e instanceof Error ? e.message : String(e)}`,
    );
    return 1;
  }

  const counts = countBySeverity(result.findings);
  const lines = [
    `Wall Doctor — 静的診断: ${result.repoName}`,
    `  path : ${result.repoPath}`,
    `  state: ${result.targetState}`,
    `  findings: ${SEVERITY_ORDER.map((s) => `${SEVERITY_LABEL[s]}=${counts[s]}`).join(" / ")}`,
  ];
  const top = topDeathCauseAxes(result.findings);
  lines.push(
    `  死因候補: ${top.length === 0 ? "なし" : top.map((t) => `${AXIS_LABEL[t.axis]}(${t.count})`).join(", ")}`,
  );
  for (const axis of AXES) {
    lines.push(
      "",
      `[${AXIS_LABEL[axis]}] ${axisVerdict(result.findings, axis)}`,
    );
    for (const f of result.findings.filter((x) => x.axis === axis)) {
      lines.push(`  - ${f.id} [${SEVERITY_LABEL[f.severity]}] ${f.title}`);
    }
  }
  io.out(lines.join("\n"));

  if (args.out !== undefined) {
    const outPath = resolve(args.out);
    try {
      mkdirSync(dirname(outPath), { recursive: true });
      writeFileSync(outPath, renderReport(result), "utf8");
    } catch (e) {
      io.err(
        `error: cannot write report: ${e instanceof Error ? e.message : String(e)}`,
      );
      return 1;
    }
    io.out(`\nreport written: ${outPath}`);
  }
  return 0;
}
