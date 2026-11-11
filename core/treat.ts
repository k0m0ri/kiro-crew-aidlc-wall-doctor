/**
 * Treatment stage (core): propose treatments from a diagnosis, apply approved
 * ones to a COPY of the target repo. The target itself is never modified.
 */
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isInside } from "./cli.ts";
import { isRecord, openRepo, parseJson } from "./repo.ts";
import type { Repo } from "./repo.ts";
import type { DiagnosisResult } from "./types.ts";

export const TECH_MD = ".kiro/steering/tech.md";

export type TreatmentKind = "fix-rename-miss" | "rewrite-steering-tech";

export type FileEdit =
  | { file: string; op: "replace-identifier"; from: string; to: string }
  | { file: string; op: "write"; content: string };

export interface Treatment {
  id: string;
  kind: TreatmentKind;
  sourceFindingIds: string[];
  targetFiles: string[];
  /** Human-readable description of the exact change. */
  description: string;
  /** Unified-style diff preview (may be empty when not feasible). */
  diff: string;
  edits: FileEdit[];
}

export interface ManualItem {
  kind: TreatmentKind;
  reason: string;
}

export interface TreatmentPlan {
  proposals: Treatment[];
  /** Things a human must handle: no deterministic treatment is proposed. */
  manual: ManualItem[];
}

export interface BuildCheckResult {
  exitCode: number;
  output: string;
}

export interface PlanOptions {
  /** Runs the TypeScript build check inside a scratch copy dir. Injectable for tests. */
  buildCheck?: (scratchDir: string) => BuildCheckResult;
}

// ---------------------------------------------------------------- copying

const COPY_EXCLUDES = new Set(["node_modules", ".git"]);

/** Copy a repo, excluding node_modules and .git at any depth. */
export function copyRepo(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, {
    recursive: true,
    filter: (s) => !COPY_EXCLUDES.has(basename(s)),
  });
}

export function makeScratchCopy(target: string): string {
  const dir = mkdtempSync(join(tmpdir(), "wall-doctor-scratch-"));
  copyRepo(target, dir);
  return dir;
}

// ------------------------------------------------------------------- diff

/** Minimal line diff (LCS) rendered in unified-like form (whole-file context trimmed to 2 lines). */
export function makeDiff(file: string, before: string, after: string): string {
  if (before === after) return "";
  const a = before.split("\n");
  const b = after.split("\n");
  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i]![j] =
        a[i] === b[j]
          ? dp[i + 1]![j + 1]! + 1
          : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const ops: { t: " " | "-" | "+"; s: string }[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      ops.push({ t: " ", s: a[i++]! });
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!)
      ops.push({ t: "-", s: a[i++]! });
    else ops.push({ t: "+", s: b[j++]! });
  }
  while (i < a.length) ops.push({ t: "-", s: a[i++]! });
  while (j < b.length) ops.push({ t: "+", s: b[j++]! });
  const keep = new Array<boolean>(ops.length).fill(false);
  ops.forEach((o, k) => {
    if (o.t === " ") return;
    for (let d = -2; d <= 2; d++) if (ops[k + d]) keep[k + d] = true;
  });
  const out = [`--- a/${file}`, `+++ b/${file}`];
  let skipped = false;
  ops.forEach((o, k) => {
    if (keep[k]) {
      out.push(`${o.t}${o.s}`);
      skipped = false;
    } else if (!skipped) {
      out.push("...");
      skipped = true;
    }
  });
  return out.join("\n");
}

// ------------------------------------------------------- fix-rename-miss

const TSC_ERR_RE =
  /^(.+?)\((\d+),(\d+)\): error (TS2552|TS2304): Cannot find name '([^']+)'/gm;

const SOURCE_EXT_RE = /\.(?:[cm]?[tj]s|[tj]sx)$/;
const DECL_EXPORT_RE =
  /^[ \t]*export\s+(?:declare\s+)?(?:async\s+)?(?:abstract\s+)?(?:function\*?|const|let|var|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)/gm;
