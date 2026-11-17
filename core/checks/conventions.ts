import { clip, isRecord, iterLines, parseJson } from "../repo.ts";
import type { Repo } from "../repo.ts";
import type { Evidence, Finding } from "../types.ts";

const AXIS = "conventions" as const;
const STEERING_DIR = ".kiro/steering";

function steeringFiles(repo: Repo): string[] {
  return repo.walk(STEERING_DIR).filter((f) => f.endsWith(".md"));
}

const STEERING_KINDS: { key: string; label: string; re: RegExp }[] = [
  { key: "product", label: "product", re: /product|overview|vision|about/i },
  { key: "tech", label: "tech", re: /tech|stack|technology/i },
  {
    key: "structure",
    label: "structure",
    re: /structure|layout|organi[sz]ation|architecture|directory/i,
  },
];

/** C1: steering dir exists; product / tech / structure present vs missing. */
export function checkC1(repo: Repo): Finding[] {
  const meaning =
    "Steering（product/tech/structure）はAIに常時渡す規約の土台で、欠けるとAIがプロジェクト固有のルールを知らずに動く。";
  if (!repo.isDir(STEERING_DIR)) {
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
  const files = steeringFiles(repo);
  const evidence: Evidence[] = [];
  const missing: string[] = [];
  for (const k of STEERING_KINDS) {
    const hit = files.find((f) => k.re.test(f.split("/").pop() ?? ""));
    if (hit) evidence.push({ file: hit, note: `${k.label}: あり` });
    else {
      missing.push(k.label);
      evidence.push({
        file: STEERING_DIR,
        note: `${k.label}: なし（相当するファイル名が無い）`,
      });
    }
  }
  const allMissing = missing.length === STEERING_KINDS.length;
  return [
    {
      axis: AXIS,
      id: "C1",
      severity: allMissing
        ? "death-cause-likely"
        : missing.length > 0
          ? "sign"
          : "info",
      title:
        missing.length === 0
          ? "steering の product/tech/structure が揃っている"
          : `steering に ${missing.join(", ")} が無い`,
      meaning,
      evidence,
      detail: `steering Markdown: ${files.length}件`,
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

/** C2: steering text vs package.json reality (Node major / module system / test framework). */
export function checkC2(repo: Repo): Finding[] {
  const meaning =
    "Steeringの記述が実コード・設定とズレる（陳腐化）と、AIは古い前提で実装し続けて壊す。";
  const files = steeringFiles(repo);
  const pkg = readPkg(repo);
  if (files.length === 0 || pkg === undefined) {
    return [
      {
        axis: AXIS,
        id: "C2",
        severity: "no-material",
        title:
          files.length === 0
            ? "steering が無く実態との乖離を判定できない"
            : "package.json が無い/読めないため実態との乖離を判定できない",
        meaning,
        evidence: [
          { file: files.length === 0 ? STEERING_DIR : "package.json" },
        ],
      },
    ];
  }
  const findings: Finding[] = [];
  const status: string[] = [];

  const tsconfigNote = repo.exists("tsconfig.json")
    ? "tsconfig.json あり"
    : "tsconfig.json なし";

  // (a) Node major
  const nodeReal = nodeReality(repo, pkg);
  let nodeMentioned = false;
  for (const file of files) {
    for (const l of iterLines(repo.read(file) ?? "")) {
      for (const claimed of extractNodeClaims(l.text)) {
        nodeMentioned = true;
        if (!nodeReal) continue;
        if (!nodeClaimOk(nodeReal, claimed)) {
          findings.push({
            axis: AXIS,
            id: "C2",
            severity: "death-cause-likely",
            title: `(a) steering の Node ${claimed} が実態（${nodeReal.value}）と矛盾`,
            meaning,
            evidence: [
              { file, line: l.n, value: clip(l.text) },
              { file: nodeReal.file, value: nodeReal.value },
            ],
          });
        }
      }
    }
  }
  status.push(
    `(a) Node: ${nodeMentioned ? "steering に記述あり" : "steering に記述なし"} / 実態 ${nodeReal ? nodeReal.value : "判定材料なし"}`,
  );

  // (b) CommonJS vs ESM
  const typeVal = typeof pkg.type === "string" ? pkg.type : undefined;
  const reality = typeVal === "module" ? "esm" : "commonjs";
  const realityText = `package.json type = ${typeVal ?? "(未設定 → CommonJS扱い)"}（${tsconfigNote}）`;
  let moduleMentioned = false;
  for (const file of files) {
    for (const l of iterLines(repo.read(file) ?? "")) {
      const claim = extractModuleClaim(l.text);
      if (claim === undefined) continue;
      const cjs = claim === "commonjs";
      moduleMentioned = true;
      if (claim !== reality) {
        findings.push({
          axis: AXIS,
          id: "C2",
          severity: "death-cause-likely",
          title: `(b) steering は ${cjs ? "CommonJS" : "ESM"} と記述しているが実態は ${reality === "esm" ? "ESM" : "CommonJS"}`,
          meaning,
          evidence: [
            { file, line: l.n, value: clip(l.text) },
            { file: "package.json", value: realityText },
          ],
        });
      }
    }
  }
  status.push(
    `(b) モジュール方式: ${moduleMentioned ? "steering に記述あり" : "steering に記述なし"} / 実態 ${realityText}`,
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
  for (const file of files) {
    for (const l of iterLines(repo.read(file) ?? "")) {
      const claimed = extractTestFrameworkClaims(l.text);
      for (const f of TEST_FRAMEWORKS) {
        if (!claimed.includes(f.name)) continue;
        tfMentioned = true;
        if (used.length > 0 && !used.some((u) => u.name === f.name)) {
          findings.push({
            axis: AXIS,
            id: "C2",
            severity: "death-cause-likely",
            title: `(c) steering は ${f.name} を挙げているが、依存は ${used.map((u) => u.name).join(", ")}`,
            meaning,
            evidence: [
              { file, line: l.n, value: clip(l.text) },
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
  }
  status.push(
    `(c) テストFW: ${tfMentioned ? "steering に記述あり" : "steering に記述なし"} / 実態 ${used.map((u) => u.name).join(", ") || "テストFW依存なし"}`,
  );

  if (findings.length === 0) {
    findings.push({
      axis: AXIS,
      id: "C2",
      severity: "info",
      title:
        "steering と package.json の間に矛盾は検出されなかった（3プローブ）",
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

/** C3: path references in steering that do not exist in the target repo. */
export function checkC3(repo: Repo): Finding[] {
  const meaning =
    "Steeringが存在しないパスを参照していると、AIは実在しない構造を前提に実装して迷走する（規約の陳腐化）。";
  const files = steeringFiles(repo);
  if (files.length === 0) {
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
  const missing: Evidence[] = [];
  const seen = new Set<string>();
  let checked = 0;
  for (const file of files) {
    for (const l of iterLines(repo.read(file) ?? "")) {
      for (const p of extractPathRefs(l.text)) {
        const key = `${file}\0${p}`;
        if (seen.has(key)) continue;
        seen.add(key);
        checked++;
        if (!repo.exists(p))
          missing.push({
            file,
            line: l.n,
            value: p,
            note: "対象リポジトリに存在しない",
          });
      }
    }
  }
  return [
    {
      axis: AXIS,
      id: "C3",
      severity: missing.length > 0 ? "sign" : "info",
      title:
        missing.length > 0
          ? `steering が参照する ${missing.length} 個のパスが存在しない（確認${checked}件中）`
          : `steering の参照パス ${checked} 件はすべて存在する`,
      meaning,
      evidence:
        missing.length > 0
          ? missing
          : [{ note: `${files.length}ファイルから${checked}件を確認` }],
    },
  ];
}

const THIN_LIMIT = 10;

/** C4: very thin steering files. */
export function checkC4(repo: Repo): Finding[] {
  const meaning =
    "内容が極端に薄いSteeringは実質的に規約を伝えられず、AIの判断基準が不足する。";
  const files = steeringFiles(repo);
  if (files.length === 0) {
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
  const counts = files.map((f) => ({
    f,
    n: (repo.read(f) ?? "").split(/\r?\n/).filter((l) => l.trim() !== "")
      .length,
  }));
  const thin = counts.filter((c) => c.n < THIN_LIMIT);
  return [
    {
      axis: AXIS,
      id: "C4",
      severity: thin.length > 0 ? "sign" : "info",
      title:
        thin.length > 0
          ? `極端に薄い steering が ${thin.length} 件（非空行 < ${THIN_LIMIT}）`
          : `すべての steering が非空行 ${THIN_LIMIT} 以上`,
      meaning,
      evidence: (thin.length > 0 ? thin : counts).map((c) => ({
        file: c.f,
        value: `非空行 ${c.n}`,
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
