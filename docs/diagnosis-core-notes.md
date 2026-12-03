# 診断コア（静的チェック + レポート）実装メモ

対象: `core/`（TypeScript / Node）。LLM判定・UI連携・治療適用は含まない（チェックとレポートのみ）。

## 使い方

```bash
npm ci
npm run diagnose -- <targetRepoPath> [--out <reportPath>]
npm run typecheck:core     # core/ の型チェック
npm test                   # node:test（core/**/*.test.ts）
```

- Node >= 22.18.0 が必要（TypeScript を型ストリップで直接実行する。ビルド工程・追加ランタイム依存なし）。
- 終了コード: `0` = チェック実行完了（所見はデータであり失敗ではない）/ `2` = 使い方エラー / `1` = 入出力エラー（対象が読めない・レポート書き込み失敗）。
- `--out` 無し: サマリを標準出力へ。`--out` 有り: Markdownレポートも書き出す。

## 読み取り専用の担保

- 対象リポジトリへのアクセスは `core/repo.ts` に集約。`existsSync / readdirSync / readFileSync / statSync` のみ import（書き込み系APIは対象に対して使わない）。
- 「対象の状態」は `git` コマンドを実行せず `.git/HEAD` 等を読むだけ（index更新等の副作用を避ける）。
- `--out` が対象リポジトリ内（symlink解決後）を指す場合は書き込まずに終了コード2で拒否。
- テストで、CLI実行前後のフィクスチャ内容ハッシュが一致することを確認。

## チェックごとの実装

重大度: `death-cause-likely`（死因濃厚）/ `sign`（兆候）/ `info` / `no-material`（判定材料なし）。
全所見が axis / check id / severity / evidence（file, line, 値）/ チェックリスト上の意味（1文）を持つ。材料が無い項目は黙って落とさず `no-material` として出力し、レポートの「判定できなかった項目」に列挙する。

### 要件（`core/checks/requirements.ts`）

| ID | 内容 | 重大度の決め方 |
| --- | --- | --- |
| R1 | `.kiro/specs/*/` の requirements / design / tasks の有無を spec ごとに報告。ルート直下の `requirements*.md` / `prd*.md` / `spec*.md` も検出 | spec も要件文書も無い=死因濃厚 / 一部欠け・ルート文書のみ=兆候 / 揃い=info |
| R2 | requirements.md（とルート要件文書）の見出し（`#` と単独太字行。コードフェンス内は除外）から 例外/異常系・非機能・受け入れ を検出 | 受け入れ条件なし=死因濃厚 / 他の欠け=兆候 |
| R3 | `.kiro/specs/**` と `.kiro/steering/**` の `.md` で `TBD` / `未定` / `要確認` を数え、ファイル・行番号（1ファイル10行まで）を報告 | 1件以上=兆候。`未定義` は誤検出防止のため除外 |
| R4 | tasks.md のチェックボックス（`[x]` 完了、`[ ]` `[-]` `[~]` は未完了）を集計。未完了タイトルを列挙。最終タスク（最上位レベルの最後の項目）の未完了は見出しに明記 | 未完了あり=兆候 |
| R5 | requirements.md と design.md の「一致」を含む行を抽出し、行内の一致方式語（部分/前方/後方/完全/中間/曖昧/正規表現 + 一致、英語の partial/prefix/exact match 等）の集合を比較。両方の該当行を引用 | 集合が異なる=死因濃厚 |

R5 の補足: 指示書は「行の集合」の比較だが、要件と設計は文言が必ず異なるため、**行から抽出した方式語の集合**を比較する実装にした（引用は元の行そのまま）。片方にしか方式の記述が無い場合は比較不能として `no-material`。

### 規約（`core/checks/conventions.ts`）

規約の対象集合（`conventionSources`）は `.kiro/steering/**/*.md` と、ルート直下の `CLAUDE.md` / `AGENTS.md`（空でないもの）。C1〜C4 はすべてこの集合を入口にする（Issue #47 論点2）。ネストした CLAUDE.md、`.claude/`、`.cursorrules`、`@path` インポートは辿らない。重みづけはしない。集合の定義は存在ベースの `ruleFileCandidates` 一つで、`conventionSources` はそれに「ルートファイルは空でないもの」という条件を足したもの（C チェックの挙動は変わらない）。check-in 記録の rules manifest（Issue #121、`docs/bot-watch-notes.md`）も同じ `ruleFileCandidates` を使う。

