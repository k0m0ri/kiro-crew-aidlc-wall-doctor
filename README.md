# AI-DLC Wall Doctor

[![CI](https://github.com/k0m0ri/kiro-crew-aidlc-wall-doctor/actions/workflows/ci.yml/badge.svg)](https://github.com/k0m0ri/kiro-crew-aidlc-wall-doctor/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> A dashboard of the barriers to adopting AI-DLC v2 in an existing project. It reads the project's existing harness (Kiro SDD specs, custom steering, custom agents), judges whether adoption is feasible, classifies each asset, and shows the next action.

A Kiro Crew app, built for Kiroween 2026 (category: Resurrection). What gets resurrected is not the project itself but its outdated development harness: moving it to AI-DLC v2 ([awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows)) is how it evolves and comes back to life. A Japanese companion version is available in [README.ja.md](./README.ja.md).

## Status

| Item                                             | State                                                                                                                                                                   |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Premise change (adoption barriers for AI-DLC v2) | Implemented: taxonomy (#54), snapshot re-measurement (#56), `rewrite-steering-tech` keeps existing rule lines (#57), dashboard restructure (#58), submission text (#59) |
| Tests                                            | 293 passed / 293 (`npm test`)                                                                                                                                           |
| Datasets                                         | 4 recorded; 2 carry a treatment record (see [Datasets](#datasets))                                                                                                      |
| Merge gates                                      | `gate` and `zizmor` jobs of CI, plus a coordinator review that checks the raw diff                                                                                      |

### Known issues

- **Claude automatic review is failing.** Since 2026-11-17, runs of `claude-review.yml` have repeatedly ended with an execution error (`is_error`), and no review output has been produced. Until it is fixed, merges are decided from the `gate` / `zizmor` CI results and a coordinator review against the raw diff.
- The cause has not been identified. To isolate it, the model pin in the Claude workflows was reverted to the default via PR #60 (merged into `main` on 2026-11-17). Whether the Claude review runs successfully after the revert has not been confirmed yet: as of this writing, `claude-review.yml` has no runs after the merge.

## Premise

Wall Doctor detects the barriers to moving an existing project onto AI-DLC v2, judges adoption feasibility from those barriers, and shows a per-asset classification and the next action. The judgment is a static evaluation and is **provisional**: the baseline is AI-DLC 2.11.4 and the target harness is kiro. The target's code, build and tests are not run, and AI-DLC itself is not run.

- **Adoption verdict:** adoptable / conditional / not feasible yet / undeterminable.
- **Asset classification:** carries over as is / carries over after conversion / move to the memory layer / move to the KB (reference only) / manual work / discard.

## What it does

1. **Barrier detection** — static, read-only checks over the target repository: requirements/specs (R1–R5), conventions in steering and a root `CLAUDE.md` / `AGENTS.md` (C1–C4), the agent harness (H1–H5), and architecture (A1–A4). Every finding carries a severity and evidence (file paths and excerpts). The findings feed the adoption barriers.
2. **Adoption evaluation** — scores five axes (conventions, requirements/specs, harness, test foundation, review setup), gives the adoption verdict, classifies each existing asset, and lists the next actions. It is a report only; it changes nothing.
3. **Treatment (barrier-removal trial)** — exactly two deterministic treatments, nothing else:
   - `fix-rename-miss`: fixes a half-finished rename that breaks `tsc`.
   - `rewrite-steering-tech`: rewrites `.kiro/steering/tech.md` from facts measured in the repository, keeping the existing rule lines.

   Treatments require explicit approval and are applied only to a copy. The target repository is never modified.

4. **Measured verification** — in the treated copy it runs build, test, re-diagnosis, and re-evaluation, and prints Before/After side by side, so the effect of removing a barrier is measured. The report ends with either `Revival verified` or `Revival NOT verified` (verified only if build and test both exit 0). Projected scores are never presented as results.
5. **Dashboard** — the UI shows the verdict, barriers, asset classification and next actions for four recorded datasets (two of them also carry a treatment record with measured Before/After).

## Datasets

The dashboard shows four recorded datasets (measured 2026-11-17). All four get the provisional adoption verdict "conditional". Two also carry a treatment record.

| Dataset                          | Kind                              | Barriers | Assets in inventory | Treatment record              |
| -------------------------------- | --------------------------------- | -------- | ------------------- | ----------------------------- |
| `dead-link-cli`                  | Author's sample (decayed harness) | 4        | 3                   | Yes: **Revival verified**     |
| `dead-memo-cli`                  | Author's sample (decayed harness) | 4        | 10                  | Yes: **Revival NOT verified** |
| `4regab/kiro-mobile-bridge`      | Real repository                   | 2        | 91                  | No                            |
| `midnight480/saga-bus-navigator` | Real repository                   | 1        | 99                  | No                            |

## How to run

Requires Node.js >= 22.18.0.

```sh
npm ci

# Detect barriers (read-only)
npm run diagnose -- <targetRepoPath>

# Evaluate the harness (read-only). --out writes Markdown, --json writes JSON.
npm run evaluate -- <targetRepoPath> [--out <report.md>] [--json <result.json>]

# Treat: without --approve this is a dry run (proposals only, nothing copied).
npm run treat -- <targetRepoPath> --copy-to <dir> [--approve t1,t2] [--out <report.md>]
```

`--copy-to` and `--out` must be outside the target; the copy directory must be empty or absent.

## Bot setup (about 3 minutes)

Bot creation steps verified on Kiro Crew 0.13.0 (2026-11-21). The automatic agent and skill registration follows the Crew documentation and has not yet been confirmed on a device. Labels and counts may differ in later versions.

Two names are involved. The **agent** is `diagnostician`; it registers automatically when the app is enabled. The **Bot** is `wall-doctor`; you create it by hand. The Bot name `diagnostician` is reserved by a template and cannot be used.

The diagnostician agent and diagnosis skill register automatically when the app is enabled. The `wall-doctor` Bot is created by hand in about 3 minutes; its auto-approvals must be turned off by hand, as Crew does not let an app or a share file set them.

1. **Create the Bot.** Open Bots → New bot and set Name to `wall-doctor`. Under Advanced settings, set Model to `claude-opus-5.5` and paste this Goal:

   ```text
   You are the diagnostician of AI-DLC Wall Doctor. When asked to diagnose a repository's barriers to adopting AI-DLC v2, run the static, read-only checks for requirements (R1–R5), conventions (C1–C4) and harness (H1–H5), and report each finding with its evidence (file paths and excerpts). Baseline AI-DLC 2.11.4, target harness kiro. Begin every diagnosis report with the Bot name and the model name. State that any verdict is a provisional result of static evaluation. Never modify the target repository. Treatment runs separately, only after a human approves it, and only inside a copy of the target. Never send diagnosis results or pull requests to external repositories.
   ```

2. **Turn off every Bot-layer auto-approval, right after creating the Bot, and confirm the list shows 0/39.** This is the most important step. A new Bot starts with all 39 auto-approvals on, which is the same as the old Trust mode. This is a manual step that fails open: if you skip it, the Bot approves everything by itself. Then open Profile → Settings → Permissions and confirm it is Normal.
3. **Add the agent's abilities.** Open Edit bot → Abilities → Add abilities and choose `diagnostician`. This copies the agent's tools and skill to the Bot, and its instructions become the Bot's instructions. Shell commands still need your approval: only `read`, `grep` and `glob` run without asking, matching the agent's `allowedTools`. Afterwards, check again that the auto-approvals still show 0/39.
4. **Check the schedules.** Open Schedules and confirm that Heartbeat is off and that no schedule exists.

Notes:

- The Goal text is not a safety control. It is an instruction to the model. What actually limits the Bot is the approval settings (step 2) and the tool allowlist.
- The Bot's model is set by the Bot's own settings. The `"model": "auto"` in `agents/diagnostician.json` applies only to chats that use the agent directly.

## Measured results

- **Tests:** `npm test` — 293 tests, 293 passed, 0 failed (measured when this README was written).
- **Treatment on `dead-memo-cli`** (a sample project with a decayed harness; figures recorded by the author from a treat run, not re-run for this README): build exit code 2 → 0, conventions score 0 → 70, verdict "too early" → "partial adoption". The result was still **Revival: NOT verified**: the build was fixed but the barrier removal is not shown to be complete. The tool reports that honestly rather than rounding it up.
- **False-positive check:** the bundled healthy fixture (`fixtures/healthy-mini`) yields 0 findings of the highest severity (labeled "death cause" in the checks) (one warning-level finding, H5: no deny rules) and an axis-score verdict of "ready" (conventions 100 / requirements 100 / harness 85 / test foundation 70 / review 85), as recorded in [docs/diagnosis-core-notes.md](./docs/diagnosis-core-notes.md) and [docs/harness-evaluation-notes.md](./docs/harness-evaluation-notes.md).
- **Scoring bug found by a real-repo run:** a read-only evaluation of a 28-spec real repository drove the requirements axis to 0 because repeated findings of the same check accumulated. Deductions are now capped per check ID per axis (see [docs/harness-evaluation-notes.md](./docs/harness-evaluation-notes.md)).
- **Self-diagnosis of this repository:** measured on 2026-11-13 at commit `c1eeb9821ed9b9447cb1215c02a11bb3dfe2b701` (main, before this change) with `npm run evaluate -- . --json /tmp/self.json`. Conventions 85 / requirements 60 / harness 100 / test foundation 100 / review 100, verdict "partial adoption". The requirements axis is low because R1 (highest severity: no Inception/spec documents) fires: there is no `.kiro/specs/` and no root-level requirements/PRD/spec document. Conventions loses 15 to C4 (a steering file with fewer than 10 non-empty lines). These values may change at HEAD. To reproduce, run the command from a checkout; `--out` and `--json` must point outside the target repository (here, outside this repo). No spec was added to raise the score.

See [docs/treatment-loop-notes.md](./docs/treatment-loop-notes.md) for how the After numbers are produced.

## Development

This project is developed entirely from a phone: Kiro Web sessions produce the changes, and I review and merge pull requests. No change lands without a PR.

CI runs on every PR: lint, format check, typecheck (UI and core), tests, build, offline snapshot verification (`npm run verify:snapshot`: no absolute paths, generated data consistent, engine freshness), a check that the committed `ui/dist` matches a fresh build, and zizmor on the workflows. GitHub Actions are pinned by commit SHA.

Dependency policy:

- Exact version pins (`save-exact=true`).
- A 7-day minimum release age (`min-release-age=7`).
- Install scripts are disabled (`ignore-scripts=true`, and `--ignore-scripts` for installs in target copies).
- `package-lock.json` is committed; CI installs with `npm ci` and verifies signatures with `npm audit signatures`.

For the current state of the automatic Claude Code review workflow (`.github/workflows/claude-review.yml`), see [Known issues](#known-issues). The maintainer reviews every PR.

## Known limits

- Self-diagnosis scores low on the requirements axis (60) because this repository has no spec. Measured on 2026-11-13 at commit `c1eeb98`: conventions 85 / requirements 60 / harness 100 / test foundation 100 / review 100 (verdict: partial). These values may change at HEAD; see [Measured results](#measured-results) for the full hash and how to reproduce them.
- The adoption verdict is provisional (baseline AI-DLC 2.11.4, target harness kiro). Evaluation is static analysis only. It does not run the target's build or tests, because it does not execute code from unknown repositories. (The treatment step does run install with scripts disabled, build, and test, but only inside a disposable copy.)
- Treatment covers two deterministic kinds only. Semantic fixes — for example, implementing a search behavior that a spec describes but the code lacks — are out of scope.
- There is no LLM-based semantic diagnosis, no automatic spec regeneration, and no patrol bot. These were cut from the MVP.
- Dashboard approval is wired to the Kiro Crew Gateway through a **Live session** entry in the dataset switcher, for the patient path typed into the panel. The page starts a session run by the wall-doctor diagnostician, shows its adoption diagnosis (`WALL_DOCTOR_DIAGNOSIS`, provisional, static) as a live entry, lists the tool actions it waits on, and sends Approve / Reject to the session's approval route. Only the two pinned treat commands can be approved from the page. The app declares `permissions.sessionApproval`; the owner must click **Enable and allow chat control** on the app's page before page-side decisions are accepted. That grant covers the app token as a whole: the Gateway lets the app decide approvals in its own sessions, and the restriction to the two pinned treat commands is enforced by this dashboard UI, not by the Gateway. "Live" on the page means the result or diagnosis line was found in a tool-output row of the session history (role `tool` / `tool_result`, or `meta.output`). It is not proof that the line came from the Wall Doctor CLI; which row shape Crew 0.13.0 gives tool output is part of the device re-test. Session start, execution and copy confinement are verified on Crew 0.13.0; page-side approval cards (Issue #72) and reattach after a page remount (Issue #71) await a device re-test. The page sends the session's prompt with `POST /api/chat?ws=1` (a JSON receipt; the bare route streams until the turn ends) and binds to the slot as soon as it is created. On mount it picks up its session again from a saved record or, when the page kept none, from the Gateway session list: the newest `wall-doctor-live-*` session whose history holds this page's own prompt, with the three paths read back from that prompt. While a session is bound, Start is disabled. **Discard live result** removes only the live entry and its saved record and keeps a remount from picking that session up again (the patient repo, the copy and the Crew session are untouched). Without a Gateway connection the built-in demo falls back to a local-state display, labelled "Local display (Gateway not connected)", and nothing runs. The CLI still uses an explicit `--approve` flag.
- Severity thresholds are initial values and may produce false positives or negatives on repositories unlike those tested. To my knowledge, nothing has been validated beyond the fixtures and the sample projects above.

## License

[MIT License](./LICENSE)
