/**
 * AI-DLC v2 adoption-barrier evaluation layer (Issue #52, premise change step 2).
 *
 * Replaces the verdict / classification / difficulty / plan of the old
 * "dead project revival" premise for the evaluate report and CLI. Detectors
 * (core/checks/*) and their findings are untouched: this layer only reads them.
 *
 * Verdict keys are new on purpose. The old keys (adopt / partial / not-yet)
 * keep their old axis-score meaning in core/evaluation.ts and are never
 * reused here.
 *
 * Read-only on the target.
 */
import {
  checkReviewSystem,
  checkTestFoundation,
  evaluateFindings,
  hasNoDiagnosticMaterial,
  inventoryAssets,
  toJson,
} from "./evaluation.ts";
import type { EvaluationResult } from "./evaluation.ts";
import {
  TOOL_DENY,
  buildInventory,
  detectAidlc,
  displayClass,
  markerLines,
} from "./inventory.ts";
import type {
  AidlcInstall,
  AssetKind,
  DisplayClass,
  InventoryAsset,
} from "./inventory.ts";
import { openRepo } from "./repo.ts";
import type { Repo } from "./repo.ts";
import { runDiagnosis } from "./run.ts";
import { TECH_MD } from "./treat.ts";
import type { Finding } from "./types.ts";

/** Reference AI-DLC version and the harness the report is judged for. */
export const AIDLC_BASELINE_VERSION = "2.11.4";
export const TARGET_HARNESS = "kiro";
export const BASELINE_LINE = `基準: AI-DLC ${AIDLC_BASELINE_VERSION} / 導入先ハーネス: ${TARGET_HARNESS}`;

export type AdoptionVerdictKey =
  "adoptable" | "conditional" | "not-feasible" | "undeterminable";
export const ADOPTION_VERDICT_LABEL: Record<AdoptionVerdictKey, string> = {
  adoptable: "導入可能",
  conditional: "条件付き可能",
  "not-feasible": "まだ無理",
  undeterminable: "判定不能",
};
export const PROVISIONAL_NOTE =
  "暫定（未実測）: 静的プローブのみの判定。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない";

export interface Barrier {
  /** Stable key (no line numbers, so it survives rewrites). */
  key: string;
  /** Source check id: one of BARRIER_KINDS (C2, C3, R3, H4, A2). */
  id: string;
  title: string;
  asset?: string;
  remediation: "auto" | "human";
}

/** Barrier taxonomy: the source check ids deriveBarriers can emit (in display order). */
export const BARRIER_KINDS = ["C2", "C3", "R3", "H4", "A2"] as const;
export type BarrierKind = (typeof BARRIER_KINDS)[number];

/** Barrier counts of one diagnosis, by kind (every kind present, 0 when absent). */
export interface BarrierCounts {
  total: number;
  auto: number;
  human: number;
  byKind: Record<BarrierKind, number>;
}

const isBarrierKind = (id: string): id is BarrierKind =>
  (BARRIER_KINDS as readonly string[]).includes(id);

/** Counts barriers by kind. Throws on an id outside BARRIER_KINDS (taxonomy drift). */
export function countBarriers(barriers: readonly Barrier[]): BarrierCounts {
  const byKind = Object.fromEntries(BARRIER_KINDS.map((k) => [k, 0])) as Record<
    BarrierKind,
    number
  >;
  let auto = 0;
  for (const b of barriers) {
    if (!isBarrierKind(b.id))
      throw new Error(`barrier kind outside BARRIER_KINDS: ${b.id}`);
    byKind[b.id]++;
    if (b.remediation === "auto") auto++;
  }
  return {
    total: barriers.length,
    auto,
    human: barriers.length - auto,
    byKind,
  };
}

export interface LostItem {
  path: string;
  section?: string;
  kind: AssetKind;
  why: string;
  weight?: "低" | "注意";
  notes: string[];
}

export interface UnconfirmedItem {
  scope: "tool" | "target";
  message: string;
  assets: string[];
}

export interface AuxiliaryItem {
  id: string;
  severity: Finding["severity"];
  title: string;
  note: string;
}

export interface AdoptionVerdict {
  key: AdoptionVerdictKey;
  label: string;
  /** Always true: this is a static evaluation, not a measurement. */
  provisional: true;
  reasons: string[];
}

export interface AdoptionCounts {
  total: number;
  auto: number;
  human: number;
  unconfirmedTarget: number;
  unconfirmedTool: number;
}

