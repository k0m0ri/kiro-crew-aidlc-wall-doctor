---
name: diagnosis
description: High-level workflow for diagnosing why a stalled Kiro / AI-DLC project died (placeholder).
triggers: [diagnose, diagnosis, autopsy, wall doctor]
always: false
---

# Diagnosis skill (placeholder)

Content summary only; detailed rules will be added later.

## Workflow

1. **Static checks** over the target repository's steering, specs and harness
   (existence, freshness, consistency). Deterministic and read-only.
2. **One LLM pass** over the static results and the relevant files to judge
   what the static checks cannot.
3. **Report** findings per axis, each with evidence (file paths / excerpts).
   No single opaque score.

## Checklist axes

- **Requirements** - specs (requirements / design / tasks) absent, stale or unfinished.
- **Conventions (steering)** - steering files missing, outdated, or drifting from the code.
- **Harness** - build/test/automation decay that auto-conversion cannot fix.

## Constraints

- Diagnosis never modifies the target repository.
- Treatments are a separate step and require explicit human approval.