const LIST_EXPORT_RE = /^[ \t]*export\s*(?:type\s*)?\{([^}]*)\}/gm;

export function levenshtein(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(
        prev[j]! + 1,
        cur[j - 1]! + 1,
        prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    prev = cur;
  }
  return prev[b.length]!;
}

/** Exported symbol names declared in the target's own source (not node_modules / dist). */
export function collectExports(repo: Repo): Set<string> {
  const names = new Set<string>();
  for (const f of repo.walk("")) {
    if (!SOURCE_EXT_RE.test(f) || /(^|\/)(dist|build)\//.test(f)) continue;
    const text = repo.read(f) ?? "";
    for (const m of text.matchAll(DECL_EXPORT_RE)) names.add(m[1]!);
    for (const m of text.matchAll(LIST_EXPORT_RE))
      for (const part of m[1]!.split(",")) {
        const name = part
          .trim()
          .split(/\s+as\s+/)
          .pop()
          ?.trim();
        if (name && /^[A-Za-z_$][\w$]*$/.test(name) && name !== "default")
          names.add(name);
      }
  }
  return names;
}

/** Exports that are a near match for `stale` (small edit distance, or case-only difference). */
export function nearMatches(stale: string, exports: Set<string>): string[] {
  const out: string[] = [];
  for (const name of exports) {
    if (name === stale) continue;
    const limit = Math.max(
      1,
      Math.floor(Math.max(name.length, stale.length) / 3),
    );
    if (
      name.toLowerCase() === stale.toLowerCase() ||
      levenshtein(stale, name) <= limit
    )
      out.push(name);
  }
  return out.sort();
}

function doctorBinPath(): string {
  const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
  return join(root, "node_modules", ".bin");
}

export function defaultBuildCheck(scratchDir: string): BuildCheckResult {
  const sep = process.platform === "win32" ? ";" : ":";
  const r = spawnSync("npx", ["--no-install", "tsc", "--noEmit"], {
    cwd: scratchDir,
    encoding: "utf8",
    timeout: 300_000,
    env: {
      ...process.env,
      PATH: `${join(scratchDir, "node_modules", ".bin")}${sep}${doctorBinPath()}${sep}${process.env.PATH ?? ""}`,
    },
  });
  return { exitCode: r.status ?? 1, output: `${r.stdout}${r.stderr}` };
}

export function replaceIdentifier(
  text: string,
  from: string,
  to: string,
): string {
  const esc = from.replace(/[$]/g, "\\$");
  return text.replace(new RegExp(`(?<![\\w$])${esc}(?![\\w$])`, "g"), to);
}

function planRenames(
  repo: Repo,
  scratchDir: string,
  buildCheck: (d: string) => BuildCheckResult,
  firstId: number,
  manual: ManualItem[],
): Treatment[] {
  const build = buildCheck(scratchDir);
  if (build.exitCode === 0) return [];
  const stale = new Map<string, Set<string>>();
  for (const m of build.output.matchAll(TSC_ERR_RE)) {
    const file = m[1]!.replace(/\\/g, "/");
    const set = stale.get(m[5]!) ?? new Set<string>();
    set.add(file);
    stale.set(m[5]!, set);
  }
  if (stale.size === 0) return [];
  const exportsSet = collectExports(repo);
  const out: Treatment[] = [];
  let n = firstId;
  for (const [name, files] of [...stale].sort(([x], [y]) => (x < y ? -1 : 1))) {
    const cands = nearMatches(name, exportsSet);
    if (cands.length !== 1) {
      manual.push({
        kind: "fix-rename-miss",
        reason:
          cands.length === 0
            ? `'${name}' is undefined and no exported symbol is a near match: fix manually`
            : `'${name}' is undefined and the rename target is ambiguous (${cands.join(", ")}): fix manually`,
      });
      continue;
    }
    const to = cands[0]!;
    const targetFiles = [...files].sort().filter((f) => repo.isFile(f));
    if (targetFiles.length === 0) continue;
    const diffs = targetFiles
      .map((f) => {
        const before = repo.read(f) ?? "";
        return makeDiff(f, before, replaceIdentifier(before, name, to));
      })
      .filter(Boolean);
    out.push({
      id: `t${n++}`,
      kind: "fix-rename-miss",
      sourceFindingIds: ["BUILD"],
      targetFiles,
      description: `Replace stale identifier '${name}' (TS2552/TS2304 Cannot find name) with the exported symbol '${to}' in ${targetFiles.join(", ")}`,
      diff: diffs.join("\n"),
      edits: targetFiles.map((file) => ({
        file,
        op: "replace-identifier" as const,
        from: name,
        to,
      })),
    });
  }
  return out;
}

// ------------------------------------------------- rewrite-steering-tech

const TEST_FW_DEPS = ["jest", "vitest", "mocha", "ava"];

/** Measured facts only; a fact that cannot be measured is omitted. */
export function measureFacts(repo: Repo): string[] {
  const facts: string[] = [];
  const parsed = parseJson(repo.read("package.json") ?? "");
  const pkg = parsed.ok && isRecord(parsed.value) ? parsed.value : undefined;

  const engines = pkg && isRecord(pkg.engines) ? pkg.engines.node : undefined;
  const nvmrc = repo.read(".nvmrc")?.trim();
  if (typeof engines === "string")
    facts.push(`Node.js: \`${engines}\` (package.json engines.node)`);
  else if (nvmrc) facts.push(`Node.js: \`${nvmrc}\` (.nvmrc)`);

  if (pkg) {
    facts.push(
      pkg.type === "module"
        ? 'Module system: ESM (package.json "type": "module")'
        : pkg.type === "commonjs"
          ? 'Module system: CommonJS (package.json "type": "commonjs")'
          : 'Module system: CommonJS (package.json has no "type" field, so Node treats .js as CommonJS)',
    );
    const deps = {
      ...(isRecord(pkg.dependencies) ? pkg.dependencies : {}),
      ...(isRecord(pkg.devDependencies) ? pkg.devDependencies : {}),
    };
    const ts = deps.typescript;
    if (typeof ts === "string")
      facts.push(`Language: TypeScript \`${ts}\` (package.json typescript)`);
    const fws = TEST_FW_DEPS.filter((d) => typeof deps[d] === "string");
    for (const fw of fws)
      facts.push(
        `Test framework: ${fw} \`${String(deps[fw])}\` (package.json)`,
      );
    const scripts = isRecord(pkg.scripts) ? pkg.scripts : {};
    if (
      fws.length === 0 &&
      typeof scripts.test === "string" &&
      /\bnode\s+(?:\S+\s+)*--test\b/.test(scripts.test)
    )
      facts.push(
        `Test framework: Node.js built-in test runner (package.json scripts.test = \`${scripts.test}\`)`,
      );
  }

  const locks: [string, string][] = [
    ["package-lock.json", "npm"],
    ["yarn.lock", "yarn"],
    ["pnpm-lock.yaml", "pnpm"],
    ["bun.lock", "bun"],
    ["bun.lockb", "bun"],
  ];
  const lock = locks.find(([f]) => repo.isFile(f));
  if (lock) facts.push(`Package manager: ${lock[1]} (${lock[0]} present)`);
  return facts;
}

export function renderTechMd(facts: string[]): string {
  return [
    "# Tech Rules",
    "",
    "> Generated by AI-DLC Wall Doctor from facts measured in this repository.",
    "> Facts that could not be measured are omitted.",
    "",
    "## Measured facts",
    "",
    ...facts.map((f) => `- ${f}`),
    "",
  ].join("\n");
}

function planSteeringRewrite(
  repo: Repo,
  diagnosis: DiagnosisResult,
  id: string,
  manual: ManualItem[],
): Treatment | undefined {
  const sources = diagnosis.findings.filter(
    (f) =>
      f.id === "C2" &&
      f.severity === "death-cause-likely" &&
      f.evidence.some((e) => e.file === TECH_MD),
  );
  if (sources.length === 0) return undefined;
  const facts = measureFacts(repo);
  if (facts.length === 0) {
    manual.push({
      kind: "rewrite-steering-tech",
      reason: `${TECH_MD} contradicts the repo but no fact could be measured: rewrite manually`,
    });
    return undefined;
  }
  const content = renderTechMd(facts);
  return {
    id,
    kind: "rewrite-steering-tech",
    sourceFindingIds: ["C2"],
    targetFiles: [TECH_MD],
    description: `Rewrite ${TECH_MD} in full from measured facts (${facts.length}): ${facts.map((f) => f.split(":")[0]).join(", ")}`,
    diff: makeDiff(TECH_MD, repo.read(TECH_MD) ?? "", content),
    edits: [{ file: TECH_MD, op: "write", content }],
  };
}

// ------------------------------------------------------------------- plan

export function planTreatments(
  diagnosis: DiagnosisResult,
  options: PlanOptions = {},
): TreatmentPlan {
  const repo = openRepo(diagnosis.repoPath);
  const manual: ManualItem[] = [];
  const proposals: Treatment[] = [];

  const scratch = makeScratchCopy(repo.root);
  try {
    proposals.push(
      ...planRenames(
        repo,
        scratch,
        options.buildCheck ?? defaultBuildCheck,
        1,
        manual,
      ),
    );
  } finally {
    rmScratch(scratch);
  }
  const steering = planSteeringRewrite(
    repo,
    diagnosis,
    `t${proposals.length + 1}`,
    manual,
  );
  if (steering) proposals.push(steering);
  return { proposals, manual };
}

export function rmScratch(dir: string): void {
  rmSync(dir, { recursive: true, force: true });
}

// ------------------------------------------------------------------ apply

export interface ApplyResult {
  copyDir: string;
  applied: Treatment[];
  notApplied: Treatment[];
}

/**
 * Copy `target` to `copyTo` (excluding node_modules/.git) and apply ONLY the
 * approved proposals there. With an empty approval list nothing is applied.
 */
export function applyTreatments(
  plan: TreatmentPlan,
  approvedIds: readonly string[],
  target: string,
  copyTo: string,
): ApplyResult {
  const t = resolve(target);
  const dest = resolve(copyTo);
  if (isInside(t, dest) || isInside(dest, t))
    throw new Error(
      `copy dir must be outside the target repo (and vice versa): ${dest}`,
    );
  if (existsSync(dest) && readdirSync(dest).length > 0)
    throw new Error(`copy dir is not empty: ${dest}`);
  const known = new Set(plan.proposals.map((p) => p.id));
  const unknown = approvedIds.filter((id) => !known.has(id));
  if (unknown.length > 0)
    throw new Error(`unknown treatment id(s): ${unknown.join(", ")}`);

  copyRepo(t, dest);
  const approved = new Set(approvedIds);
  const applied: Treatment[] = [];
  for (const p of plan.proposals) {
    if (!approved.has(p.id)) continue;
    for (const e of p.edits) {
      const path = join(dest, ...e.file.split("/"));
      if (!isInside(dest, path))
        throw new Error(`edit escapes the copy dir: ${e.file}`);
      if (e.op === "write") {
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, e.content, "utf8");
      } else {
        const before = readFileSync(path, "utf8");
        writeFileSync(path, replaceIdentifier(before, e.from, e.to), "utf8");
      }
    }
    applied.push(p);
  }
  return {
    copyDir: dest,
    applied,
    notApplied: plan.proposals.filter((p) => !approved.has(p.id)),
  };
}