export interface AdoptionResult {
  baseline: { version: string; harness: string };
  aidlc: AidlcInstall & { mismatch: boolean; note?: string };
  verdict: AdoptionVerdict;
  counts: AdoptionCounts;
  barriers: Barrier[];
  lost: LostItem[];
  unconfirmed: UnconfirmedItem[];
  /** Findings shown for information only (not barriers). */
  auxiliary: AuxiliaryItem[];
  /** "検査した3項目" wording for C2, or undefined when C2 produced nothing. */
  c2Statement?: string;
  /** H2 (Kiro CLI v3 auto-conversion): separate Kiro-follow frame. */
  kiroFollow: AuxiliaryItem[];
  construction: { notes: string[] };
  inventory: InventoryAsset[];
}

export type AdoptionEvaluation = EvaluationResult & {
  adoption: AdoptionResult;
};

const BAD = (f: Pick<Finding, "severity">): boolean =>
  f.severity === "death-cause-likely" || f.severity === "sign";
const isSteering = (p: string | undefined): boolean =>
  p?.startsWith(".kiro/steering/") === true;

// ---------------------------------------------------------------- barriers

const C2_PROBES = "検査した3項目（Node版・モジュール方式・テストFW）";

function c2Statement(findings: readonly Finding[]): string | undefined {
  const c2 = findings.filter((f) => f.id === "C2");
  if (c2.length === 0) return undefined;
  const bad = c2.filter((f) => f.severity === "death-cause-likely");
  if (bad.length > 0)
    return `${C2_PROBES}に矛盾あり（${bad.length} 件）。検査範囲外の記述が新しい/古いかは判定していない`;
  if (c2.every((f) => f.severity === "no-material"))
    return `${C2_PROBES}は判定材料が無く検査できなかった`;
  return `${C2_PROBES}に矛盾なし。検査範囲外の記述が新しい/古いかは判定していない`;
}

function deriveBarriers(
  findings: readonly Finding[],
  assets: readonly InventoryAsset[],
  repo: Repo | undefined,
): Barrier[] {
  const out = new Map<string, Barrier>();
  const add = (b: Barrier): void => {
    if (!out.has(b.key)) out.set(b.key, b);
  };
  // A C2 barrier is auto when its own section is a fact-only part of tech.md
  // (no rule lines): rewrite-steering-tech regenerates it from measured
  // facts. The section's *state* is not used for this: the same section can
  // also carry a C3 (human) hit, which makes the section fixable-human while
  // the C2 barrier itself stays auto (C3 gets its own human barrier).
  const autoAt = (file: string, line: number | undefined): boolean =>
    assets.some(
      (a) =>
        a.path === file &&
        a.lines !== undefined &&
        line !== undefined &&
        line >= a.lines[0] &&
        line <= a.lines[1] &&
        (a.state === "fixable-auto" ||
          (file === TECH_MD &&
            a.ruleLines === 0 &&
            !a.findings.includes("R3"))),
    );

  // Convention findings can point at a root AGENTS.md, which the inventory
  // keeps out of scope (not a migration source): the finding is reported, but
  // it is not a barrier to adoption.
  const outOfScope = (file: string): boolean =>
    assets.some((a) => a.path === file && a.outOfScope);

  for (const f of findings) {
    if (!BAD(f)) continue;
    switch (f.id) {
      case "C2": {
        if (f.severity !== "death-cause-likely") break;
        const e = f.evidence.find(
          (x) => x.file === undefined || !outOfScope(x.file),
        );
        if (e === undefined || e.file === "package.json") break;
        const file = e.file ?? "(steering)";
        const probe = /^\(([abc])\)/.exec(f.title)?.[1] ?? "?";
        add({
          key: `C2:${file}:${probe}:${e.value ?? f.title}`,
          id: "C2",
          title: f.title,
          asset: file,
          remediation: autoAt(file, e.line) ? "auto" : "human",
        });
        break;
      }
      case "C3": {
        const byFile = new Map<string, number>();
        for (const e of f.evidence)
          if (e.file && !outOfScope(e.file))
            byFile.set(e.file, (byFile.get(e.file) ?? 0) + 1);
        for (const [file, n] of byFile)
          add({
            key: `C3:${file}`,
            id: "C3",
            title: `${file}: 存在しないパス参照 ${n} 件（memory へ移す前に正しい参照先を決める）`,
            asset: file,
            remediation: "human",
          });
        break;
      }
      case "R3": {
        for (const e of f.evidence) {
          if (!isSteering(e.file)) continue;
          // A line that is itself a rule about the marker is not unresolved.
          const n = repo ? markerLines(repo, e).length : (e.lines?.length ?? 1);
          if (n === 0) continue;
          add({
            key: `R3:${e.file}`,
            id: "R3",
            title: `${e.file}: steering に未決マーカーが ${n} 行（未決の規則は Mandated にできない）`,
            asset: e.file,
            remediation: "human",
          });
        }
        break;
      }
      case "H4": {
        // Only a relative command that does not exist (death-cause) stops
        // adoption. Unverifiable / unreadable settings are target-specific
        // unconfirmed items (see the inventory), not barriers.
        if (f.severity !== "death-cause-likely") break;
        const e = f.evidence[0];
        // An MCP server declared inside an agent definition goes with that
        // agent, which AI-DLC does not use: a harness finding, not a barrier.
        if (assets.some((a) => a.path === e?.file && a.kind === "agent")) break;
        const name = /mcpServers\.(.+)\.command/.exec(e?.value ?? "")?.[1];
        add({
          key: `H4:${e?.file ?? "?"}:${name ?? "parse"}`,
          id: "H4",
          title: f.title,
          asset: e?.file,
          remediation: "human",
        });
        break;
      }
      case "A2":
        // Only a multi-dimension divergence (death-cause) is a barrier;
        // a single-dimension divergence stays an auxiliary display.
        if (f.severity !== "death-cause-likely") break;
        add({
          key: "A2",
          id: "A2",
          title: f.title,
          remediation: "human",
        });
        break;
      default:
        break;
    }
  }
  return [...out.values()];
}

