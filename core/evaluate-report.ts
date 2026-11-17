import {
  BASELINE_LINE,
  DECISION_RULE_NOTE,
  PROVISIONAL_NOTE,
  classCounts,
} from "./adoption.ts";
import type { AdoptionResult } from "./adoption.ts";
import { CAP_RATIONALE, CLASS_LABEL, foundationFixes } from "./evaluation.ts";
import type { EvaluationResult } from "./evaluation.ts";
import {
  CONFIDENCE_LABEL,
  DISPLAY_CLASS_LABEL,
  RECEPTACLE_LABEL,
  STATE_LABEL,
  displayClass,
} from "./inventory.ts";
import { SEVERITY_LABEL } from "./types.ts";

const show = (n: number | null): string =>
  n === null ? "判定材料なし" : String(n);
const cell = (s: string): string =>
  s.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");

/**
 * With `adoption` (the AI-DLC adoption-barrier premise) the headline verdict,
 * barriers, lost-items list and inventory come from that layer and the five
 * axis scores are an auxiliary display. Without it, the legacy axis-score
 * report is rendered unchanged.
 */
export function renderEvaluationReport(
  r: EvaluationResult & { adoption?: AdoptionResult },
): string {
  const L: string[] = [];
  if (r.adoption) return renderAdoption(r, r.adoption, L);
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

  renderAxes(L, r);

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

function renderAxes(
  L: string[],
  r: EvaluationResult,
  title = "## 軸別の評価",
): void {
  L.push(title, "");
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
}

function renderAdoption(
  r: EvaluationResult,
  a: AdoptionResult,
  L: string[],
): string {
  const v = a.verdict;
  L.push("# AI-DLC 導入障壁レポート", "");
  L.push(`- ${BASELINE_LINE}`);
  if (a.aidlc.note) L.push(`- 注記: ${a.aidlc.note}`);
  L.push(`- 対象リポジトリ: ${r.repoName}（${r.target}）`);
  L.push(`- 対象の状態: ${r.targetState}`);
  L.push(`- 生成日時: ${r.timestamp}`);
  L.push(
    "- モード: **レポートのみ（report-only）**。対象リポジトリには何も変更していない。",
  );
  L.push(
    "- 評価方法: **静的プローブのみ**。対象のコード・build・test は実行しておらず、AI-DLC 自体も走らせていない。判定は暫定（未実測）である。",
    "",
  );

  L.push("## 導入適性の判定", "");
  L.push(`**${v.label}（暫定・未実測）**`, "");
  L.push("根拠:");
  for (const x of v.reasons) L.push(`- ${x}`);
  L.push("");
  const c = a.counts;
  L.push(
    `障壁（導入を止めるもの）: 総数 ${c.total} / 自動 ${c.auto} / 人判断 ${c.human} / 未確認（対象固有）${c.unconfirmedTarget} / 未確認（ツール側）${c.unconfirmedTool}`,
    "",
    `${DECISION_RULE_NOTE}。`,
    "",
  );
  if (a.c2Statement) L.push(`規則と実態の突き合わせ: ${a.c2Statement}`, "");

  if (v.key === "undeterminable") {
    L.push(
      "## 導入前に直すべきこと",
      "",
      "診断できる材料が無いため判定不能。軸別の指摘は「材料が無い」ことの記録であり、死因としては数えていない。まず診断材料になるファイルを用意して再評価すること。",
      "",
    );
  } else {
    L.push("## 導入前に直すべきこと", "");
    const steps: string[] = [];
    for (const b of a.barriers.filter((x) => x.remediation === "auto"))
      steps.push(`[自動] ${b.id} ${b.title}`);
    for (const b of a.barriers.filter((x) => x.remediation === "human"))
      steps.push(`[人判断] ${b.id} ${b.title}`);
    for (const u of a.unconfirmed.filter((x) => x.scope === "target"))
      steps.push(`[確認] ${u.message}: ${u.assets.join(", ")}`);
    if (steps.length === 0) L.push("（止める障壁も、対象固有の未確認も無い）");
    steps.forEach((x, i) => L.push(`${i + 1}. ${x}`));
    L.push("");
  }

  L.push("## 障壁（導入を止めるもの）", "");
  if (a.barriers.length === 0) L.push("（無し）", "");
  else {
    L.push("| チェック | 内容 | 対処 |", "|---|---|---|");
    for (const b of a.barriers)
      L.push(
        `| ${b.id} | ${cell(b.title)} | ${b.remediation === "auto" ? "自動" : "人判断"} |`,
      );
    L.push("");
  }

  L.push("## 失われるもの一覧", "");
  L.push(
    "導入しても止まらないが、AI-DLC 導入後に効力を失うもの。障壁の件数には数えていない。",
    "",
  );
  if (a.lost.length === 0) L.push("（無し）", "");
  else {
    L.push("| 資産 | 理由 | 注意 |", "|---|---|---|");
    for (const x of a.lost) {
      const name = x.section ? `${x.path} [${x.section}]` : x.path;
      L.push(`| ${cell(name)} | ${cell(x.why)} | ${x.weight ?? "-"} |`);
    }
    L.push("");
  }

  L.push("## 未確認", "");
  const tgt = a.unconfirmed.filter((u) => u.scope === "target");
  const tool = a.unconfirmed.filter((u) => u.scope === "tool");
  L.push("### 対象固有（導入可能を止める）", "");
  if (tgt.length === 0) L.push("（無し）");
  for (const u of tgt) L.push(`- ${u.message}: ${u.assets.join(", ")}`);
  L.push("", "### ツール側（全リポジトリ共通の注記。判定には使わない）", "");
  if (tool.length === 0) L.push("（無し）");
  for (const u of tool) L.push(`- ${u.message}: ${u.assets.join(", ")}`);
  L.push("");

  if (a.auxiliary.length > 0) {
    L.push("## 情報（障壁ではない所見）", "");
    for (const x of a.auxiliary)
      L.push(
        `- ${x.id} [${SEVERITY_LABEL[x.severity]}] ${x.title} → ${x.note}`,
      );
    L.push("");
  }
  if (a.kiroFollow.length > 0) {
    L.push("## Kiro 追従（AI-DLC 導入とは別枠）", "");
    for (const x of a.kiroFollow)
      L.push(`- ${x.id} [${SEVERITY_LABEL[x.severity]}] ${x.title}`);
    L.push("");
  }

  L.push("## Construction 準備度（注記）", "");
  for (const n of a.construction.notes) L.push(`- ${n}`);
  L.push("");

  L.push("## 資産の棚卸し", "");
  const cc = classCounts(a.inventory);
  L.push(
    (Object.keys(cc) as (keyof typeof cc)[])
      .map((k) => `${DISPLAY_CLASS_LABEL[k]}=${cc[k]}`)
      .join(" / "),
    "",
  );
  L.push(
    "| 資産 | AI-DLCから読まれる | 受け皿 | 状態 | 確度 | 表示分類 | 根拠 |",
    "|---|---|---|---|---|---|---|",
  );
  for (const x of a.inventory) {
    const name =
      (x.section ? `${x.path} [${x.section}]` : x.path) +
      (x.lines ? ` L${x.lines[0]}-${x.lines[1]}` : "");
    if (x.outOfScope) {
      L.push(
        `| ${cell(name)} | - | - | - | - | 検出したが対象外 | ${cell(x.detail.join("; "))} |`,
      );
      continue;
    }
    L.push(
      `| ${cell(name)} | ${x.readByAidlc ? "はい" : "いいえ"} | ${RECEPTACLE_LABEL[x.receptacle]} | ${STATE_LABEL[x.state]} | ${CONFIDENCE_LABEL[x.confidence.level]} | ${DISPLAY_CLASS_LABEL[displayClass(x.receptacle, x.state)]} | ${cell([...x.findings, ...x.detail].join("; ") || "所見なし")} |`,
    );
  }
  if (a.inventory.length === 0)
    L.push("| （対象の資産なし） | - | - | - | - | - | - |");
  L.push("");

  const specs = a.inventory.filter((x) => x.spec);
  if (specs.length > 0) {
    L.push("### spec の文書と進行度", "");
    L.push(
      "| spec | requirements | design | tasks | 進行度 |",
      "|---|---|---|---|---|",
    );
    const yn = (b: boolean): string => (b ? "あり" : "なし");
    for (const x of specs) {
      const sp = x.spec as NonNullable<typeof x.spec>;
      const prog = sp.progress
        ? `${sp.stage}（${sp.progress.done}/${sp.progress.total}）`
        : sp.stage;
      L.push(
        `| ${cell(x.path)} | ${yn(sp.requirements)} | ${yn(sp.design)} | ${yn(sp.tasks)} | ${prog} |`,
      );
    }
    L.push("");
  }

  renderAxes(L, r, "## 軸別の評価（補助表示）");
  L.push(
    "---",
    "",
    `このレポートは report-only モードの出力であり、対象リポジトリには何も変更を加えていない。${PROVISIONAL_NOTE}。`,
    "",
  );
  return L.join("\n");
}
