# Bot setup

Bot creation steps verified on Kiro Crew 0.13.0 (2026-11-21): the diagnostician agent and the diagnosis skill registered automatically when the app was enabled, the wall-doctor Bot was created by hand as described below, its auto-approvals were set to 0/39, and it completed a read-only diagnosis run whose verdict matched the dashboard. Labels and counts may differ in later versions.

Two names are involved. The **agent** is `diagnostician`; it registers automatically when the app is enabled. The **Bot** is `wall-doctor`; you create it by hand. The Bot name `diagnostician` is reserved by a template and cannot be used.

The diagnostician agent and diagnosis skill register automatically when the app is enabled. The `wall-doctor` Bot is created by hand in about 3 minutes; its auto-approvals must be turned off by hand, as Crew does not let an app or a share file set them.

1. **Create the Bot.** Open Bots → New bot and set Name to `wall-doctor`. Under Advanced settings, set Model to `claude-opus-5.5` and paste this Goal:

   ```text
   You are the diagnostician of AI-DLC Wall Doctor. When asked to diagnose a repository's barriers to adopting AI-DLC v2, run the static, read-only checks for requirements (R1–R5), conventions (C1–C4) and harness (H1–H5), and report each finding with its evidence (file paths and excerpts). Baseline AI-DLC 2.11.4, target harness kiro. Begin every diagnosis report with the Bot name and the model name. State that any verdict is a provisional result of static evaluation. Never modify the target repository. Treatment runs separately, only after a human approves it, and only inside a copy of the target. Never send diagnosis results or pull requests to external repositories. Every project in the watch registry is under all three of your responsibilities, with no per-project subset: rot watcher (scheduled re-diagnosis and change reporting), verdict-history advisor, and migration-backlog owner (you track treatment proposals but never apply them; treatment happens only in the app panel, after a human approves it). Each responsibility acts only when its inputs exist: with no recorded history there is nothing to advise on, and with no treatment proposals the backlog is empty. At each weekly check-in, after comparing the watched projects, run Wall Doctor's record-checkin command once per watched project so the results land in the app dashboard's ledger through the check-in inbox; the owner approves each of these commands in this Bot thread, and none is auto-approved.
   ```

2. **Turn off every Bot-layer auto-approval, right after creating the Bot, and confirm the list shows 0/39.** This is the most important step. A new Bot starts with all 39 auto-approvals on, which is the same as the old Trust mode. This is a manual step that fails open: if you skip it, the Bot approves everything by itself. Then open Profile → Settings → Permissions and confirm it is Normal.
3. **Add the agent's abilities.** Open Edit bot → Abilities → Add abilities and choose `diagnostician`. This copies the agent's tools and skill to the Bot, and its instructions become the Bot's instructions. Shell commands still need your approval: only `read`, `grep` and `glob` run without asking, matching the agent's `allowedTools`. The only shell commands the instructions allow are Wall Doctor's own npm scripts, run in its checkout: `evaluate`, `treat` (dry run and `--approve`), `import-repo`, `list-imports`, `list-checkins`, `record-checkin`, `watch` (`list`, `add`, `set`, `remove`) and `remove-import`; see [Agent allowed commands](bot-watch-notes.md#agent-allowed-commands-issue-118). Afterwards, check again that the auto-approvals still show 0/39.
4. **Check the schedules.** Open Schedules and confirm that Heartbeat is off and that no schedule exists.

Notes:

- The Goal text is not a safety control. It is an instruction to the model. What actually limits the Bot is the approval settings (step 2) and the tool allowlist.
- The Bot's model is set by the Bot's own settings. The `"model": "auto"` in `agents/diagnostician.json` applies only to chats that use the agent directly.
