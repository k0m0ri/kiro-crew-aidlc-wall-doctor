# AI-DLC adoption diagnosis (live): memo-app

> **Provisional · static evaluation.** Provisional: static evaluation only. Nothing in the target was built, tested or run.

- Live entry: run by the wall-doctor diagnostician in a Kiro Crew session · patient `/repos/memo-app`
- Session: `slot-42` · status Treated (measured) · started 2026-11-21T09:00:00Z
- Diagnosis: ● Measured (live) · read from the treat command's own output · diagnosed 2026-11-21T09:30:00Z
- Adoption verdict: **! Conditional** · Provisional · static evaluation
- Baseline: AI-DLC 2.11.4 / Target harness: kiro
- Barriers: 3 barriers (2 auto, 1 human) · 1 target-specific unconfirmed
- No AI-DLC install found in the target.

Adoptable once the listed barriers are removed and confirmed.

## Why this verdict

### Decided by (4 items)

1. `C2` · auto-fixable · Steering file names a script that does not exist
2. `C2` · auto-fixable · README points to a removed doc
3. `C3` · needs human judgment · Two steering files disagree on the test runner
4. target-specific unconfirmed · No CI config found to confirm the build

### Engine reasons (as printed)

- 3 barriers remain (2 auto, 1 human)
- 1 target-specific item unconfirmed

## Barriers (3)

### By kind

| Check | Barriers | Auto-fixable | Need human work |
| --- | ---: | ---: | ---: |
| C2 | 2 | 2 | 0 |
| C3 | 1 | 0 | 1 |

### 1. `C2` Steering file names a script that does not exist

- Remediation: auto-fixable (auto)
- Asset: `.kiro/steering/tech.md`

### 2. `C2` README points to a removed doc

- Remediation: auto-fixable (auto)
- Asset: `README.md`

### 3. `C3` Two steering files disagree on the test runner

- Remediation: needs human judgment (human)

### Unconfirmed: specific to this target (1)

- No CI config found to confirm the build

The live line carries no finding evidence. Run `npm run evaluate` on the patient for file and line evidence.

## Next actions

### The tool can fix it: auto-fixable (2)

- [ ] `C2` Steering file names a script that does not exist (`.kiro/steering/tech.md`)
- [ ] `C2` README points to a removed doc (`README.md`)

### A person must decide: needs human judgment (1)

- [ ] `C3` Two steering files disagree on the test runner

### Confirm: target-specific unconfirmed (1)

- [ ] No CI config found to confirm the build

## Treatment and result

### Measured (live): Build + test pass in the treated copy

Treatments `fix-rename-miss`, `fix-dead-link` applied in `/tmp/memo-copy` at 2026-11-21T10:00:00Z. Read from the command's own output in the run you approved on this page. The patient repo was not modified.

---

Exported from AI-DLC Wall Doctor. Contains only what the live entry shows for this session; nothing was re-measured for the export.
