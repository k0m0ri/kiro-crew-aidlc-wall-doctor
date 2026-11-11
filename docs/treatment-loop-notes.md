# Treatment loop notes

Phase: treatment + verification core. Entry: `npm run treat -- <targetRepoPath> --copy-to <dir> [--approve t1,t2] [--out <reportPath>]`.

## Design

- `core/treat.ts`: `planTreatments(diagnosis, options?)` and `applyTreatments(plan, approvedIds, target, copyTo)`, plus copy and diff helpers.
- `core/treat-cli.ts`: argument parsing, dry-run output, verification steps, Markdown report. `core/treat-run.ts` is the thin entry point.
- Flow: diagnose (existing `runDiagnosis`) -> plan -> print proposals -> (only with `--approve`) copy, apply, verify, report.
- Approval is an explicit CLI flag for now. The Crew Gateway approval wiring comes later and can call the same `applyTreatments`.

## Treatment kinds (exactly two, both deterministic)

Every proposal has `id` (t1, t2, ...), `kind`, `sourceFindingIds`, `targetFiles`, a `description` of the exact change, and a `diff` preview.

1. `fix-rename-miss`: `npx tsc --noEmit` runs in a scratch copy of the target. For each TS2552/TS2304 "Cannot find name 'X'", exported symbols declared in the target's own source (node_modules and dist excluded) are compared by edit distance (or case-only difference). If exactly one is a near match, the proposal replaces whole-word occurrences of `X` with it in the files tsc reported. If zero or several match, nothing is proposed and the item is listed as manual. Limitation: it does not add missing imports.
2. `rewrite-steering-tech`: triggered by a C2 death-cause finding whose evidence points at `.kiro/steering/tech.md`. The whole file is regenerated from measured facts only: Node version (`engines.node`, else `.nvmrc`), module system (`type`), TypeScript version (`typescript` dependency), test framework (jest/vitest/mocha/ava dependency, or `node --test` in `scripts.test`), package manager (lockfile). A fact that cannot be measured is omitted. Old steering text is never carried over. If no fact is measurable, nothing is proposed.

## Safety rules

- The target repository is never modified. Treatments are applied only inside `--copy-to`, created by copying the target without `node_modules` and `.git`.
- `--copy-to` and `--out` must be outside the target; the copy dir must be empty or absent.
- Without `--approve`, nothing is applied and no copy is created (exit 0).
- With `--approve`, only the listed ids are applied; unknown ids abort before copying (exit 2).
- Tests use constructed fixtures in the OS temp dir. They never touch the main repo or a real dead project.

## How the measured After is produced

After applying, inside the copy, in order: `npm install --ignore-scripts` (the copy's `.npmrc` and exact pins apply), `npm run build`, `npm test`, `node core/diagnose.ts <copy>`, `node core/evaluate.ts <copy>`. Exit code and the tail of the output are recorded for each.

The report has three sections:

- **Before**: diagnosis and evaluation summary of the original, plus install/build/test status measured on a pristine scratch copy (the same commands, run on an untreated copy).
- **Applied treatments**: description, source findings, and diff of each applied proposal; unapproved and manual items are listed.
- **After**: diagnosis and evaluation summary re-run on the copy and the step table above. Only measured values appear; projected scores are never shown as results. "Revival verified" is printed only if build and test both exit 0.
