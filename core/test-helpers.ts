import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { openRepo } from "./repo.ts";
import type { Repo } from "./repo.ts";
import type { Finding } from "./types.ts";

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

export function ids(
  findings: Finding[],
  severity?: Finding["severity"],
): string[] {
  return findings
    .filter((f) => severity === undefined || f.severity === severity)
    .map((f) => f.id);
}
