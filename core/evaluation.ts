/**
 * Harness evaluation + migration diagnosis (checklist chapter 6, report-only).
 *
 * Reuses runDiagnosis() for R/C/H findings (no check logic is duplicated here) and
 * adds two small static probes (test foundation, review system). Read-only on the target.
 */
import { discoverAgents } from "./checks/agents.ts";
import { CHECK_DEFINITIONS } from "./definitions.ts";
import { openRepo, parseJson, isRecord } from "./repo.ts";
import type { Repo } from "./repo.ts";
import { runDiagnosis } from "./run.ts";
import type { Evidence, Finding, OutsideLinksNote, Severity } from "./types.ts";

export type EvalFinding = Omit<Finding, "axis">;

export type AxisKey =
  "conventions" | "requirements" | "harness" | "tests" | "review";

export const EVAL_AXES: readonly { key: AxisKey; label: string }[] = [
  { key: "conventions", label: "規約の整備度" },
  { key: "requirements", label: "要件・specの規律" },
  { key: "harness", label: "ハーネスの健全性" },
  { key: "tests", label: "テスト基盤" },
  { key: "review", label: "レビュー体制" },
];

export const DEDUCTION: Record<Severity, number> = {
  "death-cause-likely": 40,
  sign: 15,
  info: 0,
  "no-material": 0,
};

/**
 * Per-check-id deduction cap within an axis. An axis score measures whether a
 * discipline is broken, not how many times the same break repeats; the breadth
 * of repetition stays visible in the finding counts.
 */
export const DEDUCTION_CAP: Record<Severity, number> = {
  "death-cause-likely": 80,
  sign: 15,
  info: 0,
  "no-material": 0,
};

export const CAP_RATIONALE =
  "軸スコアは規律が壊れているかを測るもので、同じ破れの繰り返し回数は測らない（繰り返しの広がりは所見の件数で見える）。そのため同一チェックIDの減点は、死因濃厚は最大-80、兆候は最大-15で頭打ちにする。";

/**
 * Total deduction with per-check-id caps (per severity), plus the number of
 * findings that were reported but excluded from scoring by the caps.
 */
export function capDeductions(findings: readonly EvalFinding[]): {
  total: number;
  excluded: number;
} {
  const spent = new Map<string, number>();
  let total = 0;
  let excluded = 0;
  for (const f of findings) {
    const d = DEDUCTION[f.severity];
    if (d === 0) continue;
    const key = `${f.severity}\u0000${f.id}`;
    const used = spent.get(key) ?? 0;
    const take = Math.min(d, DEDUCTION_CAP[f.severity] - used);
    if (take < d) excluded++;
    if (take > 0) {
      spent.set(key, used + take);
      total += take;
    }
  }
  return { total, excluded };
}

/** Score 0-100, or null when the axis has no material at all. */
export function scoreFindings(findings: readonly EvalFinding[]): number | null {
  if (findings.every((f) => f.severity === "no-material")) return null;
  return Math.max(0, 100 - capDeductions(findings).total);
}

/** Count of findings reported but not counted toward the score (cap overflow). */
export function excludedCount(findings: readonly EvalFinding[]): number {
  return capDeductions(findings).excluded;
}

/** 投影: score with death-cause-likely and sign findings hypothetically resolved (same capped logic). */
export function projectScore(findings: readonly EvalFinding[]): number | null {
  if (scoreFindings(findings) === null) return null;
  const rest = findings.filter(
    (f) => f.severity !== "death-cause-likely" && f.severity !== "sign",
  );
  return Math.max(0, 100 - capDeductions(rest).total);
}

// ---------------------------------------------------------------- extra axes

const TEST_FILE_RE = /\.(test|spec)\.[^/]+$/;
const CI_FILES = [
  ".gitlab-ci.yml",
  ".travis.yml",
  "azure-pipelines.yml",
  "bitbucket-pipelines.yml",
  "Jenkinsfile",
  ".circleci/config.yml",
  ".drone.yml",
];

function mk(
  id: string,
  severity: Severity,
  title: string,
  meaning: string,
  evidence: Evidence[],
): EvalFinding {
  return { id, severity, title, meaning, evidence };
}

