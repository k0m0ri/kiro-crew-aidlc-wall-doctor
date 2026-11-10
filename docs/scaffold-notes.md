# スキャフォールドメモ

Kiro Crew App の最小スケルトン。診断ロジックはまだ無い。

## ローカルでの動かし方

```bash
npm ci                      # .npmrc により ignore-scripts / save-exact が有効
npm run build               # 型チェック + ui/dist/index.mjs を生成（dist はコミット対象）
kirocrew app install "$(pwd)"
kirocrew app enable kiro-crew-aidlc-wall-doctor   # 事前にアプリの trust が必要
kirocrew app dev kiro-crew-aidlc-wall-doctor      # dev モード（ui/ の変更でホットリロード）
```

UI を変更したら `npm run build` で `ui/dist` を再生成してコミットする（tech.md）。

## プレースホルダー / 実装済み

| 項目 | 状態 |
| --- | --- |
| `app.json`（エージェント1・UI ページ1） | 実体（permissions は空。API 連携時に追加） |
| `agents/diagnostician.json` | 実体の定義だが、プロンプトは最小限。tools は読み取り専用（read/grep/glob）。steering は `resources` で明示ロード |
| `skills/diagnosis/SKILL.md` | プレースホルダー（概要のみ） |
| UI ヘッダーの対象リポ名 | プレースホルダー（`<target-repo>`） |
| 軸別カード3枚 / ハーネス評価パネル | 空のプレースホルダー |
| Approve / Reject ボタン | 無効化された inert プレースホルダー（`approveAction` / `rejectAction` 連携は TODO） |
| `ui/src/kirocrew-app-sdk.d.ts` | 手書きの最小型定義。ホスト提供の `/vendor/kirocrew-app-sdk.d.ts` に置き換える TODO |

## 補足

- `@kirocrew/app-sdk` は npm に存在せず、ダッシュボードが実行時に提供する。そのため `package.json` の依存には含めず、vite の external にしている。React も同様に external（ホストの React を共有）。
- `react` / `react-dom` は型・ビルド用に devDependencies として固定している。
- npm 11.4.2 は `min-release-age` を認識しない（警告が出る）ため、`npm install --before=2026-11-03` で解決し、lock 内の全68パッケージの公開日が7日以上前であることを `npm view <pkg> time` で個別確認した。依存追加時も同様に確認すること。

## ビルドの検証

- `npm run build`（`tsc --noEmit` → `vite build`）が成功し、`ui/dist/index.mjs` が生成されることを確認。
- 生成物が `@kirocrew/app-sdk/ui` と `react/jsx-runtime` を external として import していることを確認。
- `package.json` に `^` / `~` が無いこと、JSON の構文が正しいことを確認。
- 未検証: `kirocrew` CLI でのインストール／実機ダッシュボードでの表示（この環境に CLI が無い）。
