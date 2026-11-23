import { CHECK_DEFINITIONS } from "../definitions.ts";
import { clip, isRecord, iterLines, parseJson } from "../repo.ts";
import type { Repo } from "../repo.ts";
import type { Evidence, Finding } from "../types.ts";

const AXIS = "conventions" as const;
const STEERING_DIR = ".kiro/steering";

// ------------------------------------------------------ convention sources

/**
 * Root-level rule files read as conventions alongside steering. Only the repo
 * root is read: nested CLAUDE.md / AGENTS.md, .claude/, .cursorrules and
 * `@path` imports are not followed.
 */
export const ROOT_CONVENTION_FILES = ["CLAUDE.md", "AGENTS.md"] as const;

export type ConventionOrigin =
  "steering" | (typeof ROOT_CONVENTION_FILES)[number];

export interface ConventionSource {
  /** Repo-relative path. */
  file: string;
  origin: ConventionOrigin;
}

/**
 * The rule-file set, existence-based: every `.md` entry below
 * `.kiro/steering` (sorted), then the root CLAUDE.md and AGENTS.md when they
 * exist, blank or not. This is the one definition of the set: the C checks
 * (conventionSources) and the check-in rules manifest (rules-manifest.ts,
 * Issue #121) both build on it.
 *
 * By default symlinked directories under `.kiro/steering` are not descended
 * into (Repo.walkNoFollow), and steering entries of any type are listed (the
 * manifest records what it cannot read): a root rule file that is a link out
 * of the root stays a candidate, so the manifest records it as outside-root.
 * `followDirectoryLinks` keeps the diagnosis's own traversal (Repo.walk,
 * confined to the target root since Issue #122: internal directory links are
 * descended with a cycle cut, links out of the root are not read), so the C
 * checks see only what is inside the target.
 */
export function ruleFileCandidates(
  repo: Repo,
  opts: { followDirectoryLinks?: boolean } = {},
): ConventionSource[] {
  const steering = opts.followDirectoryLinks
    ? repo.walk(STEERING_DIR)
    : repo.walkNoFollow(STEERING_DIR);
  const out: ConventionSource[] = steering
    .filter((f) => f.endsWith(".md"))
    .map((file) => ({ file, origin: "steering" }));
  for (const f of ROOT_CONVENTION_FILES)
    if (
      repo.exists(f) ||
      (!opts.followDirectoryLinks && isOutsideLink(repo, f))
    )
      out.push({ file: f, origin: f });
  return out;
}

/** rel is a link whose target leaves the root (nothing behind it is read). */
function isOutsideLink(repo: Repo, rel: string): boolean {
  const d = repo.digest(rel);
  return !d.ok && d.reason === "outside-root";
}

/**
 * The conventions the C checks read: steering Markdown (sorted), then the
 * root CLAUDE.md and AGENTS.md when they are files with a non-blank line.
 */
export function conventionSources(repo: Repo): ConventionSource[] {
  return ruleFileCandidates(repo, { followDirectoryLinks: true }).filter(
    (s) =>
      s.origin === "steering" ||
      (repo.isFile(s.file) && /\S/.test(repo.read(s.file) ?? "")),
  );
}

/**
 * Label for a set of sources in titles: "steering" when only steering is
 * involved (or nothing is), so steering-only output is unchanged; otherwise
 * the origins joined with " / " (e.g. "steering / CLAUDE.md").
 */
function scopeLabel(origins: Iterable<ConventionOrigin>): string {
  const set = new Set(origins);
  const order: ConventionOrigin[] = ["steering", ...ROOT_CONVENTION_FILES];
  const names = order.filter((o) => set.has(o));
  return names.length === 0 ? "steering" : names.join(" / ");
}

/**
 * Normalised form of a rule line used to detect the same rule in several
 * sources: list / quote / checkbox markers dropped, whitespace collapsed,
 * trailing "." / "。" dropped. Case is kept, because some claims are
 * case-sensitive (CommonJS vs commonjs, see extractModuleClaim).
 */
export function normalizeRuleLine(text: string): string {
  return text
    .replace(/^\s*(?:>\s*)*(?:(?:[-*+]|\d+[.)])\s+)?(?:\[[ xX]\]\s+)?/, "")
    .replace(/\s+/g, " ")
    .replace(/[\s.。]+$/, "")
    .trim();
}

