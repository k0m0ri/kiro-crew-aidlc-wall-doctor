# AI-DLC Wall Doctor

> 死んだ Kiro プロジェクトの steering・spec・エージェントハーネスを調べて死因を突き止め、人が承認した場合にのみ治療し、その結果を実測の Before/After 数値で証明します。

Kiro Crew アプリ。Kiroween 2026 応募作品（カテゴリ: Resurrection）。

> この日本語版は補助版です。正本は英語の [README.md](./README.md) です。

## できること

1. **死因診断** — 対象リポジトリに対する静的・読み取り専用のチェック。要件・spec（R1–R5）、steering 規約（C1–C4）、エージェントハーネス（H1–H5）、アーキテクチャ（A1–A4）。すべての所見に重大度と根拠（ファイルパスと抜粋）が付きます。
2. **ハーネス評価** — 5 軸（規約の整備度、要件・specの規律、ハーネスの健全性、テスト基盤、レビュー体制）でスコアを付け、判定（導入推奨 / 部分導入 / まだ早い。診断材料が無い対象は「判定不能」(cannot-judge)）を出し、移行診断を作成します。移行診断はレポートのみで、何も変更しません。
3. **治療** — 決定的な 2 種の処置のみ。
   - `fix-rename-miss`: `tsc` を壊すリネーム漏れの修正。
   - `rewrite-steering-tech`: リポジトリから実測した事実だけで `.kiro/steering/tech.md` を再生成。

   承認が必須で、適用はコピーに対してのみ。対象リポジトリは決して変更されません。

4. **実測検証** — 治療後のコピーで build / test / 再診断 / 再評価を実行し、Before/After を並べて表示します。レポートは `Revival verified` か `Revival NOT verified` で終わります（build と test がともに exit 0 の場合のみ verified）。投影値を結果として示すことはありません。

## 実行方法

Node.js 22.18.0 以上が必要です。

```sh
npm ci

# 診断（読み取り専用）
npm run diagnose -- <targetRepoPath>

# ハーネス評価（読み取り専用）。--out で Markdown、--json で JSON を出力
npm run evaluate -- <targetRepoPath> [--out <report.md>] [--json <result.json>]

# 治療: --approve なしはドライラン（提案のみ、コピーも作らない）
npm run treat -- <targetRepoPath> --copy-to <dir> [--approve t1,t2] [--out <report.md>]
```

`--copy-to` と `--out` は対象の外側である必要があり、コピー先は空または未作成でなければなりません。

## 実測結果

- **テスト:** `npm test` — 102 件中 102 件成功、失敗 0（この README 作成時に実測）。
- **`dead-memo-cli` での治療**（死んだサンプルプロジェクト。作者が treat 実行で記録した値で、この README のために再実行したものではありません）: build の終了コード 2 → 0、規約スコア 0 → 70、判定「まだ早い」→「部分導入」。ただし結果は **Revival: NOT verified** のままです。build は直ったものの完全な復活は示せていない、という状態を、丸めずに正直に報告します。
- **誤検知チェック:** 同梱の健全フィクスチャ（`fixtures/healthy-mini`）では死因濃厚の所見が 0 件（兆候 1 件: H5 deny ルールなし）、評価判定は「導入推奨」（規約100 / 要件100 / ハーネス85 / テスト基盤70 / レビュー85）。出典は [docs/diagnosis-core-notes.md](./docs/diagnosis-core-notes.md) と [docs/harness-evaluation-notes.md](./docs/harness-evaluation-notes.md)。
- **実在リポジトリの実行で見つかった採点の不具合:** 28 spec の実在リポジトリを読み取り専用で評価したところ、同一チェックの所見が累積して要件軸が 0 になりました。現在は軸内で同一チェックIDごとに減点に上限があります（[docs/harness-evaluation-notes.md](./docs/harness-evaluation-notes.md) 参照）。
- **本リポジトリ自身の自己診断:** 2026-11-13、commit `c1eeb9821ed9b9447cb1215c02a11bb3dfe2b701`（この変更前の main）で `npm run evaluate -- . --json /tmp/self.json` により実測。規約 85 / 要件 60 / ハーネス 100 / テスト基盤 100 / レビュー 100、判定「部分導入」。要件軸が低いのは R1（死因濃厚: Inception/spec ドキュメントなし）が発火するためで、`.kiro/specs/` もリポジトリ直下の requirements/PRD/spec 文書もありません。規約は C4（非空行 10 未満の薄い steering）で -15 です。これらの値は HEAD で変わりえます。再現はチェックアウトから上記コマンドを実行します。`--out` と `--json` は対象リポジトリ（ここでは本リポジトリ）の外を指す必要があります。スコアを上げるための spec は追加していません。

After の数値の作り方は [docs/treatment-loop-notes.md](./docs/treatment-loop-notes.md) を参照してください。

## 開発方法

このプロジェクトはすべてスマートフォンだけで開発しています。Kiro Web セッションが変更を作り、私が PR をレビューしてマージします。PR を経ない変更はありません。

全 PR で CI が走ります: lint、format チェック、typecheck（UI と core）、テスト、build、コミット済み `ui/dist` と新規ビルドの照合、ワークフローに対する zizmor。GitHub Actions はコミット SHA で固定しています。

依存ポリシー:

- 正確なバージョン固定（`save-exact=true`）。
- 公開から 7 日未満のバージョンは使わない（`min-release-age=7`）。
- インストールスクリプトを無効化（`ignore-scripts=true`。対象コピーへのインストールも `--ignore-scripts`）。
- `package-lock.json` をコミット。CI は `npm ci` と `npm audit signatures` を実行。

Claude Code による自動レビューのワークフロー（`.github/workflows/claude-review.yml`）は配置済みですが、`CLAUDE_CODE_OAUTH_TOKEN` リポジトリシークレットが未登録のため、まだ有効化されていません。登録が完了するまでは、メンテナがすべての PR をレビューします。

## 既知の限界

- 自己診断では要件軸が低く（60）、本リポジトリに spec がないためです。2026-11-13 に commit `c1eeb98` で実測した値は、規約 85 / 要件 60 / ハーネス 100 / テスト基盤 100 / レビュー 100（verdict: partial）です。HEAD では値が変わりうります。フルハッシュと再現方法は[実測結果](#実測結果)を参照してください。
- 評価は静的解析のみで、対象の build/test は実行しません（未知のリポジトリのコードを実行しないため）。ただし治療では、使い捨てのコピーの中に限り、スクリプト無効のインストール・build・test を実行します。
- 治療は決定的な 2 種のみです。意味的な修正（例: spec にあるのにコードにない検索仕様の実装）は対象外です。
- LLM による意味診断、spec の自動再生成、巡回 Bot は存在しません（MVP から切り落としました）。
- Kiro Crew Gateway の承認 API との実配線は未了です。CLI は明示的な `--approve` フラグを使い、ダッシュボードの承認はローカル状態のデモです。
- 重大度の閾値は初期値で、試した対象と異なるリポジトリでは誤検知・見逃しが起こりえます。私の知る限り、上記のフィクスチャとサンプル以外では検証していません。

## ライセンス

[MIT License](./LICENSE)