export function checkTestFoundation(repo: Repo): EvalFinding[] {
  const files = repo.walk("");
  const testFiles = files.filter(
    (f) => TEST_FILE_RE.test(f) || /(^|\/)(tests|__tests__)\//.test(f),
  );
  const hasFiles = testFiles.length > 0;
  const filesEv: Evidence[] = hasFiles
    ? testFiles.slice(0, 3).map((file) => ({ file }))
    : [];

  const pkgText = repo.read("package.json");
  const pkg = pkgText === undefined ? undefined : parseJson(pkgText);
  const scripts =
    pkg?.ok === true && isRecord(pkg.value) && isRecord(pkg.value.scripts)
      ? pkg.value.scripts
      : undefined;
  if (pkg?.ok !== true || !isRecord(pkg.value)) {
    // No usable package.json: only (b) from file presence.
    if (!hasFiles) {
      return [
        mk(
          "T2",
          "no-material",
          "package.json もテストファイルも無くテスト基盤を判定できない",
          CHECK_DEFINITIONS.T2.branches.noMaterial.meaning,
          [{ file: "package.json" }],
        ),
      ];
    }
    return [
      mk(
        "T2",
        "info",
        `テストファイルが存在する（${testFiles.length}件）`,
        CHECK_DEFINITIONS.T2.branches.filesOnly.meaning,
        filesEv,
      ),
    ];
  }
  const hasTest =
    typeof scripts?.test === "string" && scripts.test.trim() !== "";
  const hasBuild =
    typeof scripts?.build === "string" && scripts.build.trim() !== "";
  const out: EvalFinding[] = [];
  const m1 = CHECK_DEFINITIONS.T1.meaning;
  if (!hasTest && !hasFiles) {
    out.push(
      mk(
        "T1",
        "death-cause-likely",
        "test スクリプトもテストファイルも無い",
        m1,
        [{ file: "package.json", note: "scripts.test なし" }],
      ),
    );
  } else if (!hasTest) {
    out.push(
      mk(
        "T1",
        "death-cause-likely",
        "package.json に test スクリプトが無い",
        m1,
        [{ file: "package.json", note: "scripts.test なし" }, ...filesEv],
      ),
    );
  } else if (!hasFiles) {
    out.push(
      mk("T2", "sign", "test スクリプトはあるがテストファイルが無い", m1, [
        {
          file: "package.json",
          value: `scripts.test = "${String(scripts?.test)}"`,
        },
      ]),
    );
  } else {
    out.push(
      mk("T1", "info", "test スクリプトとテストファイルがある", m1, [
        {
          file: "package.json",
          value: `scripts.test = "${String(scripts?.test)}"`,
        },
        ...filesEv,
      ]),
    );
  }
  const ci = [
    ...files.filter((f) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(f)),
    ...CI_FILES.filter((f) => repo.isFile(f)),
  ];
  const m3 = CHECK_DEFINITIONS.T3.meaning;
  out.push(
    ci.length > 0
      ? mk(
          "T3",
          "info",
          `CI設定がある（${ci.length}件）`,
          m3,
          ci.slice(0, 3).map((file) => ({ file })),
        )
      : mk(
          "T3",
          "sign",
          "CI設定が見つからない（テストは自動実行されない）",
          m3,
          [{ note: ".github/workflows, .gitlab-ci.yml 等なし" }],
        ),
  );
  const m4 = CHECK_DEFINITIONS.T4.meaning;
  out.push(
    hasBuild
      ? mk("T4", "info", "build スクリプトがある", m4, [
          {
            file: "package.json",
            value: `scripts.build = "${String(scripts?.build)}"`,
          },
        ])
      : mk("T4", "sign", "package.json に build スクリプトが無い", m4, [
          { file: "package.json", note: "scripts.build なし" },
        ]),
  );
  return out;
}

