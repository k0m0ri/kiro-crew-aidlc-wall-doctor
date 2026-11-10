# Repository Structure

```
.
├── app.json            # Crew App manifest (repo root)
├── .npmrc              # npm safety settings (see tech.md)
├── agents/             # Agent definitions
├── skills/             # Diagnosis skills
├── core/               # Diagnosis core: static checks + Markdown report (TypeScript, Node)
├── fixtures/           # Self-check fixtures (healthy-mini must yield zero death-cause findings)
├── ui/                 # React dashboard (builds to ui/dist, committed)
├── docs/               # Internal memos
└── .kiro/
    ├── steering/       # These steering files
    └── specs/          # Specs
```
