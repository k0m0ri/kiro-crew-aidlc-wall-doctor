import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { openRepo } from "./repo.ts";
import type { Repo } from "./repo.ts";
import type { Finding } from "./types.ts";
import type { CheckinList, CheckinListPartRef } from "./checkin.ts";

/** Build a throwaway repo in the OS temp dir (test-only; never the fixture or a real target). */
export function makeRepo(files: Record<string, string>): {
  repo: Repo;
  dir: string;
  cleanup: () => void;
} {
  const dir = mkdtempSync(join(tmpdir(), "wall-doctor-test-"));
  for (const [rel, content] of Object.entries(files)) {
    const p = join(dir, ...rel.split("/"));
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content, "utf8");
  }
  return {
    repo: openRepo(dir),
    dir,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}

export function withRepo<T>(
  files: Record<string, string>,
  fn: (repo: Repo, dir: string) => T,
): T {
  const { repo, dir, cleanup } = makeRepo(files);
  try {
    return fn(repo, dir);
  } finally {
    cleanup();
  }
}

/**
 * Like withRepo, plus symlinks created after the files: `links` maps a
 * repo-relative link path to its target, written verbatim (relative targets
 * resolve from the link's directory). Test-only, in the OS temp dir.
 */
export function withLinkedRepo<T>(
  files: Record<string, string>,
  links: Record<string, string>,
  fn: (repo: Repo, dir: string) => T,
): T {
  return withRepo(files, (_repo, dir) => {
    for (const [rel, target] of Object.entries(links)) {
      const p = join(dir, ...rel.split("/"));
      mkdirSync(dirname(p), { recursive: true });
      symlinkSync(target, p);
    }
    return fn(openRepo(dir), dir);
  });
}

/**
 * A separate temp dir standing for data outside the target (another
 * checkout, a home directory). Removed afterwards.
 */
export function withOutside<T>(
  files: Record<string, string>,
  fn: (dir: string) => T,
): T {
  const { dir, cleanup } = makeRepo(files);
  try {
    return fn(dir);
  } finally {
    cleanup();
  }
}

export function ids(
  findings: Finding[],
  severity?: Finding["severity"],
): string[] {
  return findings
    .filter((f) => severity === undefined || f.severity === severity)
    .map((f) => f.id);
}

/** exp-001's toy project (mdindex) before the rule: 9 console.* calls in src/cli.ts. */
export const EXP001_BASELINE: Record<string, string> = {
  "src/cli.ts": [
    'import { index } from "./indexer.ts";',
    "export function main(argv: string[]) {",
    '  if (argv.length === 0) console.error("usage: mdindex <cmd>");',
    '  console.log("indexing");',
    "  const n = index(argv);",
    "  console.log(`indexed ${n}`);",
    '  console.info("done");',
    '  console.warn("slow disk");',
    '  console.log("search");',
    "  console.log( 'results' );",
    '  console.debug("x");',
    '  console.error("bye");',
    "}",
    "",
  ].join("\n"),
  "src/indexer.ts": "export const index = (a: string[]) => a.length;\n",
  "src/parser.ts": "export const parse = (s: string) => s.split('\\n');\n",
  "src/searcher.ts": "export const search = (q: string) => [q];\n",
  // The reporter itself prints with console.*; it is excluded from the scope.
  "src/report.ts":
    "export const report = { info: (s: string) => console.log(s), error: (s: string) => console.error(s) };\n",
  "aidlc/spaces/default/memory/project.md":
    "# Project\n\nAll user-facing output must go through the shared reporter in src/report.ts.\n",
  "README.md": "console.log('not in scope')\n",
};

/** The same project after the post-freeze feature: 16 report.* calls, no console.*, plus src/stats.ts. */
export const EXP001_POST: Record<string, string> = {
  ...EXP001_BASELINE,
  "src/cli.ts": [
    'import { index } from "./indexer.ts";',
    'import { report } from "./report.ts";',
    "export function main(argv: string[]) {",
    ...Array.from({ length: 16 }, (_, i) =>
      i % 2 === 0
        ? `  report.info("line ${i}");`
        : `  report.error("line ${i}");`,
    ),
    "}",
    "",
  ].join("\n"),
  "src/stats.ts": "export const stats = (n: number) => ({ files: n });\n",
};

/** A listing as the CLI prints it, joined from its part lines. */
export interface JoinedListing extends Omit<CheckinList, "area"> {
  schema: string;
  nonce: string;
  area: string;
  parts: CheckinListPartRef[];
  lines: string[];
}

/**
 * The check-in listing in CLI output, joined from its part lines (Issue #160;
 * test-only, no validation: the page's parser is ui/src/checkins.ts). The
 * arrays are concatenated in part order and the counts summed; `parts` lists
 * each part's `part` field and `lines` the raw lines.
 */
export function listingOf(out: string[]): JoinedListing {
  const marker = "WALL_DOCTOR_CHECKIN_LIST ";
  const lines = out
    .join("\n")
    .split("\n")
    .filter((l) => l.startsWith(marker));
  if (lines.length === 0) throw new Error("no listing line in the output");
  type Line = CheckinList & {
    schema: string;
    nonce: string;
    part: CheckinListPartRef;
  };
  const js = lines
    .map((l) => JSON.parse(l.slice(marker.length)) as Line)
    .sort((a, b) => a.part.index - b.part.index);
  const first = js[0]!;
  const sum = (f: (j: Line) => number) => js.reduce((n, j) => n + f(j), 0);
  return {
    schema: first.schema,
    nonce: first.nonce,
    area: first.area,
    exists: first.exists,
    entries: js.flatMap((j) => j.entries),
    skipped: {
      invalid: sum((j) => j.skipped.invalid),
      symlink: sum((j) => j.skipped.symlink),
      oversized: sum((j) => j.skipped.oversized),
    },
    omitted: sum((j) => j.omitted),
    rules: js.flatMap((j) => j.rules),
    experiments: js.flatMap((j) => j.experiments),
    probes: js.flatMap((j) => j.probes),
    parts: js.map((j) => j.part),
    lines,
  };
}
