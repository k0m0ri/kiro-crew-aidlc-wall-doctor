# Development Rules (apply to every session)

- **NEVER commit or push secrets** (API keys, tokens, passwords, credentials). Reference secrets only via environment variables.
- Work through pull requests; **never push directly to `main`**.
- Keep PRs small and focused.
- Submission-facing documents (README, Devpost text) are written in **English**. Internal memos (`docs/`) may be Japanese.
- Before finishing, state **which files changed** and **how the change was verified**.
- Work is **not complete until `npm run lint` and `npm run format:check` pass**.
