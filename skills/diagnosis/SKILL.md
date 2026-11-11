---
name: diagnosis
description: Workflow for diagnosing why a stalled Kiro / AI-DLC project died, using deterministic read-only checks over steering, specs and the agent harness.
triggers: [diagnose, diagnosis, autopsy, wall doctor]
always: false
---

# Diagnosis skill

## Workflow

1. **Run the deterministic checks** in `core` over the target repository's steering, specs and harness, read-only: `npm run diagnose -- <targetRepoPath>`.
2. **Report** findings per axis. Every finding carries a severity (death cause / warning sign / info / no basis to judge) and evidence (file paths / excerpts). No single opaque score.

There is no LLM-based semantic diagnosis; every finding comes from a static check.

## Checklist axes

- **Requirements (R1-R5)** - specs (requirements / design / tasks) absent, stale or unfinished.
- **Conventions (C1-C4)** - steering files missing, outdated, or drifting from the code.
- **Harness (H1-H5)** - agent, hook and MCP configuration decay that auto-conversion cannot fix.

## Constraints

- Diagnosis never modifies the target repository.
- Treatments are a separate step and require explicit human approval; they are applied only to a copy.
