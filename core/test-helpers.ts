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
