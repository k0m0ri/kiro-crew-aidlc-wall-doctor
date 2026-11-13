import { CAP_RATIONALE, CLASS_LABEL, foundationFixes } from "./evaluation.ts";
import type { EvaluationResult } from "./evaluation.ts";
import { SEVERITY_LABEL } from "./types.ts";

const show = (n: number | null): string =>
  n === null ? "判定材料なし" : String(n);
const cell = (s: string): string =>
  s.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");

export function renderEvaluationReport(r: EvaluationResult): string {
  const L: string[] = [];
  L.push("# ハーネス評価レポート + 移行計画", "");
  L.push(`- 対象リポジトリ: ${r.repoName}（${r.target}）`);
  L.push(`- 対象の状態: ${r.targetState}`);
  L.push(`- 生成日時: ${r.timestamp}`);
  L.push(
    "- モード: **レポートのみ（report-only）**。対象リポジトリには何も変更していない。",
  );
  L.push(
    "- 評価方法: **静的プローブのみ**（R・C・H・T・V の全軸）。対象リポジトリのコード・build・test は実行しておらず、build/test の成否は未検証。テスト基盤・レビュー体制の軸も設定やファイルの有無を見ているだけである。治療ループの「Revival verified」（build/test の終了コードで判定する実測）とは異なる。",
    "",
  );

  L.push("## 導入適性の判定", "");
  const infl = r.verdict.influential
    ? r.axes.find((a) => a.key === r.verdict.influential)
    : undefined;
  L.push(`**${r.verdict.label}**`, "");
  L.push(
    infl
      ? `理由: 最も影響した軸は「${infl.label}」（スコア ${show(infl.score)}）。`
      : "理由: 採点できる軸が無いため。",
    "",
  );
  L.push("根拠（発火した規則）:");
  for (const x of r.verdict.reasons) L.push(`- ${x}`);
  L.push("");

  L.push("## 軸別の評価", "");
  L.push("| 軸 | スコア |", "|---|---|");
  for (const a of r.axes) L.push(`| ${a.label} | ${show(a.score)} |`);
  L.push("");
  const excluded = r.axes.reduce((n, a) => n + a.excluded, 0);
  if (excluded > 0)
    L.push(
      `スコア算入外の重複指摘: ${excluded}件（同一チェックIDの繰り返し）`,
      "",
    );
  L.push(`※ ${CAP_RATIONALE}`, "");
  for (const a of r.axes) {
    L.push(`### ${a.label}（${show(a.score)}）`, "");
    for (const f of a.findings) {
      const ev = f.evidence
        .map((e) =>
          [
            e.file,
            e.line !== undefined ? `L${e.line}` : undefined,
            e.value ?? e.note,
          ]
            .filter(Boolean)
            .join(" "),
        )
        .filter((x) => x !== "")
        .slice(0, 3)
        .join(" / ");
      L.push(
        `- ${f.id} [${SEVERITY_LABEL[f.severity]}] ${f.title}${ev ? `（${ev}）` : ""}`,
      );
    }
    if (a.score === null) L.push("- 判定材料なし（スコアを付けない）");
    L.push("");
  }

  if (r.verdict.key === "cannot-judge") {
    L.push(
      "## 導入前に直すべきこと",
      "",
      "診断できる材料が無いため判定不能（全軸 判定材料なし）。上記の指摘は「材料が無い」ことの記録であり、死因としては数えていない。まず診断材料になるファイルを用意して再評価すること。",
      "",
    );
  } else if (r.verdict.key !== "adopt") {
    L.push("## 導入前に直すべきこと", "");
    if (r.verdict.key === "not-yet")
      L.push("**基盤を先に直すこと。プロセス移行より前に行う。**", "");
    const fixes = foundationFixes(r.axes);
    fixes.forEach((x, i) => {
      L.push(`${i + 1}. ${x.label}（${x.score}）`);
      for (const it of x.items) L.push(`   - ${it}`);
    });
    if (fixes.length === 0) L.push("（70 未満の軸は無い）");
    L.push("");
  }

  L.push("## 移行診断", "");
  L.push("| 資産 | 分類 | 根拠 |", "|---|---|---|");
  for (const a of r.migration.assets) {
    L.push(
      `| ${a.path} | ${CLASS_LABEL[a.classification]} | ${cell(a.evidenceDetail.join("; ") || "所見なし")} |`,
    );
  }
  if (r.migration.assets.length === 0) L.push("| （Kiro 資産なし） | - | - |");
  L.push(
    "",
    `難易度: **${r.migration.difficulty}**（${r.migration.difficultyRationale}）`,
    "",
    "### 移行計画",
    "",
  );
  r.migration.plan.forEach((p, i) =>
    L.push(`${i + 1}. [${p.owner}] ${p.step}`),
  );
  L.push(
    "",
    "---",
    "",
    "このレポートは report-only モードの出力であり、対象リポジトリには何も変更を加えていない（修正の適用は行っていない）。",
    "",
  );
  return L.join("\n");
}
