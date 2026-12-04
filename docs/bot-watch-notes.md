# Bot watch and check-in inbox (Issue #113)

Imported projects go under the wall-doctor Bot's weekly watch after their one-shot Live run. Two host-side channels carry this, both in Wall Doctor's stable per-user area:

- **Dashboard → Bot:** the watch registry `~/.wall-doctor/watch.json`. The dashboard writes it through a pinned CLI; the Bot only reads it.
- **Bot → dashboard:** the check-in inbox `~/.wall-doctor/checkins/`. The Bot's worker writes one record per watched project per check-in through a pinned CLI; the dashboard lists it through another.

This note covers step 1: part A (the core modules, the CLIs and the UI logic modules) and part B (the dashboard wiring, [below](#dashboard-wiring-step-1-part-b)). The agent's allowed commands were added afterwards (Issue #118, [below](#agent-allowed-commands-issue-118)), and so was the rules manifest in check-in records (Issue #121, [below](#rules-manifest-and-rules-since-observation-start-issue-121)). The live harness observation of frozen rules (Issue #51, S1 and S2: `experiments/`, `observations/`, the owner's declarations and the listing's `experiments` field with its harness-change segments) is documented in [harness-observation-notes.md](harness-observation-notes.md).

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
- Any other directory is **manual**, keyed by a slug of its absolute real path plus 8 hex characters of the path's SHA-256 (for example `users-user-src-dead-memo-cli-1a2b3c4d`), so two paths that slug alike still differ. `targetName` alone is not unique and is not used.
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
    "diagnosis": { /* exactly wall-doctor/diagnosis-result@1 */ },
    "rules": { /* wall-doctor/rules-manifest@1, optional (Issue #121) */ } }
  ```

  `rules` is an optional sixth key, captured right after the evaluation ([below](#rules-manifest-and-rules-since-observation-start-issue-121)). The schema stays `checkin@1`: both validators (`core/checkin.ts` and `ui/src/checkins.ts`) accept exactly the five keys, or six where the sixth validates strictly as a manifest. Records written before Issue #121 have no `rules` and validate, list and display exactly as before.

- A record is written on every run, including "no changes". The dashboard can compare consecutive records' diagnoses itself (the listing carries the newest 5 per project). Rule changes are the exception: the page never holds the first record or an unbroken run of records, so they are derived in core over the whole inbox and the listing carries the result (`rules`, below). The Bot's own baseline comparison stays in its thread.
- Exclusive create (`wx`): a second run in the same second fails and overwrites nothing. This is checked after the evaluation, so a retry within the same second repeats the evaluation work before it fails.
- Size cap: a record whose serialised JSON is larger than 256 KiB (`MAX_CHECKIN_BYTES`, the cap the listing accepts) is refused before anything is created. The command exits 1 with one line naming the record's size and the cap, and nothing is written, so the Bot sees the failure instead of a record the dashboard could never adopt. The rules manifest never causes this: a record that would be over the cap with its manifest is written with a degraded one (`files: []`, `complete: false`, `omitted`: the total), and only a diagnosis over the cap on its own still fails.
- It writes nothing to the target. An inbox that would lie inside the target is refused. A test hashes the fixture before and after.
- It prints a short human summary (verdict, barrier counts, how many rule files the manifest lists, record path), no marker line. Exit codes: 0 recorded, 2 usage or a path that cannot be a patient, 1 evaluation or write failure.

## Check-in listing: `npm run list-checkins`

```
npm run list-checkins -- [--page <n>] [--nonce <hex>]
```

Read-only; never creates the inbox. The listing is printed as part lines grouped into pages (Issue #160), each line a complete envelope:

```
WALL_DOCTOR_CHECKIN_LIST {"schema":"wall-doctor/checkin-list@3","nonce","listing","page":{"index","of"},"part":{"index","of","project"},"area","exists","entries":[<checkin@1 records>],"skipped":{"invalid","symlink","oversized"},"omitted","rules":[<rules observations>],"experiments":[<live harness experiments, Issue #51>],"probes":[<probe tasks>]}
```

- With `--page N` (what the dashboard runs, one page per pinned run) it prints only page N: one short header line, then that page's part lines, within the page budget ([Paging across runs](#paging-across-runs-issue-160-2026-12-02)). A page past the last one prints `WALL_DOCTOR_CHECKIN_LIST_FAILED` and exits 1. `N` is 0 to 999 without leading zeros.
- Without `--page` (for a terminal) it prints the human summary (verdicts per record, experiments, probe tasks, skip counts) and then every page's lines in order.

- Only real directories named like a project key directly in the inbox are read, and in them only files named `YYYYMMDDTHHMMSSZ.json`.
- Each file is read without following a symlink and within 256 KiB. It must parse strictly (the diagnosis with the same rules as the dashboard's `parseDiagnosisLine`), name its own directory's key and match its file name.
- Anything else is skipped and counted under `skipped`; a symlink or an oversized file is counted separately.
- At most 5 records per project, newest first; older ones are counted under `omitted`. At most 200 project directories are read. The listed entries never carry the manifest (always the five keys).
- `rules`: one rules observation per project that has a manifest-bearing record (Issue #121). To derive it, the listing also reads the project's older records (at most 520, `MAX_RULES_HISTORY`). This extra read does not change `skipped` or `omitted`, which describe the listed records only. An invalid older record is left out of the observation.
- A failure prints `WALL_DOCTOR_CHECKIN_LIST_FAILED {"schema","nonce","error"}` and exits 1.

### Part lines (Issue #160)

What was measured: on device (2026-12-01, Crew 0.13.1) a listing of 6 records (3 projects × 2) printed one marker line of 9,372 characters (12,034 bytes of stdout). The tool output in the Crew UI showed the whole line, but the panel found no parseable line with the nonce in the history rows it reads, and ended with "no result" (`pinnedResult` status `none`). The same bytes fed straight to the parser give 6 entries and 0 dropped. A listing of 3 records was adopted on 2026-11-23. So a history row as the app reads it holds less than the 9,372-character line. Whether the limit is per line or per row, and its exact size, has not been measured. A local reproduction (realistic records, a row cut at 8,192 characters, either the whole text or each line) gives `none` on the single-line listing.

The single line is replaced by part lines. All parts of one run carry the same schema, nonce, `area`, `exists` and `part.of`:

- Part 0 (`project: null`) carries the inbox counts (`skipped`, `omitted`) and no items. An empty inbox is still one line.
- Every other part carries items of one project only, in key order: its records, then its rules observation, experiments and probe tasks. Its counts are 0. A project's items are packed greedily into parts of at most `CHECKIN_LIST_PART_BYTES` (4,000 UTF-8 bytes per line, marker included), under half the lost line. A single item larger than that gets a part of its own; a record is never split.
- Measured with real records of the size seen on device (`ui/src/checkin-list-parts.test.ts`): at the design size (3 projects × 5 records) the listing is 10 lines and the largest is 3,533 bytes. One project's 5 records with its rules observation on one line would be 7,454 characters (8,454 bytes), about 80% of the lost line, which is why a project is split rather than printed as one line.
- Each extra part repeats the envelope, about 400 bytes (the 6-record reproduction prints 4 part lines and 12,619 bytes of stdout, against 1 line and 11,405 bytes before).

The page reassembles the parts (`assembleCheckinList`, used by `pinnedResult` through `assemblePinned` and by `checkinListFromRows`):

- Each line is parsed on its own with the same strict rules as before, plus the part rules: `part` has exactly `index`, `of` and `project`; `index < of ≤ 10,000`; part 0 has no project and no items; any other part has zero counts and a valid project key. A rules observation, experiment or probe task of another project rejects the line. A record that fails `parseCheckinRecord`, or names another project, is dropped and counted; it never voids the other records.
- Lines are read only from tool-output rows and only with the run's nonce. Exact repeats of a line (content and `meta.output`) count once.
- Items are united and counts summed. Two parts conflict, and nothing is adopted, when they disagree on `area`, `exists` or `of`, claim the same index with different content, carry the same record id with different content, or put together hold two rules observations of one project or one experiment or probe task twice.
- A part that is not found or does not parse (a cut line) is counted in `missingParts` and never voids the others. Such a listing is incomplete: its records are added to the ledger, but the rules, experiments and probe caches, which are replaced wholesale, are left as they were until a complete listing comes in. The panel's "Last check" line says how many of the listing lines could not be read.
- A `WALL_DOCTOR_CHECKIN_LIST_FAILED` line still ends the run with its error when no part was read.
- `checkin-list@1` lines (the single line) are no longer accepted. The page and the CLI ship from the same checkout, so they change together.

What this left open (PR #161): if the limit is per row (the whole tool output), the parts after the cut are still lost. The device re-test was to tell: all records adopted with 0 missing would mean a per-line limit; some missing, a per-row limit that needs paging across runs. The re-test below found a per-row limit.

### Device re-test: the limit is per row (2026-12-02, Crew 0.14.0)

The part lines (`checkin-list@2`, app at main `19ee502`) were re-tested on device with the same 6 inbox records. Pinned session `wall-doctor-checkins-list-1796217277174`; the command was approved in the panel and completed. The panel reported "3 listed, 2 new; incomplete: 2 of 6 listing line(s) could not be read" and did not refresh the rules, experiments and probe caches (as designed for an incomplete listing). The ledger then held 5 Bot check-in results, so 5 of the 6 inbox records had been adopted over all checks, and one was still missing.

Measured off-device with the same code and records: the human summary was about 950 characters, the 6 part lines 331 / 2,228 / 2,527 / 2,550 / 2,849 / 2,869 characters (13,354 in total), and the whole stdout about 14,000. The summary and parts 0 to 3 (about 8.6K characters) were readable; the cut fell inside the 5th part. So the history row the panel reads holds roughly 9-10K characters of the whole tool output, and the marker lines alone are over that: no trimming of the summary can make one run complete.

### Paging across runs (Issue #160, 2026-12-02)

`checkin-list@3` groups the parts into pages and the panel reads one page per pinned run. It is a new schema version because every line gains two required fields (`listing`, `page`) and the page rejects `@2` lines, which carry neither. As before, the page and the CLI ship from the same checkout and change together.

Core (`checkinListPages` in `core/checkin.ts`):

- **Page budget.** One run's whole stdout, header and line feeds included, stays within `CHECKIN_LIST_PAGE_BYTES` (6,000 UTF-8 bytes; bytes are never fewer than characters). That is under two thirds of the observed row. 400 bytes of it are kept for the header (`CHECKIN_LIST_HEADER_BYTES`); the header is numbers only (no path or name), so it always fits.
- **Line budget (unchanged).** A part line stays within 4,000 bytes. Items are packed greedily so that both budgets hold: a project's next item joins the current part when the line and the page still fit, else it starts a new part, on a new page when the page is full. Projects stay in key order and items in order, and a page holds consecutive parts, so the pages in order are exactly the unpaged parts.
- **Oversized items.** An item larger than a budget is never split: it gets a part of its own and, when it does not fit the page room, a page of its own. That page is then over the page budget; nothing smaller is possible without splitting a record. Such a page may still be cut on device, and the panel then reports it as missing like any lost page.
- **Discovery.** Every line carries `page: {index, of}`, so the first run (page 0) tells the panel how many runs follow. Part 0 (the inbox counts) is always on page 0.
- **Listing id.** Every line carries `listing`, 16 hex characters of the SHA-256 of the listing's content (not the nonce). Pages of one check that carry another id come from a changed inbox (a Bot check-in landed between two runs) and are not put together with page 0's.
- **Header.** Page 1 states the whole listing truthfully (records, projects, rules observations, experiments, probe tasks and skip counts) and every page states what it carries ("this page: N line(s), R record(s), O other item(s)"). The per-record summary lines do not fit a page; they are printed by the CLI without `--page`.
- At most `CHECKIN_LIST_MAX_PAGES` (1,000) pages; the CLI fails rather than print more.

Measured (`ui/src/checkin-list-parts.test.ts`, records of the device's size, every project with a rules observation):

| Inbox | Unpaged part lines | Page runs | stdout bytes per run |
| --- | --- | --- | --- |
| 3 projects × 2 (device) | 7 lines, 14,254 characters | 3 | 5,625 / 5,129 / 5,138 |
| 3 projects × 5 (design size) | 16 lines, 33,629 characters | 8 | 5,300 / 4,829 / 5,146 / 4,805 / 5,132 / 4,815 / 4,815 / 2,788 |

A record of this size is about 1,700 characters (1,900 UTF-8 bytes; the diagnosis text has non-ASCII characters), so two do not fit one 4,000-byte line, and each line repeats an envelope of about 450 bytes. A page therefore carries two records (plus a rules observation where one fits), and the number of runs grows with the records, not with the projects. At the design size that is 8 runs and 8 approvals per check. Fewer runs would need a larger page budget (closer to the measured row) or smaller records.

The panel (`createBotWatch` in `ui/src/bot-watch.ts`):

- **One click, one run per page.** "Check for Bot results" starts page 0 (`npm run list-checkins -- --page 0 --nonce N`). When a page run ends, the next page's run starts at once, up to the page count page 0 reported. Each page is its own diagnostician session with its own nonce and its own approval card, approved in the panel exactly as before; the card names the page ("page 2 of 3"). The button stays disabled until the sequence ends. `PinnedRequest` `list-checkins` carries the page, and the classifier approves only the exact `--page P --nonce N` of that run.
- **One page per run.** A run's result is its page: the distinct part lines with its nonce, all on the requested page of one listing (`assemblePinned`, `resultMatches`). Lines of another page are a mismatch; lines of several pages in one run, or two different lines for one part, are a conflict. Everything else about a run is unchanged: tool-output rows only, the run's nonce only, a foreign permission row voids it, an unapproved run is not used.
- **Accumulation.** Pages are kept in memory only, and nothing is adopted until the sequence ends. Then the parts of all pages read are put together with `assembleCheckinList` (which now also requires one `listing` id and one page count) and adopted once.
- **Adoption rule (unchanged).** Records merge into the ledger. The rules, experiments and probe caches are replaced wholesale only when the listing is complete: no part missing and no page missing. Otherwise the valid records are added and the caches stay as they were.
- **Lost pages.** A page run that ends without a usable result (no result line found, cut beyond reading, timeout, a conflict or mismatch in its session, not approved) counts as a lost page and the sequence goes on with the next page. A page whose lines carry another listing id counts as lost and as changed. The sequence stops early on a rejection, a foreign command, a `WALL_DOCTOR_CHECKIN_LIST_FAILED` line (its error is shown, as before) or a session that did not start; the pages read until then are adopted under the same rule, and the "Last check" line says where and why the check stopped. If page 0 itself gives nothing, nothing is adopted and the run's error is shown on the run card; when page 0 is lost (not stopped), the listing state also records the failed check (`listing.error`, a red note under the bar) so the bar does not read as if no check ran (Issue #168). The classifier recognises a list-checkins prompt only for pages 0-999, the CLI's bound (`CHECKIN_LIST_MAX_PAGES`).
- **Accounting.** `missingParts` counts the part lines not read across the whole listing (`part.of` minus those read) and `missingPages` the pages of which no line was read. The "Last check" line reports both ("incomplete: X of N listing line(s) could not be read (Y of K page run(s) gave no readable line)") and how many pages came from a changed inbox.
- **Regression test for the per-row limit.** Every page run's output, cut at 8,192 characters, still reads completely (the pages are never longer than the cut), at both sizes above; the unpaged output cut the same way loses lines.

Acceptance on device: with the current 6-record inbox, one "Check for Bot results" (3 page runs, 3 approvals) adopts all 6 records with 0 missing parts and refreshes the rules, experiments and probe caches.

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

- `parseCheckinListLine` parses one listing line (one part); `assembleCheckinList` puts the parts together, from one page or from several page runs ([Part lines](#part-lines-issue-160), [Paging across runs](#paging-across-runs-issue-160-2026-12-02)). A record that fails `parseCheckinRecord` is dropped and counted (`dropped`); it never voids the other records. `parseCheckinRecord` validates the diagnosis by running it through `parseDiagnosisLine`.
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
- **Check for Bot results** runs the pinned `list-checkins`, one run and one approval card per page of the listing ([Paging across runs](#paging-across-runs-issue-160-2026-12-02)). The adopted list is merged into the ledger with `adoptCheckins` (an id already held is a no-op; caps 20 per project, 200 in total) and the cache is saved. The bar then shows how many were listed, how many were new, and how many the CLI or the parser skipped or left out.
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

A check-in the owner starts in the Bot thread has each `npm run record-checkin -- <target>` approved by hand, one approval per watched project. The weekly scheduled check-in runs under the owner-created schedule, whose Approval is Auto-approve, so it records without per-command approval (changed after the device check of 2026-12-05, Issue #157; see [Bot setup](bot-setup.md) step 4). The Bot's own auto-approvals stay off (0/39). Page-side commands each show one approval card on the dashboard, as above.

### Check-in freshness (Issue #157)

Each watched project's row (the adopted registry says `watched: true`) shows one of three states, derived from the ledger by `ui/src/checkin-freshness.ts` and never stored (`checkin@1` is unchanged):

- **No check-in yet:** no valid record of the project in the ledger. Invalid, oversized and symlink inbox files keep their handling (skipped or dropped and counted) and never count as a landed check-in, so they never read as overdue.
- **Check-in current:** the newest landed check-in's evaluation (`diagnosis.generatedAt`) is at most 9 days old. A negative age (the Bot host's clock ahead of the browser's) is clamped to 0 and reads as current.
- **Check-in overdue:** older than 9 days, shown with the gap ("N days since the last landed check-in"). Nine, not seven: an on-time run approved a day or two late is not overdue.

The wording says only what the ledger proves: "Last check-in in this dashboard: <date>. If the Bot ran since then, its results are waiting for approval in the Bot thread or for Check for Bot results." The panel cannot see the Bot thread and never claims a report is waiting. Overdue and no-check-in-yet rows add where to run a check-in now: **Run now** on the Bot's schedule in Kiro Crew, or asking the Bot in its thread.

There is no panel run-now. It was considered and not built: the owner decision above stands, so `record-checkin` is approved only in the Bot thread and the page never requests it. The freshness UI starts no session and requests no approval.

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
| `npm run list-checkins -- --page <n> --nonce <hex>` | Check for Bot results (one run per page) |
| `npm run record-checkin -- <targetRepoPath>` | the Bot's weekly check-in (approved in the Bot thread) |
| `npm run watch -- list --nonce <hex>` | Load watch state |
| `npm run watch -- add <path> --diagnosed-at <iso> --nonce <hex>` | Register for Bot watch |
| `npm run watch -- set <projectKey> --watched true\|false --nonce <hex>` | Opt out / opt in |
| `npm run watch -- remove <projectKey> --nonce <hex>` | a human on the host (the page never asks) |
| `npm run remove-import -- <importPath> --nonce <hex>` | Delete |

Nothing else changed: `tools` is still `read`, `grep`, `glob`, `shell`; `allowedTools` is still `read`, `grep`, `glob`, so every one of these commands still waits for a human approval. No other script, directory or tool is allowed. The pinned shapes, the CLIs and the page's classifiers are unchanged.

Drift guard: `ui/src/agent-allowance.test.ts` reads the real `agents/diagnostician.json`, `package.json` and UI sources. It runs the real builders (`pinnedCommand` for every `PinnedRequest` kind, `listCommand`, `importCommand`, `treatCommand` with and without `--approve`) and checks each script, watch subcommand and flag against the prompt's allowed forms. It also scans every non-test file in `ui/src` for `npm --prefix ${...} run SCRIPT` and `script: "SCRIPT"` so a new builder cannot skip the check, pins the allowed set to exactly the eight scripts above (each a `node core/*.ts` script in `package.json`), and checks that shell is still not in `allowedTools`.

## Rules manifest and "rules since observation start" (Issue #121)

Wall Doctor knows nothing about a project's past. The baseline is the moment it takes the project in. From then on, rule-file changes are observed in its own ledger, the check-in inbox. No git history is read and no command is executed. This is report-only: diagnosis, scoring, verdicts and snapshots are unchanged.

### Scope

The rule-file set is `ruleFileCandidates` in `core/checks/conventions.ts`, the one definition the C checks also build on: `.kiro/steering/**/*.md` plus the root `CLAUDE.md` / `AGENTS.md`. Nested `CLAUDE.md` / `AGENTS.md`, `.claude/`, `.cursorrules`, `.github/copilot-instructions.md` and other tools' rule files are out of scope, so the line says nothing about them.

- The set is existence-based. A root file that exists but is blank is in the manifest (emptying `CLAUDE.md` reads as `changed`, not `removed`). The C checks keep their non-blank rule (`conventionSources`), and their output is unchanged.
- For the manifest, symlinked directories under `.kiro/steering` are not descended into, so a directory loop cannot multiply entries (`Repo.walkNoFollow`). The diagnosis keeps its own traversal (`Repo.walk`, which follows directory links); that is a separate issue, and the manifest does not widen it.

### The manifest (`core/rules-manifest.ts`)

Captured by `recordCheckin` right after the evaluation, through `Repo.digest`. It is read-only: `lstat`, `realpath`, `open(O_RDONLY|O_NOFOLLOW)`, `fstat` and `read` on one descriptor, plus `node:crypto`.

```json
"rules": {
  "schema": "wall-doctor/rules-manifest@1", "algorithm": "sha256", "complete": true, "omitted": 0,
  "files": [
    { "path": ".kiro/steering/tech.md", "origin": "steering", "bytes": 1834, "sha256": "<64 lowercase hex>" },
    { "path": "AGENTS.md", "origin": "AGENTS.md", "bytes": 912, "sha256": "<hex>", "symlink": true },
    { "path": ".kiro/steering/x.md", "origin": "steering", "unreadable": "outside-root" }
  ]
}
```

- **Raw bytes.** The hash and the size come from the file's raw bytes on the same descriptor, never from `Repo.read()` text (that text has the BOM stripped and invalid UTF-8 replaced). So **a CRLF/LF conversion or an added or removed BOM counts as `changed`**. That is factually true, and it also means a Windows checkout of the same commit hashes differently from a Linux one.
- **Entries.** Each entry has a strict key set: `path`, `origin`, then either `bytes` + `sha256` (+ `symlink: true`) or `unreadable`. Unknown keys reject the whole manifest, so a tampered record carrying `content` is skipped and never displayed. `files` is sorted by path in code-unit order.
- **Paths.** Repo-relative POSIX paths: no leading `/`, no empty, `.` or `..` segment, at most 512 characters, and no C0/C1 control or bidi characters. A candidate whose name breaks this rule is not listed. It is counted in `omitted` instead, with `complete: false`.
- **Symlinks.** An in-root link is hashed over its target's bytes and carries `symlink: true`. A link whose real path leaves the target's real root is `unreadable: "outside-root"`, with no size and no hash: a hash of a short outside file could be confirmed offline.
- **Unreadable files.** `not-regular` is a directory, FIFO or other non-regular file named like a rule file. `io-error` covers files that cannot be resolved, opened or read. Neither ever fails the record.
- **Caps.** At most 500 files (`MAX_RULE_FILES`); beyond that, `complete: false` and `omitted` counts the rest. A record that would be over 256 KiB is written with a degraded manifest (above). A capture that throws leaves the key out: absent means "not recorded", while `files: []` means "observed, no rule files", which is a real baseline.
- **Timing.** The manifest is taken as of recording, just after the diagnosis, not in the same pass. A file edited between the two reads can make them disagree.

### The derivation (`deriveRulesObservation`, run by `listCheckins`)

It reads all records of a project in file-name order (never `recordedAt`, so a clock step on write can misplace a change; this is accepted).

- **Baseline.** Records without a manifest are not observations. The baseline is the first record with one, and `observedSince` is its `diagnosis.generatedAt`. It is neither the first record's date nor the watch registry's `addedAt`.
- **Events.** For each consecutive pair of manifests, with `seenAt` set to the later record's `generatedAt`:
  - **added**: a path that was not known before. This is only reported once some earlier manifest in the chain was complete; before that, the path may just have been omitted.
  - **removed**: a known path the later manifest does not list. This is only reported when that manifest is complete.
  - **changed**: the same path, both hashed, with a different `sha256`. A size difference alone never counts.
- **Unreadable entries.** An unreadable entry keeps the path known and carries its last known hash forward. It is never reported as changed or removed.
- **Resolution.** The check-in cadence sets what can be seen. Add-then-delete within one week leaves no trace, and two edits show as one `changed`.
- **Renames.** A rename appears as `removed` + `added`. A case-only rename on a case-insensitive filesystem may show either way. Renames are not detected from hashes.
- **Schema versions.** Only manifests with the baseline's schema are compared. The first record with another schema ends the comparison (`definitionChangedAt`), and is never read as adds and removes.
- **`incomplete`.** Set when a compared manifest was incomplete or had unreadable entries, when the history was longer than the 520 records read, or when the schema changed.

The observation, one per project in the listing's `rules` field (never the manifests):

```json
{ "projectKey": "…", "manifestSchema": "wall-doctor/rules-manifest@1", "observedSince": "…", "lastAt": "…",
  "observations": 7, "ruleFiles": 4, "events": [{ "path": "CLAUDE.md", "change": "added", "seenAt": "…" }],
  "eventsOmitted": 0, "incomplete": false, "definitionChangedAt": null }
```

`events` are oldest first and capped at 20, with the newest kept and `eventsOmitted` counting the rest. `ruleFiles` is the count (listed plus omitted) in the last compared manifest.

### On the page

- **Parsing.** `parseCheckinListLine` validates `rules` strictly as a whole, and an invalid observation rejects the line. Since `checkin-list@2` (Issue #160; paged as `@3`) every part carries `rules`, and an observation must belong to its part's project.
- **Cache.** The observations are cached under `kiro-crew-aidlc-wall-doctor.rules.v1`, next to the ledger, and re-validated on load. Each adopted complete listing replaces them wholesale, because core saw the whole inbox; an incomplete one (a part line or a page missing, Issue #160) leaves them as they were. Delete (`dropProject`) clears the project's observation together with its ledger entries.
- **The line.** `rulesSinceLine` in `ui/src/recorded-results.ts` builds it, and it is shown in the Bot check-in history panel of the check-in view and of the imported project's recorded result:

  `Rules since observation start (2026-11-22): CLAUDE.md added (first seen in the 2026-11-29 check-in). Rule files in the 2026-12-13 check-in: 4.`

  - It names the observation start, because nothing is claimed about the time before it.
  - A date is the check-in that first showed a change, not when the change was made.
  - It lists the latest event per file, newest first, with at most 3 files and then "and N more".
  - With no events it says "no differences between check-ins", which is weaker than "no changes".
  - It adds a sentence for left-out events, for a definition change, and for an incomplete observation.
  - It never shows a hash and never judges the rules.
- **Writers.** Only the Bot's `record-checkin` writes manifests. Panel Live diagnoses never write check-in records and never feed the observation.

## Still open

- **Owner decision 3:** responsibilities scope (all three, or a subset). There is no per-project `responsibilities` field; a subset would come as `watch@2`.
- **Bot charter:** the responsibilities wording of the Bot's Goal text in `docs/bot-setup.md` waits for decision 3. The Bot's heartbeat and schedule are no longer open: Heartbeat stays off, and the only scheduled trigger is one owner-created 7-day interval schedule with Auto-approve, verified to complete unattended on a device on 2026-12-05 ([Bot setup](bot-setup.md) step 4). The Bot's own auto-approvals stay off. The agent's allowed commands are no longer open ([Issue #118](#agent-allowed-commands-issue-118)). (Decision 2, the approval cost, is settled: one page-side card per command, manual Bot-thread approval of `record-checkin` for check-ins started in the thread, and Auto-approve for the scheduled run, above.)
- **Device tests:** the Bot reads `watch.json`; a worker runs `record-checkin` and the file lands; the page lists and adopts it; whether Bot worker slots are visible to the app token; whether every page of the listing comes through the history read, one page per run (Issue #160); the page-side watch and delete runs on a real Gateway.
