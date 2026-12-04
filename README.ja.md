# AI-DLC Wall Doctor

[![CI](https://github.com/k0m0ri/kiro-crew-aidlc-wall-doctor/actions/workflows/ci.yml/badge.svg)](https://github.com/k0m0ri/kiro-crew-aidlc-wall-doctor/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> **このプロジェクトは AI-DLC v2 を導入すべきか。導入する前に何をしなければならないか。** Wall Doctor は既存プロジェクトのハーネス（Kiro SDD の spec、独自 steering、カスタムエージェント）を読み取り、導入障壁を測り、障壁そのものから導入可否を導き、資産ごとに次のアクションを示します。

Kiro Crew アプリ。Kiroween 2026 応募作品（カテゴリ: Resurrection）。蘇生する対象はプロジェクトではなく、時代遅れになった開発ハーネスです。AI-DLC v2（[awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows)）へ進化させることで蘇らせます。例は `dead-link-cli` です。その steering は Node 16・CommonJS・Jest のままで、コードは Node ≥20・ESM・Vitest に移っていました。エージェントに嘘をつくハーネスは、死んだハーネスです。Wall Doctor はその食い違いを測り、コピーの中で治療し、コピーで build と test を確かめ、両方が exit 0 のときだけ `Revival verified` と報告します。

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

1. **障壁検出** — 対象リポジトリに対する静的・読み取り専用のチェック。要件・spec（R1–R5）、steering とルート直下の `CLAUDE.md` / `AGENTS.md` の規約（C1–C4）、エージェントハーネス（H1–H5。`.kiro/agents` の JSON と Markdown（front matter）のエージェント定義を階層を問わず、Crew の `app.json` が宣言するエージェント定義も含む。ほかにフック、MCP 設定、deny ルール）、アーキテクチャ（A1–A4）。すべての所見に重大度と根拠（ファイルパスと抜粋）が付きます。所見が導入障壁の元になります。
2. **導入可否の判定** — スコアではなく、障壁の種類から導きます: 導入可能 / 条件付き可能 / まだ無理 / 判定不能。既存資産はそれぞれ分類され（そのまま載る / 変換すれば載る / memory層へ移す / KBへ退避（参照のみ） / 手作業 / 破棄）、次のアクションが付きます。旧来の 5 軸スコアも引き続き計算しますが、参考セクションとしてのみ表示します。
3. **治療** — 決定的な障壁除去の処置 2 種のみ: `fix-rename-miss`（`tsc` を壊す中途半端なリネームを修正）と `rewrite-steering-tech`（リポジトリから実測した事実で `.kiro/steering/tech.md` を書き換え、既存のルール行は保持）。承認が必須で、適用はコピーに対してのみ。
4. **実測検証** — 治療後のコピーの中で build / test / 再診断 / 再評価を実行し、Before/After を並べて表示します。示すのは投影値ではなく、実測した障壁の変化です。レポートは `Revival verified` か `Revival NOT verified` で終わります（build と test がともに exit 0 の場合のみ verified）。
5. **Crew ダッシュボード** — **Recorded result** のプルダウン 1 つに 3 つのグループがあります: 下記の組み込みデータセット、診断を取り込んだインポート済みプロジェクト、**Bot check-ins**。データセットの画面は、何が導入を止めるか、各資産がどうなるか、何を試せるか、効いたかに答え、その後に旧来のスコアを参考セクションとして表示します。その下の **Harness observation (recorded experiment)** セクションは、記録済みの実験を 1 件表示します。おもちゃのプロジェクトのハーネスに固定したルール、その後に生成されたコードを決定的なチェッカーで測った結果、記録された判定で、判定は記録のまま表示し、ここで再計算はしません。**Copy as Markdown** と **Download .md** で、データセットの画面またはライブエントリを書き出せます。ヘッダーには **Standard / Halloween** のテーマ切り替えがあります（[テーマ](#テーマ) 参照）。
6. **ライブセッションとリポジトリのインポート** — **Live session** パネルは Kiro Crew Gateway 経由で wall-doctor diagnostician が実行するセッションを開始し、その診断をライブエントリとして表示し、セッションの承認をパネル上で判断します。リポジトリは URL からインポートできます。Wall Doctor のインポート領域へのシャロークローンで、クローンは読み取るだけです。インポート済みプロジェクトの診断を取り込むと、記録済みの結果としてプルダウンに加わります。インポート済みプロジェクトは確認の手順を経てページから削除（Delete）できます。Delete は Crew ホスト上のクローン、Bot のチェックイン記録、Bot の見守り登録を削除し、ダッシュボード上の項目も削除します。元のリポジトリには触れません。
7. **Bot の見守り** — インポート済みプロジェクトの診断を取り込んだ後、ページが **Register for Bot watch** を提示します。見守り対象のプロジェクトには wall-doctor Bot が週次で読み取り専用のチェックインを行い、Crew ホスト上のチェックイン受け箱にプロジェクトごとに 1 件の記録を書きます。**Check for Bot results** は受け箱を一覧してダッシュボードの台帳に記録を加え、記録は **Bot check-ins** の下に、プロジェクトごとの履歴（日付と判定。どれも読み取り専用で開く）とともに表示されます。履歴の上には「Rules since observation start」の行があり、観察開始（ルールファイルを記録した最初のチェックイン）以降にチェックイン間で追加・変更・削除された steering、`CLAUDE.md`、`AGENTS.md` のファイルを、その変化を最初に示したチェックインとともに挙げます。示すのは差分だけで、ルールの良し悪しは判断しません。インポート済みプロジェクトはそれぞれ見守りから外し（オプトアウト）、また戻せます。

ライブセッションが実行するシェルコマンドは、すべて人間の承認を待ちます。ページが Approve を出すのは、ページ自身が依頼した固定の Wall Doctor コマンドだけです: treat のドライランと適用、`import-repo`、`list-imports`、`list-checkins`、`watch list`、`watch add`、`watch set`、`remove-import`。依頼は固定コマンドと引数単位で一致しなければならず（チェックアウトのディレクトリ、パス、治療 id、実行ごとの nonce）、それ以外は却下しかできません。`record-checkin`（Bot 自身のコマンド）と `watch remove`（ホストの CLI のみ）は、ページからは決して承認できません。

判定はすべて**暫定（provisional）**です。AI-DLC 2.11.4 を基準、導入先ハーネスを kiro とした静的評価です。診断のために対象のコード・build・test は実行せず、AI-DLC 自体も走らせていません（治療ステップでは、使い捨てのコピーの中に限り、スクリプト無効のインストール・build・test を実行します）。

### テーマ

既定は Halloween（「Witch Purple」）テーマです。ホストのライト／ダークにかかわらずページ全体を独自の濃い紫の面で描き、状態を表す色（semantic colours）は意味を保ったまま（緑・琥珀・赤・青・灰）暗い面用の色になります。ヘッダーの切り替えで Standard テーマにもできます。

## データセット

データセットは 5 件です。記録済みの実行が 4 件と、同梱の健全フィクスチャです。判定はすべて同じではありません。健全フィクスチャはそのままで導入可能、劣化サンプルと実在リポジトリは条件付き可能で、それぞれ障壁が名指しされています。治療は 1 件がエンドツーエンドで verified、もう 1 件は正直に verified ではありません。

| データセット                       | 種別                                 | 判定（暫定） | 障壁               | 治療記録                       |
| ---------------------------------- | ------------------------------------ | ------------ | ------------------ | ------------------------------ |
| `dead-link-cli`                    | 作者のサンプル（ハーネス劣化）       | 条件付き可能 | 4                  | あり: **Revival verified**     |
| `dead-memo-cli`                    | 作者のサンプル（ハーネス劣化）       | 条件付き可能 | 4                  | あり: **Revival NOT verified** |
| Third-party dataset A              | 実在リポジトリ（読み取り専用の診断） | 条件付き可能 | 2                  | なし                           |
| Third-party dataset B              | 実在リポジトリ（読み取り専用の診断） | 条件付き可能 | 1                  | なし                           |
| `healthy-mini`（同梱フィクスチャ） | 健全な対照                           | **導入可能** | 導入を止めるもの 0 | なし                           |

Third-party dataset A と B は第三者の実在の Kiro プロジェクトで、記録したコミット時点で読み取り専用で診断し、結果をそれらのリポジトリへ送ったことはありません。うち 1 件にライセンスがないため、名前は伏せています。

## 実測結果

- **`dead-link-cli` での治療（記録済み）:** コピーの中で治療 t1 + t2 を適用した後、C2 障壁は 3 → 0、C3 障壁は 1 → 0（合計 4 → 0）になり、build と test が通りました: **Revival verified**。One of the four barriers was a human-decision item (C3: a dangling path reference in .kiro/steering/tech.md). It no longer registers because the treatment rewrote the file that held the line; whether the reference now points to the right place is unverified.
- **`dead-memo-cli` での治療（記録済み）:** 治療後のコピーの再診断では障壁は除去されていましたが、build と test がともに exit 0 にはならなかったため、結果は **Revival NOT verified** です。丸めずにそのまま報告しています。
- **実機でのライブセッション（Kiro Crew 0.13.0、2026-11-22）:** パネルだけで完結する一連の実行が通りました。パネルで diagnostician のドライランと治療 t1 を承認し、治療はコピーの中でだけ実行され、結果は実測のライブエントリとして記録され、患者リポジトリに変更がないことを確認しました。2 つ目のセッションのドライランはパネルで却下し、実行されませんでした。
- **報告した所見の再検証:** 所見 152 件中 152 件（引用した根拠 481 件）を、記録したコミット時点の対象リポジトリと照合して再検証し、矛盾は 0 件でした。これは precision（報告したものが正しいか）の証拠で、recall ではありません。ツールが見逃したかもしれない障壁は、別途数え上げていません。再検証はメンテナ自身が行ったもので、独立した第三者によるものではありません。
- **誤検知の対照:** 健全フィクスチャ（`fixtures/healthy-mini`）では最重大度の所見が出ず、判定は導入可能です。
- **実在リポジトリの実行で見つかった採点の不具合:** 28 spec の実在リポジトリを評価したところ、同一チェックの所見が累積して 1 つの軸が 0 になりました。現在は軸内で同一チェックIDごとに減点に上限があります（[docs/harness-evaluation-notes.md](./docs/harness-evaluation-notes.md) 参照）。
- **本リポジトリ自身の自己診断:** 2026-11-22、commit `1edebe9`（エンジン commit `14dbb02`）で `npm run evaluate -- . --json <リポジトリ外>/self.json` により実測。本リポジトリには spec が 1 つ（`.kiro/specs/harness-observation/`）あり、requirements・design・tasks が揃っているため、R1 は spec ドキュメントありと報告します。Wall Doctor 自身に対して要件の所見が 2 件発火します: R2（最重大度: その spec の `requirements.md` に例外/異常系・非機能・受け入れ条件の見出しがない）と R4（兆候: `tasks.md` のタスク 7 件中 7 件が未チェック）。R5 は比較する材料がありません（requirements と design に一致方式の記述がない）。どちらの所見も導入障壁には数えません。既存の spec は参照のみとして KB へ移るためです。導入可否は導入可能（暫定）、障壁 0 件（自動で直せるもの 0 / 人の作業が必要なもの 0）、対象固有の未確認 0 件、加えて判定に影響しない lint フックについてのツール側の未確認の注記が 2 件。参考としての旧来の軸スコアは、規約 100 / 要件 45 / ハーネス 100 / テスト基盤 100 / レビュー 100 です。この節を書き直した変更では、spec のタスク 7 件のチェックボックスも付けました（7 件とも実装済みでした）。その変更後のツリーで同じエンジンで再実行すると、R4 は全 7 タスク完了（情報）、要件のスコアは 60 になり、R2、判定、障壁の件数、未確認の件数は上記のままです。

After の数値の作り方は [docs/treatment-loop-notes.md](./docs/treatment-loop-notes.md) を参照してください。

## Crew アプリと Bot

アプリを有効化すると、`diagnostician` エージェントと diagnosis スキルが自動で登録されます。手で作る Bot `wall-doctor` がこれを操作します。診断は読み取り専用で、治療は別途、人間が承認した後に、コピーの中でだけ行われます。セットアップは約 3 分で、重要な手順が 1 つあります。新規 Bot は 39 件すべての自動承認がオンの状態で始まり、これを手でオフにする必要があります。Crew はアプリにも共有ファイルにもこの設定を許しません。手順の全体: [docs/bot-setup.md](./docs/bot-setup.md)。

実機で確認済み（Kiro Crew 0.13.0、2026-11-21）: 自動承認 0/39 で Bot を作成し、`dead-memo-cli` の読み取り専用の診断を完了し、その判定はダッシュボードの判定と一致しました。

**Bot の見守りとチェックイン受け箱。** Bot は見守り登録簿（Crew ホスト上の `~/.wall-doctor/watch.json`）に対する週次のチェックインも行います。登録簿はダッシュボードが固定コマンド（Register for Bot watch、オプトアウト / オプトイン、Delete）で書き、Bot は読むだけです。見守り対象のプロジェクトごとに Bot は `npm run record-checkin` を実行し、プロジェクトを読み取り専用で評価して、チェックイン受け箱（`~/.wall-doctor/checkins/`）に 1 件の記録を書きます。チェックインの実行経路は 2 つあります。Bot のスレッドで自分で始めた場合、各 `record-checkin` は手で承認し、見守り対象 1 件につき 1 回の承認です。オーナーが作成した週次スケジュールで実行される場合、そのスケジュールの Approval は Auto-approve に設定されているため、コマンドは承認待ちなしで実行され、記録は受け箱に入ります。記録がダッシュボードに入るのは Check for Bot results を実行したときだけです。Bot 自体の自動承認はオフ（0/39）のままです。Bot の役割（charter）は読み取り専用です。対象を変更せず、治療をせず、結果をどこにも送りません。スケジュールの設定（Auto-approve 付きの 7 日間隔スケジュール 1 件。Heartbeat はオフのまま）は [docs/bot-setup.md](./docs/bot-setup.md) の手順 4 を参照してください。治療はダッシュボードの Live session パネルからだけ、人間が承認した後に、コピーの中でだけ実行されます。ダッシュボードでは **Check for Bot results** が受け箱を一覧し（承認カード 1 枚）、記録をダッシュボードの台帳に加え、記録は **Bot check-ins** の下に表示されます。オプトアウトしたプロジェクトは見守りをオフにして登録簿に残ります。Delete は見守り登録も削除します。設計と制限: [docs/bot-watch-notes.md](./docs/bot-watch-notes.md)。

実機で確認済み（2026-11-23）: Bot のチェックイン結果のダッシュボードへの取り込みと、プロジェクトの Bot 見守りへの登録。実機で未確認: エージェントの許可コマンドを直した後の、Delete の連鎖削除（クローン、チェックイン記録、見守り登録）の再テスト。

## Kiro の使い方

要約です。詳細は英語版の [How Kiro was used](./README.md#how-kiro-was-used) を参照してください。

- **Spec 駆動:** `.kiro/specs/harness-observation/`（requirements / design / tasks）。
- **Steering:** `.kiro/steering/` の `product.md`、`tech.md`、`structure.md`、`development-rules.md`。
- **Hook:** `.kiro/hooks/lint.json`（`PostToolUse` で `npm run lint`）。
- **Kiro Crew App Kit:** `app.json` の agents（`diagnostician`）と skills（`diagnosis`）、Gateway の `sessionApproval`、ダッシュボード UI。
- **Kiro Crew Bot:** `wall-doctor`。読み取り専用の週次チェックインを行います。Bot 自体の自動承認はオフのままで、Auto-approve に設定するのはオーナーが作成した週次スケジュールだけです（[Crew アプリと Bot](#crew-アプリと-bot) 参照）。
- **Kiro Web:** 変更はスマートフォンから Kiro Web セッションで作り、PR でレビューします（[開発方法](#開発方法) 参照）。

## 開発方法

このプロジェクトはすべてスマートフォンだけで開発しています。Kiro Web セッションが変更を作り、メンテナがマージ前にすべての PR を生差分と照合してレビューします。PR を経ない変更はありません。

全 PR で CI が走ります: lint、format チェック、typecheck（UI と core）、テスト、build、オフラインのスナップショット検証（`npm run verify:snapshot`: 絶対パスなし、生成データの整合、エンジンの鮮度）、コミット済み `ui/dist` と新規ビルドの照合、ワークフローに対する zizmor。GitHub Actions はコミット SHA で固定しています。PR では Claude Code による自動レビューも走ります。その指摘は手がかりとして扱い、対応する前に生差分と照合して確かめます。

テスト（`npm test`）: 1028 tests (1026 pass, 2 skipped) at `381ba3d`。

`verify:snapshot` が確かめるのは内部の整合性（絶対パスなし、生成データの一致、エンジンの鮮度）で、再計測ではありません。第三者データセットは名前とコミットを伏せているため、再計測はメンテナの手元のコピーからしかできません。

依存ポリシー:

- 正確なバージョン固定（`save-exact=true`）。
- 公開から 7 日未満のバージョンは使わない（`min-release-age=7`）。
- インストールスクリプトを無効化（`ignore-scripts=true`。対象コピーへのインストールも `--ignore-scripts`）。
- `package-lock.json` をコミット。CI は `npm ci` でインストールし、`npm audit signatures` で署名を検証。

## 既知の限界

- 導入可否の判定は暫定（基準 AI-DLC 2.11.4、導入先ハーネス kiro）です。評価は静的解析のみで、未知のリポジトリのコードは実行しません。
- 治療は決定的な 2 種のみです。意味的な修正（例: spec にあるのにコードにない検索仕様の実装）は対象外です。
- LLM による意味診断と spec の自動再生成は存在しません。MVP から切り落としました。
- Bot の見守りは読み取り専用の週次チェックインで、手を下す巡回ではありません。診断を記録するだけで、治療はしません。スケジュールは Auto-approve 付きの 7 日間隔スケジュール 1 件として設定済みで、2026-12-05 に実機で無人完了を確認しました（スリープ後のキャッチアップは実機テスト未実施）。これとは別に、Delete の連鎖削除は実機での再テストが残っています（[Crew アプリと Bot](#crew-アプリと-bot) 参照）。
- パネルから承認できるのは [できること](#できること) に挙げた固定の Wall Doctor コマンドだけで、この制限はこのダッシュボードの UI が行っています。Gateway の権限そのもの（`permissions.sessionApproval`、オーナーが有効化）は、アプリ自身のセッション全体に及びます。ページ上の「live」の意味と、結び付け・再発見の設計は [docs/live-session-notes.md](./docs/live-session-notes.md) にまとめています。
- 重大度の閾値は初期値で、試した対象と異なるリポジトリでは誤検知・見逃しが起こりえます。これまでの検証は上記のフィクスチャとサンプルプロジェクトに限られます。
- 本リポジトリ自身の spec に対して、自己診断で R2（最重大度）が発火します。タスクのチェックボックスを付けるまでは R4（兆候）も発火していました。どちらも導入障壁ではなく所見として報告されるため、自己診断の判定は障壁 0 件で導入可能です。これらの所見は隠さずに報告しています。

## ライセンス

[MIT License](./LICENSE)