export function checkReviewSystem(repo: Repo): EvalFinding[] {
  const m = CHECK_DEFINITIONS.V1.meaning;
  if (!repo.isDir(".kiro/steering")) {
    return [
      mk(
        "V1",
        "no-material",
        ".kiro/steering が無くレビュー体制を判定できない",
        m,
        [{ file: ".kiro/steering" }],
      ),
    ];
  }
  const kinds: { kind: string; ev: Evidence }[] = [];
  const tmpl =
    [
      ".github/pull_request_template.md",
      ".github/PULL_REQUEST_TEMPLATE.md",
      "pull_request_template.md",
      "docs/pull_request_template.md",
      "docs/PULL_REQUEST_TEMPLATE.md",
    ].find((p) => repo.isFile(p)) ??
    (repo.isDir(".github/PULL_REQUEST_TEMPLATE")
      ? ".github/PULL_REQUEST_TEMPLATE"
      : undefined);
  if (tmpl) kinds.push({ kind: "PRテンプレート", ev: { file: tmpl } });
  const owners = ["CODEOWNERS", ".github/CODEOWNERS", "docs/CODEOWNERS"].find(
    (p) => repo.isFile(p),
  );
  if (owners) kinds.push({ kind: "CODEOWNERS", ev: { file: owners } });
  const ledger: string[] = [];
  for (const dir of ["", "docs"]) {
    for (const name of repo.list(dir)) {
      if (/^(reviews?|approvals?)([._-].*)?$/i.test(name))
        ledger.push(dir === "" ? name : `${dir}/${name}`);
    }
  }
  if (ledger.length > 0)
    kinds.push({ kind: "レビュー/承認台帳", ev: { file: ledger[0] } });
  for (const f of repo.walk(".kiro/steering")) {
    const text = repo.read(f) ?? "";
    // ASCII keywords need word boundaries so "preview" does not match
    // "review"; \b is meaningless for Japanese, so those stay substring matches.
    const hit =
      /レビュー|承認|\b(?:approvals?|review(?:s|ers?|ed|ing)?)\b/i.exec(text);
    if (hit) {
      kinds.push({
        kind: "steeringのレビュー/承認記述",
        ev: { file: f, value: hit[0] },
      });
      break;
    }
  }
  const evidence =
    kinds.length > 0
      ? kinds.map((k) => ({ ...k.ev, note: k.kind }))
      : [{ note: "該当する記録なし" }];
  if (kinds.length >= 2)
    return [
      mk(
        "V1",
        "info",
        `レビュー体制の記録が ${kinds.length} 種類ある`,
        m,
        evidence,
      ),
    ];
  if (kinds.length === 1)
    return [
      mk("V1", "sign", "レビュー体制の記録が1種類のみ（薄い）", m, evidence),
    ];
  return [
    mk(
      "V1",
      "sign",
      "レビュー記録がリポジトリ内に見つからない（レビュー不在の証明ではない）",
      m,
      evidence,
    ),
  ];
}

// ------------------------------------------------------------------- verdict

export type VerdictKey = "adopt" | "partial" | "not-yet" | "cannot-judge";
export const VERDICT_LABEL: Record<VerdictKey, string> = {
  adopt: "導入推奨",
  partial: "部分導入",
  "not-yet": "まだ早い",
  "cannot-judge": "判定不能",
};

export interface Verdict {
  key: VerdictKey;
  label: string;
  reasons: string[];
  /** Axis that drove the verdict (lowest score among the relevant ones). */
  influential?: AxisKey;
}

const labelOf = (k: AxisKey): string =>
  EVAL_AXES.find((a) => a.key === k)?.label ?? k;

export function computeVerdict(
  scores: Partial<Record<AxisKey, number | null>>,
): Verdict {
  const scored = EVAL_AXES.filter((a) => typeof scores[a.key] === "number").map(
    (a) => ({
      key: a.key,
      score: scores[a.key] as number,
    }),
  );
  const lowest = (list: typeof scored) =>
    list.reduce(
      (m, x) => (x.score < m.score ? x : m),
      list[0] as (typeof scored)[number],
    );
  const fmt = (list: typeof scored) =>
    list.map((x) => `${labelOf(x.key)}=${x.score}`).join(", ");
  const nullAxes = EVAL_AXES.filter((a) => scores[a.key] == null).map(
    (a) => a.label,
  );
  const nullNote =
    nullAxes.length > 0
      ? [`判定材料なし（判定から除外）: ${nullAxes.join(", ")}`]
      : [];

  const core = scored.filter(
    (x) => x.key === "conventions" || x.key === "tests",
  );
  const low40 = core.filter((x) => x.score < 40);
  if (low40.length > 0) {
    return {
      key: "not-yet",
      label: VERDICT_LABEL["not-yet"],
      influential: lowest(low40).key,
      reasons: [
        `規則「規約の整備度 または テスト基盤 が 40 未満」が成立: ${fmt(low40)}`,
        ...nullNote,
      ],
    };
  }
  const lt70 = scored.filter((x) => x.score < 70);
  if (lt70.length >= 3) {
    return {
      key: "not-yet",
      label: VERDICT_LABEL["not-yet"],
      influential: lowest(lt70).key,
      reasons: [
        `規則「70 未満の軸が 3 つ以上」が成立: ${fmt(lt70)}`,
        ...nullNote,
      ],
    };
  }
  if (scored.length > 0 && lt70.length === 0) {
    return {
      key: "adopt",
      label: VERDICT_LABEL.adopt,
      influential: lowest(scored).key,
      reasons: [
        `規則「採点された全軸が 70 以上」が成立: ${fmt(scored)}`,
        ...nullNote,
      ],
    };
  }
  if (scored.length === 0) {
    return {
      key: "cannot-judge",
      label: VERDICT_LABEL["cannot-judge"],
      reasons: [
        "採点された軸が無い（全軸 判定材料なし）ため判定不能",
        ...nullNote,
      ],
    };
  }
  return {
    key: "partial",
    label: VERDICT_LABEL.partial,
    influential: lowest(lt70).key,
    reasons: [
      `まだ早い規則（規約/テスト < 40、または 70 未満が 3 軸以上）は不成立、導入推奨規則（全軸 ≥ 70）も不成立 → 部分導入`,
      `70 未満の軸: ${fmt(lt70)}`,
      ...nullNote,
    ],
  };
}

