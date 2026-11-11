// Read-only measurement: runs diagnose + evaluate on a target directory and
// writes the engine-derived part of a snapshot JSON. Hand-authored sections
// (display, treatment) of an existing output file are preserved.
//
// Usage: node scripts/measure-snapshot.ts <targetDir> --repo <owner/name>
//   --engine-commit <sha> --target-commit <sha> --target-commit-date <YYYY-MM-DD>
//   --measured-on <YYYY-MM-DD> --out <snapshot.json>
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { runEvaluation } from "../core/evaluation.ts";
import { runDiagnosis } from "../core/run.ts";
import { isInside } from "../core/cli.ts";
import { measure } from "./snapshot.ts";
import type { Snapshot } from "./snapshot.ts";

const REQUIRED = [
  "repo",
  "engine-commit",
  "target-commit",
  "target-commit-date",
  "measured-on",
  "out",
] as const;

function parse(argv: string[]): { target: string; o: Record<string, string> } {
  const o: Record<string, string> = {};
  let target: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (a.startsWith("--")) o[a.slice(2)] = argv[++i] ?? "";
    else target = a;
  }
  for (const k of REQUIRED) if (!o[k]) throw new Error(`missing --${k}`);
  if (!target) throw new Error("missing <targetDir>");
  return { target: resolve(target), o };
}

const { target, o } = parse(process.argv.slice(2));
const out = resolve(o["out"] as string);
if (isInside(target, out)) throw new Error("--out must be outside the target");

const now = new Date(`${o["measured-on"]}T00:00:00Z`);
const m = measure(runDiagnosis(target, now), runEvaluation(target, now));

const specsDir = join(target, ".kiro", "specs");
const specCount = existsSync(specsDir)
  ? readdirSync(specsDir, { withFileTypes: true }).filter((d) =>
      d.isDirectory(),
    ).length
  : undefined;

const prev: Partial<Snapshot> = existsSync(out)
  ? (JSON.parse(readFileSync(out, "utf8")) as Snapshot)
  : {};
const snapshot = {
  provenance: {
    repository: o["repo"],
    measuredOn: o["measured-on"],
    engineCommit: o["engine-commit"],
    targetCommit: o["target-commit"],
    targetCommitDate: o["target-commit-date"],
    method:
      "npm run diagnose / npm run evaluate -- --json on a tarball of main (read-only; the target was never modified)",
    ...(prev.provenance?.caveats ? { caveats: prev.provenance.caveats } : {}),
  },
  display: prev.display,
  diagnosis: m.diagnosis,
  evaluation: m.evaluation,
  ...(specCount === undefined ? {} : { facts: { specCount } }),
  ...(prev.treatment ? { treatment: prev.treatment } : {}),
};
writeFileSync(out, JSON.stringify(snapshot, null, 2) + "\n", "utf8");
console.log(`written: ${out}`);
