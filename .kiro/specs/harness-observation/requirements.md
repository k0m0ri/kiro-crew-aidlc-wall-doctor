# Requirements — Harness observation record (Wall Doctor dashboard)

Spec: `.kiro/specs/harness-observation/requirements.md`
Status: written before implementation (spec-first). The feature displays ONE
recorded harness-observation experiment; it does not run experiments.

## Background

Wall Doctor's harness evaluation is a static snapshot. The observation slice
adds the longitudinal counterpart in its smallest honest form: a rule is frozen
into a project's harness at a known commit, code generated afterwards is
measured against the rule with a deterministic checker, and the outcome is
recorded as data — working / not working / undetermined, with the reason and
the caveats attached. The first record comes from a real experiment run on
2026-11-22 with AI-DLC 2.11.4 on a toy project (see the experiment record
JSON, which is the input contract for this feature).

## Requirements

R1. The dashboard SHALL show a "Harness observation" section containing the
    recorded experiment(s) from a committed record file, presented the same
    way as the recorded datasets (static, labelled with provenance).

R2. For each experiment the section SHALL show: the rule text and where it was
    placed, the checker id, the frozen-at timestamp and harness hash, the
    baseline measurement (opportunities, violations, compliance rate), the
    post-change measurement (same fields), and the verdict
    (working / not-working / undetermined) with the verdict's reason verbatim.

R3. The section SHALL label the record as a small-n demonstration of the
    mechanism (one rule, one toy project) and SHALL show the record's honesty
    notes, including that the baseline was measured retrospectively and any
    caveat the record carries about what the measured effect includes.

R4. The record SHALL be data, not code: a JSON file under `ui/src/data/`
    (mirroring the experiment record produced by the sample run), validated
    and passed through to the dashboard by the same generation path as the
    other recorded data, so a malformed record fails generation/verification
    instead of rendering wrong numbers.

R5. The verdict and the measurements SHALL be shown exactly as recorded. The
    dashboard SHALL NOT recompute the verdict, round the numbers, or hide a
    caveat.

R6. The section SHALL state what the full mechanism adds beyond this slice
    (repeated observation over time, probe tasks, sampled agent evaluation)
    as future work, so the slice is not mistaken for the whole design.

## Non-goals

- Running experiments, freezing rules, or evaluating code from the dashboard.
- Multiple experiments, charts over time, or editing records in the UI.
- Any change to the diagnosis engine, the adoption verdict, or snapshots.