// ------------------------------------------------------------ migration

export type Classification = "keep" | "auto" | "manual" | "discard";
export const CLASS_LABEL: Record<Classification, string> = {
  keep: "残せる",
  auto: "自動変換可",
  manual: "手作業が要る",
  discard: "破棄すべき",
};

export interface AssetResult {
  path: string;
  classification: Classification;
  evidence: string[];
  /** Human-readable evidence (finding id + value). */
  evidenceDetail: string[];
}

const ASSET_DIRS = [
  ".kiro/steering",
  ".kiro/agents",
  ".kiro/hooks",
  ".kiro/settings",
];

export function inventoryAssets(repo: Repo): string[] {
  // Crew app agents declared by app.json live outside these directories.
  const crew = discoverAgents(repo)
    .definitions.filter((d) => !d.path.startsWith(".kiro/agents/"))
    .map((d) => d.path);
  return [
    ...new Set([...ASSET_DIRS.flatMap((d) => repo.walk(d)), ...crew]),
  ].sort();
}

const isBad = (f: EvalFinding): boolean =>
  f.severity === "death-cause-likely" || f.severity === "sign";
const refs = (f: EvalFinding, path: string): Evidence[] =>
  f.evidence.filter((e) => e.file === path);
const describe = (f: EvalFinding, path: string): string => {
  const v = refs(f, path)
    .map((e) => e.value ?? e.note)
    .find((x) => x !== undefined);
  return v ? `${f.id}: ${f.title} (${v})` : `${f.id}: ${f.title}`;
};

export function classifyAsset(
  path: string,
  findings: readonly EvalFinding[],
): AssetResult {
  // C1 describes the steering set as a whole (its evidence lists the present
  // files as context), not an individual asset, so it never drives per-asset
  // classification. Axis scoring still counts it.
  const mine = findings.filter(
    (f) => f.id !== "C1" && refs(f, path).length > 0,
  );
  const bad = mine.filter(isBad);
  const result = (
    classification: Classification,
    drivers: EvalFinding[],
  ): AssetResult => ({
    path,
    classification,
    evidence: [...new Set(drivers.map((f) => f.id))],
    evidenceDetail: drivers.map((f) => describe(f, path)),
  });

  // 破棄すべき: unparseable asset, or steering with >= 2 C2 contradictions.
  const parseFail = bad.filter(
    (f) => /^H[134]$/.test(f.id) && /parseできない/.test(f.title),
  );
  if (parseFail.length > 0) return result("discard", parseFail);
  if (path.startsWith(".kiro/steering/")) {
    const c2 = bad.filter(
      (f) => f.id === "C2" && f.severity === "death-cause-likely",
    );
    if (c2.length >= 2) return result("discard", c2);
  }
  // 手作業が要る
  if (bad.length > 0) return result("manual", bad);
  // 自動変換可: agent whose only (non-info) findings are none, with H2 v2-style info.
  // Only top-level .kiro/agents/*.json: the automatic upgrade does not search
  // subdirectories, and Crew app agents live outside its scan.
  if (/^\.kiro\/agents\/[^/]+\.json$/.test(path)) {
    const v2 = mine.filter(
      (f) =>
        f.id === "H2" &&
        f.severity === "info" &&
        f.evidence.some(
          (e) => e.file === path && /top-level key/.test(e.value ?? ""),
        ),
    );
    if (v2.length > 0) return result("auto", v2);
  }
  return { path, classification: "keep", evidence: [], evidenceDetail: [] };
}

