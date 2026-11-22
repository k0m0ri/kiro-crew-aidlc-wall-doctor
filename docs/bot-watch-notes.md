# Bot watch and check-in inbox (Issue #113)

Imported projects go under the wall-doctor Bot's weekly watch after their one-shot Live run. Two host-side channels carry this, both in Wall Doctor's stable per-user area:

- **Dashboard → Bot:** the watch registry `~/.wall-doctor/watch.json`. The dashboard writes it through a pinned CLI; the Bot only reads it.
- **Bot → dashboard:** the check-in inbox `~/.wall-doctor/checkins/`. The Bot's worker writes one record per watched project per check-in through a pinned CLI; the dashboard lists it through another.

This note covers step 1: part A (the core modules, the CLIs and the UI logic modules) and part B (the dashboard wiring, [below](#dashboard-wiring-step-1-part-b)). The agent's allowed commands were added afterwards (Issue #118, [below](#agent-allowed-commands-issue-118)).

## Layout

```
~/.wall-doctor/                     mode 0700, real directory, owned by the user
├── wall-doctor-imports/            imports area (core/import.ts, unchanged rules)
├── watch.json                      watch registry, mode 0600
└── checkins/                       check-in inbox, mode 0700
    └── <projectKey>/               mode 0700
        └── <YYYYMMDDTHHMMSSZ>.json one record per check-in, mode 0600
```

`core/wall-doctor-home.ts` resolves the home once. `WALL_DOCTOR_HOME` overrides it when it is a non-empty absolute path (tests use it); an empty or relative value is ignored, the same rule as `WALL_DOCTOR_IMPORTS_DIR`. The default imports area is now `<home>/wall-doctor-imports`, so it moves with `WALL_DOCTOR_HOME`; `WALL_DOCTOR_IMPORTS_DIR` still wins. Without either variable nothing changes.

Shared confinement rules (`wall-doctor-home.ts`):

- Every directory is created one level at a time with mode 0700 (never `mkdir -p` through an existing path, so a planted symlink is never followed) and must be a real directory, owned by the current uid and not group- or world-writable on every use.
- Every child must be named by a fixed pattern and sit directly in its parent's real path.
- Files are read without following a symlink (`O_NOFOLLOW`) and with a size cap checked on the open descriptor.

## Project key

The registry and the inbox share one key per project (`describeProject` in `core/watch.ts`):

- An **import** (a real directory directly in the verified imports area named `<name>-<8 hex>`) is keyed by its directory name, which is already unique.
- Any other directory is **manual**, keyed by a slug of its absolute real path plus 8 hex characters of the path's SHA-256 (for example `users-k0m0ri-src-dead-memo-cli-1a2b3c4d`), so two paths that slug alike still differ. `targetName` alone is not unique and is not used.
- Paths inside Wall Doctor's own home or imports area that are not an import directory are refused, as are paths with `..` and paths with characters outside `A-Za-z0-9._/-` (the panel's patient path rule). A project under a path with spaces or non-ASCII characters, such as `/Users/Jane Doe/...`, therefore cannot be watched or checked in; this is a known limit.

Key pattern: `^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$`.

## Watch registry: `npm run watch`

```
npm run watch -- add <path> [--diagnosed-at <iso>] [--nonce <hex>]
npm run watch -- set <projectKey> --watched true|false [--nonce <hex>]
npm run watch -- remove <projectKey> [--nonce <hex>]
npm run watch -- list [--nonce <hex>]
```

File schema `wall-doctor/watch@1`:

```jsonc
{
  "schema": "wall-doctor/watch@1",
  "updatedAt": "2026-11-23T00:00:00.000Z",
  "projects": [
    {
      "projectKey": "foo-1a2b3c4d",
      "path": "/Users/u/.wall-doctor/wall-doctor-imports/foo-1a2b3c4d",
      "name": "foo",
      "source": "import", // or "manual"
      "repoUrl": "https://github.com/o/foo", // imports only; null otherwise
      "addedAt": "…",
      "firstDiagnosisAt": "…", // or null
      "watched": true,
      "optedOutAt": null, // a timestamp exactly when watched is false
    },
  ],
}
```

- `add` registers with `watched: true`. Adding a listed project changes nothing except filling a missing `firstDiagnosisAt`; it never undoes an opt-out. `repoUrl` is the clone's `origin` URL from `.git/config` when it passes `checkRepoUrl` (no credentials, query or fragment), else null.
- `set` flips the opt-out flag. `optedOutAt` is set when `watched` becomes false and cleared on opt-in. Setting the current value again changes nothing.
- `remove` drops the entry outright (no tombstone). An unlisted key is a no-op. The page does not approve `remove`; a dashboard delete goes through `remove-import`.
- `list` is read-only and never creates the home or the file.
- Parsing is strict: exactly these fields, typed, `toISOString()`-shaped timestamps, unique keys, at most 200 projects, at most 256 KiB. A file that does not parse is refused and never overwritten.
- Writes are atomic: exclusive-create a temp file next to `watch.json` (mode 0600), write, fsync, rename over the file. On failure the temp file is removed and the old file is untouched.
- Concurrent writers are not locked against each other. The rename prevents torn files, not lost updates: two `add` or `set` runs at the same time (two panel tabs, or a panel and a CLI run) can lose one update. The page is the only intended writer, and every write needs a panel approval.
- A crash between creating the temp file and the rename leaves a `.watch.json.<pid>-<random>.tmp` file in the home. Nothing cleans it up; it is never read.

Every run prints one line `WALL_DOCTOR_WATCH {"schema":"wall-doctor/watch-result@1","nonce","action","file","exists","changed","projectKey","registry"}` (`registry` is null when no file exists yet). A failure prints `WALL_DOCTOR_WATCH_FAILED {"schema","nonce","action","error"}`. Exit codes: 0 done (also when nothing changed), 2 usage or rejected input (bad path, unknown key, bad timestamp), 1 the registry cannot be read or written safely.

## Check-in record: `npm run record-checkin`

```
npm run record-checkin -- <targetRepoPath>
```

Run by the Bot's worker in the Wall Doctor checkout, once per watched project per check-in.

- It runs the same read-only adoption evaluation as the treat dry run (`runAdoptionEvaluation`) and builds the diagnosis with the existing `diagnosisResultLine()`, read back as JSON. The `treat` command and its output are unchanged.
- It writes one file, `checkins/<projectKey>/<generatedAt as YYYYMMDDTHHMMSSZ>.json`:

  ```json
  { "schema": "wall-doctor/checkin@1", "source": "bot-checkin", "projectKey": "…", "recordedAt": "…",
    "diagnosis": { /* exactly wall-doctor/diagnosis-result@1 */ } }
  ```

- A record is written on every run, including "no changes". The dashboard can compare consecutive records itself; the Bot's own baseline comparison stays in its thread.
- Exclusive create (`wx`): a second run in the same second fails and overwrites nothing. This is checked after the evaluation, so a retry within the same second repeats the evaluation work before it fails.
- Size cap: a record whose serialised JSON is larger than 256 KiB (`MAX_CHECKIN_BYTES`, the cap the listing accepts) is refused before anything is created. The command exits 1 with one line naming the record's size and the cap, and nothing is written, so the Bot sees the failure instead of a record the dashboard could never adopt.
- It writes nothing to the target. An inbox that would lie inside the target is refused. A test hashes the fixture before and after.
- It prints a short human summary (verdict, barrier counts, record path), no marker line. Exit codes: 0 recorded, 2 usage or a path that cannot be a patient, 1 evaluation or write failure.

## Check-in listing: `npm run list-checkins`

```
npm run list-checkins -- [--nonce <hex>]
```

Read-only; never creates the inbox. It prints one line:

```
WALL_DOCTOR_CHECKIN_LIST {"schema":"wall-doctor/checkin-list@1","nonce","area","exists","entries":[<checkin@1 records>],"skipped":{"invalid","symlink","oversized"},"omitted"}
```

- Only real directories named like a project key directly in the inbox are read, and in them only files named `YYYYMMDDTHHMMSSZ.json`.
- Each file is read without following a symlink and within 256 KiB. It must parse strictly (the diagnosis with the same rules as the dashboard's `parseDiagnosisLine`), name its own directory's key and match its file name.
- Anything else is skipped and counted under `skipped`; a symlink or an oversized file is counted separately.
- At most 5 records per project, newest first; older ones are counted under `omitted` and not read. At most 200 project directories are read.
- A failure prints `WALL_DOCTOR_CHECKIN_LIST_FAILED {"schema","nonce","error"}` and exits 1.

The 5-per-project cap is a guess at what a history row can hold (3+ projects × 5 records × a few KB each). The device test will tell whether it needs to change.

## Dashboard delete: `npm run remove-import`

```
npm run remove-import -- <importPath> [--nonce <hex>]
```

- The path must be an import directory directly in the verified imports area, checked before anything is removed (`assertImportPath`).
- Then, in this order:
  1. Drop the `watch.json` entry. **This step never blocks the delete.** If the registry cannot be read or written (corrupt JSON, a schema error, oversized, a symlink, an unsafe home), the entry stays, the registry file is left exactly as it was, and the delete goes on. The result line then has `watchEntry: false` and `watchError` set to the reason, so the page can say "directory removed; the watch entry could not be dropped because the registry is unreadable". The stale entry must be removed by hand (or with `npm run watch -- remove <projectKey>`) once the registry is fixed. Until then the Bot sees an entry whose path no longer exists.
  2. Remove `checkins/<projectKey>/`. **This step fails closed.** An unsafe inbox (a symlink, another owner, group- or world-writable) stops the command with exit 1 before the directory is touched, because that is a safety stop rather than a data problem.
  3. Remove the import directory (`removeImport()` in `core/import.ts`, built on `removeInside`).
- What a part-way failure leaves: the directory goes last. If removing it fails after steps 1 and 2 succeeded (for example a permission error on a file inside the clone), the project stays on disk but is already unwatched and its check-in history is gone. Re-running the same command after fixing the cause completes the delete, because each step is a no-op once done. If step 2 fails, the watch entry may already be dropped while the records and the directory stay; re-running after fixing the inbox completes it the same way.
- It prints `WALL_DOCTOR_REMOVE_IMPORT {"schema":"wall-doctor/remove-import@1","nonce","area","path","projectKey","removed":{"importDir","watchEntry","checkins"},"watchError"}` (`watchError` is null when the watch step succeeded), or `WALL_DOCTOR_REMOVE_IMPORT_FAILED {"schema","nonce","error"}`. Exit codes: 0 removed (also when parts were already gone, or when only the watch step failed), 2 usage or not an import directory, 1 IO error (including an unsafe inbox or a failed directory removal).
- `import-repo -- --discard` is unchanged.

## UI logic modules

`ui/src/watch.ts`:

- `pinnedCommand(appDir, request, nonce)` builds the exact commands the page may approve: `watch add`, `watch set`, `watch list`, `list-checkins` and `remove-import`. Every field comes from the page. Invalid fields (unsafe path, malformed key or timestamp, bad nonce, a remove-import path that is not `…/wall-doctor-imports/<name>-<8 hex>`) yield no command.
- `classifyPinnedCommand` approves only `[cd APP &&] npm [--prefix APP] run SCRIPT -- ARGS` with exactly those arguments, on the `classifyListCommand` model. `record-checkin` (the Bot's command) and `watch remove` are never approvable from the page.
- `pinnedPermissions` / `pinnedResult`: any permission row that is not the pinned command, pending or resolved, voids the result. The result is read only from tool-output rows with the request's nonce. Two different results conflict.
- `parseWatchLine` / `parseRemoveImportLine` parse the result lines strictly.

`ui/src/checkins.ts`:

- `parseCheckinListLine` parses the listing line. A record that fails `parseCheckinRecord` is dropped and counted (`dropped`); it never voids the other records. `parseCheckinRecord` validates the diagnosis by running it through `parseDiagnosisLine`.
- The entry id and dedup key is `checkin:<projectKey>:<generatedAt>`. `adoptCheckins` keeps an id it already has, so adopting again is a no-op.
- The ledger cache lives under `kiro-crew-aidlc-wall-doctor.ledger.v1` (owner decision 1, approved). It stores the records and re-validates each one on load. It keeps 20 per project and 200 in total. The inbox files remain the source of truth.
- Data intake only: the module imports no command classifier, and its entries carry no command, nonce, slot or approval field. A test feeds record strings to every classifier and checks that none is approvable.

## Dashboard wiring (step 1 part B)

The controllers are in `ui/src/bot-watch.ts` (no React, tested in `ui/src/bot-watch.test.ts`); the pulldown logic is in `ui/src/recorded-results.ts`; `ui/src/App.tsx` renders both. They run part A's pinned shapes, classifiers and parsers (`watch.ts`, `checkins.ts`) unchanged.

### One session and one approval card per command

Every page-side command (`list-checkins`, `watch list`, `watch set`, `watch add`, `remove-import`) runs the same way as the imports listing:

- An explicit click starts one diagnostician session for it (`wall-doctor-checkins-list-<ms>`, `wall-doctor-watch-<ms>`, `wall-doctor-remove-import-<ms>`). Its prompt carries exactly `pinnedCommand(...)` with a fresh 128-bit nonce and asks the agent to run that command only. The command then waits for one approval card on the page; only the pinned command is approvable there (`classifyPinnedCommand`).
- The result is read with `pinnedResult`: only tool-output rows, only lines with the run's nonce, only when the pinned command was approved here or a resolved pinned permission row is in the history. A permission row for any other command, seen in any read of the run, voids the result; its card stays visible (not approvable) so it can still be rejected. Two different results are a conflict. The result must also answer the request (`resultMatches`: the requested action, project key and path).
- A run ends adopted, failed (the CLI's `…_FAILED` line, a rejection, a conflict, a foreign row, a mismatch), or failed on the wait: the agent's closing reply ("Command done.") seen on two reads with no adopted result, or 3 minutes with no approval card and no result.
- An approval card nobody answers keeps its run waiting (the timeout restarts on every read that shows a card), as in the imports listing. Reject it to end the run.
- One run per kind at a time: the check-in listing, the watch commands (list / set / add share one) and Delete each have their own run.
- `record-checkin` and `watch remove` are never requested from the page: `PinnedRequest` has no such kind and a test checks the prompts.
- A run's session is not picked up again after a reload. A listing or watch command still waiting when the page reloads is lost; click again (one new approval card). No session-pointer store was added for these runs.

### Bot check-in entries in the recorded-results pulldown

- The pulldown's third group, **Bot check-ins**, follows the built-in datasets and the imported result. It shows the **newest check-in per project** (`checkinProjects`), labelled `<project name> · Bot check-in · YYYY-MM-DD` (the name is the diagnosis's `targetName`, the date its `generatedAt`). Several check-ins of a project do not add options.
- Selecting one shows the recorded diagnosis read-only through the live diagnosis view (verdict, barriers), with a **Bot check-in · weekly watch** chip and a provenance line naming the Bot's weekly check-in (`source: bot-checkin`), the project key, `generatedAt` and `recordedAt`. The Live chip and the session line are not shown: a check-in never came from a panel session. No session controls, no Live form, no approval.
- The project's other check-ins in the ledger are listed above the verdict as a short history (date + verdict), newest first. Each opens read-only; the pulldown keeps showing the project's option. The same history is shown on the imported project's recorded result when the ledger has check-ins for its key.
- Selection ids are `checkin:<projectKey>:<generatedAt>`. An id whose entry left the ledger (Delete) falls back to the first built-in dataset.

### Mount and "Check for Bot results"

- On mount, after the live entry has reattached (`live.connect()`), the page reads the ledger cache (`kiro-crew-aidlc-wall-doctor.ledger.v1`) into the pulldown. This starts no session, approves nothing and calls nothing on the Gateway. The bar under the header says the entries come from the cache and that no listing ran on this load.
- **Check for Bot results** runs the pinned `list-checkins` (one approval card). The adopted list is merged into the ledger with `adoptCheckins` (an id already held is a no-op; caps 20 per project, 200 in total) and the cache is saved. The bar then shows how many were listed, how many were new, and how many the CLI or the parser skipped or left out.
- Adopting a listing is data intake only: it never starts a session, never fills the Live form, never approves anything and never changes the watch state.

### Watch state and opt-out per imported project

- Each imported project shows its watch state in the Live panel's import list (under **Load imported projects**) and on its recorded result (the pulldown's import entry). A Bot check-in view has no watch or Delete controls: their path would come from the inbox record, and inbox content never becomes a path a command runs on.
- The state comes only from a `WALL_DOCTOR_WATCH` result line adopted in this page: `watch list`, `watch set` or `watch add`. Until one is adopted the row says the watch state is not loaded and offers **Load watch state** (the pinned `watch list`, one approval card). It is never guessed and never read from the cache. `registry: null` (no `watch.json` yet) reads as "not watched".
- **Opt out of Bot watch** / **Opt in to Bot watch** runs the pinned `watch set <projectKey> --watched false|true` (one approval card), and the row then shows the registry that result line reports.

### Post-adoption registration offer

- When a Live diagnosis of an imported project is adopted (the moment it joins the pulldown as a recorded import), the Live entry and the recorded import offer **Register for Bot watch**. One click runs the pinned `watch add <path> --diagnosed-at <generatedAt> --nonce N` (one approval card); the result line's registry becomes the page's watch state.
- **Not now** registers nothing, and the offer does not come back for that project in this page session (kept in memory; a reload offers it again).
- No offer for a project registered from this page, a project the loaded registry already lists (watched or opted out; `add` never undoes an opt-out), a diagnosis time the pin refuses, or a patient outside the imports area.

### Delete

- Imported projects only (a path directly in `.../wall-doctor-imports`), in the Live panel's import list and on the project's recorded result. **Delete…** first asks for confirmation, naming the project, its path and what goes: the clone, its check-in records and its watch entry on the host, and its recorded result and check-in entries on the dashboard. **Confirm delete of <name>** runs the pinned `remove-import` (one approval card).
- On an adopted result line: the project's check-in entries leave the ledger (`dropProject`, cache saved); its watch entry leaves the page's registry view when `removed.watchEntry` is true; the project leaves the import list; and the live entry is discarded when its patient is that project (its recorded import entry goes with it). Matching is by project key (the import directory name).
- Delete is held back (with the reason shown) while the live entry's session works on that project: starting, still diagnosing, waiting on an approval, or after an approved treatment whose result has not landed. Once the entry is diagnosed or treated, Delete is offered and discards it.
- With `watchError` set, the page says plainly that the directory was removed but the watch entry could not be dropped, with the reason, and that it can be retried once the registry is fixed; **Retry the delete** runs the same pinned `remove-import` again (the CLI is a no-op for the parts already gone).
- A failed line (`WALL_DOCTOR_REMOVE_IMPORT_FAILED`, exit 1: an unsafe inbox or an IO error) changes nothing on the page and shows the error.

### Bot-side approval (owner decision, 2026-11-23)

The Bot's `npm run record-checkin -- <target>` is approved manually in the Bot thread at each weekly check-in, one approval per watched project. The Bot has no auto-approvals. Page-side commands each show one approval card on the dashboard, as above.

## Agent allowed commands (Issue #118)

The diagnostician reads the commands it may run from its prompt in `agents/diagnostician.json` (the Bot gets the same text when the agent is added as its ability). Until Issue #118 that prompt listed only `treat`, `import-repo` and `list-imports`, so the agent refused the Bot-watch commands the page pins.

Device evidence, 2026-11-23, app at main `3774000`:

- The Delete flow's session ended with: "I didn't run it. remove-import isn't one of the commands I'm allowed to run."
- A check-in listing session the same night ended with: "I didn't run it. list-checkins isn't one of the shell commands I'm allowed to run." The same `list-checkins` command and the watch commands ran in other sessions, so the refusal depended on the model's reading of a prompt that did not list them.

The prompt now lists every Wall Doctor npm script the product can ask the agent to run, each only in the Wall Doctor checkout the session names (`npm --prefix <checkout> run <script> -- <args>` or `cd <checkout> && npm run <script> -- <args>`) and only as the exact command the session gives:

| Command | Who asks |
| --- | --- |
| `npm run evaluate -- <targetRepoPath>` | a human in a direct chat (read-only evaluation) |
| `npm run treat -- <target> --copy-to <copyDir>` | Live panel (dry run) |
| `npm run treat -- <target> --copy-to <copyDir> --approve <ids>` | Live panel (applies to the copy) |
| `npm run import-repo -- <https-url> --nonce <hex>` | Live panel import |
| `npm run list-imports -- --nonce <hex>` | Live panel imports listing |
| `npm run list-checkins -- --nonce <hex>` | Check for Bot results |
| `npm run record-checkin -- <targetRepoPath>` | the Bot's weekly check-in (approved in the Bot thread) |
| `npm run watch -- list --nonce <hex>` | Load watch state |
| `npm run watch -- add <path> --diagnosed-at <iso> --nonce <hex>` | Register for Bot watch |
| `npm run watch -- set <projectKey> --watched true\|false --nonce <hex>` | Opt out / opt in |
| `npm run watch -- remove <projectKey> --nonce <hex>` | a human on the host (the page never asks) |
| `npm run remove-import -- <importPath> --nonce <hex>` | Delete |

Nothing else changed: `tools` is still `read`, `grep`, `glob`, `shell`; `allowedTools` is still `read`, `grep`, `glob`, so every one of these commands still waits for a human approval. No other script, directory or tool is allowed. The pinned shapes, the CLIs and the page's classifiers are unchanged.

Drift guard: `ui/src/agent-allowance.test.ts` reads the real `agents/diagnostician.json`, `package.json` and UI sources. It runs the real builders (`pinnedCommand` for every `PinnedRequest` kind, `listCommand`, `importCommand`, `treatCommand` with and without `--approve`) and checks each script, watch subcommand and flag against the prompt's allowed forms. It also scans every non-test file in `ui/src` for `npm --prefix ${...} run SCRIPT` and `script: "SCRIPT"` so a new builder cannot skip the check, pins the allowed set to exactly the eight scripts above (each a `node core/*.ts` script in `package.json`), and checks that shell is still not in `allowedTools`.

## Still open

- **Owner decision 3:** responsibilities scope (all three, or a subset). There is no per-project `responsibilities` field; a subset would come as `watch@2`.
- **Bot charter:** the Bot's Goal text in `docs/bot-setup.md` (and its heartbeat and schedules) waits for decision 3. The agent's allowed commands are no longer open ([Issue #118](#agent-allowed-commands-issue-118)). (Decision 2, the approval cost, is settled: one page-side card per command, and manual Bot-thread approval of `record-checkin`, above.)
- **Device tests:** the Bot reads `watch.json`; a worker runs `record-checkin` and the file lands; the page lists and adopts it; whether Bot worker slots are visible to the app token; the listing line's size through history; the page-side watch and delete runs on a real Gateway.
