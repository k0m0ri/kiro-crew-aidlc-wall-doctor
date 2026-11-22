# Tasks — Harness observation record (Wall Doctor dashboard)

Spec: `.kiro/specs/harness-observation/tasks.md`

Commit order matters: the spec lands first, implementation second.

1. [ ] Add `.kiro/specs/harness-observation/requirements.md`, `design.md`,
       `tasks.md` (content supplied verbatim by the coordinator) as the
       FIRST commit of the branch. Nothing else in that commit.
2. [ ] Add `ui/src/data/experiments/harness-observation.json` with the
       recorded experiment (content supplied verbatim by the coordinator).
3. [ ] Add the record checker in `scripts/` (new file, following the
       treatment-record.ts pattern; do NOT edit scripts/snapshot.ts) and
       wire it into `generate:dashboard-data` so a malformed record fails
       generation and `verify:snapshot`.
4. [ ] Pass the record through into `ui/src/data/dashboard-data.ts`
       (`experiments`) and add the types to `ui/src/data/types.ts`.
5. [ ] Render the "Harness observation (recorded experiment)" section in
       `ui/src/App.tsx` per design.md (rule, freeze, baseline, post-change,
       verdict + reason verbatim, per-file breakdown, honesty note in full,
       future-work line). The UI formats only; it never recomputes the
       verdict.
6. [ ] Tests: checker malformed cases, generation pass-through, view/App
       rendering of the committed record. Full suite, lint, format:check,
       typecheck, typecheck:core, verify:snapshot all pass; rebuild
       `ui/dist` and commit it.
7. [ ] Open the PR. State in the body: spec-first (the spec commit precedes
       the implementation), the recorded verdict (working, with its caveat),
       and that no engine or snapshot files changed. Do not use closing
       keywords for the issue in the PR body or commit messages; phrase it
       as "Refs #100".
