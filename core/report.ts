import { AXES, AXIS_LABEL, SEVERITY_LABEL, SEVERITY_ORDER } from "./types.ts";
import type {
  Axis,
  DiagnosisResult,
  Evidence,
  Finding,
  OutsideLinksNote,
  Severity,
} from "./types.ts";

/** Outside-link paths a note lists; the rest is counted. */
export const MAX_OUTSIDE_LINK_PATHS = 20;

// Same character class and shape rules as isRulePath (rules-manifest.ts):
// C0 and C1 controls, DEL, and the bidi marks / embeddings / overrides /
// isolates, so a planted link name cannot spoof the report line.
const UNSAFE_PATH_CHARS =
  /[\u0000-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
const MAX_PRINTED_PATH = 512;

/** A repo-relative POSIX path that is safe to print in a report line. */
export function isPrintableRepoPath(v: string): boolean {
  return (
    v.length > 0 &&
    v.length <= MAX_PRINTED_PATH &&
    !v.startsWith("/") &&
    !UNSAFE_PATH_CHARS.test(v) &&
    v.split("/").every((s) => s !== "" && s !== "." && s !== "..")
  );
}

/**
 * The outside-links note for a sorted, de-duplicated list of link paths, or
 * undefined when there is nothing to say (so the result JSON is unchanged).
 */
export function outsideLinksNote(
  links: readonly string[],
  truncated: boolean,
): OutsideLinksNote | undefined {
  if (links.length === 0 && !truncated) return undefined;
  const paths = links
    .filter(isPrintableRepoPath)
    .slice(0, MAX_OUTSIDE_LINK_PATHS);
  return {
    paths,
    omitted: links.length - paths.length,
    ...(truncated ? { truncated: true as const } : {}),
  };
}

/** The one header line for the note; the link targets are never printed. */
function outsideLinksLine(n: OutsideLinksNote): string {
  const shown = n.paths
    .filter(isPrintableRepoPath)
    .slice(0, MAX_OUTSIDE_LINK_PATHS);
  const omitted = n.omitted + (n.paths.length - shown.length);
  const total = shown.length + omitted;
  let line = `- 対象リポジトリの外を指すリンク: ${total} 件（リンク先は読んでいない）`;
  if (shown.length > 0) line += `: ${shown.map(code).join(", ")}`;
  if (shown.length > 0 && omitted > 0) line += ` 他 ${omitted} 件`;
  if (n.truncated)
    line += "。リンク経由のディレクトリ走査は上限に達したため打ち切った";
  return line;
}

export function countBySeverity(findings: Finding[]): Record<Severity, number> {
  const c: Record<Severity, number> = {
    "death-cause-likely": 0,
    sign: 0,
    info: 0,
    "no-material": 0,
  };
  for (const f of findings) c[f.severity]++;
  return c;
}

export type AxisVerdict = "該当あり" | "兆候あり" | "異常なし" | "材料なし";

export function axisVerdict(findings: Finding[], axis: Axis): AxisVerdict {
  const fs = findings.filter((f) => f.axis === axis);
  if (fs.some((f) => f.severity === "death-cause-likely")) return "該当あり";
  if (fs.some((f) => f.severity === "sign")) return "兆候あり";
  if (fs.length === 0 || fs.every((f) => f.severity === "no-material"))
    return "材料なし";
  return "異常なし";
}

/** Axes that have death-cause-likely findings, most findings first. */
export function topDeathCauseAxes(
  findings: Finding[],
): { axis: Axis; count: number }[] {
  return AXES.map((axis) => ({
    axis,
    count: findings.filter(
      (f) => f.axis === axis && f.severity === "death-cause-likely",
    ).length,
  }))
    .filter((a) => a.count > 0)
    .sort((a, b) => b.count - a.count);
}

const TREATMENT: Record<Axis, string> = {
  conventions:
    "Steering再生成/更新: 実コード・package.json を根拠に `.kiro/steering/` の product / tech / structure を再生成または更新し、乖離・参照切れ・薄さを解消する。",
  requirements:
    "spec再構築: requirements（例外・非機能・受け入れ条件）→ design → tasks を作り直し、未決事項と矛盾を解消して整合させる。",
  harness:
    "v3/KAS互換への再設定: エージェント定義・フック・MCP設定を Kiro CLI v3 / KAS 互換のスキーマへ再設定する。",
  architecture:
    "アーキテクチャ整理（提案のみ）: 設計判断の記録（ADR）の追加、ユニット間のスタック統一、共通機能の共有モジュール化、ユニット間契約（OpenAPI/proto/共有スキーマ）の明文化を人間が検討する。自動適用はしない。",
};

/** Top 1–2 findings (severity first, then different axes preferred) for the revival plan. */
export function pickPlanFindings(findings: Finding[]): Finding[] {
  const actionable = findings
    .map((f, i) => ({ f, i }))
    .filter(
      ({ f }) => f.severity === "death-cause-likely" || f.severity === "sign",
    )
    .sort((a, b) => {
      const rank = (s: Severity): number => SEVERITY_ORDER.indexOf(s);
      return rank(a.f.severity) - rank(b.f.severity) || a.i - b.i;
    })
    .map(({ f }) => f);
  const first = actionable[0];
  if (!first) return [];
  const second =
    actionable.find(
      (f) =>
        f !== first && f.axis !== first.axis && f.severity === first.severity,
    ) ??
    actionable.find((f) => f !== first && f.axis !== first.axis) ??
    actionable.find((f) => f !== first);
  return second ? [first, second] : [first];
}

const code = (s: string): string =>
  `\`${s.replace(/`/g, "´").replace(/\r?\n/g, " ")}\``;

