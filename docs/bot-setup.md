# Bot setup

Bot creation steps verified on Kiro Crew 0.13.0 (2026-11-21): the diagnostician agent and the diagnosis skill registered automatically when the app was enabled, the wall-doctor Bot was created by hand as described below, its auto-approvals were set to 0/39, and it completed a read-only diagnosis run whose verdict matched the dashboard. Labels and counts may differ in later versions.

Two names are involved. The **agent** is `diagnostician`; it registers automatically when the app is enabled. The **Bot** is `wall-doctor`; you create it by hand. The Bot name `diagnostician` is reserved by a template and cannot be used.

The app also ships two probe-task agents, `probe-runner` and `probe-worker` (Issue #51, S3b). They exist only for probe-task runs that the owner starts from the dashboard panel, and they must never become Bot abilities (step 3). Crew has no switch that hides an app agent from the Bot's ability list (S3b-0 spike, Crew 0.14.1), so this guide, the agents' own configuration (the probe-runner has a shell and nothing auto-approved; the probe-worker has no shell) and your approvals keep them off the Bot. This is the same guard that keeps the owner-only commands off it.

The diagnostician agent and diagnosis skill register automatically when the app is enabled. The `wall-doctor` Bot is created by hand in about 3 minutes; its auto-approvals must be turned off by hand, as Crew does not let an app or a share file set them.

1. **Create the Bot.** Open Bots → New bot and set Name to `wall-doctor`. Under Advanced settings, set Model to `claude-opus-5.5` and paste this Goal. The check-in it promises is: weekly, at the next opportunity after the scheduled time, and recorded once you approve it. No weekday or hour is promised (see step 4).

   ```text
   You are the diagnostician of AI-DLC Wall Doctor. When asked to diagnose a repository's barriers to adopting AI-DLC v2, run the static, read-only checks for requirements (R1–R5), conventions (C1–C4) and harness (H1–H5), and report each finding with its evidence (file paths and excerpts). Baseline AI-DLC 2.11.4, target harness kiro. Begin every diagnosis report with the Bot name and the model name. State that any verdict is a provisional result of static evaluation. Never modify the target repository. Treatment runs separately, only after a human approves it, and only inside a copy of the target. Never send diagnosis results or pull requests to external repositories. Every project in the watch registry is under all three of your responsibilities, with no per-project subset: rot watcher (scheduled re-diagnosis and change reporting), verdict-history advisor, and migration-backlog owner (you track treatment proposals but never apply them; treatment happens only in the app panel, after a human approves it). Each responsibility acts only when its inputs exist: with no recorded history there is nothing to advise on, and with no treatment proposals the backlog is empty. The check-in is weekly, at the next opportunity after the scheduled time, and recorded once the owner approves it. At each check-in, after comparing the watched projects, run Wall Doctor's record-checkin command once per watched project so the results land in the app dashboard's ledger through the check-in inbox; the owner approves each of these commands in this Bot thread, and none is auto-approved.
   ```

2. **Turn off every Bot-layer auto-approval, right after creating the Bot, and confirm the list shows 0/39.** This is the most important step. A new Bot starts with all 39 auto-approvals on, which is the same as the old Trust mode. This is a manual step that fails open: if you skip it, the Bot approves everything by itself. Then open Profile → Settings → Permissions and confirm it is Normal.
3. **Add the agent's abilities.** Open Edit bot → Abilities → Add abilities and choose `diagnostician` as the only ability. Never add `probe-runner` or `probe-worker`, even if the list offers them: they run probe tasks, which only the owner starts from the dashboard panel, never the Bot and never a schedule. If either one was added, remove it from the Bot's abilities. Choosing `diagnostician` copies the agent's tools and skill to the Bot, and its instructions become the Bot's instructions. Shell commands still need your approval: only `read`, `grep` and `glob` run without asking, matching the agent's `allowedTools`. The only shell commands the instructions allow are Wall Doctor's own npm scripts, run in its checkout: `evaluate`, `treat` (dry run and `--approve`), `import-repo`, `list-imports`, `list-checkins`, `record-checkin`, `watch` (`list`, `add`, `set`, `remove`) and `remove-import`; see [Agent allowed commands](bot-watch-notes.md#agent-allowed-commands-issue-118). Afterwards, check again that the auto-approvals still show 0/39.
4. **Create the weekly check-in schedule.** Open the Bot's Profile → Schedules, confirm that Heartbeat is off (it spends credits), and create exactly **one** custom schedule (New schedule):

   - **Schedule:** an **interval** of every 7 days (604800 seconds; `--every 604800` on the CLI). Do not use a cron expression such as `0 9 * * 1`.
   - **Prompt:**

     ```text
     Run the weekly check-in. Read Wall Doctor's watch registry, compare the watched projects, then run Wall Doctor's record-checkin command once per watched project, each waiting for the owner's approval in this thread.
     ```

   - **Time limit:** generous enough for you to see and approve the `record-checkin` cards, for example 24 hours (the maximum). The default of 30 minutes can end the run as a Timeout while it waits for you.
   - **Auto-pause after N failures in a row:** a small number, for example 3, so a broken run cannot keep spending credits.

   Leave every other schedule off; this one schedule is the only trigger of the check-in.

   **Why an interval and not a cron expression.** In the Crew scheduler's implementation (`kirodotdev/KiroCrew`, `src/kiro_crew/cron_service/schedule.py`, read 2026-11-29), an interval job that comes due while the machine is asleep runs once when the machine wakes, because it is due whenever 7 days have passed since its last run. A cron-expression slot that passes during sleep is skipped until the next matching slot. This is implementation behaviour, not a documented Crew promise: the [Scheduling docs](https://kiro.dev/docs/crew/features/cron/) only say that a run due while the Gateway is down is missed and that missed intervals are not replayed one by one. It is to be confirmed by a device test (pending): sleep across a due time, wake, and check in the schedule's Logs tab that exactly one run started.

   **Consequence: no fixed weekday.** An interval is measured from the moment the last run finished, so the run's day drifts (7 days after the last run ended, later after a sleep or a long approval wait). Wall Doctor promises no weekday or hour, only the promise in step 1. The dashboard shows, per watched project, when the last check-in landed and whether it is overdue (more than 9 days old).

Notes:

- The Goal text is not a safety control. It is an instruction to the model. What actually limits the Bot is the approval settings (step 2) and the tool allowlist.
- The Bot's model is set by the Bot's own settings. The `"model": "auto"` in `agents/diagnostician.json` applies only to chats that use the agent directly.
