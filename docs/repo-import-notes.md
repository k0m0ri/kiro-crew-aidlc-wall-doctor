# Repository import (Issue #75 phase 2)

`npm run import-repo -- <https-url>` shallow-clones a repository into the managed imports area (`$TMPDIR/wall-doctor-imports`) and prints one line `WALL_DOCTOR_IMPORT {"schema":"wall-doctor/import-result@1","url","name","path"}`. On failure it prints `WALL_DOCTOR_IMPORT_FAILED {...}` and exits 1 (clone) or 2 (input). `npm run import-repo -- --discard <path>` removes a clone.

## Safety

- Writes and deletes happen only inside the imports area. Every created or removed path must be a direct child of the area's real path, named `<name>-<8 hex>`. Paths with `..` are rejected outright. Symlinks are never followed on delete.
- URLs: `https://host[:port]/owner/repo[.git]` only. No credentials, query, fragment, percent-encoding or shell metacharacters. A rejected input is not echoed back, because it may carry a token.
- git runs with `protocol.allow=never` + `protocol.https.allow=always`, `core.symlinks=false`, `core.hooksPath=/dev/null`, `--depth 1 --single-branch --no-tags --no-recurse-submodules`, `GIT_TERMINAL_PROMPT=0` and `GIT_LFS_SKIP_SMUDGE=1`.
- A clone with no package.json, README, CLAUDE.md, AGENTS.md, pyproject.toml, go.mod, Cargo.toml, `.kiro` or `.claude` is discarded.
- The clone is a read-only diagnosis subject. Nothing is pushed or sent back to the source.

## Panel

There is an "Import from URL" field next to the patient repo field. It starts its own diagnostician session. Only `[cd APP &&] npm [--prefix APP] run import-repo -- <the requested URL>` can be approved there. The panel trusts only a result line from the command's own tool output, for the requested URL, whose path is plausible. That result fills the patient repo field, and the existing treatment flow runs from there. A path the agent only relays is shown but not used. Discard is CLI-only.

## Tests

`core/import.test.ts` covers the clone against a local fixture repo. The injectable `GitRunner` checks the exact restricted arguments, then clones the fixture over `file://`. `ui/src/live-import.test.ts` covers the panel state.
