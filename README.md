# AI-DLC Wall Doctor

[![CI](https://github.com/k0m0ri/kiro-crew-aidlc-wall-doctor/actions/workflows/ci.yml/badge.svg)](https://github.com/k0m0ri/kiro-crew-aidlc-wall-doctor/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> **Should this project adopt AI-DLC v2 — and what has to happen first?** Wall Doctor reads an existing project's harness (Kiro SDD specs, custom steering, custom agents), measures the barriers to adoption, derives the verdict from the barriers themselves, and shows the next action for every asset.

A Kiro Crew app, built for Kiroween 2026 (category: Resurrection). What gets resurrected is not the project but its outdated development harness: evolving it onto AI-DLC v2 ([awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows)) is how it comes back to life. A Japanese companion version is available in [README.ja.md](./README.ja.md).

The diagnosis is not Kiro-only: it reads whatever harness a project already has — Kiro steering and specs, a root CLAUDE.md or AGENTS.md, custom agents — and it inventories and classifies Claude Code assets as well. AI-DLC v2 is the adoption target the verdict is measured against.

<!-- Demo GIF / video: insert here after filming. -->

## Try it in one minute

Requires Node.js >= 22.18.0.

```sh
npm ci

# Detect barriers (read-only)
npm run diagnose -- <targetRepoPath>

# Adoption verdict + asset classification (read-only)
npm run evaluate -- <targetRepoPath> [--out <report.md>] [--json <result.json>]

# Treat: without --approve this is a dry run (proposals only, nothing copied)
npm run treat -- <targetRepoPath> --copy-to <dir> [--approve t1,t2] [--out <report.md>]
```

Diagnosis never modifies the target. Treatments run only after explicit approval, and only inside a copy; `--copy-to` and `--out` must be outside the target, and the copy directory must be empty or absent.

## What it does

1. **Barrier detection** — static, read-only checks over the target repository: requirements/specs (R1–R5), conventions in steering and a root `CLAUDE.md` / `AGENTS.md` (C1–C4), the agent harness (H1–H5), and architecture (A1–A4). Every finding carries a severity and evidence (file paths and excerpts). The findings feed the adoption barriers.
2. **Adoption verdict** — derived from the barriers by kind, not from a score: adoptable / conditional / not feasible yet / undeterminable. Each existing asset is classified (carries over as is / carries over after conversion / move to the memory layer / move to the KB, reference only / manual work / discard) with a next action. The five legacy axis scores are still computed and shown as a reference section only.
3. **Treatment** — exactly two deterministic barrier-removal treatments: `fix-rename-miss` (fixes a half-finished rename that breaks `tsc`) and `rewrite-steering-tech` (rewrites `.kiro/steering/tech.md` from facts measured in the repository, keeping the existing rule lines). Approval-gated; applied only to a copy.
4. **Measured verification** — inside the treated copy it runs build, test, re-diagnosis and re-evaluation, and prints Before/After side by side: the measured barrier change, not a projection. The report ends with `Revival verified` or `Revival NOT verified` (verified only if build and test both exit 0).
5. **Crew dashboard and live sessions** — the UI shows the recorded datasets below, plus a **Live session** panel: it starts a session run by the wall-doctor diagnostician through the Kiro Crew Gateway, shows its diagnosis as a live entry, and decides the session's approvals in the panel. Only two pinned treat commands can be approved from the page.

All verdicts are **provisional**: static evaluation against AI-DLC 2.11.4, target harness kiro. The target's code, build and tests are not run for diagnosis, and AI-DLC itself is not run. (The treatment step does run install with scripts disabled, build, and test — only inside a disposable copy.)

## Datasets

Five datasets: four recorded runs, plus the bundled healthy fixture. The verdicts are not all the same: the healthy fixture is adoptable as it stands; the decayed samples and the real repositories are conditional, each with named barriers; one treatment is verified end-to-end and the other honestly is not.

| Dataset                          | Kind                                  | Verdict (provisional) | Barriers   | Treatment record              |
| -------------------------------- | ------------------------------------- | --------------------- | ---------- | ----------------------------- |
| `dead-link-cli`                  | Author's sample (decayed harness)     | Conditional           | 4          | Yes: **Revival verified**     |
| `dead-memo-cli`                  | Author's sample (decayed harness)     | Conditional           | 4          | Yes: **Revival NOT verified** |
| `4regab/kiro-mobile-bridge`      | Real repository (read-only diagnosis) | Conditional           | 2          | No                            |
| `midnight480/saga-bus-navigator` | Real repository (read-only diagnosis) | Conditional           | 1          | No                            |
| `healthy-mini` (bundled fixture) | Healthy control                       | **Adoptable**         | 0 blocking | No                            |

Diagnosis results are never sent to the third-party repositories; they are read-only targets.

## Measured results

- **Treatment on `dead-link-cli` (recorded):** after treatments t1 + t2 inside a copy, the C2 barriers went 3 → 0 and the C3 barriers 1 → 0 (total 4 → 0), and build and test passed: **Revival verified**.
- **Treatment on `dead-memo-cli` (recorded):** the treated copy's re-diagnosis showed the barriers removed, but build and test did not both exit 0, so the result is **Revival NOT verified** — reported as-is, not rounded up.
- **Live session on a real device (Kiro Crew 0.13.0, 2026-11-22):** a full panel-only run passed. The panel approved the diagnostician's dry run and treatment t1, the treatment ran only in the copy, the result was recorded as a measured live entry, and the patient repository was verified untouched. A second session's dry run was rejected in the panel and never ran.
- **False-positive control:** the healthy fixture (`fixtures/healthy-mini`) yields no findings of the highest severity and an adoptable verdict.
- **A scoring bug found by a real-repo run:** evaluating a 28-spec real repository drove one axis to 0 because repeated findings of the same check accumulated; deductions are now capped per check ID per axis (see [docs/harness-evaluation-notes.md](./docs/harness-evaluation-notes.md)).
- **Self-diagnosis of this repository:** this repository has no `.kiro/specs/`, so R1 (highest severity: no Inception/spec documents) fires against Wall Doctor itself, and no spec has been added to raise the score. Re-measured figures: measured 2026-11-22 at commit `6ddeef0` with `npm run evaluate -- . --json <outside-the-repo>/self.json`, the adoption verdict is adoptable (provisional) with 0 barriers (0 auto-fixable / 0 needs human work; R1 is reported but not counted as a barrier, because a brownfield project without specs takes AI-DLC's Reverse Engineering path), plus 2 tool-side unconfirmed notes that do not affect the verdict. The legacy axis scores, for reference only, are conventions 100 / requirements 60 / harness 100 / test foundation 100 / review 100.

See [docs/treatment-loop-notes.md](./docs/treatment-loop-notes.md) for how the After numbers are produced.

## The Crew app and the Bot

Enabling the app registers the `diagnostician` agent and the diagnosis skill automatically. A hand-created Bot, `wall-doctor`, operates it: it diagnoses read-only, and treatment happens separately, only after a human approves it, and only inside a copy. Setup takes about 3 minutes and includes one step that matters: a new Bot starts with all 39 auto-approvals on, and they must be turned off by hand — Crew does not let an app or a share file set them. Full steps: [docs/bot-setup.md](./docs/bot-setup.md).

Verified on a real device (Kiro Crew 0.13.0, 2026-11-21): the Bot was created with auto-approvals at 0/39 and completed a read-only diagnosis of `dead-memo-cli` whose verdict matched the dashboard's.

## Development

This project is developed entirely from a phone: Kiro Web sessions produce the changes, and the maintainer reviews every pull request against the raw diff before merging. No change lands without a PR.

CI runs on every PR: lint, format check, typecheck (UI and core), tests, build, offline snapshot verification (`npm run verify:snapshot`: no absolute paths, generated data consistent, engine freshness), a check that the committed `ui/dist` matches a fresh build, and zizmor on the workflows. GitHub Actions are pinned by commit SHA. An automatic Claude Code review also runs on PRs; its findings are treated as leads and are verified against the raw diff before anyone acts on them.

Dependency policy:

- Exact version pins (`save-exact=true`).
- A 7-day minimum release age (`min-release-age=7`).
- Install scripts are disabled (`ignore-scripts=true`, and `--ignore-scripts` for installs in target copies).
- `package-lock.json` is committed; CI installs with `npm ci` and verifies signatures with `npm audit signatures`.

## Known limits

- The adoption verdict is provisional (baseline AI-DLC 2.11.4, target harness kiro). Evaluation is static analysis only; it does not execute code from unknown repositories.
- Treatment covers two deterministic kinds only. Semantic fixes — for example, implementing a search behavior that a spec describes but the code lacks — are out of scope.
- There is no LLM-based semantic diagnosis, no automatic spec regeneration, and no patrol bot. These were cut from the MVP.
- Panel approvals are limited to two pinned treat commands, and that restriction is enforced by this dashboard's UI: the Gateway grant itself (`permissions.sessionApproval`, enabled by the owner) covers the app's own sessions as a whole. What "live" means on the page, and the binding/rediscovery design, are documented in [docs/live-session-notes.md](./docs/live-session-notes.md).
- Severity thresholds are initial values and may produce false positives or negatives on repositories unlike those tested. Validation so far covers the fixtures and sample projects above.
- This repository has no spec documents, so R1 fires in its own diagnosis. R1 is reported as a finding, not as an adoption barrier, which is why the self-diagnosis verdict is adoptable with 0 barriers. The finding is reported, not hidden.

## License

[MIT License](./LICENSE)
