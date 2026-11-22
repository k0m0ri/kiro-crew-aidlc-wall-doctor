# Product

**kiro-crew-aidlc-wall-doctor** is a Kiroween 2026 hackathon entry (category: **Resurrection**). Submission is to Devpost Kiroween; the deadline is **Dec 5, 2026**.

## What it is

A Kiro Crew App (App Kit: `app.json` + agents + skills + React dashboard UI) that works as an **AI-DLC v2 adoption barrier dashboard**. For a target repository that already uses Kiro (and possibly Claude Code / Codex), it shows what stands in the way of adopting AI-DLC v2, what can be carried over, what would stop working, and what to do next. It reads the target statically and never modifies it.

The reference is AI-DLC 2.11.4 and the adoption target harness is Kiro (`AIDLC_BASELINE_VERSION`, `TARGET_HARNESS` in `core/adoption.ts`).

## Premise

The earlier premise ("diagnose why a dead project died, score it on five axes, revive it") is **legacy**. The code and the snapshots still carry it as auxiliary data: the 5-axis scores, the old verdict keys (`adopt` / `partial` / `not-yet` / `cannot-judge`) and the migration difficulty. It is marked as such in `evaluate --json` and in the generated dashboard `Dataset` (`verdictPremise: "legacy-axis-score"`); the snapshot files keep the legacy block under `evaluation` and the new one under `adoption`. The current premise is adoption barriers, and the verdict that counts is `adoption.verdictKey`.

## What it shows

1. **Detect adoption barriers.** Static checks on the target (requirements/specs R, steering conventions C, harness H, architecture A) are turned into a list of barriers. Each barrier has a source check id (its kind), a title, the affected asset, and a remediation: `auto` (the tool can fix it) or `human` (a person must decide).
2. **Derive the verdict from the barriers.** Four values: `adoptable` (導入可能), `conditional` (条件付き可能), `not-feasible` (まだ無理), `undeterminable` (判定不能). The rule is "are there blocking barriers or target-specific unconfirmed items", not a score threshold. Counts are for display only.
3. **Classify the assets.** Every asset (steering section, agent, hook, setting, spec, CLAUDE.md section, AI-DLC install, ...) gets a receptacle (where it lands on the AI-DLC side: as-is / plugin / memory / KB / none) and a state (ready / fixable-auto / fixable-human / unconfirmed). From these a display class follows: lands as is, lands after conversion, move to the memory layer, park in the KB (reference only), manual work, discard.
4. **Show what is lost.** The assets that lose their effect when AI-DLC is adopted (for example specs, agents, rules not migrated) are listed with the reason.
5. **Separate what is unconfirmed.** Unknowns are split into tool-side (the same for every repository) and target-specific (this repository cannot be read or interpreted).
6. **Present the next action.** Each barrier says whether the tool can fix it or a human has to decide.

The diagnosis findings behind all of this are kept with their evidence (file, line, message). Findings that the per-check-id deduction cap leaves out of the legacy score are reported and marked as duplicates.

## Evaluation status

The adoption verdict is **provisional**: a static evaluation only. The target's code, build and tests are not run, and AI-DLC itself is not executed. Output and UI must say so and must not present the verdict as a measured result.

## Treatment (kept)

The two deterministic treatments (`fix-rename-miss`, `rewrite-steering-tech`) remain. They are applied only after a human approves each one, only to a copy, and the result is measured (build and tests) before "Revival verified" is claimed.

## Target users

Developers of Kiro / AI-DLC projects who are considering adopting AI-DLC v2 and want to know what blocks them, what carries over, and what to do first.

## Principles

- Human-in-the-loop: diagnosis and evaluation are automatic and read-only; treatment is approved item by item. Nothing is applied without approval.
- Explainable output: every barrier and finding points to evidence, not to a single opaque score.
- Say what is not known: unconfirmed items are shown, and the static verdict is labelled provisional.
- Revival is claimed only when verified (build and tests green).

## Current state of the dashboard

The dashboard UI is built around the adoption premise. One "Recorded result" pulldown holds the built-in datasets, the imported projects with an adopted Live diagnosis, and the Bot check-ins; the Live session is a separate button.

- A built-in dataset view leads with the adoption verdict (`adoption.verdictKey`) and its barrier counts, then: 1. What blocks adoption? 2. What happens to its assets? 3. What can be tried? 4. Did it work? (the measured Before/After of the recorded treatment). The 5-axis scores and the old verdict appear only in "5. Reference: legacy scores". Section 6 is the "Harness observation (recorded experiment)" record, shown as recorded and never recomputed. The view can be exported with Copy as Markdown / Download .md.
- The Live session panel runs the diagnostician through the Kiro Crew Gateway: import a repository by URL into Wall Doctor's imports area, diagnose it, and approve or reject each pinned command in the panel. Every shell command waits for a human approval, and only the pinned Wall Doctor commands the page asked for are approvable.
- Imported projects can be registered for the Bot's weekly read-only check-in, opted out and back in, and deleted (clone, check-in records and watch entry). Bot check-ins are read from the check-in inbox into the dashboard's ledger and shown with their history and the "Rules since observation start" line.
