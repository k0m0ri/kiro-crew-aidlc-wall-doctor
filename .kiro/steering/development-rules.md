# Development Rules (apply to every session)

- **NEVER commit or push secrets** (API keys, tokens, passwords, credentials). Reference secrets only via environment variables.
- Work through pull requests; **never push directly to `main`**.
- Keep PRs small and focused.
- Submission-facing documents (README, Devpost text) are written in **English**. Internal memos (`docs/`) may be Japanese.
- Before finishing, state **which files changed** and **how the change was verified**.
- Work is **not complete until `npm run lint` and `npm run format:check` pass**.

## レビュー体制

PR のレビューは2段構えとする。

1. Claude Code 自動レビュー（GitHub Actions）が PR 作成時に自動で走る。
2. Muse が差分をレビューする。このとき自動レビューの指摘も、生の差分・実ファイルで裏取りしてから採否を判断する（指摘を鵜呑みにしない）。

マージ条件は、CI がグリーンであることと、Muse のレビューを通過すること。最終承認（提出・公開などの節目）はユーザーが行う。