- 出自: 各所見の evidence の `file` が出自（steering のパス / `CLAUDE.md` / `AGENTS.md`）。タイトルの「steering」は、対象に root ファイルが含まれる場合だけ「steering / CLAUDE.md」のように出自を並べる。steering だけのリポジトリの出力は変わらない。
- 重複除去（`conventionLines`）: 行を正規化（リスト・引用・チェックボックス記号、連続空白、末尾の「.」「。」を除去。大文字小文字は区別する）し、CLAUDE.md / AGENTS.md の行が既出（steering か先の root ファイル）と同じなら新しい行として数えず、最初の出現に出自を足す。C2 は1所見に全出自を evidence として並べ（重複側には「…と同一の規則」の注記）、C3 は件数を1件とし、重複側の出自を evidence に残す。同じ CLAUDE.md / AGENTS.md の中で繰り返された行も1件に数える。steering 同士の重複は従来どおり除去しない（steering だけのリポジトリの件数を変えないため）。
- C1: steering はファイル名で、root ファイルは見出し（`#` 行、フェンス内は除く）を単語単位のより厳しいパターン（例: `Technical debt` は tech に数えない）で照合して product / tech / structure を判定する。root ファイルがある場合、3種すべて無くても死因濃厚にはしない（規約はあるので兆候）。
- 導入障壁: AGENTS.md は棚卸しで Codex の対象外資産なので、AGENTS.md を指す C2 / C3 は所見として報告するが障壁にはしない（`core/adoption.ts`）。CLAUDE.md を指すものは障壁になる（人判断）。治療は従来どおり steering の tech.md だけを書き換える。
- ハーネス評価のレビュー体制（`evaluation.ts`）、R3、`architecture.ts` の steering 参照は対象外のまま（`.kiro/steering` 固定）。

| ID | 内容 | 重大度 |
| --- | --- | --- |
| C1 | `.kiro/steering/` の有無と product / tech / structure（ファイル名の同義語: overview・stack・layout・architecture 等）の有無 | steering も root の規約ファイルも無し/steering だけで3種すべて無し=死因濃厚 / 一部欠け（root ファイルがあり3種すべて無しを含む）=兆候 |
| C2 | package.json（engines / type / devDependencies）と steering 本文を照合。(a) Node メジャー（engines → `.nvmrc` → `@types/node` の順で実態を採用。`>=N` は N 以上を許容）(b) CommonJS/ESM と `type`（否定表現を含む行は除外）(c) Jest/Vitest/Mocha と依存。矛盾ごとに steering 行と矛盾先ファイル/値を併記 | 矛盾=死因濃厚 / 矛盾なし=info（3プローブの状況を併記） |
| C3 | steering から path 風参照を抽出（バッククォート内は広く、地の文は末尾`/`または既知拡張子のみ。URL・ツリー罫線行・glob は接頭ディレクトリに縮約）し存在確認 | 欠落あり=兆候 |
| C4 | 規約ファイル（steering / CLAUDE.md / AGENTS.md）の非空行が10未満。steering は従来どおり1ファイルずつ判定する。ルートの CLAUDE.md / AGENTS.md は、集合内に非空行10以上のファイルが1つでもあれば参照用の短いファイル（「see .kiro/steering」「@AGENTS.md」など）として指摘しない（evidence に注記して残す） | 兆候 |

C2 の補足: package.json が無い、または規約ファイル（steering / CLAUDE.md / AGENTS.md）が1つも無い場合は `no-material`。tsconfig.json は存在有無を実態の注記に記載するのみ（判定には使っていない）。

### ハーネス（`core/checks/harness.ts`）

| ID | 内容 | 重大度 |
| --- | --- | --- |
| H1 | `.kiro/agents/*.json` の JSON parse | 失敗=死因濃厚 |
| H2 | `allowedTools` の `web_*`、`useLegacyMcpJson`、v2風トップレベルキー（`allowedTools` / `toolsSettings`）。いずれも「v3自動変換が警告を残しうるパターン」であり欠陥断定ではない旨を所見に明記。Markdown の front matter の legacy フィールド（`allowedTools` / `toolsSettings` / `useLegacyMcpJson`）も見る。`toolsSettings` は deny ルールを持つことがあり、V3 はこれを無視する（落ちると fail-open）ので、ほかの legacy フィールドとは別の所見にする（Issue #156、オーナー判断 option B）。JSON では allowedTools の info より一段上げる。Markdown では重大度はほかの legacy フィールドと同じ兆候にとどめる（PR #170 のオーナー判断）。Markdown の legacy フィールドを V3 がどう扱うか（フィールドだけ無視するか、定義ごと読まないか）は公式文書に記載が無く、所見の文言もそれ以上を言わない（タイトルで fail-open と断定しない） | web_* / useLegacyMcpJson=兆候 / JSON の v2キー: allowedTools=info・toolsSettings=兆候 / Markdown: allowedTools・useLegacyMcpJson・toolsSettings=兆候（toolsSettings は別所見） |
| H3 | `.kiro/hooks/*.json` を v1 スキーマ（`version:"v1"` + `hooks[]`、`name/trigger/matcher?/action`）で検査。PascalCase 標準トリガーはOK。camelCase別名（agentSpawn / userPromptSubmit / preToolUse / postToolUse / stop）は「legacy alias — migration recommended」（info、非発火とは断定しない）。旧IDEの `when.type`（fileEdited 等）・未知トリガー・`hooks` 配列なしは「legacy format / likely non-firing in the current schema」（兆候、実値を根拠に記載、候補のv1トリガーを併記）。`userTriggered` は「legacy, no v1 equivalent」（info） | 上記 |
| H4 | `.kiro/settings/*.json` の parse と `mcpServers.*.command` の実在確認。よく知られたランタイム（node, npx, npm, pnpm, yarn, bun, bunx, deno, python, python3, uv, uvx, pipx, docker）は除外。相対パスで存在しない=死因濃厚、PATH上の名前かもしれない未知コマンド・絶対パス（検証不能）=兆候。`url` 型・`disabled:true` は対象外 | 左記 |
| H5 | agent定義と settings 内の `deny`/`denied` を含むキー（再帰）を検索。空の配列/オブジェクトは未定義扱い。agent 定義のトップレベル `toolsSettings` の中の deny は数えるが、根拠に「V3 では無視され、`permissions.rules` の `effect: deny` に写るまで届かない」と注記し、見つかった deny がすべてそこにあるときは題名と detail でも明示する（Issue #171。重大度は info のまま、`toolsSettings` 自体は H2 が兆候） | どこにも無い=兆候 |