// -------------------------------------------------------------- lost items

const LOST_WHY: Partial<Record<AssetKind, string>> = {
  spec: "AI-DLC から読まれない（KB へ取り込んでも参照のみで拘束力は無い）",
  agent: "AI-DLC は自前のエージェントで動き、既存定義は使われない",
  "claude-agent": "AI-DLC のワークフローからは使われない",
  "claude-skill": "AI-DLC のワークフローからは使われない",
  "claude-command": "AI-DLC のワークフローからは使われない",
  steering:
    "memory に移していない規則は AI-DLC 上で拘束力を持たない（kiro ハーネスでは Kiro 本体が読み続けるため二重の規則源になりうる）",
  "claude-md": "memory に移していない規則は AI-DLC 上で拘束力を持たない",
  hook: "memory に移していない規則（prompt 型 hook）は AI-DLC 上で拘束力を持たない",
  "claude-hook": "導入先ハーネスが kiro のため適用されない",
};

function deriveLost(assets: readonly InventoryAsset[]): LostItem[] {
  return assets
    .filter((a) => a.lostOnAdoption && !a.outOfScope)
    .map((a) => {
      let weight: LostItem["weight"];
      if (a.kind === "spec") {
        if (a.findings.some((id) => id === "R4" || id === "R5"))
          weight = "注意";
        else if (a.findings.includes("R3")) weight = "低";
      }
      return {
        path: a.path,
        section: a.section,
        kind: a.kind,
        why: LOST_WHY[a.kind] ?? "AI-DLC 導入後は効力を失う",
        weight,
        notes: a.detail,
      };
    });
}

// ------------------------------------------------------------ unconfirmed

