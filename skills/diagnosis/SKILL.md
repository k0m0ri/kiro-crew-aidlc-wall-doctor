---
name: diagnosis
description: Workflow for detecting the barriers to adopting AI-DLC v2 in an existing project, using deterministic read-only checks over steering, specs and the agent harness. The verdict is provisional (baseline AI-DLC 2.11.4, target harness kiro).
triggers: [diagnose, diagnosis, adoption barrier, wall doctor]
always: false
---

# Diagnosis skill (adoption barriers)

## Workflow

1. **Run the deterministic checks** in `core` over the target repository's steering, specs and harness, read-only: `npm run diagnose -- <targetRepoPath>`.
2. **Report** findings per axis; they feed the adoption barriers that decide the provisional adoption verdict (adoptable / conditional / not feasible yet / undeterminable) and the per-asset classification (carries over as is / after conversion / memory layer / KB reference only / manual / discard). The verdict is static and provisional, judged against AI-DLC 2.11.4 for the kiro harness. Every finding carries a severity (highest severity, labeled "death cause" in the checks / warning sign / info / no basis to judge) and evidence (file paths / excerpts). No single opaque score.

There is no LLM-based semantic diagnosis; every finding comes from a static check.

## Checklist axes

- **Requirements (R1-R5)** - specs (requirements / design / tasks) absent, stale or unfinished, which blocks adoption.
- **Conventions (C1-C4)** - conventions missing, outdated, or drifting from the code. Read from `.kiro/steering/**/*.md` plus a root `CLAUDE.md` / `AGENTS.md`; each finding names its source file, and a rule line repeated across sources is counted once.
- **Harness (H1-H5)** - agent, hook and MCP configuration decay that auto-conversion cannot fix.

## Constraints

- Diagnosis never modifies the target repository.
- Treatments (barrier-removal trials) are a separate step and require explicit human approval; they are applied only to a copy.
