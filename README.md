# kiro-crew-aidlc-wall-doctor

> 放置されて動かなくなったプロジェクトに「死因診断」を行い、蘇らせる Kiro Crew Bot。

**Kiroween 2026 応募作品 — カテゴリ: Resurrection（復活）**

## 概要

誰にでも、途中で放置され、いつの間にか動かなくなったプロジェクトがあるはずです。
`kiro-crew-aidlc-wall-doctor` は、そうしたプロジェクトを **AI-DLC（AI-Driven Development Lifecycle）の実践** という観点から調べ、なぜ止まってしまったのかを **「死因診断」** します。
診断結果に基づいて、Steering や spec の再生成といった **「治療」** を行い、再び開発を進められる状態へ蘇らせます。

## 主な機能

### 1. 死因診断

プロジェクトの状態を AI-DLC の観点でチェックし、停滞の原因を洗い出します。

- コンテキストの欠落（Steering がない、または古い）
- 要件・設計・タスク（spec）の不在や陳腐化
- ビルド／テストが通らない、依存関係が壊れているなどの技術的な問題
- 開発の進め方（人と AI の協働の仕方）の断絶

### 2. 治療（蘇生）

診断結果に応じて、次のような処置を提案・実行します。

- Steering ファイルの再生成・更新
- spec（requirements / design / tasks）の再生成
- 再開に必要な次のアクションの提示

### 3. Kiro Crew Bot

Kiro Crew の一員として動作し、診断から治療までの流れをボットとして支援します。

## 想定する流れ

1. 蘇らせたいリポジトリを対象に指定する
2. 死因診断を実行し、診断レポートを受け取る
3. 提案された治療（Steering / spec の再生成など）を確認・適用する
4. 蘇ったプロジェクトで開発を再開する

## Kiroween 2026

- イベント: Kiroween 2026
- カテゴリ: **Resurrection**
- テーマ: 死んだプロジェクトを、AI-DLC の実践で蘇らせる

## Summoning Claude Code reviews

In any pull request or issue comment, write `@claude` followed by what you want, for example:

> @claude review this PR for correctness and safety

The request is handled by the workflow in `.github/workflows/claude.yml`, which runs on the maintainer's Claude Pro subscription via the `CLAUDE_CODE_OAUTH_TOKEN` repository secret. The Claude GitHub App is installed on this repository only.

## ライセンス

[MIT License](./LICENSE)