export type Difficulty = "低" | "中" | "高";

export function computeDifficulty(
  manual: number,
  discard: number,
): { level: Difficulty; rationale: string } {
  const total = manual + discard;
  const level: Difficulty = total === 0 ? "低" : total <= 3 ? "中" : "高";
  return {
    level,
    rationale: `手作業が要る ${manual} 件 + 破棄すべき ${discard} 件 = ${total} 件（低: 0件 / 中: 1-3件 / 高: 4件以上）→ ${level}`,
  };
}

export interface PlanStep {
  step: string;
  owner: "自動" | "人";
}

const SEV_RANK: Record<Severity, number> = {
  "death-cause-likely": 0,
  sign: 1,
  info: 2,
  "no-material": 3,
};

export function foundationFixes(
  axes: readonly AxisResult[],
): { axis: AxisKey; label: string; score: number; items: string[] }[] {
  return axes
    .filter((a) => a.score !== null && a.score < 70)
    .sort((a, b) => (a.score as number) - (b.score as number))
    .map((a) => ({
      axis: a.key,
      label: a.label,
      score: a.score as number,
      items: a.findings
        .filter(isBad)
        .sort((x, y) => SEV_RANK[x.severity] - SEV_RANK[y.severity])
        .map((f) => `${f.id} ${f.title}`),
    }));
}

export function buildPlan(
  assets: readonly AssetResult[],
  verdict: Verdict,
  axes: readonly AxisResult[],
  findings: readonly EvalFinding[],
): PlanStep[] {
  const plan: PlanStep[] = [];
  const by = (c: Classification) =>
    assets.filter((a) => a.classification === c);
  const worst = (a: AssetResult) =>
    Math.min(
      ...a.evidence.map((id) =>
        Math.min(
          ...findings
            .filter(
              (f) => f.id === id && f.evidence.some((e) => e.file === a.path),
            )
            .map((f) => SEV_RANK[f.severity]),
          9,
        ),
      ),
      9,
    );
  const auto = by("auto");
  if (auto.length > 0)
    plan.push({
      owner: "自動",
      step: `Kiro CLI v3 の自動変換を実行する（対象 ${auto.length} 件: ${auto.map((a) => a.path).join(", ")}）`,
    });
  const manual = [...by("manual")].sort(
    (a, b) => worst(a) - worst(b) || a.path.localeCompare(b.path),
  );
  if (manual.length > 0)
    plan.push({
      owner: "人",
      step: `手作業が要る資産を重大度順に修正する: ${manual.map((a) => `${a.path} [${a.evidence.join("/")}]`).join(" → ")}`,
    });
  const discard = by("discard");
  if (discard.length > 0)
    plan.push({
      owner: "人",
      step: `破棄すべき資産を破棄して作り直す: ${discard.map((a) => `${a.path} [${a.evidence.join("/")}]`).join(", ")}`,
    });
  if (verdict.key === "cannot-judge") {
    plan.push({
      owner: "人",
      step: "診断できる材料が無いため判定不能。修正対象の弱い軸は無い。まず .kiro/steering・.kiro/specs・テスト・build 設定など診断材料になるファイルを用意してから再評価する",
    });
  } else if (verdict.key !== "adopt") {
    const fixes = foundationFixes(axes);
    const list = fixes
      .map(
        (x) =>
          `${x.label}(${x.score}): ${x.items.join("; ") || "（所見の解消）"}`,
      )
      .join(" → ");
    const lead =
      verdict.key === "not-yet"
        ? "基盤を先に直す。基盤を直す前に AI-DLC のプロセス移行・導入を進めない。"
        : "AI-DLC プロセスを導入する前に弱い軸の基盤を直す。";
    plan.push({ owner: "人", step: `${lead}（スコアの低い順）${list}` });
  }
  plan.push({
    owner: "自動",
    step: "この評価を再実行して結果を確認する（npm run evaluate -- <targetRepoPath>）",
  });
  return plan;
}

// ---------------------------------------------------------------- top level

export interface AxisResult {
  key: AxisKey;
  label: string;
  score: number | null;
  projected: number | null;
  /** Findings reported but excluded from scoring by the per-check caps. */
  excluded: number;
  findings: EvalFinding[];
}

