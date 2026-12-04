# AI-DLC Wall Doctor

[![CI](https://github.com/k0m0ri/kiro-crew-aidlc-wall-doctor/actions/workflows/ci.yml/badge.svg)](https://github.com/k0m0ri/kiro-crew-aidlc-wall-doctor/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

> **Should this project adopt AI-DLC v2 — and what has to happen first?**

![Wall Doctor dashboard in the Halloween theme, showing the adoption verdict Conditional with 4 blocking barriers for the dead-memo-cli demo dataset](./docs/images/dashboard-halloween.png)

_The Wall Doctor dashboard in Kiro Crew, showing the built-in dead-memo-cli (demo) dataset in the Halloween theme._

Wall Doctor reads an existing project's harness (Kiro steering, specs, custom agents, CLAUDE.md / AGENTS.md), turns static findings into named adoption barriers for AI-DLC v2 (2.11.4), and derives a provisional verdict from those barriers rather than from a score. On dead-link-cli, two approved treatments applied to a copy took it from Conditional (4 barriers) to Adoptable, with build and test going from exit 1 to exit 0. One of the four barriers needed a human decision and is still owed (see [Measured results](#measured-results)).

A Kiro Crew app, built for Kiroween 2026 (category: Resurrection). What gets resurrected is not the project but its outdated development harness: evolving it onto AI-DLC v2 ([awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows)) is how it comes back to life. `dead-link-cli` is the example. Its steering still claimed Node 16, CommonJS and Jest; the code had moved to Node ≥20, ESM and Vitest. A harness that lies to the agent is a dead harness. Wall Doctor measures that gap, treats it in a copy, checks the copy with build and test, and reports `Revival verified` only if both exit 0. A Japanese companion version is available in [README.ja.md](./README.ja.md).

The diagnosis is not Kiro-only: it also inventories and classifies Claude Code assets, and it shows the next action for every asset. AI-DLC v2 is the adoption target the verdict is measured against.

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

1. **Barrier detection** — static, read-only checks over the target repository: requirements/specs (R1–R5), conventions in steering and a root `CLAUDE.md` / `AGENTS.md` (C1–C4), the agent harness (H1–H5: agent definitions in `.kiro/agents` as JSON or Markdown front matter at any depth and those a Crew `app.json` declares, hooks, MCP settings, deny rules), and architecture (A1–A4). Every finding carries a severity and evidence (file paths and excerpts). The findings feed the adoption barriers.
2. **Adoption verdict** — derived from the barriers by kind, not from a score: adoptable / conditional / not feasible yet / undeterminable. Each existing asset is classified (carries over as is / carries over after conversion / move to the memory layer / move to the KB, reference only / manual work / discard) with a next action. The five legacy axis scores are still computed and shown as a reference section only.
3. **Treatment** — exactly two deterministic barrier-removal treatments: `fix-rename-miss` (fixes a half-finished rename that breaks `tsc`) and `rewrite-steering-tech` (rewrites `.kiro/steering/tech.md` from facts measured in the repository, keeping the existing rule lines). Approval-gated; applied only to a copy.
4. **Measured verification** — inside the treated copy it runs build, test, re-diagnosis and re-evaluation, and prints Before/After side by side: the measured barrier change, not a projection. The report ends with `Revival verified` or `Revival NOT verified` (verified only if build and test both exit 0).
5. **Crew dashboard** — one **Recorded result** pulldown holds three groups: the built-in datasets below, imported projects with an adopted diagnosis, and **Bot check-ins**. A dataset view answers what blocks adoption, what happens to each asset, what can be tried and whether it worked, then shows the legacy scores as a reference section. Below that, the **Harness observation (recorded experiment)** section shows one recorded experiment: a rule frozen into a toy project's harness, the code generated afterwards measured against it by a deterministic checker, and the recorded verdict, shown as recorded and not recomputed. **Copy as Markdown** and **Download .md** export a dataset view or the live entry. The header has a **Standard / Halloween** theme toggle (see [Themes](#themes)).
6. **Live sessions and repo import** — the **Live session** panel starts a session run by the wall-doctor diagnostician through the Kiro Crew Gateway, shows its diagnosis as a live entry, and decides the session's approvals in the panel. A repository can be imported by URL: a shallow clone into Wall Doctor's imports area that is only read. An adopted diagnosis of an imported project joins the pulldown as a recorded result. An imported project can be deleted from the page after a confirmation step; Delete removes its clone, its Bot check-in records and its Bot watch entry on the Crew host, and its entries on the dashboard. The original repository is not touched.
7. **Bot watch** — after a diagnosis of an imported project is adopted, the page offers **Register for Bot watch**. A watched project gets the wall-doctor Bot's weekly read-only check-in, which writes one record per project to a check-in inbox on the Crew host. **Check for Bot results** lists the inbox and adds the records to the dashboard's ledger, where they appear under **Bot check-ins** with a per-project history (date and verdict, each opening read-only). Above the history, a "Rules since observation start" line names the steering, `CLAUDE.md` and `AGENTS.md` files added, changed or removed between check-ins, counted from the first check-in that recorded the rule files (the observation start), each with the check-in that first showed the change; it reports differences only and never judges the rules. Each imported project can be opted out of the watch and back in.

Every shell command a live session runs waits for a human approval. The page offers Approve only for the pinned Wall Doctor commands it asked for: the treat dry run and the treat apply, `import-repo`, `list-imports`, `list-checkins`, `watch list`, `watch add`, `watch set` and `remove-import`. A request must match the pinned command argument by argument (checkout directory, paths, treatment ids and a per-run nonce), and anything else can only be rejected. `record-checkin` (the Bot's own command) and `watch remove` (host CLI only) are never approvable from the page.

All verdicts are **provisional**: static evaluation against AI-DLC 2.11.4, target harness kiro. The target's code, build and tests are not run for diagnosis, and AI-DLC itself is not run. (The treatment step does run install with scripts disabled, build, and test — only inside a disposable copy.)

### Themes

The Halloween ("Witch Purple") theme is the default. It renders the whole page on its own dark purple surface in light and dark hosts, with dark-surface variants of the status colours that keep their meanings (green, amber, red, blue, gray). The Standard theme is the alternative in the header toggle.

## Datasets

Five datasets: four recorded runs, plus the bundled healthy fixture. The verdicts are not all the same: the healthy fixture is adoptable as it stands; the decayed samples and the real repositories are conditional, each with named barriers; one treatment is verified end-to-end and the other honestly is not.

| Dataset                          | Kind                                  | Verdict (provisional) | Barriers   | Treatment record              |
| -------------------------------- | ------------------------------------- | --------------------- | ---------- | ----------------------------- |
| `dead-link-cli`                  | Author's sample (decayed harness)     | Conditional           | 4          | Yes: **Revival verified**     |
| `dead-memo-cli`                  | Author's sample (decayed harness)     | Conditional           | 4          | Yes: **Revival NOT verified** |
| Third-party dataset A            | Real repository (read-only diagnosis) | Conditional           | 2          | No                            |
| Third-party dataset B            | Real repository (read-only diagnosis) | Conditional           | 1          | No                            |
| `healthy-mini` (bundled fixture) | Healthy control                       | **Adoptable**         | 0 blocking | No                            |

Third-party datasets A and B are real third-party Kiro projects, diagnosed read-only at recorded commits; the results were never sent to those repositories. Their names are withheld because one of them carries no license.

## Measured results

- **Treatment on `dead-link-cli` (recorded):** after treatments t1 + t2 inside a copy, the C2 barriers went 3 → 0 and the C3 barriers 1 → 0 (total 4 → 0), and build and test passed: **Revival verified**. One of the four barriers was a human-decision item (C3: a dangling path reference in .kiro/steering/tech.md). It no longer registers because the treatment rewrote the file that held the line; whether the reference now points to the right place is unverified.
- **Treatment on `dead-memo-cli` (recorded):** the treated copy's re-diagnosis showed the barriers removed, but build and test did not both exit 0, so the result is **Revival NOT verified** — reported as-is, not rounded up.
- **Live session on a real device (Kiro Crew 0.13.0, 2026-11-22):** a full panel-only run passed. The panel approved the diagnostician's dry run and treatment t1, the treatment ran only in the copy, the result was recorded as a measured live entry, and the patient repository was verified untouched. A second session's dry run was rejected in the panel and never ran.
- **Re-verification of reported findings:** 152 of 152 findings (481 cited evidence items) were re-verified against the target repositories at the recorded commits, and none was contradicted. This is precision, not recall: barriers the tool may have missed were not independently enumerated. The re-verification was done by the maintainer, not by an independent third party.
- **False-positive control:** the healthy fixture (`fixtures/healthy-mini`) yields no findings of the highest severity and an adoptable verdict.
- **A scoring bug found by a real-repo run:** evaluating a 28-spec real repository drove one axis to 0 because repeated findings of the same check accumulated; deductions are now capped per check ID per axis (see [docs/harness-evaluation-notes.md](./docs/harness-evaluation-notes.md)).
- **Self-diagnosis of this repository:** measured 2026-11-22 at commit `1edebe9` (engine commit `14dbb02`) with `npm run evaluate -- . --json <outside-the-repo>/self.json`. The repository has one spec, `.kiro/specs/harness-observation/`, with requirements, design and tasks, so R1 reports the spec documents as present. Two requirements findings fire against Wall Doctor itself: R2 (highest severity: that spec's `requirements.md` has no headings for error cases, non-functional requirements or acceptance criteria) and R4 (sign: 7 of 7 tasks unchecked in its `tasks.md`). R5 has nothing to compare (no matching-method statement in requirements or design). Neither finding counts as an adoption barrier: an existing spec goes to the KB as reference only. The adoption verdict is adoptable (provisional) with 0 barriers (0 auto-fixable / 0 needs human work) and 0 target-specific unconfirmed items, plus 2 tool-side unconfirmed notes about the lint hook that do not affect the verdict. The legacy axis scores, for reference only, are conventions 100 / requirements 45 / harness 100 / test foundation 100 / review 100. The change that rewrote this passage also ticked the spec's 7 task boxes (all 7 tasks had shipped); re-run on that changed tree with the same engine, R4 reports all 7 tasks done (information) and the requirements score is 60, while R2, the verdict, the barrier counts and the unconfirmed counts stay as above.

See [docs/treatment-loop-notes.md](./docs/treatment-loop-notes.md) for how the After numbers are produced.

## The Crew app and the Bot

Enabling the app registers the `diagnostician` agent and the diagnosis skill automatically. A hand-created Bot, `wall-doctor`, operates it: it diagnoses read-only, and treatment happens separately, only after a human approves it, and only inside a copy. Setup takes about 3 minutes and includes one step that matters: a new Bot starts with all 39 auto-approvals on, and they must be turned off by hand — Crew does not let an app or a share file set them. Full steps: [docs/bot-setup.md](./docs/bot-setup.md).

Verified on a real device (Kiro Crew 0.13.0, 2026-11-21): the Bot was created with auto-approvals at 0/39 and completed a read-only diagnosis of `dead-memo-cli` whose verdict matched the dashboard's.

**Bot watch and the check-in inbox.** The Bot also runs the weekly check-in over the watch registry (`~/.wall-doctor/watch.json` on the Crew host). The dashboard writes the registry through pinned commands (Register for Bot watch, opt out / opt in, Delete); the Bot only reads it. For each watched project the Bot runs `npm run record-checkin`, which evaluates the project read-only and writes one record to the check-in inbox (`~/.wall-doctor/checkins/`). A check-in runs one of two ways. When you start it in the Bot thread, each `record-checkin` is approved by hand, one approval per watched project. When the owner-created weekly schedule runs it, the schedule's Approval is set to Auto-approve, so the commands run without waiting and the records land in the inbox; they enter the dashboard only when you run Check for Bot results. The Bot's own auto-approvals stay off (0/39). The Bot's charter is read-only: it never modifies a target, never treats, and never sends results anywhere. For the schedule setup (one 7-day interval schedule with Auto-approve; Heartbeat stays off), see [docs/bot-setup.md](./docs/bot-setup.md) step 4. Treatments run only from the dashboard's Live session panel, after a human approves them, and only inside a copy. In the dashboard, **Check for Bot results** lists the inbox (one approval card) and adds the records to the dashboard's ledger, where they appear under **Bot check-ins**. Opting a project out keeps it in the registry with the watch turned off; Delete also removes its watch entry. Design and limits: [docs/bot-watch-notes.md](./docs/bot-watch-notes.md).

Verified on a real device (2026-11-23): adopting Bot check-in results into the dashboard and registering a project for Bot watch. Not yet verified on a device: the re-test of the Delete cascade (clone, check-in records and watch entry) after the agent's allowed commands were fixed.

## How Kiro was used

- **Spec-driven development:** `.kiro/specs/harness-observation/` holds the requirements, design and tasks for the harness-observation feature.
- **Steering:** `.kiro/steering/` holds `product.md`, `tech.md`, `structure.md` and `development-rules.md`.
- **Hook:** `.kiro/hooks/lint.json` runs `npm run lint` on `PostToolUse`.
- **Kiro Crew App Kit:** `app.json` declares the `diagnostician` agent (`agents/diagnostician.json`) and the `diagnosis` skill (`skills/diagnosis`), requests the Gateway's `sessionApproval` permission, and ships the dashboard UI.
- **Kiro Crew Bot:** `wall-doctor` runs the read-only weekly check-in. The Bot's own auto-approvals stay off; only the owner-created weekly schedule is set to Auto-approve (see [The Crew app and the Bot](#the-crew-app-and-the-bot)).
- **Kiro Web:** every change is made from a phone in a Kiro Web session and reviewed as a pull request (see [Development](#development)).

## Development

This project is developed entirely from a phone: Kiro Web sessions produce the changes, and the maintainer reviews every pull request against the raw diff before merging. No change lands without a PR.

CI runs on every PR: lint, format check, typecheck (UI and core), tests, build, offline snapshot verification (`npm run verify:snapshot`: no absolute paths, generated data consistent, engine freshness), a check that the committed `ui/dist` matches a fresh build, and zizmor on the workflows. GitHub Actions are pinned by commit SHA. An automatic Claude Code review also runs on PRs; its findings are treated as leads and are verified against the raw diff before anyone acts on them.

Tests (`npm test`): 1028 tests (1026 pass, 2 skipped) at `381ba3d`.

`verify:snapshot` checks internal consistency (no absolute paths, generated data matches, engine freshness); it is not a re-measurement. Re-measuring the third-party datasets is possible only from the maintainer's local copies, because their names and commits are withheld.

Dependency policy:

- Exact version pins (`save-exact=true`).
- A 7-day minimum release age (`min-release-age=7`).
- Install scripts are disabled (`ignore-scripts=true`, and `--ignore-scripts` for installs in target copies).
- `package-lock.json` is committed; CI installs with `npm ci` and verifies signatures with `npm audit signatures`.

## Known limits

- The adoption verdict is provisional (baseline AI-DLC 2.11.4, target harness kiro). Evaluation is static analysis only; it does not execute code from unknown repositories.
- Treatment covers two deterministic kinds only. Semantic fixes — for example, implementing a search behavior that a spec describes but the code lacks — are out of scope.
- There is no LLM-based semantic diagnosis and no automatic spec regeneration. These were cut from the MVP.
- The Bot watch is a read-only weekly check-in, not a patrol that acts: it records diagnoses and never treats. Its schedule is configured as one 7-day interval schedule with Auto-approve, verified to complete unattended on a device on 2026-12-05 (sleep catch-up is not yet device-tested). Separately, the Delete cascade still has to be re-tested on a device (see [The Crew app and the Bot](#the-crew-app-and-the-bot)).
- Panel approvals are limited to the pinned Wall Doctor commands listed under [What it does](#what-it-does), and that restriction is enforced by this dashboard's UI: the Gateway grant itself (`permissions.sessionApproval`, enabled by the owner) covers the app's own sessions as a whole. What "live" means on the page, and the binding/rediscovery design, are documented in [docs/live-session-notes.md](./docs/live-session-notes.md).
- Severity thresholds are initial values and may produce false positives or negatives on repositories unlike those tested. Validation so far covers the fixtures and sample projects above.
- This repository's own spec draws R2 (highest severity) in its self-diagnosis, and drew R4 (sign) until its task boxes were ticked. Both are reported as findings, not as adoption barriers, which is why the self-diagnosis verdict is adoptable with 0 barriers. The findings are reported, not hidden.

## License

[MIT License](./LICENSE)
