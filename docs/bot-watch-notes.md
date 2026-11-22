# Bot watch and check-in inbox (Issue #113)

Imported projects go under the wall-doctor Bot's weekly watch after their one-shot Live run. Two host-side channels carry this, both in Wall Doctor's stable per-user area:

- **Dashboard → Bot:** the watch registry `~/.wall-doctor/watch.json`. The dashboard writes it through a pinned CLI; the Bot only reads it.
- **Bot → dashboard:** the check-in inbox `~/.wall-doctor/checkins/`. The Bot's worker writes one record per watched project per check-in through a pinned CLI; the dashboard lists it through another.

This note covers step 1 part A: the core modules, the CLIs and the UI logic modules. Nothing is wired into `App.tsx` yet, and the agent config (`agents/diagnostician.json`) and `docs/bot-setup.md` are unchanged. Both wait for the open owner decisions listed at the end.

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

## UI logic modules (not wired)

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

## Still open

- **Part B (after PR #114 merges):** `App.tsx` wiring (Bot check-in entries in the recorded-results pulldown, watch state and opt-out per imported project, Delete with confirmation, the post-adoption "register for Bot watch" offer, mount-time reattach of the check-in listing), `ui/src/recorded-results.ts`, the two docs #114 touches, and a rebuilt `ui/dist`.
- **Owner decision 2:** approval cost. Page-side registry writes, the check-in listing and delete each show one approval card. The Bot-side `record-checkin` needs a Bot-thread approval per project unless that single command is allowed for the Bot.
- **Owner decision 3:** responsibilities scope (all three, or a subset). There is no per-project `responsibilities` field; a subset would come as `watch@2`.
- **Agent config and Bot charter:** listing the new commands in `agents/diagnostician.json` and the charter text in `docs/bot-setup.md` wait for decisions 2 and 3. That is a permission change and needs its own review.
- **Device tests:** the Bot reads `watch.json`; a worker runs `record-checkin` and the file lands; the page lists and adopts it; whether Bot worker slots are visible to the app token; the listing line's size through history.
