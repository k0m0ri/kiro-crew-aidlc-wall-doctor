# Development Rules (apply to every session)

- **NEVER commit or push secrets** (API keys, tokens, passwords, credentials). Reference secrets only via environment variables.
- Work through pull requests; **never push directly to `main`**.
- Keep PRs small and focused.
- Submission-facing documents (README, Devpost text) are written in **English**. Internal memos (`docs/`) may be Japanese.
- Before finishing, state **which files changed** and **how the change was verified**.
- Work is **not complete until `npm run lint` and `npm run format:check` pass**.

## Review Process

Pull requests are reviewed in two layers.

1. Claude Code automatic review (GitHub Actions, workflow: .github/workflows/claude-review.yml) runs automatically when a pull request is opened.
2. Muse (the orchestrating agent that directs Kiro and manages this project) reviews the diff. Findings from the automatic review are verified against the raw diff and the actual files before being adopted; they are never taken at face value. If the two layers disagree, Muse's verified judgment decides.

Merge conditions: CI is green and Muse's review passes. Ordinary pull requests do not need separate user approval to merge. The user gives final approval at milestones such as the hackathon submission and making the repositories public.
