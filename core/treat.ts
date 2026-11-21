/**
 * Treatment stage (core): propose treatments from a diagnosis, apply approved
 * ones to a COPY of the target repo. The target itself is never modified.
 */
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, posix, resolve } from "node:path";
import { isInside } from "./cli.ts";
import { lineContradictsReality } from "./checks/conventions.ts";
import { RULE_RE } from "./inventory.ts";
import { isRecord, openRepo, parseJson } from "./repo.ts";
import type { Repo } from "./repo.ts";
import type { TreatmentKind } from "./definitions.ts";
import type { DiagnosisResult } from "./types.ts";

export const TECH_MD = ".kiro/steering/tech.md";

// Defined with its plain-language description in definitions.ts (Issue #74).
export type { TreatmentKind } from "./definitions.ts";

export type FileEdit =
  | { file: string; op: "replace-identifier"; from: string; to: string }
  | { file: string; op: "write"; content: string };

export interface Treatment {
  /** Sequential display id (t1, t2, ... in plan order). Used by the CLI, --approve and the report. */
  id: string;
  /** Stable internal key derived from the source (traceability only). */
  key: string;
  kind: TreatmentKind;
  sourceFindingIds: string[];
  targetFiles: string[];
  /** Human-readable description of the exact change. */
  description: string;
  /** Unified-style diff preview (may be empty when not feasible). */
  diff: string;
  edits: FileEdit[];
  /** rewrite-steering-tech only: which existing tech.md sections were kept or replaced. */
  steeringSections?: SteeringSectionPlan;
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

/**
 * Copy a repo, excluding node_modules and .git at any depth.
 *
 * Symbolic links are EXCLUDED from the copy (not dereferenced). cpSync would
 * otherwise turn a relative link into an absolute link back to the original
 * target, so a build/test run inside the copy could write through it into the
 * real repo. Excluding also avoids copying arbitrary files outside the repo,
 * dangling-link errors and link cycles.
 */
export function copyRepo(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, {
    recursive: true,
    filter: (s) =>
      !COPY_EXCLUDES.has(basename(s)) && !lstatSync(s).isSymbolicLink(),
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

function addExportsOf(text: string, names: Set<string>): void {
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

/** Exported symbol names declared in the target's own source (not node_modules / dist). */
export function collectExports(repo: Repo): Set<string> {
  const names = new Set<string>();
  for (const f of repo.walk("")) {
    if (!SOURCE_EXT_RE.test(f) || /(^|\/)(dist|build)\//.test(f)) continue;
    addExportsOf(repo.read(f) ?? "", names);
  }
  return names;
}

const IMPORT_RE =
  /^[ \t]*import\s+(?:type\s+)?([^;'"]*?)\s*from\s*["']([^"']+)["'];?[ \t]*$/gm;

export interface ImportInfo {
  /** Local binding names introduced by the import. */
  names: string[];
  source: string;
}

/** Parse static import statements (default, named, namespace). Side-effect imports bind nothing. */
export function parseImports(text: string): {
  imports: ImportInfo[];
  rest: string;
} {
  const imports: ImportInfo[] = [];
  const rest = text.replace(IMPORT_RE, (_all, clause: string, src: string) => {
    const names: string[] = [];
    const braces = /\{([^}]*)\}/.exec(clause);
    if (braces)
      for (const part of braces[1]!.split(",")) {
        const local = part
          .trim()
          .replace(/^type\s+/, "")
          .split(/\s+as\s+/)
          .pop()
          ?.trim();
        if (local && /^[A-Za-z_$][\w$]*$/.test(local)) names.push(local);
      }
    const outside = clause.replace(/\{[^}]*\}/, "");
    const ns = /\*\s*as\s+([A-Za-z_$][\w$]*)/.exec(outside);
    if (ns) names.push(ns[1]!);
    else {
      const def = /^\s*([A-Za-z_$][\w$]*)\s*(?:,|$)/.exec(outside);
      if (def) names.push(def[1]!);
    }
    imports.push({ names, source: src });
    return "";
  });
  return { imports, rest };
}

/** Imported names of `text` that are never referenced outside the import statements. */
export function unusedImports(text: string): string[] {
  const { imports, rest } = parseImports(text);
  const used = (n: string): boolean =>
    new RegExp(`(?<![\\w$])${n.replace(/\$/g, "\\$")}(?![\\w$])`).test(rest);
  return imports
    .flatMap((i) => i.names)
    .filter((n) => !used(n))
    .sort();
}

/** Repo files a relative import specifier of `fromFile` can resolve to. */
function resolveImport(repo: Repo, fromFile: string, spec: string): string[] {
  if (!spec.startsWith(".")) return [];
  const base = posix.normalize(posix.join(posix.dirname(fromFile), spec));
  const stem = base.replace(/\.(?:[cm]?[jt]s|[jt]sx)$/, "");
  const cands = [base];
  for (const ext of ["ts", "tsx", "js", "jsx", "mts", "cts"])
    cands.push(`${stem}.${ext}`, `${base}/index.${ext}`);
  return [...new Set(cands)].filter((c) => repo.isFile(c));
}

/**
 * Pick the rename target for a stale identifier in one file.
 * Primary: the single import of that file that is never referenced.
 * Fallback: near-match exports of the modules the file imports, falling back
 * to all exports only when those modules have no near match.
 * tsc's own "Did you mean" suggestion is never consulted.
 */
export function renameCandidates(
  repo: Repo,
  file: string,
  stale: string,
  allExports: Set<string>,
): string[] {
  const text = repo.read(file) ?? "";
  const unused = unusedImports(text).filter((n) => n !== stale);
  if (unused.length === 1) return unused;
  const local = new Set<string>();
  for (const imp of parseImports(text).imports)
    for (const f of resolveImport(repo, file, imp.source))
      addExportsOf(repo.read(f) ?? "", local);
  const fromImports = nearMatches(stale, local);
  return fromImports.length > 0 ? fromImports : nearMatches(stale, allExports);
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

/**
 * Absolute path to the `tsc` entry of the TypeScript compiler installed in
 * wall-doctor itself (package alias `@typescript/native`), resolved relative
 * to this module. It is run with the current Node executable, so it does not
 * depend on npx, PATH, or any global install.
 */
export function doctorTscPath(): string {
  const require = createRequire(import.meta.url);
  const pkgJson = require.resolve("@typescript/native/package.json");
  const pkg = JSON.parse(readFileSync(pkgJson, "utf8")) as {
    bin?: string | Record<string, string>;
  };
  const bin = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.["tsc"];
  if (!bin) throw new Error(`no tsc bin in ${pkgJson}`);
  return resolve(dirname(pkgJson), bin);
}

/** Install invocation shared by the planning build check and the verification steps. */
export const INSTALL_COMMAND = "npm";
export const INSTALL_ARGS = [
  "install",
  "--ignore-scripts",
  "--no-audit",
  "--no-fund",
];

/**
 * Install dependencies (scripts disabled) inside a disposable scratch copy, so
 * tsc sees the same conditions as the Before/After verification steps.
 */
function installInScratch(scratchDir: string): BuildCheckResult {
  const r = spawnSync(INSTALL_COMMAND, INSTALL_ARGS, {
    cwd: scratchDir,
    encoding: "utf8",
    timeout: 600_000,
    maxBuffer: 64 * 1024 * 1024,
  });
  return {
    exitCode: r.status ?? 1,
    output: `${r.stdout ?? ""}${r.stderr ?? ""}${r.error ? String(r.error) : ""}`,
  };
}

export function defaultBuildCheck(scratchDir: string): BuildCheckResult {
  const install = installInScratch(scratchDir);
  if (install.exitCode !== 0) return install;
  let tsc: string;
  try {
    tsc = doctorTscPath();
  } catch (e) {
    return { exitCode: 1, output: String(e) };
  }
  const r = spawnSync(process.execPath, [tsc, "--noEmit"], {
    cwd: scratchDir,
    encoding: "utf8",
    timeout: 300_000,
    maxBuffer: 64 * 1024 * 1024,
  });
  return { exitCode: r.status ?? 1, output: `${r.stdout}${r.stderr}` };
}

/** A "/" starts a regex literal (not division) when the previous code token cannot end an expression. */
function regexAllowedAt(text: string, i: number): boolean {
  let k = i - 1;
  while (k >= 0 && /\s/.test(text[k]!)) k--;
  return k < 0 || /[(,=:[!&|?{};+\-*%<>~^]/.test(text[k]!);
}

/**
 * Per-character mask of `text`: 1 where the character is code, 0 inside
 * string literals, template literal text, line comments and block comments.
 * `${ ... }` expressions inside templates count as code. Quoted strings end at
 * a newline, so a stray quote (e.g. in a regex literal) cannot swallow the
 * rest of the file.
 */
export function codeMask(text: string): Uint8Array {
  const mask = new Uint8Array(text.length);
  /** Brace depth of each open `${` expression, innermost last. */
  const exprs: number[] = [];
  let i = 0;
  const n = text.length;
  /** Scan template text from i (just after "`" or "}"); returns at "${" or closing "`". */
  const scanTemplate = (): void => {
    while (i < n) {
      const c = text[i]!;
      if (c === "\\") i += 2;
      else if (c === "`") {
        i++;
        return;
      } else if (c === "$" && text[i + 1] === "{") {
        i += 2;
        exprs.push(0);
        return;
      } else i++;
    }
  };
  while (i < n) {
    const c = text[i]!;
    const d = text[i + 1];
    if (c === "/" && d === "/") {
      while (i < n && text[i] !== "\n") i++;
    } else if (c === "/" && d === "*") {
      const end = text.indexOf("*/", i + 2);
      i = end === -1 ? n : end + 2;
    } else if (c === "'" || c === '"') {
      i++;
      while (i < n && text[i] !== c && text[i] !== "\n") {
        i += text[i] === "\\" ? 2 : 1;
      }
      if (text[i] === c) i++;
    } else if (c === "`") {
      i++;
      scanTemplate();
    } else if (c === "/" && regexAllowedAt(text, i)) {
      i++;
      let inClass = false;
      while (i < n && text[i] !== "\n") {
        const r = text[i]!;
        if (r === "\\") i++;
        else if (r === "[") inClass = true;
        else if (r === "]") inClass = false;
        else if (r === "/" && !inClass) break;
        i++;
      }
      i++;
    } else {
      if (exprs.length > 0 && c === "{") exprs[exprs.length - 1]!++;
      else if (exprs.length > 0 && c === "}") {
        if (exprs[exprs.length - 1] === 0) {
          exprs.pop();
          i++;
          scanTemplate();
          continue;
        }
        exprs[exprs.length - 1]!--;
      }
      mask[i++] = 1;
    }
  }
  return mask;
}

/** Rename `from` to `to` in code references only (not strings or comments). */
export function replaceIdentifier(
  text: string,
  from: string,
  to: string,
): string {
  const esc = from.replace(/[$]/g, "\\$");
  const mask = codeMask(text);
  return text.replace(
    new RegExp(`(?<![\\w$])${esc}(?![\\w$])`, "g"),
    (m: string, offset: number) => (mask[offset] === 1 ? to : m),
  );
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
    const perFile = [...files]
      .sort()
      .filter((f) => repo.isFile(f))
      .map((f) => renameCandidates(repo, f, name, exportsSet));
    if (perFile.length === 0) continue;
    const cands = [...new Set(perFile.flat())].sort();
    if (perFile.some((c) => c.length !== 1)) {
      manual.push({
        kind: "fix-rename-miss",
        reason:
          cands.length === 0
            ? `'${name}' is undefined and no unused import or exported symbol is a near match: fix manually`
            : `'${name}' is undefined and the rename target is ambiguous (${cands.join(", ")}): fix manually`,
      });
      continue;
    }
    if (cands.length !== 1) {
      manual.push({
        kind: "fix-rename-miss",
        reason: `'${name}' is undefined and the files disagree on the rename target (${cands.join(", ")}): fix manually`,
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
      key: `fix-rename-miss:${name}->${to}`,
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

/** Label for a replaced section whose own heading contradicts a measured fact. */
export const NEUTRAL_SECTION_LABEL = "a replaced section";

export const PRESERVED_RULES_HEADING =
  "## Rules preserved from replaced sections";

export function renderTechMd(
  facts: string[],
  keptSections: string[] = [],
  preserved: PreservedRules[] = [],
): string {
  const rules = preserved.flatMap((p) => [
    `### From \`${p.heading}\``,
    "",
    ...p.rules,
    "",
  ]);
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
    ...(rules.length === 0
      ? []
      : [
          PRESERVED_RULES_HEADING,
          "",
          "> Rule lines copied verbatim from the sections replaced above.",
          "> Only lines the rule-line extractor recognized are preserved.",
          "",
          ...rules,
        ]),
    ...keptSections.flatMap((s) => [s, ""]),
  ].join("\n");
}

export interface TechSection {
  /** Heading line as written, or "(preamble)" for text before the first heading. */
  heading: string;
  /** Verbatim section text, heading line included, trailing blank lines trimmed. */
  text: string;
  /** Section mentions one of the five measured facts (so it is superseded). */
  claims: boolean;
}

/**
 * Any mention of the five measured facts: Node, module system, language,
 * test framework, package manager. Deliberately a superset of the keywords the
 * C2 probes look at (Node N, CommonJS/ESM, jest/vitest/mocha), so a kept
 * section can never carry a stale claim that C2 would flag.
 */
const FACT_CLAIM_RE =
  /\bnode(?:\.?js)?\b|\bcommonjs\b|\bcjs\b|\brequire\(|\besm\b|\bes\s?modules?\b|\bes[0-9]{2,4}\b|ESモジュール|"type"\s*:|\bmodule system\b|\btypescript\b|\bjavascript\b|\bts-node\b|\btsx?\b|\bjest\b|\bvitest\b|\bmocha\b|\bava\b|\bjasmine\b|\bnode:test\b|\btest (?:framework|runner)\b|テストフレームワーク|\bnpm\b|\byarn\b|\bpnpm\b|\bbun\b|package manager|パッケージマネージャ/i;

/** Split markdown into sections at every heading line (headings inside code fences are ignored). */
export function splitTechSections(md: string): TechSection[] {
  const lines = md.split(/\r?\n/);
  const raw: { heading: string; lines: string[] }[] = [
    { heading: "(preamble)", lines: [] },
  ];
  let fence: string | undefined;
  for (const line of lines) {
    const f = /^\s*(```|~~~)/.exec(line);
    if (f)
      fence = fence === undefined ? f[1] : fence === f[1] ? undefined : fence;
    if (fence === undefined && !f && /^#{1,6}\s/.test(line))
      raw.push({ heading: line.trim(), lines: [line] });
    else raw[raw.length - 1]!.lines.push(line);
  }
  return raw
    .map((r) => {
      while (r.lines.length > 0 && r.lines[r.lines.length - 1]!.trim() === "")
        r.lines.pop();
      const text = r.lines.join("\n");
      return { heading: r.heading, text, claims: FACT_CLAIM_RE.test(text) };
    })
    .filter((s) => s.text.trim() !== "");
}

/** Rule lines of one replaced section, preserved verbatim. */
export interface PreservedRules {
  heading: string;
  rules: string[];
}

/** Lines of one replaced section that are neither a fact claim nor an extracted rule. */
export interface DroppedLines {
  heading: string;
  lines: string[];
}

export interface SteeringSectionPlan {
  /** Sections kept verbatim (human-written, no claim about the five facts). */
  kept: TechSection[];
  /** Sections superseded by the measured facts. */
  replaced: TechSection[];
  /** Rule lines extracted (extractRuleLines) from replaced sections and carried over. */
  preserved: PreservedRules[];
  /** Lines of replaced sections that hit a fact claim and were not kept as rules: replaced by the measured facts. */
  superseded: DroppedLines[];
  /** Lines of replaced sections that are not fact claims and not extracted rules: they are deleted. */
  dropped: DroppedLines[];
}

/**
 * Partition every line of a replaced section (blank lines, fence markers and
 * the section's own heading excepted) into exactly one of three lists:
 * - rules: rule-like lines (inventory RULE_RE, outside code fences) whose
 *   extracted claims (Node, module system, TypeScript, test framework, package
 *   manager) contradict none of the measured facts of `repo` (a negated clause
 *   yields no claim, so it is kept); kept verbatim, with no FACT_CLAIM_RE gate;
 * - superseded: rule lines that contradict a measured fact, and non-rule lines
 *   that hit FACT_CLAIM_RE; the measured facts replace them, listed so an
 *   approver can re-add what is still needed;
 * - dropped: everything else, deleted and reported.
 * Without `repo` nothing can be judged contradictory. Lines are the original
 * text, not trimmed. Rules come from the extractor's vocabulary, so only what
 * it recognizes is preserved.
 */
function analyzeReplacedSection(
  s: TechSection,
  repo?: Repo,
): {
  rules: string[];
  superseded: string[];
  dropped: string[];
} {
  const rules: string[] = [];
  const superseded: string[] = [];
  const dropped: string[] = [];
  let first = true;
  let fence: string | undefined;
  for (const text of s.text.split(/\r?\n/)) {
    const f = /^\s*(```|~~~)/.exec(text);
    if (f)
      fence = fence === undefined ? f[1] : fence === f[1] ? undefined : fence;
    const ownHeading = first && s.heading !== "(preamble)";
    first = false;
    if (ownHeading || f || text.trim() === "") continue;
    const rule = fence === undefined && RULE_RE.test(text);
    if (rule) {
      if (repo && lineContradictsReality(repo, text)) superseded.push(text);
      else rules.push(text);
    } else if (FACT_CLAIM_RE.test(text)) superseded.push(text);
    else dropped.push(text);
  }
  return { rules, superseded, dropped };
}

const PRESERVED_GROUP_RE = /^### From `(.*)`$/;

const GENERATED_HEADER = [
  "> Generated by AI-DLC Wall Doctor from facts measured in this repository.",
  "> Facts that could not be measured are omitted.",
];
const GENERATED_PRESERVED_NOTE = [
  "> Rule lines copied verbatim from the sections replaced above.",
  "> Only lines the rule-line extractor recognized are preserved.",
];

/**
 * A generated section minus the lines a regeneration reproduces exactly.
 * What remains (a human addition, or a stale generated fact) is analyzed like
 * any replaced line, so nothing in a generated section disappears silently.
 * Undefined when nothing but the heading is left.
 */
function withoutReproduced(
  s: TechSection,
  reproduced: readonly string[],
): TechSection | undefined {
  const lines = s.text
    .split(/\r?\n/)
    .filter((l, i) => i === 0 || !reproduced.includes(l.trim()));
  if (lines.slice(1).every((l) => l.trim() === "")) return undefined;
  return { ...s, text: lines.join("\n") };
}

/**
 * Plan the section split of an existing tech.md. With `repo`, the rule lines
 * of replaced sections are judged against its measured facts (a stale claim is
 * superseded) and the regenerated Measured facts lines are recognized.
 */
export function planTechSections(
  existing: string,
  repo?: Repo,
): SteeringSectionPlan {
  const kept: TechSection[] = [];
  const replaced: TechSection[] = [];
  // Output of an earlier run: its generated header, facts and preserved-rules
  // block are regenerated; the preserved groups are carried into the new lists.
  const generated = /^> Generated by AI-DLC Wall Doctor/m.test(existing);
  const currentFacts = repo ? measureFacts(repo).map((f) => `- ${f}`) : [];
  const analyzed: TechSection[] = [];
  let inPreserved = false;
  for (const s of splitTechSections(existing)) {
    if (s.heading === PRESERVED_RULES_HEADING) {
      inPreserved = true;
      replaced.push(s);
      const rest = withoutReproduced(s, GENERATED_PRESERVED_NOTE);
      if (rest) analyzed.push(rest);
      continue;
    }
    if (inPreserved) {
      if (PRESERVED_GROUP_RE.test(s.heading)) {
        replaced.push(s);
        analyzed.push(s);
        continue;
      }
      inPreserved = false;
    }
    if (
      generated &&
      (s.heading === "# Tech Rules" || s.heading === "## Measured facts")
    ) {
      replaced.push(s);
      const rest = withoutReproduced(
        s,
        s.heading === "# Tech Rules" ? GENERATED_HEADER : currentFacts,
      );
      if (rest) analyzed.push(rest);
      continue;
    }
    // A bare H1 title is regenerated as "# Tech Rules"; keeping it would duplicate the title.
    const bareTitle = /^#\s/.test(s.text) && !s.text.includes("\n");
    // FACT_CLAIM_RE keeps its keyword-with-boundary form (splitTechSections is
    // unchanged), so a section whose only claim is e.g. "Node16" is also
    // replaced when a line of it contradicts a measured fact.
    const contradicts =
      repo !== undefined &&
      s.text.split(/\r?\n/).some((l) => lineContradictsReality(repo, l));
    if (s.claims || bareTitle || contradicts) {
      replaced.push(s);
      analyzed.push(s);
    } else kept.push(s);
  }
  const preserved: PreservedRules[] = [];
  const superseded: DroppedLines[] = [];
  const dropped: DroppedLines[] = [];
  const add = (list: DroppedLines[], heading: string, lines: string[]) => {
    if (lines.length === 0) return;
    const hit = list.find((x) => x.heading === heading);
    if (hit) hit.lines.push(...lines);
    else list.push({ heading, lines });
  };
  for (const s of analyzed) {
    const g = PRESERVED_GROUP_RE.exec(s.heading);
    let heading = g ? g[1]! : s.heading;
    // A heading that contradicts a measured fact must not come back as a
    // "### From" label (it would be a C2 death cause): use a neutral label and
    // list the heading text under superseded.
    // A carried-over "### From" label is judged the same way, against the
    // current facts.
    if (
      repo !== undefined &&
      heading !== "(preamble)" &&
      heading !== NEUTRAL_SECTION_LABEL &&
      lineContradictsReality(repo, heading)
    ) {
      add(superseded, NEUTRAL_SECTION_LABEL, [heading]);
      heading = NEUTRAL_SECTION_LABEL;
    }
    const a = analyzeReplacedSection(s, repo);
    if (a.rules.length > 0) {
      const hit = preserved.find((x) => x.heading === heading);
      if (hit) hit.rules.push(...a.rules);
      else preserved.push({ heading, rules: a.rules });
    }
    add(superseded, heading, a.superseded);
    add(dropped, heading, a.dropped);
  }
  return { kept, replaced, preserved, superseded, dropped };
}

/** Lines appended to the diff preview so preserved rules and deleted lines are told apart. */
function steeringDiffNotes(plan: SteeringSectionPlan): string {
  const L: string[] = [];
  if (plan.preserved.length > 0) {
    L.push(
      `# Preserved rules (kept verbatim under "${PRESERVED_RULES_HEADING}"):`,
    );
    for (const p of plan.preserved)
      for (const r of p.rules) L.push(`#   [${p.heading}] ${r}`);
  }
  if (plan.superseded.length > 0) {
    L.push(
      "# Superseded lines (replaced by the measured facts; re-add after fixing if still needed):",
    );
    for (const d of plan.superseded)
      for (const l of d.lines) L.push(`#   [${d.heading}] ${l}`);
  }
  if (plan.dropped.length > 0) {
    L.push(
      "# Deleted lines (neither a measured-fact claim nor an extracted rule):",
    );
    for (const d of plan.dropped)
      for (const l of d.lines) L.push(`#   [${d.heading}] ${l}`);
  }
  return L.length === 0 ? "" : "\n\n" + L.join("\n");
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
  const sections = planTechSections(repo.read(TECH_MD) ?? "", repo);
  const content = renderTechMd(
    facts,
    sections.kept.map((k) => k.text),
    sections.preserved,
  );
  const nRules = sections.preserved.reduce((n, p) => n + p.rules.length, 0);
  const nSuperseded = sections.superseded.reduce(
    (n, d) => n + d.lines.length,
    0,
  );
  const nDropped = sections.dropped.reduce((n, d) => n + d.lines.length, 0);
  return {
    id,
    key: `rewrite-steering-tech:${TECH_MD}`,
    kind: "rewrite-steering-tech",
    sourceFindingIds: ["C2"],
    targetFiles: [TECH_MD],
    description: `Rewrite ${TECH_MD} from measured facts (${facts.length}): ${facts.map((f) => f.split(":")[0]).join(", ")}; keeps ${sections.kept.length} human-written section(s) that make no claim about them; preserves ${nRules} rule line(s) from replaced sections (only what the rule-line extractor could recognize; rules phrased without its imperative/prohibitive wording are not detected); supersedes ${nSuperseded} line(s) that claim a measured fact (replaced by the measured facts; re-add them once corrected if still needed); deletes ${nDropped} other line(s) that are neither a fact claim nor an extracted rule`,
    steeringSections: sections,
    diff:
      makeDiff(TECH_MD, repo.read(TECH_MD) ?? "", content) +
      steeringDiffNotes(sections),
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
  const toId = new Map<string, string>();
  for (const p of plan.proposals) {
    toId.set(p.key, p.id);
    toId.set(p.id, p.id);
  }
  const unknown = approvedIds.filter((id) => !toId.has(id));
  if (unknown.length > 0)
    throw new Error(`unknown treatment id(s): ${unknown.join(", ")}`);

  copyRepo(t, dest);
  const approved = new Set(approvedIds.map((id) => toId.get(id)!));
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
