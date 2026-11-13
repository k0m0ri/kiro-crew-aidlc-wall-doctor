import { isRecord, parseJson } from "../repo.ts";
import type { Repo } from "../repo.ts";
import type { Evidence, Finding, Severity } from "../types.ts";

const AXIS = "architecture" as const;
const MAX_DEPTH = 3;
const SKIP_DIRS = new Set([".git", "node_modules"]);
const SOURCE_EXT = /\.(?:[cm]?[jt]sx?)$/;

interface Unit {
  /** Directory relative to repo root ("" = root). */
  dir: string;
  name: string;
  pkg: Record<string, unknown>;
}

interface Units {
  units: Unit[];
  /** Total package.json files found within the depth limit. */
  packageJsonCount: number;
}

const join = (dir: string, name: string): string =>
  dir === "" ? name : `${dir}/${name}`;

/** Deterministic unit detection: dirs (depth 0..3) holding a package.json with a string name. */
export function detectUnits(repo: Repo): Units {
  const found: { dir: string; pkg: Record<string, unknown> | undefined }[] = [];
  const visit = (dir: string, depth: number): void => {
    if (repo.isFile(join(dir, "package.json"))) {
      const r = parseJson(repo.read(join(dir, "package.json")) ?? "");
      found.push({
        dir,
        pkg: r.ok && isRecord(r.value) ? r.value : undefined,
      });
    }
    if (depth >= MAX_DEPTH) return;
    for (const n of repo.list(dir)) {
      const child = join(dir, n);
      if (!SKIP_DIRS.has(n) && repo.isDir(child)) visit(child, depth + 1);
    }
  };
  visit("", 0);
  const multi = found.length > 1;
  const units: Unit[] = [];
  for (const f of found) {
    if (multi && f.dir === "") continue;
    const name = f.pkg?.["name"];
    if (f.pkg && typeof name === "string" && name !== "")
      units.push({ dir: f.dir, name, pkg: f.pkg });
  }
  units.sort((a, b) => a.dir.localeCompare(b.dir));
  return { units, packageJsonCount: found.length };
}

const unitLabel = (u: Unit): string => (u.dir === "" ? "." : u.dir);

function depsOf(u: Unit, keys: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of keys) {
    const v = u.pkg[k];
    if (isRecord(v)) Object.assign(out, v);
  }
  return out;
}

/** Files owned by a unit (excluding files of nested units). */
function unitFiles(repo: Repo, u: Unit, all: Unit[]): string[] {
  const prefix = u.dir === "" ? "" : `${u.dir}/`;
  const nested = all.filter(
    (o) =>
      o !== u && o.dir !== "" && o.dir.startsWith(prefix) && o.dir !== u.dir,
  );
  return repo
    .walk(u.dir)
    .filter((f) => !nested.some((o) => f.startsWith(`${o.dir}/`)));
}

function notApplicable(
  id: string,
  title: string,
  meaning: string,
  u: Units,
): Finding {
  return {
    axis: AXIS,
    id,
    severity: "no-material",
    title: `${title}（ユニット数 ${u.units.length} のため判定対象外）`,
    meaning,
    evidence: [
      {
        note: `ユニット（name を持つ package.json の置かれたディレクトリ）が ${u.units.length} 件。2件以上のときだけ評価する`,
      },
    ],
  };
}

const M1 =
  "設計判断の記録が無いと、複数ユニットの構成理由が失われ、後から入る人やAIが前提を取り違える。";
const M2 =
  "ユニットごとにスタックが食い違うと、規約・テスト・ビルドの前提が割れて横断的な変更が止まりやすい。";
const M3 =
  "共通機能を共有せず各ユニットで重複実装すると、修正漏れと挙動の乖離が積み重なる。";
const M4 =
  "契約が明文化されていないユニット間依存は、一方の変更が他方を黙って壊す。";

const DESIGN_TITLE = "設計判断の記録";