export interface SourceLoc {
  file: string;
  line: number;
  origin: ConventionOrigin;
}

/** One rule line and every place it appears (first place first). */
export interface ConventionLine {
  text: string;
  at: SourceLoc[];
}

/**
 * All non-blank lines of the convention sources, deduplicated across sources.
 * Steering lines are kept one per occurrence, as before this set included the
 * root files. A CLAUDE.md / AGENTS.md line whose normalised form already
 * appeared (in steering or an earlier root file) is not a new line: its place
 * is added to the first occurrence, so it is counted once and keeps every
 * source attribution.
 */
export function conventionLines(
  repo: Repo,
  sources: readonly ConventionSource[] = conventionSources(repo),
): ConventionLine[] {
  const out: ConventionLine[] = [];
  const byKey = new Map<string, ConventionLine>();
  for (const s of sources) {
    for (const l of iterLines(repo.read(s.file) ?? "")) {
      const key = normalizeRuleLine(l.text);
      if (key === "") continue;
      const loc: SourceLoc = { file: s.file, line: l.n, origin: s.origin };
      const seen = byKey.get(key);
      if (s.origin !== "steering" && seen) {
        seen.at.push(loc);
        continue;
      }
      const entry: ConventionLine = { text: l.text, at: [loc] };
      out.push(entry);
      if (!seen) byKey.set(key, entry);
    }
  }
  return out;
}

/** Note on a repeated place of a deduplicated rule line. */
function dupNote(first: SourceLoc): string {
  return `${first.file}:${first.line} と同一の規則（重複のため1件として数える）`;
}

/** Evidence for every place of a rule line, first place first. */
function placesEvidence(entry: ConventionLine, value: string): Evidence[] {
  const [first] = entry.at;
  return entry.at.map((p, i) => ({
    file: p.file,
    line: p.line,
    value,
    ...(i > 0 && first ? { note: dupNote(first) } : {}),
  }));
}

const STEERING_KINDS: {
  key: string;
  label: string;
  re: RegExp;
  /** Stricter whole-word pattern for headings of root rule files. */
  heading: RegExp;
}[] = [
  {
    key: "product",
    label: "product",
    re: /product|overview|vision|about/i,
    heading:
      /\b(?:product|overview|vision)\b|\babout\s+(?:the\s+)?(?:project|product|app)\b/i,
  },
  {
    key: "tech",
    label: "tech",
    re: /tech|stack|technology/i,
    heading: /\b(?:tech|stack|technolog(?:y|ies))\b/i,
  },
  {
    key: "structure",
    label: "structure",
    re: /structure|layout|organi[sz]ation|architecture|directory/i,
    heading: /\b(?:structure|layout|organi[sz]ation|architecture)\b/i,
  },
];

/** First heading of a root rule file that matches a kind (fences skipped). */
function headingHit(
  repo: Repo,
  file: string,
  re: RegExp,
): { line: number; heading: string } | undefined {
  for (const l of iterLines(repo.read(file) ?? "")) {
    if (l.inFence) continue;
    const h = /^\s*#{1,6}\s+(.+?)\s*#*\s*$/.exec(l.text)?.[1];
    if (h !== undefined && re.test(h)) return { line: l.n, heading: h };
  }
  return undefined;
}

/**
 * C1: product / tech / structure present vs missing. Steering files count by
 * file name. A root CLAUDE.md / AGENTS.md usually holds every kind in one
 * file, so there a kind counts by a matching heading. When there is no
 * steering and no root rule file the conventions are absent (death cause).
 * When root rule files exist, missing kinds are a sign only: the repository
 * does have conventions, they are just not split the steering way.
 */