function renderEvidence(e: Evidence): string {
  const parts: string[] = [];
  if (e.file) {
    const loc = e.line !== undefined ? `${e.file}:${e.line}` : e.file;
    parts.push(code(loc));
  }
  if (e.lines && e.lines.length > 0) parts.push(`行 ${e.lines.join(", ")}`);
  if (e.value !== undefined) parts.push(code(e.value));
  if (e.note) parts.push(e.note);
  return parts.join(" — ") || "（記述なし）";
}

function renderFinding(f: Finding): string[] {
  const out = [
    `#### [${f.id}] ${f.title}`,
    "",
    `- 重大度: **${SEVERITY_LABEL[f.severity]}**（${f.severity}）`,
    `- チェックリスト上の意味: ${f.meaning}`,
  ];
  if (f.detail) out.push(`- 補足: ${f.detail}`);
  out.push("- 根拠:");
  if (f.evidence.length === 0) out.push("  - （根拠なし）");
  for (const e of f.evidence) out.push(`  - ${renderEvidence(e)}`);
  out.push("");
  return out;
}

export function renderReport(r: DiagnosisResult): string {
  const counts = countBySeverity(r.findings);
  const top = topDeathCauseAxes(r.findings);
  const lines: string[] = [
    "# 死因診断レポート + 蘇生計画",
    "",
    `- 対象リポジトリ: ${code(r.repoName)}`,
    `- パス: ${code(r.repoPath)}`,
    `- 診断日時: ${r.generatedAt}`,
    `- 対象の状態: ${r.targetState}`,
    ...(r.outsideLinks ? [outsideLinksLine(r.outsideLinks)] : []),
    "- 診断範囲: 静的チェックのみ（LLM判定・ハーネス採点は未実施）。対象リポジトリは読み取り専用で参照し、変更していない。",
    "",
    "## 総合判定",
    "",
    "| 重大度 | 件数 |",
    "| --- | ---: |",
    ...SEVERITY_ORDER.map(
      (s) => `| ${SEVERITY_LABEL[s]}（${s}） | ${counts[s]} |`,
    ),
    "",
  ];
  if (top.length === 0) {
    lines.push(
      "死因の最有力候補: **なし**（死因濃厚の所見は検出されなかった）。",
      "",
    );
  } else {
    lines.push("死因の最有力候補（死因濃厚の所見がある軸）:", "");
    top.forEach((t, i) =>
      lines.push(`${i + 1}. ${AXIS_LABEL[t.axis]} — 死因濃厚 ${t.count} 件`),
    );
    lines.push("");
  }
  lines.push("軸別の判定:", "");
  for (const axis of AXES)
    lines.push(`- ${AXIS_LABEL[axis]}: **${axisVerdict(r.findings, axis)}**`);
  lines.push("", "## 軸別の診断結果", "");
  for (const axis of AXES) {
    lines.push(
      `### ${AXIS_LABEL[axis]} — ${axisVerdict(r.findings, axis)}`,
      "",
    );
    const fs = r.findings.filter((f) => f.axis === axis);
    const rank = (s: Severity): number => SEVERITY_ORDER.indexOf(s);
    const shown = fs
      .filter((f) => f.severity !== "no-material")
      .sort((a, b) => rank(a.severity) - rank(b.severity));
    for (const f of shown) lines.push(...renderFinding(f));
    for (const f of fs.filter((x) => x.severity === "no-material")) {
      lines.push(
        `- [${f.id}] 判定材料なし（判定できなかった項目へ記載）: ${f.title}`,
      );
    }
    lines.push("");
  }
  lines.push("## 判定できなかった項目（判定材料なし）", "");
  const nm = r.findings.filter((f) => f.severity === "no-material");
  if (nm.length === 0) lines.push("なし。", "");
  else {
    for (const f of nm) {
      lines.push(`- **[${f.id}]**（${AXIS_LABEL[f.axis]}）${f.title}`);
      lines.push(`  - 意味: ${f.meaning}`);
      for (const e of f.evidence)
        lines.push(`  - 確認した場所: ${renderEvidence(e)}`);
    }
    lines.push("");
  }
  lines.push("## 蘇生計画（提案のみ）", "");
  lines.push(
    "> **この計画は提案であり、いかなる変更も適用していない。治療の実施には人間の承認が必要。**",
    "",
  );
  const plan = pickPlanFindings(r.findings);
  if (plan.length === 0) {
    lines.push("提案する治療はありません（死因濃厚・兆候の所見なし）。", "");
  } else {
    plan.forEach((f, i) => {
      lines.push(
        `### 提案 ${i + 1}: ${AXIS_LABEL[f.axis]}（対象所見 [${f.id}]）`,
        "",
        `- 対象所見: ${f.title}（${SEVERITY_LABEL[f.severity]}）`,
        `- 治療案: ${TREATMENT[f.axis]}`,
        "- 状態: **未適用**（承認待ち）",
        "",
      );
    });
  }
  return `${lines.join("\n")}\n`;
}
