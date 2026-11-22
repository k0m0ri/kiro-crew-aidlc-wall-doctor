# AI-DLC Wall Doctor

[![CI](https://github.com/k0m0ri/kiro-crew-aidlc-wall-doctor/actions/workflows/ci.yml/badge.svg)](https://github.com/k0m0ri/kiro-crew-aidlc-wall-doctor/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> 既存プロジェクトへの AI-DLC v2 導入障壁ダッシュボード。既存ハーネス（Kiro SDD の spec、独自 steering、カスタムエージェント等）を読み取り、導入可否を判定し、資産ごとに分類して次のアクションを示します。

Kiro Crew アプリ。Kiroween 2026 応募作品（カテゴリ: Resurrection）。蘇生する対象はプロジェクトそのものではなく、時代遅れになった開発基盤（ハーネス）です。AI-DLC v2（[awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows)）へ進化させることで蘇らせます。

## 現状

| 項目                           | 状態                                                                                                                                                                |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 前提変更（AI-DLC v2 導入障壁） | 実装完了: 分類法（#54）、スナップショット再実測（#56）、`rewrite-steering-tech` が既存ルール行を保持（#57）、ダッシュボード再構成（#58）、提出向け文言の整備（#59） |
| テスト                         | 293 件中 293 件成功（`npm test`）                                                                                                                                   |
| データセット                   | 記録済み 4 件。うち 2 件に治療記録あり（[データセット](#データセット)参照）                                                                                         |
| マージの判断材料               | CI の `gate` / `zizmor` ジョブと、統制役による生差分との照合レビュー                                                                                                |

### 既知の問題

- **Claude 自動レビューが失敗しています。** 2026-11-17 以降、`claude-review.yml` の実行が実行エラー（`is_error`）で繰り返し失敗し、レビュー出力が得られていません。解消するまでは、`gate` / `zizmor` の CI 結果と、統制役による生差分との照合レビューでマージを判断しています。
- 原因は特定できていません。切り分けのため、Claude ワークフローのモデル指定を既定に戻す対応を PR #60 で行い、2026-11-17 に `main` へマージされました。revert 後に Claude レビューが正常に実行されるかは、まだ確認できていません。現時点では、マージ後の `claude-review.yml` の実行はありません。

## 前提

Wall Doctor は、既存プロジェクトを AI-DLC v2 へ載せ替える際の導入障壁を検出し、障壁から導入可否を判定し、資産ごとの分類と次のアクションを示します。判定は静的評価で**暫定（provisional）**です。基準は AI-DLC 2.11.4、導入先ハーネスは kiro です。対象のコード・build・test は実行せず、AI-DLC 自体も走らせていません。

- **導入可否:** 導入可能 / 条件付き可能 / まだ無理 / 判定不能。
- **資産の分類:** そのまま載る / 変換すれば載る / memory層へ移す / KBへ退避（参照のみ） / 手作業 / 破棄。

> この日本語版は補助版です。正本は英語の [README.md](./README.md) です。

## できること

1. **障壁検出** — 対象リポジトリに対する静的・読み取り専用のチェック。要件・spec（R1–R5）、steering とルート直下の `CLAUDE.md` / `AGENTS.md` の規約（C1–C4）、エージェントハーネス（H1–H5）、アーキテクチャ（A1–A4）。すべての所見に重大度と根拠（ファイルパスと抜粋）が付きます。所見が導入障壁の元になります。
2. **導入評価** — 5 軸（規約の整備度、要件・specの規律、ハーネスの健全性、テスト基盤、レビュー体制）でスコアを付け、導入可否を判定し、既存資産を分類して次のアクションを示します。レポートのみで、何も変更しません。
3. **治療（障壁除去の試行）** — 決定的な 2 種の処置のみ。
   - `fix-rename-miss`: `tsc` を壊すリネーム漏れの修正。
   - `rewrite-steering-tech`: リポジトリから実測した事実で `.kiro/steering/tech.md` を書き換え。既存のルール行は保持。

   承認が必須で、適用はコピーに対してのみ。対象リポジトリは決して変更されません。

4. **実測検証** — 治療後のコピーで build / test / 再診断 / 再評価を実行し、Before/After を並べて表示します（障壁除去の効果は実測で示します）。レポートは `Revival verified` か `Revival NOT verified` で終わります（build と test がともに exit 0 の場合のみ verified）。投影値を結果として示すことはありません。
5. **ダッシュボード** — UI に、記録済みの 4 データセットについて導入可否・障壁・資産の分類・次のアクションを表示します（うち 2 件は実測 Before/After の治療記録も持ちます）。

## データセット

ダッシュボードには、記録済みの 4 データセット（2026-11-17 実測）を表示します。4 件とも暫定の導入可否は「条件付き可能」です。うち 2 件は治療記録も持ちます。

| データセット                     | 種別                           | 障壁 | 棚卸し資産数 | 治療記録                       |
| -------------------------------- | ------------------------------ | ---- | ------------ | ------------------------------ |
| `dead-link-cli`                  | 作者のサンプル（ハーネス劣化） | 4    | 3            | あり: **Revival verified**     |
| `dead-memo-cli`                  | 作者のサンプル（ハーネス劣化） | 4    | 10           | あり: **Revival NOT verified** |
| `4regab/kiro-mobile-bridge`      | 実在リポジトリ                 | 2    | 91           | なし                           |
| `midnight480/saga-bus-navigator` | 実在リポジトリ                 | 1    | 99           | なし                           |

## 実行方法

Node.js 22.18.0 以上が必要です。

```sh
npm ci

# 障壁検出（読み取り専用）
npm run diagnose -- <targetRepoPath>

# ハーネス評価（読み取り専用）。--out で Markdown、--json で JSON を出力
npm run evaluate -- <targetRepoPath> [--out <report.md>] [--json <result.json>]

# 治療: --approve なしはドライラン（提案のみ、コピーも作らない）
npm run treat -- <targetRepoPath> --copy-to <dir> [--approve t1,t2] [--out <report.md>]
```

`--copy-to` と `--out` は対象の外側である必要があり、コピー先は空または未作成でなければなりません。

## Bot セットアップ（約3分）

Bot の作成手順は Kiro Crew 0.13.0（2026-11-21）の実機で確認済みです。エージェントとスキルの自動登録は Crew のドキュメントに基づく記述で、実機ではまだ確認していません。以降の版では表示名や件数が変わる可能性があります。

名前が 2 つあります。**エージェント**は `diagnostician` で、アプリを有効化すると自動で登録されます。**Bot** は `wall-doctor` で、手で作ります。Bot 名 `diagnostician` はテンプレートで予約済みのため使えません。

diagnostician エージェントと diagnosis スキルは、アプリを有効化すると自動で登録されます。`wall-doctor` Bot は約3分で手作業で作ります。Crew はアプリにも共有ファイルにも自動承認の設定を許さないため、Bot の自動承認は手でオフにする必要があります。

1. **Bot を作る。** Bots → New bot を開き、Name を `wall-doctor` にします。Advanced settings で Model を `claude-opus-5.5` にし、Goal に次の文面を貼り付けます（英語版 README と同じ文面をそのまま使います）。

   ```text
   You are the diagnostician of AI-DLC Wall Doctor. When asked to diagnose a repository's barriers to adopting AI-DLC v2, run the static, read-only checks for requirements (R1–R5), conventions (C1–C4) and harness (H1–H5), and report each finding with its evidence (file paths and excerpts). Baseline AI-DLC 2.11.4, target harness kiro. Begin every diagnosis report with the Bot name and the model name. State that any verdict is a provisional result of static evaluation. Never modify the target repository. Treatment runs separately, only after a human approves it, and only inside a copy of the target. Never send diagnosis results or pull requests to external repositories.
   ```

   文面の要旨: AI-DLC v2 導入障壁の診断を依頼されたら、要件（R1–R5）・規約（C1–C4）・ハーネス（H1–H5）の静的・読み取り専用チェックを実行し、所見を根拠（ファイルパスと抜粋）付きで報告する。基準は AI-DLC 2.11.4、導入先ハーネスは kiro。診断レポートの冒頭に Bot 名とモデル名を書く。判定は静的評価の暫定結果と明示する。対象リポジトリは変更しない。治療は人間の承認後に、対象のコピーの中でのみ別途実行する。診断結果や PR を外部リポジトリへ送らない。

2. **Bot を作ったらすぐに、Bot レイヤーの自動承認をすべてオフにし、一覧が 0/39 になっていることを確認する。** 最も重要な手順です。新規 Bot は 39 件すべての自動承認がオンの状態（旧 Trust 相当）で始まります。これは飛ばすと開いたままになる（fail-open）手作業で、飛ばすと Bot はすべてを自分で承認します。続けて Profile → Settings → Permissions を開き、Normal になっていることを確認します。
3. **エージェントの能力を追加する。** Edit bot → Abilities → Add abilities を開き、`diagnostician` を選びます。エージェントのツールとスキルが Bot にコピーされ、エージェントの指示が Bot の指示になります。shell は引き続き承認が必要です。確認なしで実行されるのは `read`・`grep`・`glob` だけで、エージェントの `allowedTools` と一致します。追加後、自動承認が 0/39 のままであることをもう一度確認します。
4. **スケジュールを確認する。** Schedules を開き、Heartbeat がオフで、スケジュールが 1 件もないことを確認します。

注意:

- Goal の文面は安全制御ではありません。モデルへの指示にすぎません。Bot を実際に制限するのは、承認設定（手順 2）とツールの allowlist です。
- Bot のモデルは Bot 自身の設定で決まります。`agents/diagnostician.json` の `"model": "auto"` は、このエージェントを直接使うチャットにだけ効きます。

## 実測結果

- **テスト:** `npm test` — 293 件中 293 件成功、失敗 0（この README 作成時に実測）。
- **`dead-memo-cli` での治療**（ハーネスが劣化したサンプルプロジェクト。作者が treat 実行で記録した値で、この README のために再実行したものではありません）: build の終了コード 2 → 0、規約スコア 0 → 70、判定「まだ早い」→「部分導入」。ただし結果は **Revival: NOT verified** のままです。build は直ったものの障壁除去が完了したとは示せていない、という状態を、丸めずに正直に報告します。
- **誤検知チェック:** 同梱の健全フィクスチャ（`fixtures/healthy-mini`）では最重大度（チェック上のラベルは「死因濃厚」）の所見が 0 件（兆候 1 件: H5 deny ルールなし）、軸スコアによる判定は「導入推奨」（規約100 / 要件100 / ハーネス85 / テスト基盤70 / レビュー85）。出典は [docs/diagnosis-core-notes.md](./docs/diagnosis-core-notes.md) と [docs/harness-evaluation-notes.md](./docs/harness-evaluation-notes.md)。
- **実在リポジトリの実行で見つかった採点の不具合:** 28 spec の実在リポジトリを読み取り専用で評価したところ、同一チェックの所見が累積して要件軸が 0 になりました。現在は軸内で同一チェックIDごとに減点に上限があります（[docs/harness-evaluation-notes.md](./docs/harness-evaluation-notes.md) 参照）。
- **本リポジトリ自身の自己診断:** 2026-11-13、commit `c1eeb9821ed9b9447cb1215c02a11bb3dfe2b701`（この変更前の main）で `npm run evaluate -- . --json /tmp/self.json` により実測。規約 85 / 要件 60 / ハーネス 100 / テスト基盤 100 / レビュー 100、判定「部分導入」。要件軸が低いのは R1（最重大度: Inception/spec ドキュメントなし）が発火するためで、`.kiro/specs/` もリポジトリ直下の requirements/PRD/spec 文書もありません。規約は C4（非空行 10 未満の薄い steering）で -15 です。これらの値は HEAD で変わりえます。再現はチェックアウトから上記コマンドを実行します。`--out` と `--json` は対象リポジトリ（ここでは本リポジトリ）の外を指す必要があります。スコアを上げるための spec は追加していません。

After の数値の作り方は [docs/treatment-loop-notes.md](./docs/treatment-loop-notes.md) を参照してください。

## 開発方法

このプロジェクトはすべてスマートフォンだけで開発しています。Kiro Web セッションが変更を作り、私が PR をレビューしてマージします。PR を経ない変更はありません。

全 PR で CI が走ります: lint、format チェック、typecheck（UI と core）、テスト、build、オフラインのスナップショット検証（`npm run verify:snapshot`: 絶対パスなし、生成データの整合、エンジンの鮮度）、コミット済み `ui/dist` と新規ビルドの照合、ワークフローに対する zizmor。GitHub Actions はコミット SHA で固定しています。

依存ポリシー:

- 正確なバージョン固定（`save-exact=true`）。
- 公開から 7 日未満のバージョンは使わない（`min-release-age=7`）。
- インストールスクリプトを無効化（`ignore-scripts=true`。対象コピーへのインストールも `--ignore-scripts`）。
- `package-lock.json` をコミット。CI は `npm ci` と `npm audit signatures` を実行。

Claude Code による自動レビューのワークフロー（`.github/workflows/claude-review.yml`）の現状は[既知の問題](#既知の問題)を参照してください。メンテナがすべての PR をレビューします。

## 既知の限界

- 自己診断では要件軸が低く（60）、本リポジトリに spec がないためです。2026-11-13 に commit `c1eeb98` で実測した値は、規約 85 / 要件 60 / ハーネス 100 / テスト基盤 100 / レビュー 100（verdict: partial）です。HEAD では値が変わりうります。フルハッシュと再現方法は[実測結果](#実測結果)を参照してください。
- 導入可否の判定は暫定（基準 AI-DLC 2.11.4、導入先ハーネス kiro）です。評価は静的解析のみで、対象の build/test は実行しません（未知のリポジトリのコードを実行しないため）。ただし治療では、使い捨てのコピーの中に限り、スクリプト無効のインストール・build・test を実行します。
- 治療は決定的な 2 種のみです。意味的な修正（例: spec にあるのにコードにない検索仕様の実装）は対象外です。
- LLM による意味診断、spec の自動再生成、巡回 Bot は存在しません（MVP から切り落としました）。
- ダッシュボードの承認は Kiro Crew Gateway に配線済みです。データセット切替の **Live session** エントリから、パネルに入力した患者パスを対象に、wall-doctor diagnostician が実行するセッションを開始します。セッションの導入診断（`WALL_DOCTOR_DIAGNOSIS`、暫定・静的評価）をライブエントリとして表示し、承認待ちのツールアクションを示し、Approve / Reject をセッションの承認ルートへ送ります。ページから承認できるのは固定された 2 つの treat コマンドだけです。アプリは `permissions.sessionApproval` を宣言しており、ページ側の判断を受け付けるにはオーナーがアプリのページで **Enable and allow chat control** を押す必要があります。この権限はアプリトークン全体に対するものです。Gateway はアプリが自分のセッションの承認を判断することを許可し、固定された 2 つの treat コマンドへの制限は Gateway ではなくこのダッシュボード UI が行います。ページ上の「Live」は、結果行または診断行がセッション履歴のツール出力行（role が `tool` / `tool_result`、または `meta.output`）で見つかったという意味です。その行が Wall Doctor CLI から出たことの証明ではありません。Crew 0.13.0 がツール出力をどの行形式で返すかは実機での再確認の対象です。セッション開始・実行・コピー内への限定は Crew 0.13.0 で確認済みです。ページ側の承認カード（Issue #72）とページ再マウント後の再接続（Issue #71）は実機での再確認待ちです。ページはセッションのプロンプトを `POST /api/chat?ws=1`（JSON の受領応答。素のルートはターン終了までストリームし続けます）で送り、スロットが作られた時点でそのセッションに結び付きます。マウント時には保存した記録から、記録がなければ Gateway のセッション一覧から自分のセッションを拾い直します。対象は、履歴にこのページ自身のプロンプトを持つ最新の `wall-doctor-live-*` セッションで、3 つのパスはそのプロンプトから読み戻します。セッションに結び付いている間は Start を押せません。**Discard live result** はライブエントリと保存した記録だけを消し、再マウント時にそのセッションを拾い直さないようにします（患者リポジトリ・コピー・Crew セッションには触れません）。Gateway に接続できない環境では、組み込みデモは「Local display (Gateway not connected)」と表示したローカル状態の表示に戻り、何も実行しません。CLI は引き続き明示的な `--approve` フラグを使います。
- 重大度の閾値は初期値で、試した対象と異なるリポジトリでは誤検知・見逃しが起こりえます。私の知る限り、上記のフィクスチャとサンプル以外では検証していません。

## ライセンス

[MIT License](./LICENSE)