function hasArchitectureHeading(text: string): boolean {
  return text
    .split(/\r?\n/)
    .some((l) => /^\s{0,3}#{1,6}\s.*(architecture|設計判断)/i.test(l));
}

/** A1: design decision records. */
function checkA1(repo: Repo, u: Units): Finding {
  const files = repo.walk("");
  const base = (f: string): string => f.slice(f.lastIndexOf("/") + 1);
  const hits: string[] = [];
  for (const f of files) {
    const b = base(f);
    if (
      f.startsWith("docs/adr/") ||
      f.startsWith("docs/architecture/") ||
      b.toLowerCase() === "decisions.md" ||
      /^architecture.*\.md$/i.test(b)
    )
      hits.push(f);
    else if (
      f.startsWith(".kiro/steering/") &&
      f.endsWith(".md") &&
      hasArchitectureHeading(repo.read(f) ?? "")
    )
      hits.push(f);
  }
  if (hits.length > 0)
    return {
      axis: AXIS,
      id: "A1",
      severity: "info",
      title: `${DESIGN_TITLE}がある（${hits.length} 件）`,
      meaning: M1,
      evidence: hits.map((file) => ({ file, note: "設計判断の記録" })),
    };
  const absent = [
    "docs/adr/**",
    "**/decisions.md",
    "**/architecture*.md",
    "docs/architecture/**",
    ".kiro/steering/* 内の architecture / 設計判断 見出し",
  ];
  return {
    axis: AXIS,
    id: "A1",
    severity: "sign",
    title: `ユニット ${u.units.length} 件なのに設計判断の記録がない`,
    meaning: M1,
    evidence: absent.map((value) => ({ value, note: "不在" })),
  };
}

const TEST_FRAMEWORKS = [
  "vitest",
  "jest",
  "mocha",
  "ava",
  "tap",
  "jasmine",
  "uvu",
];
const LINT_TOOLS = [
  "eslint",
  "@biomejs/biome",
  "biome",
  "oxlint",
  "xo",
  "tslint",
];
const LINT_CONFIG =
  /^(?:\.eslintrc(?:\..+)?|eslint\.config\.[cm]?[jt]s|biome\.jsonc?|\.oxlintrc\.json)$/;

interface Stack {
  module: string;
  test: string;
  typescript: string;
  lint: string;
}

function measureStack(repo: Repo, u: Unit): Stack {
  const deps = depsOf(u, ["dependencies", "devDependencies"]);
  const has = (n: string): boolean => n in deps;
  const type = u.pkg["type"];
  const scripts = isRecord(u.pkg["scripts"]) ? u.pkg["scripts"] : {};
  const testScript = typeof scripts["test"] === "string" ? scripts["test"] : "";
  const test =
    TEST_FRAMEWORKS.find(has) ??
    (/node(?:\s+--\S+)*\s+--test|node:test/.test(testScript)
      ? "node:test"
      : "なし");
  const entries = repo.list(u.dir);
  return {
    // Node default when "type" is absent is commonjs.
    module: type === "module" ? "module" : "commonjs",
    test,
    typescript:
      has("typescript") || entries.includes("tsconfig.json") ? "あり" : "なし",
    // Either signal (dependency or config file) counts as "has lint".
    lint:
      LINT_TOOLS.some(has) || entries.some((e) => LINT_CONFIG.test(e))
        ? "あり"
        : "なし",
  };
}

const DIMENSIONS: { key: keyof Stack; label: string }[] = [
  { key: "module", label: "モジュール方式(type)" },
  { key: "test", label: "テストFW" },
  { key: "typescript", label: "TypeScript" },
  { key: "lint", label: "Lint" },
];

/** A2: stack divergence between units. */
function checkA2(repo: Repo, u: Units): Finding {
  const stacks = u.units.map((x) => ({ u: x, s: measureStack(repo, x) }));
  const diverged = DIMENSIONS.filter(
    (d) => new Set(stacks.map((x) => x.s[d.key])).size > 1,
  );
  const evidence: Evidence[] = [];
  for (const x of stacks)
    for (const d of DIMENSIONS)
      evidence.push({
        file: `${unitLabel(x.u)}/package.json`,
        value: `${d.label}: ${x.s[d.key]}`,
      });
  const severity: Severity =
    diverged.length >= 2
      ? "death-cause-likely"
      : diverged.length === 1
        ? "sign"
        : "info";
  const title =
    diverged.length === 0
      ? "ユニット間でスタックは揃っている"
      : `ユニット間のスタック乖離 ${diverged.length} 次元（${diverged.map((d) => d.label).join("、")}）`;
  return { axis: AXIS, id: "A2", severity, title, meaning: M2, evidence };
}

const DUP_KINDS: { kind: string; stems: string[] }[] = [
  { kind: "logger", stems: ["logger"] },
  { kind: "errors", stems: ["errors", "error"] },
  { kind: "http-client", stems: ["http-client", "http"] },
  { kind: "config", stems: ["config"] },
  { kind: "auth", stems: ["auth"] },
];

const SHARED_NAME = /(?:^|[-_./])(?:shared|common)(?:$|[-_./])/i;

/** Directories (repo-relative) that have a path segment named shared / common. */
function sharedDirs(repo: Repo): string[] {
  const dirs = new Set<string>();
  for (const f of repo.walk("")) {
    const segs = f.split("/").slice(0, -1);
    segs.forEach((seg, i) => {
      if (/^(?:shared|common)$/i.test(seg))
        dirs.add(segs.slice(0, i + 1).join("/"));
    });
  }
  return [...dirs].sort();
}

function hasSharedModule(repo: Repo, u: Units): boolean {
  // (a) a unit depends on a repo-local shared package (package.json name).
  const sharedPkgs = new Set<string>();
  for (const f of repo.walk("")) {
    if (f !== "package.json" && !f.endsWith("/package.json")) continue;
    const r = parseJson(repo.read(f) ?? "");
    const name = r.ok && isRecord(r.value) ? r.value["name"] : undefined;
    if (typeof name !== "string") continue;
    const dir = f.slice(0, Math.max(0, f.lastIndexOf("/")));
    const last = dir.slice(dir.lastIndexOf("/") + 1);
    if (
      SHARED_NAME.test(name.replace(/^@[^/]+\//, "")) ||
      SHARED_NAME.test(last)
    )
      sharedPkgs.add(name);
  }
  for (const x of u.units) {
    const deps = depsOf(x, [
      "dependencies",
      "devDependencies",
      "peerDependencies",
    ]);
    if (Object.keys(deps).some((d) => d !== x.name && sharedPkgs.has(d)))
      return true;
  }
  // (b) a shared / common directory exists in the repo and a unit references it.
  const dirs = sharedDirs(repo);
  if (dirs.length === 0) return false;
  for (const x of u.units) {
    if (dirs.some((d) => d === x.dir || x.dir.startsWith(`${d}/`))) continue;
    const deps = depsOf(x, [
      "dependencies",
      "devDependencies",
      "peerDependencies",
    ]);
    for (const v of Object.values(deps)) {
      if (typeof v !== "string" || !/^(?:file|link|workspace):/.test(v))
        continue;
      const t = normalize(`${x.dir}/${v.replace(/^[a-z]+:/, "")}`);
      if (dirs.some((d) => t === d || t.startsWith(`${d}/`))) return true;
    }
    for (const f of unitFiles(repo, x, u.units)) {
      if (!SOURCE_EXT.test(f)) continue;
      const dir = f.slice(0, Math.max(0, f.lastIndexOf("/")));
      for (const m of (repo.read(f) ?? "").matchAll(IMPORT_RE)) {
        const t = normalize(`${dir}/${m[1] ?? ""}`);
        if (dirs.some((d) => t === d || t.startsWith(`${d}/`))) return true;
      }
    }
  }
  return false;
}

/** A3: duplicated common functionality across units. */
function checkA3(repo: Repo, u: Units): Finding {
  const owned = u.units.map((x) => ({ x, files: unitFiles(repo, x, u.units) }));
  const dups: { kind: string; paths: string[] }[] = [];
  for (const { kind, stems } of DUP_KINDS) {
    const perUnit = owned
      .map(({ x, files }) => ({
        x,
        paths: files.filter((f) => {
          const b = f.slice(f.lastIndexOf("/") + 1);
          if (/\.(?:test|spec)\./.test(b)) return false;
          const stem = b.split(".")[0] ?? "";
          return b.includes(".") && stems.includes(stem.toLowerCase());
        }),
      }))
      .filter((p) => p.paths.length > 0);
    if (perUnit.length >= 2)
      dups.push({ kind, paths: perUnit.flatMap((p) => p.paths).sort() });
  }
  const shared = hasSharedModule(repo, u);
  if (dups.length === 0 || shared) {
    return {
      axis: AXIS,
      id: "A3",
      severity: "info",
      title:
        dups.length === 0
          ? "共通機能の重複実装は見当たらない"
          : `共通機能が複数ユニットに存在するが共有モジュールがある（${dups.map((d) => d.kind).join("、")}）`,
      meaning: M3,
      evidence:
        dups.length === 0
          ? [
              {
                note: "logger / errors / http-client / config / auth の同名ファイルが2ユニット以上に無い",
              },
            ]
          : dups.flatMap((d) =>
              d.paths.map((file) => ({ file, note: d.kind })),
            ),
    };
  }
  return {
    axis: AXIS,
    id: "A3",
    severity: dups.length >= 2 ? "death-cause-likely" : "sign",
    title: `共通機能の重複実装 ${dups.length} 種類（${dups.map((d) => d.kind).join("、")}）で共有モジュールなし`,
    meaning: M3,
    evidence: dups.flatMap((d) =>
      d.paths.map((file) => ({ file, note: d.kind })),
    ),
  };
}

const IMPORT_RE =
  /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["'](\.{1,2}(?:\/[^"']*)?)["']/g;

function normalize(path: string): string {
  const out: string[] = [];
  for (const seg of path.split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") out.push("..");
    else out.push(seg);
  }
  // collapse "x/.." pairs
  const stack: string[] = [];
  for (const s of out) {
    if (s === ".." && stack.length > 0 && stack[stack.length - 1] !== "..")
      stack.pop();
    else stack.push(s);
  }
  return stack.join("/");
}

const CONTRACT_NAME = /(?:^|[-_./@])(?:schemas?|contracts?)(?:$|[-_./])/i;

function hasContract(repo: Repo, u: Units): boolean {
  for (const f of repo.walk("")) {
    const b = f.slice(f.lastIndexOf("/") + 1);
    if (/^openapi.*\.(?:ya?ml|json)$/i.test(b)) return true;
    if (b.endsWith(".proto")) return true;
    if (f.startsWith("contracts/")) return true;
  }
  return u.units.some((x) =>
    CONTRACT_NAME.test(x.name.replace(/^@[^/]+\//, "")),
  );
}

/** A4: inter-unit dependencies without a contract artifact. */
function checkA4(repo: Repo, u: Units): Finding {
  const evidence: Evidence[] = [];
  const names = new Map(u.units.map((x) => [x.name, x]));
  for (const x of u.units) {
    const deps = depsOf(x, ["dependencies"]);
    for (const dep of Object.keys(deps).sort())
      if (names.has(dep) && dep !== x.name)
        evidence.push({
          file: `${unitLabel(x)}/package.json`,
          value: `dependencies に他ユニット ${dep}`,
        });
    for (const f of unitFiles(repo, x, u.units)) {
      if (!SOURCE_EXT.test(f)) continue;
      const text = repo.read(f) ?? "";
      const dir = f.slice(0, Math.max(0, f.lastIndexOf("/")));
      const seen = new Set<string>();
      for (const m of text.matchAll(IMPORT_RE)) {
        const spec = m[1] ?? "";
        if (seen.has(spec)) continue;
        seen.add(spec);
        const target = normalize(`${dir}/${spec}`);
        const inside =
          x.dir === "" || target === x.dir || target.startsWith(`${x.dir}/`);
        if (!inside)
          evidence.push({
            file: f,
            value: `ユニット境界を越える相対 import: ${spec}`,
          });
      }
    }
  }
  if (evidence.length === 0)
    return {
      axis: AXIS,
      id: "A4",
      severity: "info",
      title: "ユニット間の依存は見当たらない",
      meaning: M4,
      evidence: [
        { note: "他ユニットへの依存宣言も境界を越える相対 import も無い" },
      ],
    };
  if (hasContract(repo, u))
    return {
      axis: AXIS,
      id: "A4",
      severity: "info",
      title: "ユニット間依存があり、契約成果物もある",
      meaning: M4,
      evidence,
    };
  return {
    axis: AXIS,
    id: "A4",
    severity: "sign",
    title:
      "契約成果物（openapi / proto / contracts / 共有スキーマ）なしにユニット間依存がある",
    meaning: M4,
    evidence,
  };
}

export function checkArchitecture(repo: Repo): Finding[] {
  const u = detectUnits(repo);
  if (u.units.length < 2)
    return [
      notApplicable("A1", "設計判断の記録を判定できない", M1, u),
      notApplicable("A2", "ユニット間のスタック乖離を判定できない", M2, u),
      notApplicable("A3", "共通機能の重複実装を判定できない", M3, u),
      notApplicable("A4", "ユニット間の契約を判定できない", M4, u),
    ];
  return [
    checkA1(repo, u),
    checkA2(repo, u),
    checkA3(repo, u),
    checkA4(repo, u),
  ];
}
