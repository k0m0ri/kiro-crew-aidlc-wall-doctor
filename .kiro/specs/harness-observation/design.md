# Design — Harness observation record (Wall Doctor dashboard)

Spec: `.kiro/specs/harness-observation/design.md`

## Data

- Source record: `ui/src/data/experiments/harness-observation.json`, copied
  from the sample run's `experiment-record.json` (schema below). It is a
  recorded value, like the treatment records: produced outside the app by a
  real run, committed, and rendered as-is.
- Record shape (from the sample run, 2026-11-22):
  - `experimentId`, `rule` {checkerId, text, placedIn}, `context`
    {project, aidlcVersion, harness, model, harnessHash}, `frozenAt`,
  - `baseline` / `postChange`: {opportunities, violations, complianceRate,
    measuredRetrospectively, perFile[{path, opportunities, violations}]},
  - `verdict`: {value: working | not-working | undetermined, reason,
    computedAt},
  - `honestyNote` (string, shown in full).

## Validation / generation

- A small checker in `scripts/` (following the treatment-record.ts pattern,
  NOT inside snapshot.ts, which is an engine path) validates: required
  fields present; per-file sums equal the totals; complianceRate equals
  1 − violations/opportunities (or 0 when opportunities is 0); verdict value
  is one of the three; reason non-empty. A malformed record makes
  `generate:dashboard-data` and `verify:snapshot` fail with the problem
  listed.
- `generate:dashboard-data` passes the validated record through into
  `ui/src/data/dashboard-data.ts` as `experiments`.

## UI

- A new section in `ui/src/App.tsx`, after the datasets/results area:
  heading "Harness observation (recorded experiment)".
- A compact table or definition list: rule (text + placedIn + checkerId),
  frozen (timestamp + short harness hash), Baseline row, Post-change row,
  Verdict row (value emphasised; reason shown verbatim under it).
- Per-file breakdown shown for both measurements (path, opportunities,
  violations).
- The honesty note rendered in full under the table, plus one line of
  future-work scope (R6).
- Types in `ui/src/data/types.ts`; view helpers (if any) in `ui/src/view.ts`
  with tests in `ui/src/view.test.ts` following the adoption-verdict row
  pattern. No verdict recomputation in the UI (R5): the UI formats, it does
  not derive.

## Tests

- scripts checker: valid record passes; each malformed case is reported
  (missing field, per-file sum mismatch, compliance mismatch, bad verdict).
- generation: the committed record is passed through exactly.
- view/App: the section renders the rule, both measurements, the verdict and
  its reason, and the honesty note from the committed record.

## Out of scope

Live sessions, the Bot, treatment records, engine/snapshot changes.