export function checkC1(repo: Repo): Finding[] {
  const meaning = CHECK_DEFINITIONS.C1.meaning;
  const sources = conventionSources(repo);
  const roots = sources.filter((s) => s.origin !== "steering");
  const hasSteeringDir = repo.isDir(STEERING_DIR);
  if (!hasSteeringDir && roots.length === 0) {
    return [
      {
        axis: AXIS,
        id: "C1",
        severity: "death-cause-likely",
        title: ".kiro/steering/ が存在しない",
        meaning,
        evidence: [{ file: STEERING_DIR, note: "ディレクトリなし" }],
      },
    ];
  }
  const files = sources
    .filter((s) => s.origin === "steering")
    .map((s) => s.file);
  const evidence: Evidence[] = [];
  const missing: string[] = [];
  for (const k of STEERING_KINDS) {
    const hit = files.find((f) => k.re.test(f.split("/").pop() ?? ""));
    if (hit) {
      evidence.push({ file: hit, note: `${k.label}: あり` });
      continue;
    }
    const rootHit = roots
      .map((s) => ({ s, h: headingHit(repo, s.file, k.heading) }))
      .find((x) => x.h !== undefined);
    if (rootHit?.h) {
      evidence.push({
        file: rootHit.s.file,
        line: rootHit.h.line,
        value: clip(rootHit.h.heading),
        note: `${k.label}: あり（見出し）`,
      });
      continue;
    }
    missing.push(k.label);
    evidence.push(
      roots.length === 0
        ? {
            file: STEERING_DIR,
            note: `${k.label}: なし（相当するファイル名が無い）`,
          }
        : {
            ...(hasSteeringDir ? { file: STEERING_DIR } : {}),
            note: `${k.label}: なし（相当する steering のファイル名も ${roots.map((s) => s.file).join(" / ")} の見出しも無い）`,
          },
    );
  }
  const allMissing = missing.length === STEERING_KINDS.length;
  const label = scopeLabel(sources.map((s) => s.origin));
  return [
    {
      axis: AXIS,
      id: "C1",
      severity:
        allMissing && roots.length === 0
          ? "death-cause-likely"
          : missing.length > 0
            ? "sign"
            : "info",
      title:
        missing.length === 0
          ? `${label} の product/tech/structure が揃っている`
          : `${label} に ${missing.join(", ")} が無い`,
      meaning,
      evidence,
      detail:
        roots.length === 0
          ? `steering Markdown: ${files.length}件`
          : `steering Markdown: ${files.length}件 / ルートの規約ファイル: ${roots.map((s) => s.file).join(", ")}`,
    },
  ];
}

interface Pkg {
  engines?: unknown;
  type?: unknown;
  dependencies?: unknown;
  devDependencies?: unknown;
  scripts?: unknown;
}

function readPkg(repo: Repo): Pkg | undefined {
  const text = repo.read("package.json");
  if (text === undefined) return undefined;
  const r = parseJson(text);
  return r.ok && isRecord(r.value) ? (r.value as Pkg) : undefined;
}

function majorsOf(range: string): { majors: number[]; min: boolean } {
  const majors = [...range.matchAll(/(\d+)(?:\.(?:\d+|[xX*]))*/g)].map((m) =>
    Number(m[1]),
  );
  return { majors, min: />=|>\s*\d/.test(range) };
}

interface NodeReality {
  file: string;
  value: string;
  majors: number[];
  min: boolean;
}

function nodeReality(repo: Repo, pkg: Pkg): NodeReality | undefined {
  if (isRecord(pkg.engines) && typeof pkg.engines.node === "string") {
    const { majors, min } = majorsOf(pkg.engines.node);
    if (majors.length > 0)
      return {
        file: "package.json",
        value: `engines.node = ${pkg.engines.node}`,
        majors,
        min,
      };
  }
  for (const f of [".nvmrc", ".node-version"]) {
    const t = repo.read(f)?.trim();
    if (t) {
      const { majors } = majorsOf(t);
      if (majors.length > 0) return { file: f, value: t, majors, min: false };
    }
  }
  const dev = isRecord(pkg.devDependencies) ? pkg.devDependencies : {};
  const tn = dev["@types/node"];
  if (typeof tn === "string") {
    const { majors } = majorsOf(tn);
    if (majors.length > 0)
      return {
        file: "package.json",
        value: `devDependencies.@types/node = ${tn}`,
        majors: [majors[0]!],
        min: false,
      };
  }
  return undefined;
}

