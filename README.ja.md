# AI-DLC Wall Doctor

[![CI](https://github.com/k0m0ri/kiro-crew-aidlc-wall-doctor/actions/workflows/ci.yml/badge.svg)](https://github.com/k0m0ri/kiro-crew-aidlc-wall-doctor/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> **このプロジェクトは AI-DLC v2 を導入すべきか。導入する前に何をしなければならないか。** Wall Doctor は既存プロジェクトのハーネス（Kiro SDD の spec、独自 steering、カスタムエージェント）を読み取り、導入障壁を測り、障壁そのものから導入可否を導き、資産ごとに次のアクションを示します。

Kiro Crew アプリ。Kiroween 2026 応募作品（カテゴリ: Resurrection）。蘇生する対象はプロジェクトではなく、時代遅れになった開発ハーネスです。AI-DLC v2（[awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows)）へ進化させることで蘇らせます。

診断は Kiro 専用ではありません。プロジェクトがすでに持っているハーネス（Kiro の steering と spec、ルート直下の CLAUDE.md または AGENTS.md、カスタムエージェント）をそのまま読み取り、Claude Code の資産も棚卸しして分類します。AI-DLC v2 は、判定の基準となる導入先です。

> この日本語版は補助版です。正本は英語の [README.md](./README.md) です。

<!-- デモ GIF / 動画: 撮影後にここへ挿入する。 -->

## 1 分で試す

Node.js 22.18.0 以上が必要です。

```sh
npm ci

# 障壁検出（読み取り専用）
npm run diagnose -- <targetRepoPath>

# 導入可否 + 資産の分類（読み取り専用）
npm run evaluate -- <targetRepoPath> [--out <report.md>] [--json <result.json>]

# 治療: --approve なしはドライラン（提案のみ、何もコピーしない）
npm run treat -- <targetRepoPath> --copy-to <dir> [--approve t1,t2] [--out <report.md>]
```

診断は対象を決して変更しません。治療は明示的な承認の後にだけ、コピーの中でだけ実行されます。`--copy-to` と `--out` は対象の外側である必要があり、コピー先は空または未作成でなければなりません。

## できること

1. **障壁検出** — 対象リポジトリに対する静的・読み取り専用のチェック。要件・spec（R1–R5）、steering とルート直下の `CLAUDE.md` / `AGENTS.md` の規約（C1–C4）、エージェントハーネス（H1–H5）、アーキテクチャ（A1–A4）。すべての所見に重大度と根拠（ファイルパスと抜粋）が付きます。所見が導入障壁の元になります。
2. **導入可否の判定** — スコアではなく、障壁の種類から導きます: 導入可能 / 条件付き可能 / まだ無理 / 判定不能。既存資産はそれぞれ分類され（そのまま載る / 変換すれば載る / memory層へ移す / KBへ退避（参照のみ） / 手作業 / 破棄）、次のアクションが付きます。旧来の 5 軸スコアも引き続き計算しますが、参考セクションとしてのみ表示します。
3. **治療** — 決定的な障壁除去の処置 2 種のみ: `fix-rename-miss`（`tsc` を壊す中途半端なリネームを修正）と `rewrite-steering-tech`（リポジトリから実測した事実で `.kiro/steering/tech.md` を書き換え、既存のルール行は保持）。承認が必須で、適用はコピーに対してのみ。
4. **実測検証** — 治療後のコピーの中で build / test / 再診断 / 再評価を実行し、Before/After を並べて表示します。示すのは投影値ではなく、実測した障壁の変化です。レポートは `Revival verified` か `Revival NOT verified` で終わります（build と test がともに exit 0 の場合のみ verified）。
5. **Crew ダッシュボードとライブセッション** — UI には下記の記録済みデータセットと **Live session** パネルを表示します。パネルは Kiro Crew Gateway 経由で wall-doctor diagnostician が実行するセッションを開始し、その診断をライブエントリとして表示し、セッションの承認をパネル上で判断します。ページから承認できるのは固定された 2 つの treat コマンドだけです。

判定はすべて**暫定（provisional）**です。AI-DLC 2.11.4 を基準、導入先ハーネスを kiro とした静的評価です。診断のために対象のコード・build・test は実行せず、AI-DLC 自体も走らせていません（治療ステップでは、使い捨てのコピーの中に限り、スクリプト無効のインストール・build・test を実行します）。

## データセット

データセットは 5 件です。記録済みの実行が 4 件と、同梱の健全フィクスチャです。判定はすべて同じではありません。健全フィクスチャはそのままで導入可能、劣化サンプルと実在リポジトリは条件付き可能で、それぞれ障壁が名指しされています。治療は 1 件がエンドツーエンドで verified、もう 1 件は正直に verified ではありません。

| データセット                       | 種別                                 | 判定（暫定） | 障壁               | 治療記録                       |
| ---------------------------------- | ------------------------------------ | ------------ | ------------------ | ------------------------------ |
| `dead-link-cli`                    | 作者のサンプル（ハーネス劣化）       | 条件付き可能 | 4                  | あり: **Revival verified**     |
| `dead-memo-cli`                    | 作者のサンプル（ハーネス劣化）       | 条件付き可能 | 4                  | あり: **Revival NOT verified** |
| `4regab/kiro-mobile-bridge`        | 実在リポジトリ（読み取り専用の診断） | 条件付き可能 | 2                  | なし                           |
| `midnight480/saga-bus-navigator`   | 実在リポジトリ（読み取り専用の診断） | 条件付き可能 | 1                  | なし                           |
| `healthy-mini`（同梱フィクスチャ） | 健全な対照                           | **導入可能** | 導入を止めるもの 0 | なし                           |

診断結果を第三者のリポジトリへ送ることはありません。これらは読み取り専用の対象です。

## 実測結果

- **`dead-link-cli` での治療（記録済み）:** コピーの中で治療 t1 + t2 を適用した後、C2 障壁は 3 → 0、C3 障壁は 1 → 0（合計 4 → 0）になり、build と test が通りました: **Revival verified**。
- **`dead-memo-cli` での治療（記録済み）:** 治療後のコピーの再診断では障壁は除去されていましたが、build と test がともに exit 0 にはならなかったため、結果は **Revival NOT verified** です。丸めずにそのまま報告しています。
- **実機でのライブセッション（Kiro Crew 0.13.0、2026-11-22）:** パネルだけで完結する一連の実行が通りました。パネルで diagnostician のドライランと治療 t1 を承認し、治療はコピーの中でだけ実行され、結果は実測のライブエントリとして記録され、患者リポジトリに変更がないことを確認しました。2 つ目のセッションのドライランはパネルで却下し、実行されませんでした。
- **誤検知の対照:** 健全フィクスチャ（`fixtures/healthy-mini`）では最重大度の所見が出ず、判定は導入可能です。
- **実在リポジトリの実行で見つかった採点の不具合:** 28 spec の実在リポジトリを評価したところ、同一チェックの所見が累積して 1 つの軸が 0 になりました。現在は軸内で同一チェックIDごとに減点に上限があります（[docs/harness-evaluation-notes.md](./docs/harness-evaluation-notes.md) 参照）。
- **本リポジトリ自身の自己診断:** 本リポジトリには `.kiro/specs/` がないため、R1（最重大度: Inception/spec ドキュメントなし）が Wall Doctor 自身に対して発火します。スコアを上げるための spec は追加していません。再実測の値: 2026-11-22、commit `6ddeef0` で `npm run evaluate -- . --json <リポジトリ外>/self.json` により実測。導入可否は導入可能（暫定）、障壁 0 件（自動で直せるもの 0 / 人の作業が必要なもの 0。R1 は報告されますが障壁には数えません。spec のないブラウンフィールドは AI-DLC の Reverse Engineering の経路をとるためです）、加えて判定に影響しないツール側の未確認の注記が 2 件。参考としての旧来の軸スコアは、規約 100 / 要件 60 / ハーネス 100 / テスト基盤 100 / レビュー 100 です。

After の数値の作り方は [docs/treatment-loop-notes.md](./docs/treatment-loop-notes.md) を参照してください。

## Crew アプリと Bot

アプリを有効化すると、`diagnostician` エージェントと diagnosis スキルが自動で登録されます。手で作る Bot `wall-doctor` がこれを操作します。診断は読み取り専用で、治療は別途、人間が承認した後に、コピーの中でだけ行われます。セットアップは約 3 分で、重要な手順が 1 つあります。新規 Bot は 39 件すべての自動承認がオンの状態で始まり、これを手でオフにする必要があります。Crew はアプリにも共有ファイルにもこの設定を許しません。手順の全体: [docs/bot-setup.md](./docs/bot-setup.md)。

実機で確認済み（Kiro Crew 0.13.0、2026-11-21）: 自動承認 0/39 で Bot を作成し、`dead-memo-cli` の読み取り専用の診断を完了し、その判定はダッシュボードの判定と一致しました。

## 開発方法

このプロジェクトはすべてスマートフォンだけで開発しています。Kiro Web セッションが変更を作り、メンテナがマージ前にすべての PR を生差分と照合してレビューします。PR を経ない変更はありません。

全 PR で CI が走ります: lint、format チェック、typecheck（UI と core）、テスト、build、オフラインのスナップショット検証（`npm run verify:snapshot`: 絶対パスなし、生成データの整合、エンジンの鮮度）、コミット済み `ui/dist` と新規ビルドの照合、ワークフローに対する zizmor。GitHub Actions はコミット SHA で固定しています。PR では Claude Code による自動レビューも走ります。その指摘は手がかりとして扱い、対応する前に生差分と照合して確かめます。

依存ポリシー:

- 正確なバージョン固定（`save-exact=true`）。
- 公開から 7 日未満のバージョンは使わない（`min-release-age=7`）。
- インストールスクリプトを無効化（`ignore-scripts=true`。対象コピーへのインストールも `--ignore-scripts`）。
- `package-lock.json` をコミット。CI は `npm ci` でインストールし、`npm audit signatures` で署名を検証。

## 既知の限界

- 導入可否の判定は暫定（基準 AI-DLC 2.11.4、導入先ハーネス kiro）です。評価は静的解析のみで、未知のリポジトリのコードは実行しません。
- 治療は決定的な 2 種のみです。意味的な修正（例: spec にあるのにコードにない検索仕様の実装）は対象外です。
- LLM による意味診断、spec の自動再生成、巡回 Bot は存在しません。MVP から切り落としました。
- パネルから承認できるのは固定された 2 つの treat コマンドだけで、この制限はこのダッシュボードの UI が行っています。Gateway の権限そのもの（`permissions.sessionApproval`、オーナーが有効化）は、アプリ自身のセッション全体に及びます。ページ上の「live」の意味と、結び付け・再発見の設計は [docs/live-session-notes.md](./docs/live-session-notes.md) にまとめています。
- 重大度の閾値は初期値で、試した対象と異なるリポジトリでは誤検知・見逃しが起こりえます。これまでの検証は上記のフィクスチャとサンプルプロジェクトに限られます。
- 本リポジトリには spec ドキュメントがないため、自己診断で R1 が発火します。R1 は導入障壁ではなく所見として報告されるため、自己診断の判定は障壁 0 件で導入可能です。この所見は隠さずに報告しています。

## ライセンス

[MIT License](./LICENSE)
