# ESLint + Prettier 導入と lint フック 実装メモ

## 導入ツールとバージョン（7日ルールの根拠）

基準日: サンドボックスの `date` = **2026-11-10 23:41 UTC**。カットオフ = 2026-11-03（これ以前に公開された版のみ採用）。
サンドボックスの npm 11.4.2 は `.npmrc` の `min-release-age=7` を強制しない（"Unknown project config" 警告が出る）ため、`npm view <pkg> time --json` で公開日を手動確認した。全て exact pin（`^` なし）、`ignore-scripts=true` のままインストール。

| パッケージ | 採用版 | 公開日 (UTC) | 備考 |
| --- | --- | --- | --- |
| eslint | 10.14.0 | 2026-10-30T14:12:27Z | 最新安定版 |
| typescript-eslint | 8.72.1 | 2026-10-26T17:09:43Z | 最新の 8.72.2 は 2026-11-09 公開で7日未満のため1つ下げた |
| eslint-config-prettier | 10.1.8 | 2025-07-18T18:40:08Z | 最新安定版 |
| eslint-plugin-react-hooks | 7.1.1 | 2026-04-17T18:03:19Z | 最新安定版（`latest` タグ） |
| prettier | 3.9.10 | 2026-10-10T08:35:28Z | 最新安定版 |
| typescript（npm alias → `@typescript/typescript6`） | 6.0.2 | 2026-07-06T18:06:47Z | 下記「TypeScript 7 との互換」参照。内部依存 `@typescript/old` → typescript 6.0.3（2026-04-16T23:38:27Z） |
| @typescript/native（npm alias → `typescript`） | 7.0.2 | 既存 | 既存の TS 7.0.2 をそのまま利用（`tsc` は 7.0.2） |

### 推移的依存も7日ルール内に収めた
最初の `npm install` では推移的依存のうち @babel/*（7.29.13, 2026-11-04 公開、react-hooks プラグイン経由）、@eslint-community/regexpp 4.12.3（11-08）、caniuse-lite（11-06）、electron-to-chromium（11-10）が7日未満だった。
そこで lockfile を元に戻し `npm install --before=2026-11-03T23:59:59Z` で解決し直した。結果、lockfile の全 206 パッケージの公開日を `npm view` で確認し、最も新しいのは electron-to-chromium 1.5.475（2026-11-03T23:04:56Z = 基準時刻の7日以上前）。既存の依存（vite / react 等）のバージョンは変えていない。

### TypeScript 7 との互換（peer 衝突の扱い）
- typescript-eslint 8.72.x の peer は `typescript >=4.8.4 <6.1.0`。TypeScript 7.0 はコンパイラ API を持たないため、`typescript-eslint` は TS 7 を検出すると起動時にエラーで止まる（"typescript-eslint does not support TS 7.0"）。最新の 8.72.2 も同じ peer。
- `--force` / `--legacy-peer-deps` は使っていない。代わりに [TypeScript 7.0 の公式アナウンス](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)の「Running Side-by-Side with TypeScript 6.0」に従い npm alias を使った:
  - `"typescript": "npm:@typescript/typescript6@6.0.2"`（typescript-eslint が `require("typescript")` で TS 6 API を使う）
  - `"@typescript/native": "npm:typescript@7.0.2"`（`node_modules/.bin/tsc` は 7.0.2。`npx tsc -v` → `Version 7.0.2` を確認）
- 既存スクリプト（`typecheck` / `typecheck:core` / `build`）は変更なしで引き続き TS 7.0.2 の `tsc` で動く。TS 6 は lint 用の型解析 API としてのみ使われる。
- typescript-eslint が TS 7.1 の新 API に対応したら alias を外して `typescript` を TS 7 に戻す（追跡: [typescript-eslint#10940](https://github.com/typescript-eslint/typescript-eslint/issues/10940)）。

## 設定の要約
- `eslint.config.mjs`（flat config）
  - ignores: `node_modules`, `ui/dist`, `fixtures/**`（fixtures は診断対象のサンプルでアプリコードではない）
  - `core/**/*.ts`, `ui/src/**/*.{ts,tsx}` に `tseslint.configs.recommended`
  - `ui/src/**/*.{ts,tsx}` に `reactHooks.configs.flat.recommended`
  - 最後に `eslint-config-prettier`
  - ルールの個別調整はなし
- Prettier: デフォルト設定（設定ファイルなし）。`.prettierignore` = `node_modules`, `ui/dist`, `package-lock.json`, `fixtures/**`。
- `package.json` scripts に追加（既存スクリプトは変更なし）:
  - `lint`: `eslint .`
  - `format`: `prettier --write "core/**/*.ts" "ui/src/**/*.{ts,tsx}" "*.mjs" "*.json"`
  - `format:check`: 同じ対象に `--check`
  - Markdown は対象外（この PR では docs を整形しない）

## 検出・修正した違反
- ESLint: 20 ファイルを lint、**違反 0 件**（ルール調整も不要）。
- Prettier: 対象 22 ファイル中 **16 ファイルが未整形** → `npm run format`（`prettier --write`）で整形した。整形のみで動作は変わらない（テスト 62 件すべて pass）。
  - 整形したファイル: `core/checks.test.ts`, `core/checks/{conventions,harness,requirements}.ts`, `core/{cli,evaluate-cli,evaluate-report,evaluation,evaluation.test,fixture.test,repo,report,run,test-helpers}.ts`, `ui/src/App.tsx`, `ui/src/kirocrew-app-sdk.d.ts`
  - 手作業による修正はなし。

## フック: `.kiro/hooks/lint.json`
```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "lint-after-edit",
      "trigger": "PostToolUse",
      "action": { "type": "command", "command": "npm run lint" }
    }
  ]
}
```
- v1 スタンドアロンフックのスキーマ。`PostToolUse` で、matcher なし（ツール使用が終わるたびに実行。リポジトリ全体の lint でも数秒で終わる規模）。
- JSON にはコメントを書けないので、説明はこのメモに書いた。
- 本リポジトリ自身の診断（`npm run diagnose -- .`）でも H3「フック定義 1 件はv1スキーマ+標準トリガーに沿っている」と判定された。
- **制約**: フックは Kiro Web のセッションでは実行されない。そのため Web 主体のワークフローでは、steering ルール（`development-rules.md` に追加した「`npm run lint` と `npm run format:check` が通るまで完了ではない」）と PR レビューでゲートを担保する。このフックが lint を強制するのは、ローカルの CLI / IDE / Crew セッションの場合。

## Steering
`.kiro/steering/development-rules.md` に1行追加: 「Work is **not complete until `npm run lint` and `npm run format:check` pass**.」（既存ルールと同じ英語・太字キーフレーズ形式）

## ゲート結果（全て exit 0）
| コマンド | 結果 |
| --- | --- |
| `npm test` | pass（tests 62 / pass 62 / fail 0） |
| `npm run typecheck:core` | pass |
| `npm run typecheck` | pass |
| `npm run build` | pass（`ui/dist/index.mjs` 1.58 kB） |
| `npm run lint` | pass（違反 0） |
| `npm run format:check` | pass |