export const NEGATION_RE =
  /not\b|n['’]t\b|\bno\b|no longer|without|skip|deprecated|banned?\b|forbid|ではなく|不使用|使わない|使用しない|禁止|非推奨|避け|avoid|instead of|never/i;

const TEST_FRAMEWORKS: { name: string; re: RegExp; dep: RegExp }[] = [
  {
    name: "Jest",
    re: /\bjest\b/i,
    dep: /^(jest|@jest\/.*|ts-jest|babel-jest)$/,
  },
  { name: "Vitest", re: /\bvitest\b/i, dep: /^vitest$/ },
  { name: "Mocha", re: /\bmocha\b/i, dep: /^mocha$/ },
];

/** Node majors a steering line claims (C2 probe (a); negation is not considered here, as in the probe). */
export function extractNodeClaims(line: string): number[] {
  return [
    ...line.matchAll(
      /\bNode(?:\.js|js)?\s*(?:v|version\s*)?(\d{1,2})(?:\.\d+)*\+?/gi,
    ),
  ].map((m) => Number(m[1]));
}

/**
 * Module system a steering line claims (C2 probe (b)); undefined when
 * ambiguous or negated. Negation is judged per clause (split at ";"), like the
 * other extractors. CommonJS / CJS match case-sensitively (lowercase is not a
 * claim, as in the original C2 semantics); ESM keywords stay case-insensitive.
 */
export function extractModuleClaim(
  line: string,
): "commonjs" | "esm" | undefined {
  let cjs = false;
  let esm = false;
  for (const clause of clausesOf(line)) {
    if (/CommonJS|\bCJS\b|\brequire\(/.test(clause)) cjs = true;
    if (
      /\bESM\b|ES\s?modules?|ESモジュール|"type"\s*:\s*"module"/i.test(clause)
    )
      esm = true;
  }
  if (cjs === esm) return undefined;
  return cjs ? "commonjs" : "esm";
}

/**
 * Test frameworks a steering line claims (C2 probe (c)). Negation is judged
 * per clause (split at ";"), so "Always use Jest; never skip tests" still
 * claims Jest while "Jest は禁止" claims nothing.
 */
export function extractTestFrameworkClaims(line: string): string[] {
  const names = new Set<string>();
  for (const clause of line.split(/[;；]/)) {
    if (NEGATION_RE.test(clause)) continue;
    for (const f of TEST_FRAMEWORKS) if (f.re.test(clause)) names.add(f.name);
  }
  return [...names];
}

function nodeClaimOk(real: NodeReality, claimed: number): boolean {
  return real.min
    ? claimed >= Math.min(...real.majors)
    : real.majors.includes(claimed);
}

function usedTestFrameworks(
  pkg: Pkg,
): { name: string; re: RegExp; dep: RegExp }[] {
  const deps = {
    ...(isRecord(pkg.dependencies) ? pkg.dependencies : {}),
    ...(isRecord(pkg.devDependencies) ? pkg.devDependencies : {}),
  };
  return TEST_FRAMEWORKS.filter((f) =>
    Object.keys(deps).some((d) => f.dep.test(d)),
  );
}

/** Clauses of a line, split at ";"; negation is judged per clause. */
function clausesOf(line: string): string[] {
  return line.split(/[;；]/).filter((c) => !NEGATION_RE.test(c));
}

/** Package managers a steering line claims (not a C2 probe; used by the treatment). */
export function extractPackageManagerClaims(line: string): string[] {
  const names = new Set<string>();
  for (const clause of clausesOf(line))
    for (const m of clause.matchAll(/\b(npm|yarn|pnpm|bun)\b/gi))
      names.add(m[1]!.toLowerCase());
  return [...names];
}

/** TypeScript majors a steering line claims (not a C2 probe; used by the treatment). */
export function extractTypeScriptClaims(line: string): number[] {
  const out: number[] = [];
  for (const clause of clausesOf(line))
    for (const m of clause.matchAll(
      /\b(?:TypeScript|TS)\s*(?:v|version\s*)?(\d{1,2})(?!\d)(?:\.\d+)*/gi,
    ))
      out.push(Number(m[1]));
  return out;
}

/**
 * Test frameworks a steering line claims, with the vocabulary of the measured
 * facts (jest, vitest, mocha, ava, plus jasmine and the Node.js built-in test
 * runner). A superset of C2 probe (c), which keeps its own narrower list.
 */
export function extractMeasuredTestFrameworkClaims(line: string): string[] {
  const names = new Set<string>();
  for (const clause of clausesOf(line)) {
    for (const [name, re] of [
      ["jest", /\bjest\b/i],
      ["vitest", /\bvitest\b/i],
      ["mocha", /\bmocha\b/i],
      ["ava", /\bava\b/i],
      ["jasmine", /\bjasmine\b/i],
      [
        "node:test",
        /\bnode:test\b|\bnode\s+(?:\S+\s+)*--test\b|\bnode(?:\.?js)?(?:'s)?\s+(?:built-?in\s+)?test\s+runner\b/i,
      ],
    ] as [string, RegExp][])
      if (re.test(clause)) names.add(name);
  }
  return [...names];
}

/**
 * True when a claim extracted from this line contradicts a fact the treatment
 * measures (Node major, module system, TypeScript major, test framework,
 * package manager; see measureFacts in treat.ts). The first three C2 probes
 * use C2's own extractors. False when nothing is extracted or the fact is not
 * measurable.
 */
export function lineContradictsReality(repo: Repo, line: string): boolean {
  const pkg = readPkg(repo);
  if (pkg === undefined) return false;
  const nodeReal = nodeReality(repo, pkg);
  if (
    nodeReal &&
    extractNodeClaims(line).some((c) => !nodeClaimOk(nodeReal, c))
  )
    return true;
  const claim = extractModuleClaim(line);
  if (
    claim !== undefined &&
    claim !== (pkg.type === "module" ? "esm" : "commonjs")
  )
    return true;
  const deps: Record<string, unknown> = {
    ...(isRecord(pkg.dependencies) ? pkg.dependencies : {}),
    ...(isRecord(pkg.devDependencies) ? pkg.devDependencies : {}),
  };
  const used = usedTestFrameworks(pkg);
  if (
    used.length > 0 &&
    extractTestFrameworkClaims(line).some(
      (n) => !used.some((u) => u.name === n),
    )
  )
    return true;
  const measured = new Set<string>(used.map((u) => u.name.toLowerCase()));
  for (const d of ["jest", "vitest", "mocha", "ava"])
    if (typeof deps[d] === "string") measured.add(d);
  const scripts = isRecord(pkg.scripts) ? pkg.scripts : {};
  if (
    measured.size === 0 &&
    typeof scripts.test === "string" &&
    /\bnode\s+(?:\S+\s+)*--test\b/.test(scripts.test)
  )
    measured.add("node:test");
  if (
    measured.size > 0 &&
    extractMeasuredTestFrameworkClaims(line).some((n) => !measured.has(n))
  )
    return true;
  const ts = deps.typescript;
  const tsMajor = typeof ts === "string" ? /(\d+)/.exec(ts)?.[1] : undefined;
  if (
    tsMajor !== undefined &&
    extractTypeScriptClaims(line).some((c) => c !== Number(tsMajor))
  )
    return true;
  const pm = measuredPackageManager(repo);
  return (
    pm !== undefined && extractPackageManagerClaims(line).some((n) => n !== pm)
  );
}

function measuredPackageManager(repo: Repo): string | undefined {
  const locks: [string, string][] = [
    ["package-lock.json", "npm"],
    ["yarn.lock", "yarn"],
    ["pnpm-lock.yaml", "pnpm"],
    ["bun.lock", "bun"],
    ["bun.lockb", "bun"],
  ];
  return locks.find(([f]) => repo.isFile(f))?.[1];
}

/**
 * C2: convention text (steering, root CLAUDE.md / AGENTS.md) vs package.json
 * reality (Node major / module system / test framework). A rule line that
 * appears in several sources is checked once; its finding lists every place.
 */
export function checkC2(repo: Repo): Finding[] {
  const meaning = CHECK_DEFINITIONS.C2.meaning;
  const sources = conventionSources(repo);
  const pkg = readPkg(repo);
  if (sources.length === 0 || pkg === undefined) {
    return [
      {
        axis: AXIS,
        id: "C2",
        severity: "no-material",
        title:
          sources.length === 0
            ? "steering が無く実態との乖離を判定できない"
            : "package.json が無い/読めないため実態との乖離を判定できない",
        meaning,
        evidence: [
          { file: sources.length === 0 ? STEERING_DIR : "package.json" },
        ],
      },
    ];
  }
  const lines = conventionLines(repo, sources);
  const label = scopeLabel(sources.map((s) => s.origin));
  const lineLabel = (e: ConventionLine): string =>
    scopeLabel(e.at.map((p) => p.origin));
  const findings: Finding[] = [];
  const status: string[] = [];

  const tsconfigNote = repo.exists("tsconfig.json")
    ? "tsconfig.json あり"
    : "tsconfig.json なし";

  // (a) Node major
  const nodeReal = nodeReality(repo, pkg);
  let nodeMentioned = false;
  for (const e of lines) {
    for (const claimed of extractNodeClaims(e.text)) {
      nodeMentioned = true;
      if (!nodeReal) continue;
      if (!nodeClaimOk(nodeReal, claimed)) {
        findings.push({
          axis: AXIS,
          id: "C2",
          severity: "death-cause-likely",
          title: `(a) ${lineLabel(e)} の Node ${claimed} が実態（${nodeReal.value}）と矛盾`,
          meaning,
          evidence: [
            ...placesEvidence(e, clip(e.text)),
            { file: nodeReal.file, value: nodeReal.value },
          ],
        });
      }
    }
  }
  status.push(
    `(a) Node: ${nodeMentioned ? `${label} に記述あり` : `${label} に記述なし`} / 実態 ${nodeReal ? nodeReal.value : "判定材料なし"}`,
  );

  // (b) CommonJS vs ESM
  const typeVal = typeof pkg.type === "string" ? pkg.type : undefined;
  const reality = typeVal === "module" ? "esm" : "commonjs";
  const realityText = `package.json type = ${typeVal ?? "(未設定 → CommonJS扱い)"}（${tsconfigNote}）`;
  let moduleMentioned = false;
  for (const e of lines) {
    const claim = extractModuleClaim(e.text);
    if (claim === undefined) continue;
    const cjs = claim === "commonjs";
    moduleMentioned = true;
    if (claim !== reality) {
      findings.push({
        axis: AXIS,
        id: "C2",
        severity: "death-cause-likely",
        title: `(b) ${lineLabel(e)} は ${cjs ? "CommonJS" : "ESM"} と記述しているが実態は ${reality === "esm" ? "ESM" : "CommonJS"}`,
        meaning,
        evidence: [
          ...placesEvidence(e, clip(e.text)),
          { file: "package.json", value: realityText },
        ],
      });
    }
  }
  status.push(
    `(b) モジュール方式: ${moduleMentioned ? `${label} に記述あり` : `${label} に記述なし`} / 実態 ${realityText}`,
  );

  // (c) test framework
  const deps = {
    ...(isRecord(pkg.dependencies) ? pkg.dependencies : {}),
    ...(isRecord(pkg.devDependencies) ? pkg.devDependencies : {}),
  };
  const used = TEST_FRAMEWORKS.filter((f) =>
    Object.keys(deps).some((d) => f.dep.test(d)),
  );
  let tfMentioned = false;
  for (const e of lines) {
    const claimed = extractTestFrameworkClaims(e.text);
    for (const f of TEST_FRAMEWORKS) {
      if (!claimed.includes(f.name)) continue;
      tfMentioned = true;
      if (used.length > 0 && !used.some((u) => u.name === f.name)) {
        findings.push({
          axis: AXIS,
          id: "C2",
          severity: "death-cause-likely",
          title: `(c) ${lineLabel(e)} は ${f.name} を挙げているが、依存は ${used.map((u) => u.name).join(", ")}`,
          meaning,
          evidence: [
            ...placesEvidence(e, clip(e.text)),
            {
              file: "package.json",
              value: `dependencies/devDependencies: ${Object.keys(deps)
                .filter((d) => used.some((u) => u.dep.test(d)))
                .join(", ")}`,
            },
          ],
        });
      }
    }
  }
  status.push(
    `(c) テストFW: ${tfMentioned ? `${label} に記述あり` : `${label} に記述なし`} / 実態 ${used.map((u) => u.name).join(", ") || "テストFW依存なし"}`,
  );

  if (findings.length === 0) {
    findings.push({
      axis: AXIS,
      id: "C2",
      severity: "info",
      title: `${label} と package.json の間に矛盾は検出されなかった（3プローブ）`,
      meaning,
      evidence: status.map((s) => ({ file: "package.json", note: s })),
    });
  }
  return findings;
}

const PATH_EXTS = new Set([
  "md",
  "json",
  "ts",
  "tsx",
  "js",
  "mjs",
  "cjs",
  "jsx",
  "yml",
  "yaml",
  "toml",
  "sh",
  "css",
  "html",
  "txt",
  "lock",
]);
const MIME_ROOTS = new Set(["application", "text", "image", "audio", "video"]);

/** Bare (unquoted) tokens count as paths only with one of these prefixes. */
const BARE_PATH_PREFIX = /^(\.\/|\.\.\/|src\/|\.kiro\/)/;
/** A leading segment that is a hostname (e.g. www.example.com/x) is not a repo path. */
const HOST_LIKE =
  /^(www\.|[\w-]+\.(com|org|net|io|dev|co|jp|app|ai|cloud|info|edu|gov)$)/i;

/**
 * Only text that is clearly written as a path counts: backticked ("ticked"),
 * a Markdown link target ("link"), or a bare token that starts with ./ ../
 * src/ .kiro/ or whose last segment has a file extension. URLs and package
 * names (@scope/name) never count.
 */
function normalizePathToken(
  raw: string,
  kind: "ticked" | "link" | "bare",
): string | null {
  let t = raw
    .trim()
    .replace(/^file:\/\//, "")
    .replace(/[.,:;!?]+$/, "");
  if (kind === "link") t = t.replace(/[#?].*$/, "");
  if (t === "" || /^[a-z][a-z0-9+.-]*:\/\//i.test(t)) return null;
  if (/^[/~#@]/.test(t) || /\s/.test(t)) return null;
  const prefixed = BARE_PATH_PREFIX.test(t);
  t = t.replace(/^\.\//, "");
  if (!/^[\w.@*{},-]+(\/[\w.@*{},-]*)+$/.test(t)) return null;
  const trailingSlash = t.endsWith("/");
  const segs = t.split("/").filter((s) => s !== "");
  if (segs.length === 0 || segs.some((s) => s === "..")) return null;
  if (MIME_ROOTS.has((segs[0] ?? "").toLowerCase()) && !trailingSlash)
    return null;
  if (HOST_LIKE.test(segs[0] ?? "")) return null;
  const last = segs[segs.length - 1] ?? "";
  const ext = last.includes(".") ? last.split(".").pop()!.toLowerCase() : "";
  if (kind === "bare") {
    const lowerStart = /^[a-z.]/.test(segs[0] ?? "");
    if (!(prefixed || (PATH_EXTS.has(ext) && lowerStart))) return null;
  }
  const globAt = segs.findIndex((s) => /[*{]/.test(s));
  const kept = globAt === -1 ? segs : segs.slice(0, globAt);
  if (kept.length === 0 || kept.includes("node_modules")) return null;
  return kept.join("/");
}

/** Extract repo-relative path references from one line of steering text. */
export function extractPathRefs(line: string): string[] {
  if (/[├└│─]/.test(line)) return [];
  const refs: string[] = [];
  for (const m of line.matchAll(/`([^`]+)`/g)) {
    const p = normalizePathToken(m[1] ?? "", "ticked");
    if (p) refs.push(p);
  }
  let rest = line.replace(/`[^`]*`/g, " ");
  // Markdown links / images: the target is a path candidate, the text is prose.
  rest = rest.replace(
    /!?\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g,
    (_all, text: string, target: string) => {
      const p = normalizePathToken(target, "link");
      if (p) refs.push(p);
      return ` ${text} `;
    },
  );
  for (const tok of rest.split(/[\s,;()（）「」"'<>[\]]+/)) {
    const p = normalizePathToken(tok, "bare");
    if (p) refs.push(p);
  }
  return [...new Set(refs)];
}

/**
 * C3: path references in the conventions (steering, root CLAUDE.md /
 * AGENTS.md) that do not exist in the target repo. A path is counted once
 * per file of its first place; a CLAUDE.md / AGENTS.md line that repeats a
 * rule line from another source is not counted again, but its place is kept
 * in the evidence.
 */
export function checkC3(repo: Repo): Finding[] {
  const meaning = CHECK_DEFINITIONS.C3.meaning;
  const sources = conventionSources(repo);
  if (sources.length === 0) {
    return [
      {
        axis: AXIS,
        id: "C3",
        severity: "no-material",
        title: "steering が無く参照パスを判定できない",
        meaning,
        evidence: [{ file: STEERING_DIR }],
      },
    ];
  }
  const label = scopeLabel(sources.map((s) => s.origin));
  const missing: Evidence[] = [];
  const counted = new Map<string, SourceLoc>();
  let checked = 0;
  let missingCount = 0;
  for (const e of conventionLines(repo, sources)) {
    const [head] = e.at;
    if (!head) continue;
    for (const p of extractPathRefs(e.text)) {
      const key = `${head.file}\0${p}`;
      const prior = counted.get(key);
      const first = prior ?? head;
      if (!prior) {
        counted.set(key, head);
        checked++;
      }
      if (repo.exists(p)) continue;
      if (!prior) missingCount++;
      const places = prior ? e.at.slice(1) : e.at;
      for (const loc of places) {
        const isFirst = loc === first;
        missing.push({
          file: loc.file,
          line: loc.line,
          value: p,
          note: isFirst
            ? "対象リポジトリに存在しない"
            : `対象リポジトリに存在しない（${dupNote(first)}）`,
        });
      }
    }
  }
  return [
    {
      axis: AXIS,
      id: "C3",
      severity: missingCount > 0 ? "sign" : "info",
      title:
        missingCount > 0
          ? `${label} が参照する ${missingCount} 個のパスが存在しない（確認${checked}件中）`
          : `${label} の参照パス ${checked} 件はすべて存在する`,
      meaning,
      evidence:
        missingCount > 0
          ? missing
          : [{ note: `${sources.length}ファイルから${checked}件を確認` }],
    },
  ];
}

const THIN_LIMIT = 10;

/**
 * C4: very thin convention files (steering, root CLAUDE.md / AGENTS.md).
 * Steering files are judged one by one, as before. A thin root CLAUDE.md /
 * AGENTS.md is often only a pointer ("see .kiro/steering", "@AGENTS.md"), so
 * it is flagged only when no convention file in the set is thick enough;
 * otherwise it is listed in the evidence as an exempt pointer.
 */
export function checkC4(repo: Repo): Finding[] {
  const meaning = CHECK_DEFINITIONS.C4.meaning;
  const sources = conventionSources(repo);
  if (sources.length === 0) {
    return [
      {
        axis: AXIS,
        id: "C4",
        severity: "no-material",
        title: "steering が無く厚みを判定できない",
        meaning,
        evidence: [{ file: STEERING_DIR }],
      },
    ];
  }
  const label = scopeLabel(sources.map((s) => s.origin));
  const counts = sources.map(({ file: f, origin }) => ({
    f,
    origin,
    n: (repo.read(f) ?? "").split(/\r?\n/).filter((l) => l.trim() !== "")
      .length,
  }));
  const hasThick = counts.some((c) => c.n >= THIN_LIMIT);
  const isThin = (c: (typeof counts)[number]): boolean => c.n < THIN_LIMIT;
  const exempt = counts.filter(
    (c) => isThin(c) && c.origin !== "steering" && hasThick,
  );
  const thin = counts.filter((c) => isThin(c) && !exempt.includes(c));
  const exemptNote = `非空行 < ${THIN_LIMIT} だが、十分な厚みの規約ファイルが他にあるため指摘しない（参照用の短いファイルとして扱う）`;
  return [
    {
      axis: AXIS,
      id: "C4",
      severity: thin.length > 0 ? "sign" : "info",
      title:
        thin.length > 0
          ? `極端に薄い ${label} が ${thin.length} 件（非空行 < ${THIN_LIMIT}）`
          : exempt.length > 0
            ? `${label} に極端に薄い規約ファイルは無い（短い ${exempt.map((c) => c.f).join(" / ")} は参照用として除外）`
            : `すべての ${label} が非空行 ${THIN_LIMIT} 以上`,
      meaning,
      evidence: (thin.length > 0 ? thin : counts).map((c) => ({
        file: c.f,
        value: `非空行 ${c.n}`,
        ...(exempt.includes(c) ? { note: exemptNote } : {}),
      })),
    },
  ];
}

export function checkConventions(repo: Repo): Finding[] {
  return [
    ...checkC1(repo),
    ...checkC2(repo),
    ...checkC3(repo),
    ...checkC4(repo),
  ];
}