function deriveUnconfirmed(
  findings: readonly Finding[],
  assets: readonly InventoryAsset[],
  packageJson: "present" | "missing",
): UnconfirmedItem[] {
  const out: UnconfirmedItem[] = [];
  const label = (a: InventoryAsset): string =>
    a.section !== undefined ? `${a.path} [${a.section}]` : a.path;
  const live = assets.filter((a) => !a.outOfScope);

  for (const a of live)
    for (const m of a.confidence.target)
      out.push({ scope: "target", message: m, assets: [label(a)] });

  // C2 had steering .md files but no package.json material to compare with.
  // No package.json at all is a limit of this tool (it only measures reality
  // from package.json), so it is tool-side. An existing but unreadable
  // package.json is specific to the target.
  const c2Blind = findings.some(
    (f) =>
      f.id === "C2" &&
      f.severity === "no-material" &&
      f.evidence[0]?.file === "package.json",
  );
  const steeringMd = [
    ...new Set(
      live
        .filter((a) => a.kind === "steering" && a.path.endsWith(".md"))
        .map((a) => a.path),
    ),
  ];
  const c2Tool: UnconfirmedItem[] = [];
  if (c2Blind && packageJson === "missing")
    c2Tool.push({
      scope: "tool",
      message:
        "package.json が無く、steering と実態の矛盾（Node版・モジュール方式・テストFW）を検査できない（このツールは package.json だけを実態の基準にしている）",
      assets: steeringMd,
    });
  else if (c2Blind)
    out.push({
      scope: "target",
      message:
        "package.json はあるが読めない/解釈できず、steering と実態の矛盾を検査できない",
      assets: steeringMd,
    });

  const tool = new Map<string, Set<string>>();
  for (const a of live)
    for (const m of a.confidence.tool) {
      if (!tool.has(m)) tool.set(m, new Set());
      tool.get(m)?.add(label(a));
    }
  const deny = findings.find(
    (f) =>
      f.id === "H5" &&
      f.severity === "info" &&
      f.evidence.some((e) => e.value !== undefined),
  );
  if (deny)
    tool.set(
      TOOL_DENY,
      new Set(
        deny.evidence.flatMap((e) =>
          e.file !== undefined ? [`${e.file} ${e.value ?? ""}`.trim()] : [],
        ),
      ),
    );
  for (const [message, set] of tool)
    out.push({ scope: "tool", message, assets: [...set] });
  out.push(...c2Tool);
  return out;
}

// ----------------------------------------------------------------- verdict

/**
 * Steering files with two or more human-judgement C2 barriers, after
 * duplicates are folded (the same keys the barrier list shows). Barriers
 * that the tool can fix automatically never push a file to まだ無理.
 */
function contradictedSteering(barriers: readonly Barrier[]): string[] {
  const n = new Map<string, number>();
  for (const b of barriers) {
    if (b.id !== "C2" || b.remediation !== "human" || !isSteering(b.asset))
      continue;
    n.set(b.asset as string, (n.get(b.asset as string) ?? 0) + 1);
  }
  return [...n]
    .filter(([, c]) => c >= 2)
    .map(([p, c]) => `${p}（人判断の C2 障壁 ${c} 件）`);
}

export function computeAdoptionVerdict(input: {
  noMaterial: boolean;
  barriers: readonly Barrier[];
  unconfirmedTarget: number;
  unconfirmedTool: number;
  contradicted: readonly string[];
}): AdoptionVerdict {
  const mk = (key: AdoptionVerdictKey, reasons: string[]): AdoptionVerdict => ({
    key,
    label: ADOPTION_VERDICT_LABEL[key],
    provisional: true,
    reasons: [...reasons, PROVISIONAL_NOTE],
  });
  if (input.noMaterial)
    return mk("undeterminable", [
      "診断できる材料が無い（README / LICENSE などの付随ファイルしか無い）。上記の指摘は材料が無いことの記録であり、障壁としては数えていない",
    ]);
  if (input.contradicted.length > 0)
    return mk("not-feasible", [
      `移行元ルールの矛盾が多く、memory に載せる前に作り直しが要る: ${input.contradicted.join(", ")}（人判断の C2 障壁が 1 ファイルに 2 件以上）`,
    ]);
  const { barriers } = input;
  const toolNote =
    input.unconfirmedTool > 0
      ? [
          `ツール側の未確認 ${input.unconfirmedTool} 件は全リポジトリ共通の注記であり、判定には使わない`,
        ]
      : [];
  if (barriers.length === 0 && input.unconfirmedTarget === 0)
    return mk("adoptable", [
      "導入を止める障壁が 0 件、対象固有の未確認が 0 件",
      ...toolNote,
    ]);
  const auto = barriers.filter((b) => b.remediation === "auto").length;
  return mk("conditional", [
    `導入を止める障壁 ${barriers.length} 件（自動 ${auto} / 人判断 ${barriers.length - auto}）、対象固有の未確認 ${input.unconfirmedTarget} 件。いずれも下記の作業・確認項目として列挙できる`,
    ...toolNote,
  ]);
}

// --------------------------------------------------------------- top level

const NON_BARRIER_NOTE: Record<string, string> = {
  R1: "spec が無い/欠けるのは障壁ではない（ブラウンフィールドは Reverse Engineering が公式経路）",
  R2: "KB 取り込みは参照のみ。補助表示",
  R4: "未完了タスクは失われるもの/注意の側",
  R5: "要件と設計の食い違いは失われるもの/注意の側（KB へ退避するなら注記が要る）",
  C1: "steering が無い/欠けるのは障壁ではない（移す元が無いだけ）",
  C4: "steering が薄いのは障壁ではない（移す内容が少ないだけ）",
  H1: "agent 定義は AI-DLC に使われないため導入を阻害しない（無関係/破棄候補）",
  H3: "Kiro 側の健全性の指摘で、導入の障壁には数えない",
  H5: "deny が無いことは障壁ではない",
  A1: "補助表示（Unit は 2.7 Units Generation が生成する）",
  A3: "補助表示",
  A4: "補助表示",
};

