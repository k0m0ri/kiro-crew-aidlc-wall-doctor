# Repository import (Issue #75 phase 2)

`npm run import-repo -- <https-url> [--nonce <hex>]` shallow-clones a repository into the managed imports area and prints one line `WALL_DOCTOR_IMPORT {"schema":"wall-doctor/import-result@1","nonce","url","name","area","path"}`. On failure it prints `WALL_DOCTOR_IMPORT_FAILED {...}` and exits 1 (clone) or 2 (input). `npm run import-repo -- --discard <path>` removes a clone.

## Imports area location

The default imports area is `~/.wall-doctor/wall-doctor-imports`, a stable per-user path. Import, listing and discard all resolve it the same way, so an import made in one Crew session is visible to listings in later sessions (Issue #104: on the Crew host each session has its own `$TMPDIR`, so an area under it was never seen again). Set `WALL_DOCTOR_IMPORTS_DIR` to an absolute path to use a different area. An empty or relative value is ignored and the default is used. The panel accepts only results whose area ends in `wall-doctor-imports`, so an override should keep that basename.

## Safety

- The imports area is created with mode 0700. On every use it must be a real directory (not a symlink), owned by the current uid and not group- or world-writable; otherwise the import or discard fails closed.
- Writes and deletes happen only inside the imports area. Every created or removed path must be a direct child of the area's real path, named `<name>-<8 hex>`. Paths with `..` are rejected outright. Symlinks are never followed on delete. A clone result that is a symlink or file is unlinked itself.
- URLs: `https://host[:port]/owner/repo[.git]` only. No credentials, query, fragment, percent-encoding or shell metacharacters. A rejected input is not echoed back, because it may carry a token.
- Hosts: single-label names, `localhost` / `.local` / `.internal` / `.lan` / `.home` / `.arpa` / `.localdomain`, and IPv4 literals in loopback, link-local (including 169.254.169.254), private, CGNAT, reserved and multicast ranges are refused. Numeric hosts must be plain dotted quads, so decimal, octal and hex spellings are refused too. A DNS name that resolves to a private address is not detected (no resolution happens before the clone).
- Redirects are never followed (`http.followRedirects=false`). The host check is textual, so a redirect could otherwise send the clone request to a link-local or private address. As a result, a renamed repository's old URL fails instead of redirecting; use its current URL.
- Git output is redacted (URLs and `user:secret@` fragments) before it reaches the failure line or stderr.
- git runs with `protocol.allow=never` + `protocol.https.allow=always`, `core.symlinks=false`, `core.hooksPath=/dev/null`, `http.followRedirects=false`, `--depth 1 --single-branch --no-tags --no-recurse-submodules`, `GIT_TERMINAL_PROMPT=0` and `GIT_LFS_SKIP_SMUDGE=1`.
- A clone with no package.json, README, CLAUDE.md, AGENTS.md, pyproject.toml, go.mod, Cargo.toml, `.kiro` or `.claude` is discarded.
- The clone is a read-only diagnosis subject. Nothing is pushed or sent back to the source.

## Panel

There is an "Import from URL" field next to the patient repo field. It starts its own diagnostician session. Only `[cd APP &&] npm [--prefix APP] run import-repo -- <the requested URL>` can be approved there. Each import gets a 128-bit nonce. The command must carry `--nonce <it>`, and the CLI echoes it. A result binds only when it meets all of these conditions:
- It is in a tool-output row after the approved permission row and before the next permission row.
- The marker starts the line.
- It carries the nonce and the requested URL.
- Its path is a direct child of the reported `.../wall-doctor-imports` area.

Two different qualifying results are a conflict and neither is used. The clone predates the nonce, so a lookalike line in its files (read or grepped into the history) cannot bind. That result fills the patient repo field, and the existing treatment flow runs from there. A path the agent only relays is shown but not used. `--discard` is CLI-only; the dashboard deletes an import through `remove-import` (Issue #113, last section).

### Reading the result back (Issue #105)

On Crew 0.13.0 a panel-approved import completed (result line printed, clone on disk) but the panel stayed on "Waiting for the import command…": the result was anchored to the approved permission row, and the history read drops resolved permission rows. The import now follows the listing flow's pattern (below):

- The panel binds to the import session as soon as its slot is created (`wall-doctor-import-<ms>`, before the `?ws=1` send), saves the slot and whether the pinned command was approved here, and on mount picks it up again: the saved slot first, else the newest import session whose prompt is exactly this panel's import prompt. The checkout, URL and nonce are read back from that prompt.
- The result is read from any tool-output row of the import session (not from a position relative to the permission row). The earlier conditions still hold: marker at line start, this import's nonce and URL, a path directly inside the imports area, conflicts fail closed, relayed lines are only shown. It is used only when the pinned command was approved from the panel (this mount or the saved record) or a resolved pinned permission row is in the history, and no read of the session has shown a permission row for any other command, pending or resolved, in any state. The residual limit described for the listing guard below applies here too.
- The wait always ends, in one of three terminal states with a status line (session slot, rows read, approval rows): result adopted; failed (the `WALL_DOCTOR_IMPORT_FAILED` line, a rejection, a conflict, a foreign command, or a result not approved from this page); ended without a result (the agent's reply copying a result line seen on two reads in a row with no result in the command's own output, or 6 minutes with no approval card and no result; the CLI gives git clone 5 minutes). A session that reached a terminal state is not picked up again, so a remount never re-applies an old import to the Patient repo field.
- The pinned import command and the prompt are unchanged.

## Tests

`core/import.test.ts` covers the clone against a local fixture repo. The injectable `GitRunner` checks the exact restricted arguments, then clones the fixture over `file://`. `ui/src/live-import.test.ts` covers the panel state.

## Imported-project picker (Issue #92)

`npm run list-imports -- [--nonce <hex>]` lists the imports area read-only and prints one line `WALL_DOCTOR_IMPORT_LIST {"schema":"wall-doctor/import-list@1","nonce","area","exists","projects":[{"name","path"}]}` (on failure `WALL_DOCTOR_IMPORT_LIST_FAILED {...}`, exit 1).

- Only real directories directly under the area count. Files, symlinks, hidden entries and names outside `[A-Za-z0-9_][A-Za-z0-9._-]*` are skipped, and nothing below the first level is read.
- A missing area is reported as `exists: false` and is never created. An existing area must pass the same `verifyArea` check as import (real directory, owned by the current user, not group- or world-writable).
- A successful `import-repo` also prints this line with its own nonce, after the import line.

The Live Treatment panel shows an "Imported projects" pulldown under the Patient repo field. "Load imported projects" starts a diagnostician session for the pinned listing command. Only `[cd APP &&] npm [--prefix APP] run list-imports -- --nonce <it>` can be approved there. The list is read from the listing session's own history, never from the bound treatment session. It must be in a tool-output row of that session, the marker must start the line, and the line must carry the listing's nonce. It is used only when all of these hold: it comes from the dedicated listing session; the pinned command was approved from the panel (or a resolved permission row of the pinned command is in the history); no read of that session has shown a permission row for any other command, pending or resolved, in any state; and the line carries the listing's nonce.

Limit of this guard on Crew 0.13.0: the history read there appears to drop resolved permission rows. A second command whose row is requested, approved elsewhere (for example in the Crew chat) and dropped between two reads of the panel never appears in any read, so it cannot be detected. If that command prints a listing line with the nonce (the agent knows the nonce from its prompt) and the real output is absent, that line is adopted. The exact-command pin is therefore complete only for what the history read shows: the panel approves only the pinned command, and a second command's row that is seen once, even while pending, blocks the listing for good. It is not a guarantee about commands approved outside the panel whose rows are never shown. The impact is bounded: an adopted line must still pass the shape checks (paths directly under `.../wall-doctor-imports`), and a pick only fills the free-text Patient repo field.

Unlike the import result, it is not tied to the position of the approved permission row: on Crew 0.13.0 a bound session's read showed no permission rows after its approvals (Issue #92 device re-test), so a binding that needs that row never landed and the picker waited forever. The panel binds to the listing session as soon as its slot is created and saves the slot. On mount it picks the session up again: the saved slot first, else the newest `wall-doctor-imports-list-*` session whose prompt is exactly this panel's listing prompt; the checkout and the nonce are read back from that prompt. The wait always ends. If the agent's closing reply is seen on two reads in a row (an agent row whose whole trimmed text is "Listing done."; a row that only quotes the phrase does not count) with no listing output, or 3 minutes pass with no approval card and no output, the picker shows an error naming the session. A listing that ended in an error, or that an adopted post-import list superseded, is not picked up again. The area must end in `wall-doctor-imports`, and every path must be `area/<name>`. Chat text never supplies a list; it is read only for the closing reply that ends the wait. After an import from the panel, the pulldown takes the listing the import command printed. With an older checkout that prints none, it starts a new listing session instead. Picking an entry fills the Patient repo field, which stays free text. With no list loaded, a missing area or an empty area, the pulldown is disabled and a line under it gives the reason. Since Issue #113 the loaded projects are also listed under it with their Bot watch state, an opt-out / opt-in toggle and **Delete…** (see the last section).

## Imported projects in the top selector (Issue #108)

The dashboard's top dataset selector also offers the imported projects, as a pulldown after the "Live session" button. It reads the same listing as the Live panel's picker: `WallDoctor` creates the one `ImportsList` controller (`useLiveImport`) and both consume its state, so no second listing session is started. The logic is in `ui/src/dataset-selector.ts`.

- The pulldown is shown only when the last listing holds projects and has not ended in failure. Before any listing completes, with a missing or empty area, or after a failed listing, the selector is unchanged and the reasons stay in the Live panel. A list kept while a new listing runs stays offered.
- Each option shows the project's name and path. Picking one switches to the Live session entry and hands the Live panel a one-shot patient request; the panel puts the path in the Patient repo field (the same effect as its own picker) and the request is cleared, so a remount never re-applies it. Switching to a built-in dataset drops a request the panel has not taken yet (the Gateway was still checking or unavailable), so it cannot overwrite a path typed before the user returns. The select always shows its placeholder, so the same project can be picked again.
- Built-in datasets, the listing and import commands, their pins and the snapshots are unchanged.

Superseded by Issue #111 (below): the top imports pulldown and its patient hand-off were removed.

## One pulldown for recorded results (Issue #111)

The dashboard's top area has one "Recorded result" pulldown and, beside it, the **Live session** button. The logic is in `ui/src/recorded-results.ts`.

- The pulldown's options are the five built-in datasets (pre-recorded results bundled with the app) and, under "Imported projects", each imported project with an adopted diagnosis, labelled with the project name and `diagnosed YYYY-MM-DD` when the diagnosis line's `generatedAt` carries a date. Selecting one shows that result read-only: a built-in dataset exactly as before, an import through the live diagnosis view (verdict, barriers), without session controls. Since Issue #113 a third group, "Bot check-ins", holds the newest Bot check-in per project (`<project name> · Bot check-in · YYYY-MM-DD`); see `docs/bot-watch-notes.md`.
- The Live session is not an option. It stays the separate button where a new patient (a local clone path or an imported project, from the Live panel's own patient picker) is diagnosed or treated. While it is shown, the pulldown shows a placeholder.
- An imported project is a patient path that is a direct child of a `.../wall-doctor-imports` area (read from the path, so no listing has to run in this page). It has an adopted result when the live entry's patient is that path and its diagnosis line was read from the command's own output (a relayed line does not count). Imports without one do not appear.
- Storage: no store of its own. The result is the live entry PR #77 keeps (`kiro-crew-aidlc-wall-doctor.live-session.v1`: slot, paths, decisions; the diagnosis is re-read from the slot history on mount), keyed in the pulldown as `import:<patient path>`. It survives a reload or remount exactly as the live entry does, and **Discard live result** removes it. That record holds one session, so at most one imported result is listed at a time; a later session on another patient replaces it. A selection whose result is gone falls back to the first built-in dataset.
- Built-in datasets, the snapshots, the engine, and the import, listing, diagnosis and treatment commands and their pins are unchanged.

## Bot watch and Delete for imported projects (Issue #113)

Details, commands and safety rules are in `docs/bot-watch-notes.md` ("Dashboard wiring"). In short, for each imported project (in the Live panel's import list and on its recorded result in the pulldown):

- **Watch state:** shown only from a `watch` result line adopted in this page. Until one is, the row says the state is not loaded and offers **Load watch state** (the pinned `watch list`, one approval card).
- **Opt out / opt in:** the pinned `watch set` (one approval card). The project and its results stay.
- **Register for Bot watch:** offered once when a Live diagnosis of the import is adopted (the pinned `watch add --diagnosed-at <generatedAt>`, one approval card). **Not now** registers nothing and the offer does not return for that project in this page session.
- **Delete…:** a confirmation naming the project and what goes, then the pinned `remove-import` (one approval card). On its result line the project leaves the import list, its recorded import entry (the live entry, when it is that project) is discarded, and its Bot check-in entries leave the ledger. When the watch entry could not be dropped (`watchError`), the page says the directory was removed but the watch entry stays, with the reason, and offers a retry once the registry is fixed. A failed line leaves everything in place and shows the error.
- The import, listing, diagnosis and treatment commands and their pins are unchanged.
