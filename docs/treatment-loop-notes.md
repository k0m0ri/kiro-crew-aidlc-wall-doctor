# Treatment loop notes

Phase: treatment + verification core. Entry: `npm run treat -- <targetRepoPath> --copy-to <dir> [--approve t1,t2] [--out <reportPath>]`.

## Design

- `core/treat.ts`: `planTreatments(diagnosis, options?)` and `applyTreatments(plan, approvedIds, target, copyTo)`, plus copy and diff helpers.
- `core/treat-cli.ts`: argument parsing, dry-run output, verification steps, Markdown report. `core/treat-run.ts` is the thin entry point.
- Flow: diagnose (existing `runDiagnosis`) -> plan -> print proposals -> (only with `--approve`) copy, apply, verify, report.
- Approval is an explicit CLI flag for now. The Crew Gateway approval wiring comes later and can call the same `applyTreatments`.

## Treatment kinds (exactly two, both deterministic)

Every proposal has `id` (sequential display id t1, t2, ... in plan order, used by the CLI output, `--approve` and the report), `key` (stable internal key such as `fix-rename-miss:old->new`, for traceability; `--approve` accepts it too), `kind`, `sourceFindingIds`, `targetFiles`, a `description` of the exact change, and a `diff` preview.

1. `fix-rename-miss`: in a throwaway scratch copy of the target (outside the target, without `node_modules`), the planner first runs `npm install --ignore-scripts --no-audit --no-fund` and then `tsc --noEmit` using wall-doctor's own TypeScript (`@typescript/native`, resolved from `core/` and run with the current Node executable — no npx, PATH or global install involved). The install matches the Before/After verification steps so all three run tsc under the same conditions; without it, a tsconfig with `"types": ["node"]` makes tsc stop at TS2688 and hide the real TS2552 error. If the install fails, its exit code and output are returned as the build check result and tsc is not run. Note: planning is therefore not purely static; it executes the target's install (scripts disabled) in a disposable copy, which is removed afterwards. For each TS2552/TS2304 "Cannot find name 'X'", the target is chosen per failing file, never from tsc's "Did you mean" text:
   - Primary: among the names the failing file imports, those never referenced outside the import statements. If exactly one is unused, it is the rename target (the file imports the new name but still calls the old one).
   - Fallback: near-match (edit distance or case-only) exports of the modules the failing file actually imports (relative specifiers resolved in the repo). Only if those modules have no near match are all exports of the target's source considered. A proposal is made only when exactly one candidate remains (and every failing file agrees).
   - Otherwise nothing is proposed and the item is listed as manual. Whole-word occurrences of `X` are replaced in the files tsc reported, in code only: a small scanner (`codeMask`) skips string literals, template literal text (but not `${}` expressions), line and block comments, and regex literals. Limitation: it does not add missing imports.
   - Reasoning: tsc's suggestion is the closest name in scope, which can be a different symbol from the real rename target (real case: `Cannot find name 'formatMemoLine'. Did you mean 'formatMemos'?`, while the file already imported the new name and never used it). The unused import in the failing file is the stronger signal.
2. `rewrite-steering-tech`: triggered by a C2 death-cause finding whose evidence points at `.kiro/steering/tech.md`. The file is split into sections at each heading (headings inside code fences are ignored). Sections that mention any of the five facts below (a superset of the C2 probe keywords) are superseded; sections that mention none are kept verbatim after the generated `## Measured facts`. The report lists kept and replaced sections. Section granularity: a section that mixes a claim with other prose is replaced as a whole. The regenerated facts are measured only: Node version (`engines.node`, else `.nvmrc`), module system (`type`), TypeScript version (`typescript` dependency), test framework (jest/vitest/mocha/ava dependency, or `node --test` in `scripts.test`), package manager (lockfile). A fact that cannot be measured is omitted. Old claim-bearing text is never carried over. If no fact is measurable, nothing is proposed.

## Safety rules

- The target repository is never modified. Treatments are applied only inside `--copy-to`, created by copying the target without `node_modules`, `.git` and symbolic links (links are excluded, not dereferenced, so build/test in the copy cannot write through a link into the original).
- `--copy-to` and `--out` must be outside the target; the copy dir must be empty or absent.
- Without `--approve`, nothing is applied and no copy is created (exit 0).
- With `--approve`, only the listed ids (t1, t2, ... or the internal keys) are applied; unknown ids abort before copying (exit 2).
- Tests use constructed fixtures in the OS temp dir. They never touch the main repo or a real dead project.

## How the measured After is produced

After applying, inside the copy, in order: `npm install --ignore-scripts` (the copy's `.npmrc` and exact pins apply), `npm run build`, `npm test`, `node core/diagnose.ts <copy>`, `node core/evaluate.ts <copy>`. Exit code and the tail of the output are recorded for each.

The report has three sections:

- **Before**: diagnosis and evaluation summary of the original, plus install/build/test status measured on a pristine scratch copy (the same commands, run on an untreated copy).
- **Applied treatments**: description, source findings, and diff of each applied proposal; unapproved and manual items are listed.
- **After**: diagnosis and evaluation summary re-run on the copy and the step table above. Only measured values appear; projected scores are never shown as results. "Revival verified" is printed only if build and test both exit 0.

## Barrier delta (Issue #79)

- `--approve` の実行では、build/test に加えて **障壁を再計測**する。Before は pristine scratch copy、After は treated copy に対して `runAdoptionEvaluation` を再実行し、`countBarriers` で種別（`BARRIER_KINDS` = C2, C3, R3, H4, A2）ごとに数える。どちらも copyRepo で作ったコピーで、install 前に診断するので差は承認した edit だけ。
- `WALL_DOCTOR_RESULT` の行に `barriers` ブロックを追加（`BARRIER_RESULT_SCHEMA = "wall-doctor/treatment-barriers@1"`, `baseline`, `provisional: true`, `before`, `after`）。外側の `RESULT_SCHEMA` は `@1` のまま（追加のみで、既存の読み手は未知キーを無視する）。Markdown レポートの Before/After にも障壁行が出る。
- ダッシュボードは記録済み treatment の `barriers` ブロック（スナップショット `treatment.barriers`、実際の treat 実行の結果行 + `measured` = 実行時刻・engine/target commit・applied）から、表の "barriers" グループに Recorded 行を出す。合計行 + どちらかが非 0 の種別だけ。静的・暫定、AI-DLC 2.11.4 / harness kiro と明記。
- live パネル（`ui/src/live-treatment.ts`）はまだ `barriers` を読まない。追従は別 PR。
- 既知の限界: t2 が tech.md を作り直すと、同じファイルの C3（人判断）も消えることがある。行が消えたので障壁が消えた、という静的な結果であり、人の判断が済んだという意味ではない。