function deriveAuxiliary(findings: readonly Finding[]): AuxiliaryItem[] {
  const out: AuxiliaryItem[] = [];
  for (const f of findings) {
    const note =
      f.id === "A2" && f.severity === "sign"
        ? "スタック乖離が 1 次元だけなので補助表示（複数次元の乖離だけが障壁）"
        : NON_BARRIER_NOTE[f.id];
    if (note === undefined || !BAD(f)) continue;
    out.push({ id: f.id, severity: f.severity, title: f.title, note });
  }
  return out;
}

function deriveKiroFollow(findings: readonly Finding[]): AuxiliaryItem[] {
  return findings
    .filter((f) => f.id === "H2" && BAD(f))
    .map((f) => ({
      id: f.id,
      severity: f.severity,
      title: f.title,
      note: "AI-DLC 導入とは別枠（Kiro CLI v3 への追従）",
    }));
}

function deriveConstruction(
  extraTests: readonly {
    id: string;
    severity: Finding["severity"];
    title: string;
  }[],
): string[] {
  const notes = [
    "build / test は未実行（静的な痕跡のみ）。通らなくても導入は止まらず、Construction の品質ゲートに効く",
  ];
  for (const f of extraTests)
    notes.push(`${f.id} ${f.title}${BAD(f) ? "（要確認）" : ""}`);
  return notes;
}

export function evaluateAdoption(input: {
  findings: readonly Finding[];
  assets: readonly InventoryAsset[];
  noMaterial: boolean;
  aidlc: AidlcInstall;
  testFindings: readonly {
    id: string;
    severity: Finding["severity"];
    title: string;
  }[];
  /** Used to tell "no package.json" (tool limit) from "unreadable" (target). */
  packageJson?: "present" | "missing";
  /** Lets R3 look at the evidence lines themselves. */
  repo?: Repo;
}): AdoptionResult {
  const assets = input.noMaterial ? [] : input.assets;
  const findings = input.noMaterial ? [] : input.findings;
  const barriers = deriveBarriers(findings, assets, input.repo);
  const lost = deriveLost(assets);
  const unconfirmed = deriveUnconfirmed(
    findings,
    assets,
    input.packageJson ?? "present",
  );
  const tgt = unconfirmed.filter((u) => u.scope === "target").length;
  const tool = unconfirmed.filter((u) => u.scope === "tool").length;
  const v = input.aidlc.version;
  const versions = input.aidlc.versions;
  const mismatch = versions.some((x) => x !== AIDLC_BASELINE_VERSION);
  return {
    baseline: { version: AIDLC_BASELINE_VERSION, harness: TARGET_HARNESS },
    aidlc: {
      ...input.aidlc,
      mismatch,
      note: !input.aidlc.present
        ? undefined
        : v === undefined
          ? "aidlc/ があるが導入済みの版を特定できなかった。基準版との一致は未確認"
          : versions.length > 1
            ? `aidlc/ に複数の版候補（${versions.join(", ")}）があり、版を一意に決められない（採用: ${v}）。基準版 ${AIDLC_BASELINE_VERSION} との一致は未確認`
            : mismatch
              ? `aidlc/ の版 ${v} が基準版 ${AIDLC_BASELINE_VERSION} と一致しない。この判定は基準版の知識に基づく`
              : undefined,
    },
    verdict: computeAdoptionVerdict({
      noMaterial: input.noMaterial,
      barriers,
      unconfirmedTarget: tgt,
      unconfirmedTool: tool,
      contradicted: contradictedSteering(barriers),
    }),
    counts: {
      total: barriers.length,
      auto: barriers.filter((b) => b.remediation === "auto").length,
      human: barriers.filter((b) => b.remediation === "human").length,
      unconfirmedTarget: tgt,
      unconfirmedTool: tool,
    },
    barriers,
    lost,
    unconfirmed,
    auxiliary: deriveAuxiliary(findings),
    c2Statement: c2Statement(findings),
    kiroFollow: deriveKiroFollow(findings),
    construction: { notes: deriveConstruction(input.testFindings) },
    inventory: [...assets],
  };
}

