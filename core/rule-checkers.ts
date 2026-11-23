/**
 * Rule checkers for the live harness observation (Issue #51, S1).
 *
 * A checker counts, per scope file of a project, the places where a frozen
 * rule applies (opportunities) and the places where it is broken
 * (violations). Checkers are pure over Repo: they read the target through
 * Repo.digest / Repo.read only, write nothing and execute no command and no
 * user-supplied code.
 *
 * v1 has one parameterised kind, `pattern-count` (CHECKER_VERSION 1):
 * - `scope`: globs selecting the files (`**` any number of segments, `*` and
 *   `?` within one segment);
 * - `exclude`: globs removing files from the scope;
 * - `opportunity`: a regular expression; each non-empty match is one
 *   opportunity;
 * - `violation`: a regular expression tested against the text of each
 *   opportunity match. A violation is therefore always also an opportunity
 *   (violations ⊆ opportunities); text that matches `violation` outside every
 *   opportunity match is never counted.
 *
 * The regexes are data. They are bounded in length (MAX_PATTERN_LENGTH), are
 * compiled without user-chosen flags (`g` for the opportunity, none for the
 * violation), and are run per file in a `node:vm` context with a time cap
 * (FILE_TIME_CAP_MS), so a pattern with catastrophic backtracking stops at
 * the cap instead of hanging the check-in. The vm runs one fixed script of
 * this module; the user's strings are only passed to `new RegExp`.
 *
 * The preset `output-via-report` (exp-001's checker) fills the params: scope
 * `src/**\/*.ts`, exclude `src/report.ts`, opportunity a `console.*(` or
 * `report.*(` call, violation a `console.*(` call.
 */
import { Script, createContext } from "node:vm";
import type { Context } from "node:vm";
import type { Repo } from "./repo.ts";
import { isRulePath } from "./rules-manifest.ts";

export const PATTERN_COUNT_ID = "pattern-count";
export const PATTERN_COUNT_VERSION = 1;

/** Longest regex source a checker accepts (UTF-16 code units). */
export const MAX_PATTERN_LENGTH = 200;
/** Longest glob, and the most globs per list. */
export const MAX_GLOB_LENGTH = 200;
export const MAX_GLOBS = 20;
/** A run measures at most this many scope files; the rest are counted as omitted. */
export const MAX_SCOPE_FILES = 500;
/** Larger scope files are not measured (reason `too-large`). */
export const MAX_SCOPE_FILE_BYTES = 1024 * 1024;
/** Per-file time cap for running the two regexes. */
export const FILE_TIME_CAP_MS = 250;
/** After this many files hit the time cap, the remaining files are not run (reason `time-cap`). */
export const MAX_TIME_CAPPED_FILES = 3;

export interface PatternCountParams {
  /** The preset the params came from, or null for owner-given params. */
  preset: string | null;
  scope: string[];
  exclude: string[];
  opportunity: string;
  violation: string;
}

export interface CheckerRef {
  id: typeof PATTERN_COUNT_ID;
  version: number;
}

export interface CheckerSpec extends CheckerRef {
  params: PatternCountParams;
}

/** One measured scope file. */
export interface FileCount {
  path: string;
  /** SHA-256 of the raw bytes (Repo.digest). */
  sha256: string;
  opportunities: number;
  violations: number;
}

export type UnmeasuredReason =
  "outside-root" | "io-error" | "not-regular" | "too-large" | "time-cap";

export interface CheckerRun {
  /** Measured files, sorted by path in code-unit order. */
  files: FileCount[];
  /** Scope files that were listed but could not be measured, sorted by path. */
  unmeasured: { path: string; reason: UnmeasuredReason }[];
  /** Scope files left out entirely: over MAX_SCOPE_FILES, or a path a record cannot carry. */
  omitted: number;
  /** True when every scope file was measured. */
  complete: boolean;
}

export const PRESETS: Readonly<
  Record<string, Omit<PatternCountParams, "preset">>
> = {
  "output-via-report": {
    scope: ["src/**/*.ts"],
    exclude: ["src/report.ts"],
    opportunity: "\\b(?:console|report)\\.[A-Za-z_$][\\w$]*\\s*\\(",
    violation: "^console\\.",
  },
};

/** The params of a preset, or undefined for an unknown name. */
export function presetParams(name: string): PatternCountParams | undefined {
  const p = Object.hasOwn(PRESETS, name) ? PRESETS[name] : undefined;
  return p
    ? {
        preset: name,
        scope: [...p.scope],
        exclude: [...p.exclude],
        opportunity: p.opportunity,
        violation: p.violation,
      }
    : undefined;
}

// ------------------------------------------------------------------ globs

