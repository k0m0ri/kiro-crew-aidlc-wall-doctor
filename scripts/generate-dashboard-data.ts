// Generates ui/src/data/dashboard-data.ts from ui/src/data/snapshots/*.json.
// Usage: npm run generate:dashboard-data [-- --check]
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { format } from "prettier";
import type { Snapshot } from "./snapshot.ts";
import { datasetOf, treatmentRecordProblems } from "./treatment-record.ts";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const SNAPSHOT_DIR = join(ROOT, "ui", "src", "data", "snapshots");
export const OUTPUT = join(ROOT, "ui", "src", "data", "dashboard-data.ts");

/** Display order of the datasets (file names under snapshots/, without .json). */
export const SNAPSHOT_ORDER = [
  "dead-memo-cli",
  "kiro-mobile-bridge",
  "saga-bus-navigator",
  "dead-link-cli",
  "healthy-mini",
] as const;

export function readSnapshots(dir: string = SNAPSHOT_DIR): Snapshot[] {
  return SNAPSHOT_ORDER.map(
    (n) => JSON.parse(readFileSync(join(dir, `${n}.json`), "utf8")) as Snapshot,
  );
}

const HEADER = `// GENERATED — do not edit.
// Source: ui/src/data/snapshots/*.json (engine output + provenance).
// Regenerate with \`npm run generate:dashboard-data\`; a test fails if this
// file differs from what the generator produces.
`;

/**
 * Pure: snapshots in, formatted file text out. Throws when a recorded
 * post-treatment adoption block is malformed (so `--verify` fails too).
 */
export async function renderDashboardData(
  snapshots: Snapshot[],
): Promise<string> {
  const problems = treatmentRecordProblems(snapshots);
  if (problems.length > 0)
    throw new Error(
      `treatment record check failed:\n${problems.map((x) => `- ${x}`).join("\n")}`,
    );
  const datasets = snapshots.map(datasetOf);
  const src = `${HEADER}
import type { Dataset } from "./types";

export const DATASETS: Dataset[] = ${JSON.stringify(datasets, null, 2)};
`;
  return format(src, { parser: "typescript" });
}

async function run(argv: string[]): Promise<number> {
  const text = await renderDashboardData(readSnapshots());
  if (argv.includes("--check")) {
    const same = readFileSync(OUTPUT, "utf8") === text;
    if (!same) console.error("dashboard-data.ts is out of date");
    return same ? 0 : 1;
  }
  writeFileSync(OUTPUT, text, "utf8");
  console.log(`written: ${OUTPUT}`);
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await run(process.argv.slice(2));
}