ハーネスの対象パスは指示書どおり `.kiro/agents` / `.kiro/hooks` / `.kiro/settings`。このリポジトリ自身の `agents/diagnostician.json`（App Kit のルート直下 `agents/`）は対象外のため、自己診断では H1〜H5 は `no-material` になる。

## レポート（`core/report.ts`）

死因診断レポート + 蘇生計画。ヘッダ（リポジトリ名・パス・診断日時・対象の状態）、総合判定（重大度別件数・死因候補の軸）、軸別セクション（該当あり/兆候あり/異常なし/材料なし）、判定できなかった項目、蘇生計画（所見の重大度順で上位1〜2件。規約→Steering再生成/更新、要件→spec再構築、ハーネス→v3/KAS互換への再設定）。蘇生計画は提案のみで、「未適用・人間の承認が必要」と明記する。

## 意図的に未実装

- LLM による判定パス（静的チェックで判断できない項目の判定）
- UI 連携（`ui/` は未変更。Approve/Reject との接続も未着手）
- 治療の適用（レポートは提案のみ。対象リポジトリへ一切書き込まない）
- ハーネス採点（チェックリスト第6章）
- 重大度の閾値は初期値。実リポジトリでの突き合わせ（dead-memo-cli のドライラン）後に調整する想定

## フィクスチャ

`fixtures/healthy-mini/`: package.json（ESM・engines `>=22.18.0`・Vitest）と矛盾しない steering 3本（各10行以上）、受け入れ条件ありでTBDなしのspec（requirements / design / tasks 全完了）、旧パターンなしのagent、v1スキーマのhook、`command: "node"` のMCP設定。死因濃厚の所見は0件。兆候は H5（deny未定義）の1件のみ。

## 検証結果（2026-11-10 実施）

- `npm run typecheck:core`: エラーなし
- `npm test`: 38 tests / 10 suites すべて pass
  - 健全フィクスチャ: 死因濃厚0件・判定材料なし0件・兆候は H5 のみ・全所見に根拠あり
  - 単体: R1〜R5、C1〜C4（C2 は (a)(b)(c) 各プローブ）、H1〜H5（R3 の件数/行番号/10行上限、C3 の欠落パス、H2 の `web_*`、H5 の deny 不在 を含む）
  - 病的リポジトリ（dead-memo-cli 風の仕込み）: R2 受け入れ条件なし / R3 TBD / R4 最終タスク未完 / R5 部分一致 vs 前方一致 / C1 structure欠落 / C2 Node 16・Jest / H2 web_*・useLegacyMcpJson / H3 fileEdited / H4 存在しないcommand / H5 deny無し をすべて検出
  - CLI スモーク: フィクスチャに対し終了コード0、レポート書き出し、実行前後でフィクスチャのハッシュ不変、使い方エラーは非0、対象内への `--out` は拒否
- `npm run build`: 成功（`ui/dist` に差分なし）
- 自己診断（`npm run diagnose -- .`）: 実行成功。R1 死因濃厚（このリポジトリに `.kiro/specs` が無い）、C4 兆候（development-rules.md が6行）、H1〜H5 は判定材料なし

## 依存関係の追加

- `@types/node@22.20.5`（devDependency、完全固定。2026-10-01 公開で7日ルールを満たす）。推移的依存 `undici-types@6.21.0`。
- `package.json` に `engines.node >= 22.18.0` とスクリプト（`diagnose` / `test` / `typecheck:core`）を追加。
