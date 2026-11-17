// Read-only measurement: runs diagnose + evaluate on a target directory and
// writes the engine-derived part of a snapshot JSON. Hand-authored sections
// (display, treatment) of an existing output file are preserved.
//
// Usage: node scripts/measure-snapshot.ts <targetDir> --repo <owner/name>
//   --engine-commit <sha> --target-commit <sha> --target-commit-date <YYYY-MM-DD>
//   --measured-on <YYYY-MM-DD> --out <snapshot.json>
// --target-commit-date is the committer date in UTC (git log -1 --format=%cd
// --date=format-local:%F with TZ=UTC).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { isInside } from "../core/cli.ts";
import { measureTarget } from "./snapshot.ts";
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

// Provenance convention: targetCommitDate is the committer date in UTC. When
// the target is a git checkout, the SHA and the date are checked against it
// (read-only `git log`), so the four snapshots cannot drift apart again.
function checkTargetCommit(dir: string): void {
  let head: string;
  let date: string;
  try {
    const git = (args: string[]): string =>
      execFileSync("git", ["-C", dir, ...args], {
        encoding: "utf8",
        stdio: "pipe",
        env: { ...process.env, TZ: "UTC" },
      }).trim();
    head = git(["rev-parse", "HEAD"]);
    date = git(["log", "-1", "--format=%cd", "--date=format-local:%F"]);
  } catch {
    return; // not a git checkout (e.g. a tarball): nothing to compare
  }
  if (head !== o["target-commit"])
    throw new Error(`--target-commit ${o["target-commit"]} != HEAD ${head}`);
  if (date !== o["target-commit-date"])
    throw new Error(
      `--target-commit-date must be the committer date in UTC: ${date} (got ${o["target-commit-date"]})`,
    );
}

if (isInside(target, out)) throw new Error("--out must be outside the target");

checkTargetCommit(target);

const now = new Date(`${o["measured-on"]}T00:00:00Z`);
const m = measureTarget(target, now);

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
    targetCommit: o["target-commit"],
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
