# Repository import (Issue #75 phase 2)

`npm run import-repo -- <https-url> [--nonce <hex>]` shallow-clones a repository into the managed imports area (`$TMPDIR/wall-doctor-imports`) and prints one line `WALL_DOCTOR_IMPORT {"schema":"wall-doctor/import-result@1","nonce","url","name","area","path"}`. On failure it prints `WALL_DOCTOR_IMPORT_FAILED {...}` and exits 1 (clone) or 2 (input). `npm run import-repo -- --discard <path>` removes a clone.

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

Two different qualifying results are a conflict and neither is used. The clone predates the nonce, so a lookalike line in its files (read or grepped into the history) cannot bind. That result fills the patient repo field, and the existing treatment flow runs from there. A path the agent only relays is shown but not used. Discard is CLI-only.

## Tests

`core/import.test.ts` covers the clone against a local fixture repo. The injectable `GitRunner` checks the exact restricted arguments, then clones the fixture over `file://`. `ui/src/live-import.test.ts` covers the panel state.