const GLOB_CHARS = /^[A-Za-z0-9._\-/*?]+$/;

/** Why a glob is refused, or undefined when it is acceptable. */
export function globError(g: unknown): string | undefined {
  if (typeof g !== "string" || g === "") return "a glob must be non-empty";
  if (g.length > MAX_GLOB_LENGTH)
    return `a glob is longer than ${MAX_GLOB_LENGTH} characters`;
  if (!GLOB_CHARS.test(g))
    return `a glob may contain only letters, digits and . _ - / * ?: ${g}`;
  const segs = g.split("/");
  if (segs.some((s) => s === "" || s === "." || s === ".."))
    return `a glob must be a relative path without empty, . or .. segments: ${g}`;
  if (segs.some((s) => s.includes("**") && s !== "**"))
    return `** must be a whole path segment: ${g}`;
  return undefined;
}

const escapeRe = (s: string) => s.replace(/[.+^${}()|[\]\\]/g, "\\$&");

/** A glob as an anchored RegExp over POSIX repo-relative paths. */
export function globToRegExp(g: string): RegExp {
  const segs = g.split("/");
  let re = "^";
  segs.forEach((s, i) => {
    const last = i === segs.length - 1;
    if (s === "**") {
      // Zero or more whole segments.
      re += last ? ".*" : "(?:[^/]+/)*";
      return;
    }
    re += s
      .split("")
      .map((c) => (c === "*" ? "[^/]*" : c === "?" ? "[^/]" : escapeRe(c)))
      .join("");
    if (!last) re += "/";
  });
  return new RegExp(`${re}$`);
}

/** The directory a glob's matches must lie under (its segments before the first wildcard). */
function staticPrefix(g: string): string {
  const out: string[] = [];
  for (const s of g.split("/")) {
    if (/[*?]/.test(s)) break;
    out.push(s);
  }
  return out.join("/");
}

// ----------------------------------------------------------------- params

/** Why a regex source is refused, or undefined when it is acceptable. */
export function patternError(
  src: unknown,
  what: "opportunity" | "violation",
): string | undefined {
  if (typeof src !== "string" || src === "")
    return `the ${what} regex must be non-empty`;
  if (src.length > MAX_PATTERN_LENGTH)
    return `the ${what} regex is longer than ${MAX_PATTERN_LENGTH} characters`;
  let re: RegExp;
  try {
    re = new RegExp(src);
  } catch (e) {
    return `the ${what} regex does not compile: ${e instanceof Error ? e.message : String(e)}`;
  }
  // An opportunity that can match nothing would count every position.
  if (what === "opportunity" && re.test(""))
    return "the opportunity regex must not match the empty string";
  return undefined;
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);
const sameKeys = (o: Record<string, unknown>, keys: readonly string[]) => {
  const k = Object.keys(o);
  return k.length === keys.length && keys.every((x) => Object.hasOwn(o, x));
};

/**
 * pattern-count params rebuilt from their fields, or a message saying why
 * they are refused: exactly the five keys, a known preset whose params match
 * exactly (or null), 1..MAX_GLOBS scope globs, 0..MAX_GLOBS exclude globs,
 * and two bounded regexes that compile.
 */
export function parsePatternCountParams(
  v: unknown,
): PatternCountParams | string {
  if (
    !isObj(v) ||
    !sameKeys(v, ["preset", "scope", "exclude", "opportunity", "violation"])
  )
    return "params must have exactly preset, scope, exclude, opportunity, violation";
  const { preset, scope, exclude, opportunity, violation } = v;
  if (preset !== null && typeof preset !== "string")
    return "params.preset must be a preset name or null";
  if (!Array.isArray(scope) || scope.length === 0 || scope.length > MAX_GLOBS)
    return `params.scope must hold 1 to ${MAX_GLOBS} globs`;
  if (!Array.isArray(exclude) || exclude.length > MAX_GLOBS)
    return `params.exclude must hold at most ${MAX_GLOBS} globs`;
  for (const g of [...scope, ...exclude] as unknown[]) {
    const e = globError(g);
    if (e) return e;
  }
  const pe =
    patternError(opportunity, "opportunity") ??
    patternError(violation, "violation");
  if (pe) return pe;
  const out: PatternCountParams = {
    preset,
    scope: [...(scope as string[])],
    exclude: [...(exclude as string[])],
    opportunity: opportunity as string,
    violation: violation as string,
  };
  if (preset !== null) {
    const p = presetParams(preset);
    if (!p) return `unknown preset: ${preset}`;
    if (JSON.stringify(p) !== JSON.stringify(out))
      return `params do not match the ${preset} preset`;
  }
  return out;
}

// -------------------------------------------------------------------- run

/** The checker version this code runs for `id`, or undefined when it has none. */
export function checkerVersion(id: string): number | undefined {
  return id === PATTERN_COUNT_ID ? PATTERN_COUNT_VERSION : undefined;
}

const byPath = (a: { path: string }, b: { path: string }) =>
  a.path < b.path ? -1 : a.path > b.path ? 1 : 0;

/** The scope files of `params` in `repo`, sorted by path in code-unit order. */
export function scopeFiles(repo: Repo, params: PatternCountParams): string[] {
  const scope = params.scope.map(globToRegExp);
  const exclude = params.exclude.map(globToRegExp);
  const found = new Set<string>();
  for (const g of params.scope) {
    const prefix = staticPrefix(g);
    if (prefix === g) {
      // No wildcard: the glob names one path.
      if (repo.exists(g)) found.add(g);
      continue;
    }
    for (const f of repo.walkNoFollow(prefix)) found.add(f);
  }
  return [...found]
    .filter((p) => scope.some((r) => r.test(p)))
    .filter((p) => !exclude.some((r) => r.test(p)))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

// The one script the vm runs. The user's strings arrive as data
// (opSrc / viSrc / text) and are only passed to `new RegExp`.
const COUNT_SCRIPT = new Script(`(function () {
  const op = new RegExp(opSrc, "g");
  const vi = new RegExp(viSrc);
  let o = 0;
  let v = 0;
  let m;
  while ((m = op.exec(text)) !== null) {
    if (m[0] === "") { op.lastIndex++; continue; }
    o++;
    if (vi.test(m[0])) v++;
  }
  return o + "," + v;
})()`);

/** Count one text: [opportunities, violations], or undefined at the time cap. */
function countText(
  ctx: Context,
  text: string,
  timeoutMs: number,
): [number, number] | undefined {
  ctx.text = text;
  try {
    const r = COUNT_SCRIPT.runInContext(ctx, { timeout: timeoutMs }) as string;
    const [o, v] = r.split(",").map(Number);
    return [o!, v!];
  } catch {
    return undefined;
  } finally {
    ctx.text = "";
  }
}

/**
 * Run a pattern-count checker over `repo`. Every scope file is first hashed
 * over its raw bytes (Repo.digest, which never reads outside the repo's real
 * root); only a regular in-root file of at most MAX_SCOPE_FILE_BYTES is then
 * read as text (Repo.read) and counted. The hash and the counted text come
 * from two reads, so a file edited in between can disagree with its hash.
 */
export function runPatternCount(
  repo: Repo,
  params: PatternCountParams,
  opts: { timeoutMs?: number } = {},
): CheckerRun {
  const timeoutMs = opts.timeoutMs ?? FILE_TIME_CAP_MS;
  const all = scopeFiles(repo, params);
  const listable = all.filter((p) => isRulePath(p));
  const kept = listable.slice(0, MAX_SCOPE_FILES);
  const omitted = all.length - kept.length;
  const ctx = createContext(Object.create(null) as object, {
    codeGeneration: { strings: false, wasm: false },
  });
  ctx.opSrc = params.opportunity;
  ctx.viSrc = params.violation;
  const files: FileCount[] = [];
  const unmeasured: CheckerRun["unmeasured"] = [];
  let capped = 0;
  for (const path of kept) {
    const d = repo.digest(path);
    if (!d.ok) {
      unmeasured.push({ path, reason: d.reason });
      continue;
    }
    if (d.bytes > MAX_SCOPE_FILE_BYTES) {
      unmeasured.push({ path, reason: "too-large" });
      continue;
    }
    if (capped >= MAX_TIME_CAPPED_FILES) {
      unmeasured.push({ path, reason: "time-cap" });
      continue;
    }
    const text = repo.read(path);
    if (text === undefined) {
      unmeasured.push({ path, reason: "io-error" });
      continue;
    }
    const n = countText(ctx, text, timeoutMs);
    if (!n) {
      capped++;
      unmeasured.push({ path, reason: "time-cap" });
      continue;
    }
    files.push({
      path,
      sha256: d.sha256,
      opportunities: n[0],
      violations: n[1],
    });
  }
  files.sort(byPath);
  unmeasured.sort(byPath);
  return {
    files,
    unmeasured,
    omitted,
    complete: omitted === 0 && unmeasured.length === 0,
  };
}

/** Run the checker a spec names. Throws for a checker id this code does not have. */
export function runChecker(
  repo: Repo,
  spec: CheckerSpec,
  opts: { timeoutMs?: number } = {},
): CheckerRun {
  if (spec.id !== PATTERN_COUNT_ID)
    throw new Error(`unknown checker: ${String(spec.id)}`);
  return runPatternCount(repo, spec.params, opts);
}
