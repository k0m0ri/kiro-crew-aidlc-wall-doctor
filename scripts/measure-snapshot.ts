// Read-only measurement: runs diagnose + evaluate on a target directory and
// writes the engine-derived part of a snapshot JSON. Hand-authored sections
// (display, treatment) of an existing output file are preserved.
//
// Usage: node scripts/measure-snapshot.ts <targetDir> --repo <owner/name>
//   --engine-commit <sha> --target-commit <sha> --target-commit-date <YYYY-MM-DD>
//   --measured-on <YYYY-MM-DD> --out <snapshot.json>
//   [--withhold-target-commit] [--redact <from>=<to>]...
// --target-commit-date is the committer date in UTC (git log -1 --format=%cd
// --date=format-local:%F with TZ=UTC).
// Third-party datasets (Issue #21): --repo takes the neutral label,
// --withhold-target-commit stores WITHHELD_TARGET_COMMIT instead of the SHA
// (the SHA is still checked against the checkout), and each --redact replaces
// a real name in the engine output with the label. The real names come from
// the maintainer's local records and are never written into this repository.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { isInside } from "../core/cli.ts";
import {
  WITHHELD_TARGET_COMMIT,
  measureTarget,
  redact,
  redactionsOf,
  targetCheckout,
} from "./snapshot.ts";
import type { Snapshot } from "./snapshot.ts";

const REQUIRED = [
  "repo",
  "engine-commit",
  "target-commit",
  "target-commit-date",
  "measured-on",
  "out",
] as const;

/** Options that take no value. */
const FLAGS = new Set(["withhold-target-commit"]);

function parse(argv: string[]): { target: string; o: Record<string, string> } {
  const o: Record<string, string> = {};
  let target: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] as string;
    if (FLAGS.has(a.slice(2))) o[a.slice(2)] = "1";
    else if (a.startsWith("--")) o[a.slice(2)] = argv[++i] ?? "";
    else target = a;
  }
  for (const k of REQUIRED) if (!o[k]) throw new Error(`missing --${k}`);
  if (!target) throw new Error("missing <targetDir>");
  return { target: resolve(target), o };
}

const argv = process.argv.slice(2);
const { target, o } = parse(argv);
const redactions = redactionsOf(argv);
const out = resolve(o["out"] as string);

// Provenance convention: targetCommitDate is the committer date in UTC. When
// the target is a git checkout, the SHA and the date are checked against it
// (read-only `git log`), so the four snapshots cannot drift apart again.
function checkTargetCommit(dir: string): void {
  const c = targetCheckout(dir);
  if (c === undefined) return; // not a checkout of its own: nothing to compare
  if (c.head !== o["target-commit"])
    throw new Error(`--target-commit ${o["target-commit"]} != HEAD ${c.head}`);
  if (c.date !== o["target-commit-date"])
    throw new Error(
      `--target-commit-date must be the committer date in UTC: ${c.date} (got ${o["target-commit-date"]})`,
    );
}

if (isInside(target, out)) throw new Error("--out must be outside the target");

checkTargetCommit(target);

const now = new Date(`${o["measured-on"]}T00:00:00Z`);
const m = redact(measureTarget(target, now), redactions);

const specsDir = join(target, ".kiro", "specs");
const specCount = existsSync(specsDir)
  ? readdirSync(specsDir, { withFileTypes: true }).filter((d) =>
      d.isDirectory(),
    ).length
  : undefined;

const prev: Partial<Snapshot> = existsSync(out)
  ? (JSON.parse(readFileSync(out, "utf8")) as Snapshot)
  : {};
const ADOPTION_CAVEAT =
  "The adoption block is a static, provisional evaluation (probes only; the target's code, build and tests were not run and AI-DLC itself was not executed). The evaluation block keeps the legacy premise (5-axis score, dead-project revival).";
const caveats = [
  ...(prev.provenance?.caveats ?? []).filter((c) => c !== ADOPTION_CAVEAT),
  ADOPTION_CAVEAT,
];
const snapshot = {
  provenance: {
    repository: o["repo"],
    measuredOn: o["measured-on"],
    engineCommit: o["engine-commit"],
    targetCommit: o["withhold-target-commit"]
      ? WITHHELD_TARGET_COMMIT
      : o["target-commit"],
    targetCommitDate: o["target-commit-date"],
    method:
      "npm run diagnose / npm run evaluate -- --json (legacy 5-axis + adoption layer) on a checkout of main (read-only; the target was never modified)",
    caveats,
  },
  display: prev.display,
  diagnosis: m.diagnosis,
  evaluation: m.evaluation,
  adoption: m.adoption,
  findings: m.findings,
  ...(specCount === undefined ? {} : { facts: { specCount } }),
  ...(prev.treatment ? { treatment: prev.treatment } : {}),
};
writeFileSync(out, JSON.stringify(snapshot, null, 2) + "\n", "utf8");
console.log(`written: ${out}`);
