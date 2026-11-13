import { openRepo } from "./repo.ts";
import type { Repo } from "./repo.ts";
import { checkArchitecture } from "./checks/architecture.ts";
import { checkConventions } from "./checks/conventions.ts";
import { checkHarness } from "./checks/harness.ts";
import { checkRequirements } from "./checks/requirements.ts";
import type { DiagnosisResult } from "./types.ts";

/** Cheap, read-only git state: parse .git/HEAD (never runs git, so nothing can be written). */
export function readTargetState(repo: Repo): string {
  const head = repo.read(".git/HEAD")?.trim();
  if (head === undefined) return "取得不可（.git なし、またはworktree形式）";
  const ref = /^ref:\s*(\S+)/.exec(head)?.[1];
  if (!ref) return `detached HEAD @ ${head.slice(0, 7)}`;
  const branch = ref.replace(/^refs\/heads\//, "");
  let sha = repo.read(`.git/${ref}`)?.trim();
  if (sha === undefined) {
    const packed = repo.read(".git/packed-refs") ?? "";
    sha = packed
      .split(/\r?\n/)
      .find((l) => l.endsWith(` ${ref}`))
      ?.split(" ")[0];
  }
  return sha
    ? `branch ${branch} @ ${sha.slice(0, 7)}`
    : `branch ${branch}（コミット未作成）`;
}

export function runDiagnosis(
  rootPath: string,
  now: Date = new Date(),
): DiagnosisResult {
  const repo = openRepo(rootPath);
  return {
    repoPath: repo.root,
    repoName: repo.name,
    generatedAt: now.toISOString(),
    targetState: readTargetState(repo),
    findings: [
      ...checkRequirements(repo),
      ...checkConventions(repo),
      ...checkHarness(repo),
      ...checkArchitecture(repo),
    ],
  };
}
