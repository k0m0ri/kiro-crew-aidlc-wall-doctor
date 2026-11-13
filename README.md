# AI-DLC Wall Doctor

> It examines the steering, specs, and agent harness of dead Kiro projects, finds why they died, and — only after a human approves — treats them and proves the result with measured before/after numbers.

A Kiro Crew app, built for Kiroween 2026 (category: Resurrection). A Japanese companion version is available in [README.ja.md](./README.ja.md).

## What it does

1. **Diagnosis** — static, read-only checks over the target repository: requirements/specs (R1–R5), steering conventions (C1–C4), the agent harness (H1–H5), and architecture (A1–A4). Every finding carries a severity and evidence (file paths and excerpts).
2. **Harness evaluation** — scores five axes (conventions, requirements/specs, harness, test foundation, review setup), gives a verdict (ready / partial adoption / too early, or cannot-judge when the target has no diagnostic material), and produces a migration diagnosis. The migration diagnosis is a report only; it changes nothing.
3. **Treatment** — exactly two deterministic treatments, nothing else:
   - `fix-rename-miss`: fixes a half-finished rename that breaks `tsc`.
   - `rewrite-steering-tech`: regenerates `.kiro/steering/tech.md` from facts measured in the repository.

   Treatments require explicit approval and are applied only to a copy. The target repository is never modified.

4. **Measured verification** — in the treated copy it runs build, test, re-diagnosis, and re-evaluation, and prints Before/After side by side. The report ends with either `Revival verified` or `Revival NOT verified` (verified only if build and test both exit 0). Projected scores are never presented as results.

## How to run

Requires Node.js >= 22.18.0.

```sh
npm ci

# Diagnose (read-only)
npm run diagnose -- <targetRepoPath>

# Evaluate the harness (read-only). --out writes Markdown, --json writes JSON.
npm run evaluate -- <targetRepoPath> [--out <report.md>] [--json <result.json>]

# Treat: without --approve this is a dry run (proposals only, nothing copied).
npm run treat -- <targetRepoPath> --copy-to <dir> [--approve t1,t2] [--out <report.md>]
```

`--copy-to` and `--out` must be outside the target; the copy directory must be empty or absent.

## Measured results

- **Tests:** `npm test` — 145 tests, 145 passed, 0 failed (measured when this README was written).
- **Treatment on `dead-memo-cli`** (a dead sample project; figures recorded by the author from a treat run, not re-run for this README): build exit code 2 → 0, conventions score 0 → 70, verdict "too early" → "partial adoption". The result was still **Revival: NOT verified** — build was fixed but the project is not shown to be fully revived. The tool reports that honestly rather than rounding it up.
- **False-positive check:** the bundled healthy fixture (`fixtures/healthy-mini`) yields 0 death-cause findings (one warning-level finding, H5: no deny rules) and an evaluation verdict of "ready" (conventions 100 / requirements 100 / harness 85 / test foundation 70 / review 85), as recorded in [docs/diagnosis-core-notes.md](./docs/diagnosis-core-notes.md) and [docs/harness-evaluation-notes.md](./docs/harness-evaluation-notes.md).
- **Scoring bug found by a real-repo run:** a read-only evaluation of a 28-spec real repository drove the requirements axis to 0 because repeated findings of the same check accumulated. Deductions are now capped per check ID per axis (see [docs/harness-evaluation-notes.md](./docs/harness-evaluation-notes.md)).
- **Self-diagnosis of this repository:** measured on 2026-11-13 at commit `c1eeb9821ed9b9447cb1215c02a11bb3dfe2b701` (main, before this change) with `npm run evaluate -- . --json /tmp/self.json`. Conventions 85 / requirements 60 / harness 100 / test foundation 100 / review 100, verdict "partial adoption". The requirements axis is low because R1 (death-cause: no Inception/spec documents) fires: there is no `.kiro/specs/` and no root-level requirements/PRD/spec document. Conventions loses 15 to C4 (a steering file with fewer than 10 non-empty lines). These values may change at HEAD. To reproduce, run the command from a checkout; `--out` and `--json` must point outside the target repository (here, outside this repo). No spec was added to raise the score.

See [docs/treatment-loop-notes.md](./docs/treatment-loop-notes.md) for how the After numbers are produced.

## Development

This project is developed entirely from a phone: Kiro Web sessions produce the changes, and I review and merge pull requests. No change lands without a PR.

CI runs on every PR: lint, format check, typecheck (UI and core), tests, build, offline snapshot verification (`npm run verify:snapshot`: no absolute paths, generated data consistent, engine freshness), a check that the committed `ui/dist` matches a fresh build, and zizmor on the workflows. GitHub Actions are pinned by commit SHA.

Dependency policy:

- Exact version pins (`save-exact=true`).
- A 7-day minimum release age (`min-release-age=7`).
- Install scripts are disabled (`ignore-scripts=true`, and `--ignore-scripts` for installs in target copies).
- `package-lock.json` is committed; CI installs with `npm ci` and verifies signatures with `npm audit signatures`.

A workflow for automatic Claude Code review (`.github/workflows/claude-review.yml`) is in place, but it is not active yet: it needs the `CLAUDE_CODE_OAUTH_TOKEN` repository secret, which has not been registered. Until that is done, the maintainer reviews every PR.

## Known limits

- Self-diagnosis scores low on the requirements axis (60) because this repository has no spec. Measured on 2026-11-13 at commit `c1eeb98`: conventions 85 / requirements 60 / harness 100 / test foundation 100 / review 100 (verdict: partial). These values may change at HEAD; see [Measured results](#measured-results) for the full hash and how to reproduce them.
- Evaluation is static analysis only. It does not run the target's build or tests, because it does not execute code from unknown repositories. (The treatment step does run install with scripts disabled, build, and test, but only inside a disposable copy.)
- Treatment covers two deterministic kinds only. Semantic fixes — for example, implementing a search behavior that a spec describes but the code lacks — are out of scope.
- There is no LLM-based semantic diagnosis, no automatic spec regeneration, and no patrol bot. These were cut from the MVP.
- Approval is not yet wired to the Kiro Crew Gateway approval API. The CLI uses an explicit `--approve` flag, and approval in the dashboard is a local-state demo.
- Severity thresholds are initial values and may produce false positives or negatives on repositories unlike those tested. To my knowledge, nothing has been validated beyond the fixtures and the sample projects above.

## License

[MIT License](./LICENSE)