export interface EvaluationResult {
  target: string;
  repoName: string;
  timestamp: string;
  targetState: string;
  /** Passed through from the diagnosis (Issue #122); absent when empty. */
  outsideLinks?: OutsideLinksNote;
  axes: AxisResult[];
  verdict: Verdict;
  migration: {
    assets: AssetResult[];
    difficulty: Difficulty;
    difficultyRationale: string;
    plan: PlanStep[];
  };
}

export function evaluateFindings(
  diag: readonly Finding[],
  extra: Record<"tests" | "review", EvalFinding[]>,
  assetPaths: readonly string[],
  noMaterial = false,
): Omit<EvaluationResult, "target" | "repoName" | "timestamp" | "targetState"> {
  const axes: AxisResult[] = EVAL_AXES.map(({ key, label }) => {
    const raw: EvalFinding[] =
      key === "tests" || key === "review"
        ? extra[key]
        : diag.filter((f) => f.axis === key);
    // No diagnostic material: an absence finding (e.g. C1/R1 "not found") is
    // not evidence of a broken discipline, so it must not read as 死因濃厚
    // next to a cannot-judge verdict. Ids and titles stay; severity is
    // demoted to no-material. Scoring rules / firing conditions are untouched.
    const findings: EvalFinding[] = noMaterial
      ? raw.map((f) => ({ ...f, severity: "no-material" as const }))
      : raw;
    return {
      key,
      label,
      score: noMaterial ? null : scoreFindings(findings),
      projected: noMaterial ? null : projectScore(findings),
      excluded: excludedCount(findings),
      findings,
    };
  });
  const verdict = computeVerdict(
    Object.fromEntries(axes.map((a) => [a.key, a.score])),
  );
  const all = axes.flatMap((a) => a.findings);
  const assets = assetPaths.map((p) => classifyAsset(p, all));
  const count = (c: Classification) =>
    assets.filter((a) => a.classification === c).length;
  const d = computeDifficulty(count("manual"), count("discard"));
  return {
    axes,
    verdict,
    migration: {
      assets,
      difficulty: d.level,
      difficultyRationale: d.rationale,
      plan: buildPlan(assets, verdict, axes, all),
    },
  };
}

/** Files that say nothing about how the project is built or run. */
const META_FILES = new Set([
  "readme",
  "readme.md",
  "readme.txt",
  "license",
  "license.md",
  "license.txt",
  "licence",
  ".gitignore",
  ".gitattributes",
  ".editorconfig",
  ".ds_store",
  ".gitkeep",
]);

/**
 * Entry gate (Issue #36): nothing to diagnose = no files other than meta
 * files anywhere (.kiro/ included). An empty .kiro/ directory is not
 * material; any non-meta file under .kiro/ is. Deliberately not a file-count
 * threshold.
 */
export function hasNoDiagnosticMaterial(repo: Repo): boolean {
  return repo
    .walk("")
    .every((p) => META_FILES.has((p.split("/").pop() ?? p).toLowerCase()));
}

export function runEvaluation(
  rootPath: string,
  now: Date = new Date(),
): EvaluationResult {
  const diag = runDiagnosis(rootPath, now);
  const repo = openRepo(rootPath);
  return {
    target: diag.repoPath,
    repoName: diag.repoName,
    timestamp: diag.generatedAt,
    targetState: diag.targetState,
    ...(diag.outsideLinks ? { outsideLinks: diag.outsideLinks } : {}),
    ...evaluateFindings(
      diag.findings,
      { tests: checkTestFoundation(repo), review: checkReviewSystem(repo) },
      inventoryAssets(repo),
      hasNoDiagnosticMaterial(repo),
    ),
  };
}

export function toJson(r: EvaluationResult): unknown {
  return {
    target: r.target,
    timestamp: r.timestamp,
    axes: r.axes.map((a) => ({
      key: a.key,
      label: a.label,
      score: a.score,
      projected: a.projected,
      excluded: a.excluded,
      findings: [...new Set(a.findings.map((f) => f.id))],
    })),
    /** Total duplicate findings reported but not counted in any axis score. */
    excluded: r.axes.reduce((n, a) => n + a.excluded, 0),
    verdict: r.verdict.label,
    verdictKey: r.verdict.key,
    verdictReasons: r.verdict.reasons,
    migration: {
      assets: r.migration.assets.map((a) => ({
        path: a.path,
        classification: CLASS_LABEL[a.classification],
        evidence: a.evidence,
        evidenceDetail: a.evidenceDetail,
      })),
      difficulty: r.migration.difficulty,
      difficultyRationale: r.migration.difficultyRationale,
      plan: r.migration.plan,
    },
  };
}