/** Display-class tally of the (in-scope) inventory. */
export function classCounts(
  assets: readonly InventoryAsset[],
): Record<DisplayClass, number> {
  const c: Record<DisplayClass, number> = {
    "as-is": 0,
    convert: 0,
    memory: 0,
    kb: 0,
    manual: 0,
    discard: 0,
  };
  for (const a of assets)
    if (!a.outOfScope) c[displayClass(a.receptacle, a.state)]++;
  return c;
}

/** Runs the diagnosis once and feeds both the legacy axis result and the new layer. */
export function runAdoptionEvaluation(
  rootPath: string,
  now: Date = new Date(),
): AdoptionEvaluation {
  const diag = runDiagnosis(rootPath, now);
  const repo = openRepo(rootPath);
  const noMaterial = hasNoDiagnosticMaterial(repo);
  const base: EvaluationResult = {
    target: diag.repoPath,
    repoName: diag.repoName,
    timestamp: diag.generatedAt,
    targetState: diag.targetState,
    ...(diag.outsideLinks ? { outsideLinks: diag.outsideLinks } : {}),
    ...evaluateFindings(
      diag.findings,
      { tests: checkTestFoundation(repo), review: checkReviewSystem(repo) },
      inventoryAssets(repo),
      noMaterial,
    ),
  };
  const tests = base.axes.find((a) => a.key === "tests")?.findings ?? [];
  return {
    ...base,
    adoption: evaluateAdoption({
      findings: diag.findings,
      assets: buildInventory(repo, diag.findings),
      noMaterial,
      aidlc: detectAidlc(repo),
      testFindings: tests,
      packageJson: repo.exists("package.json") ? "present" : "missing",
      repo,
    }),
  };
}

export const DECISION_RULE_NOTE =
  "判定は、導入を止める障壁と対象固有の未確認が 0 件かどうか、および人判断の C2 障壁が同一 steering に 2 件以上あるか（作り直し条件）で決める。件数の大小の閾値は使わない。件数は表示用";

export function adoptionToJson(a: AdoptionResult): unknown {
  return {
    baseline: a.baseline,
    verdictKey: a.verdict.key,
    verdict: a.verdict.label,
    provisional: a.verdict.provisional,
    verdictReasons: a.verdict.reasons,
    decisionRule: DECISION_RULE_NOTE,
    counts: a.counts,
    c2Statement: a.c2Statement ?? null,
    aidlc: {
      present: a.aidlc.present,
      version: a.aidlc.version ?? null,
      versions: a.aidlc.versions,
      mismatch: a.aidlc.mismatch,
      note: a.aidlc.note ?? null,
    },
    barriers: a.barriers,
    lost: a.lost,
    unconfirmed: a.unconfirmed,
    auxiliary: a.auxiliary,
    kiroFollow: a.kiroFollow,
    construction: a.construction,
    inventory: a.inventory.map((x) => ({
      path: x.path,
      section: x.section ?? null,
      kind: x.kind,
      origin: x.origin,
      readByAidlc: x.readByAidlc,
      receptacle: x.receptacle,
      state: x.state,
      confidence: x.confidence.level,
      confidenceDetail: {
        tool: x.confidence.tool,
        target: x.confidence.target,
      },
      displayClass: displayClass(x.receptacle, x.state),
      findings: x.findings,
      detail: x.detail,
      lines: x.lines ?? null,
      ruleLines: x.ruleLines ?? null,
      conflictCandidate: x.conflictCandidate ?? null,
      spec: x.spec ?? null,
      outOfScope: x.outOfScope,
      lostOnAdoption: x.lostOnAdoption,
    })),
  };
}

/**
 * The evaluate JSON. The top-level `verdict` / `verdictKey` / `axes` /
 * `migration` keep their old premise (5-axis score, "dead project revival");
 * `verdictPremise` says so. The adoption-barrier verdict is `adoption.verdict`.
 */
export function evaluationJson(r: AdoptionEvaluation): unknown {
  return {
    ...(toJson(r) as object),
    verdictPremise: "legacy-axis-score",
    verdictPremiseNote:
      "トップレベルの verdict / verdictKey / axes / migration は旧前提（5軸スコア・蘇生）の補助情報。AI-DLC 導入障壁の判定は adoption.verdict / adoption.verdictKey",
    adoption: adoptionToJson(r.adoption),
  };
}
