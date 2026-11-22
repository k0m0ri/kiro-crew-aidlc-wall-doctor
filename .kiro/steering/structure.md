# Repository Structure

```
.
├── app.json            # Crew App manifest (repo root)
├── .npmrc              # npm safety settings (see tech.md)
├── agents/             # Agent definitions
├── skills/             # Diagnosis skills
├── core/               # Engine and CLIs: static checks, adoption evaluation, treatment, import, watch and check-in (TypeScript, Node)
├── scripts/            # Snapshot measurement and verification, dashboard data generation, treatment and experiment record checkers
├── fixtures/           # Healthy control fixtures (false-positive checks for the adoption barriers)
│   ├── healthy-mini/   # Single-unit control: no highest-severity findings, adoptable verdict
│   └── healthy-twins/  # Multi-unit control for the architecture axis (A1-A4 stay quiet)
├── ui/                 # React dashboard (builds to ui/dist, committed)
├── docs/               # Internal memos
└── .kiro/
    ├── steering/       # These steering files
    └── specs/          # Specs
```
