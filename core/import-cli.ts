import { basename } from "node:path";
import type { CliIO } from "./cli.ts";
import { removeCheckins } from "./checkin.ts";
import {
  NONCE,
  assertImportPath,
  defaultImportsDir,
  discardImport,
  importFailedLine,
  importListFailedLine,
  importListLine,
  importRepository,
  importResultLine,
  listImports,
  removeImport,
  removeImportFailedLine,
  removeImportLine,
  verifyArea,
} from "./import.ts";
import type { ImportOptions } from "./import.ts";
import { removeWatch } from "./watch.ts";

export const USAGE =
  "Usage: npm run import-repo -- <https-repo-url> [--nonce <hex>] | npm run import-repo -- --discard <importPath>";

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Exit code: 0 = ok, 2 = usage or invalid input, 1 = clone / IO error. */
export function main(
  argv: string[],
  io: CliIO,
  deps: ImportOptions = {},
): number {
  if (argv.length === 1 && (argv[0] === "--help" || argv[0] === "-h")) {
    io.out(USAGE);
    return 0;
  }
  if (argv[0] === "--discard") {
    if (argv.length !== 2) {
      io.err(`error: --discard takes exactly one path\n${USAGE}`);
      return 2;
    }
    try {
      const removed = discardImport(argv[1]!, { importsDir: deps.importsDir });
      io.out(`discarded import: ${removed}`);
      return 0;
    } catch (e) {
      io.err(`error: ${msg(e)}`);
      return 2;
    }
  }
  const [url, flag, nonceArg, ...extra] = argv;
  const shapeOk =
    url !== undefined &&
    !url.startsWith("-") &&
    extra.length === 0 &&
    (flag === undefined || (flag === "--nonce" && nonceArg !== undefined));
  if (!shapeOk) {
    io.err(
      `error: expected one repository URL and an optional --nonce\n${USAGE}`,
    );
    return 2;
  }
  const nonce = nonceArg ?? "";
  if (nonce !== "" && !NONCE.test(nonce)) {
    io.err(`error: --nonce must be 16-64 lowercase hex characters\n${USAGE}`);
    return 2;
  }
  try {
    const r = importRepository(url, deps);
    io.out(
      [
        `Wall Doctor - imported ${r.name}`,
        `  from: ${r.url}`,
        `  area: ${r.area}`,
        `  path: ${r.path}`,
        "  The clone is a read-only diagnosis subject; nothing is sent back to its repository.",
        importResultLine(r, nonce),
      ].join("\n"),
    );
    // The panel's imported-project picker refreshes from this line (read-only).
    try {
      io.out(
        importListLine(listImports({ importsDir: deps.importsDir }), nonce),
      );
    } catch {
      // The import itself succeeded; the panel lists the area separately.
    }
    return 0;
  } catch (e) {
    const error = msg(e);
    io.out(importFailedLine(url, error, nonce));
    io.err(`error: ${error}`);
    return /^invalid repository URL/.test(error) ? 2 : 1;
  }
}

export const LIST_USAGE = "Usage: npm run list-imports -- [--nonce <hex>]";

/**
 * List the imported projects (read-only). Exit code: 0 = listed (also when the
 * area does not exist yet), 2 = usage, 1 = the area cannot be read safely.
 */
export function listMain(
  argv: string[],
  io: CliIO,
  deps: { importsDir?: string } = {},
): number {
  if (argv.length === 1 && (argv[0] === "--help" || argv[0] === "-h")) {
    io.out(LIST_USAGE);
    return 0;
  }
  const ok = argv.length === 0 || (argv.length === 2 && argv[0] === "--nonce");
  if (!ok) {
    io.err(`error: expected only an optional --nonce\n${LIST_USAGE}`);
    return 2;
  }
  const nonce = argv[1] ?? "";
  if (nonce !== "" && !NONCE.test(nonce)) {
    io.err(
      `error: --nonce must be 16-64 lowercase hex characters\n${LIST_USAGE}`,
    );
    return 2;
  }
  try {
    const l = listImports(deps);
    io.out(
      [
        l.exists
          ? `Wall Doctor - ${l.projects.length} imported project(s) in ${l.area}`
          : `Wall Doctor - no imports area yet (${l.area})`,
        ...l.projects.map((p) => `  ${p.path}`),
        importListLine(l, nonce),
      ].join("\n"),
    );
    return 0;
  } catch (e) {
    const error = msg(e);
    io.out(importListFailedLine(error, nonce));
    io.err(`error: ${error}`);
    return 1;
  }
}

export const REMOVE_USAGE =
  "Usage: npm run remove-import -- <importPath> [--nonce <hex>]";

/**
 * Delete an imported project (Issue #113): drop its watch registry entry,
 * remove its check-in records, then remove its directory from the imports
 * area. The path must be an import directory directly in the verified area,
 * checked before anything is removed.
 *
 * - The watch step never blocks the delete: when the registry cannot be read
 *   or written (corrupt, oversized, a symlink, an unsafe home), the delete
 *   goes on and the result line carries `watchError`. The registry itself is
 *   left as it is (it is never repaired or overwritten).
 * - The check-in step fails closed: an unsafe inbox (a symlink, wrong owner
 *   or mode) stops the command before the directory is removed.
 * - The directory goes last. If removing it fails, the project stays on disk
 *   but is already unwatched and without its check-in records; re-running the
 *   command after fixing the cause completes the delete (each step is a no-op
 *   once done).
 *
 * Exit code: 0 = removed (also when parts were already gone or only the watch
 * step failed), 2 = usage or not an import directory, 1 = IO error.
 */
export function removeMain(
  argv: string[],
  io: CliIO,
  deps: { importsDir?: string; home?: string; now?: () => Date } = {},
): number {
  if (argv.length === 1 && (argv[0] === "--help" || argv[0] === "-h")) {
    io.out(REMOVE_USAGE);
    return 0;
  }
  const [p, flag, nonceArg, ...extra] = argv;
  const shapeOk =
    p !== undefined &&
    !p.startsWith("-") &&
    extra.length === 0 &&
    (flag === undefined || (flag === "--nonce" && nonceArg !== undefined));
  if (!shapeOk) {
    io.err(
      `error: expected one import path and an optional --nonce\n${REMOVE_USAGE}`,
    );
    return 2;
  }
  const nonce = nonceArg ?? "";
  if (nonce !== "" && !NONCE.test(nonce)) {
    io.err(
      `error: --nonce must be 16-64 lowercase hex characters\n${REMOVE_USAGE}`,
    );
    return 2;
  }
  let safe: string;
  try {
    const area = verifyArea(deps.importsDir ?? defaultImportsDir());
    safe = assertImportPath(area, p);
  } catch (e) {
    io.out(removeImportFailedLine(msg(e), nonce));
    io.err(`error: ${msg(e)}`);
    return 2;
  }
  try {
    const name = basename(safe);
    let watchEntry = false;
    let watchError: string | null = null;
    try {
      watchEntry = removeWatch(name, {
        home: deps.home,
        now: deps.now ?? io.now,
      }).changed;
    } catch (e) {
      watchError = msg(e);
    }
    const checkins = removeCheckins(name, { home: deps.home });
    const r = removeImport(safe, { importsDir: deps.importsDir });
    const summary = {
      ...r,
      projectKey: r.name,
      watchEntry,
      watchError,
      checkins,
    };
    io.out(
      [
        `Wall Doctor - removed imported project ${r.name}`,
        `  directory: ${r.removed ? "removed" : "already absent"} (${r.path})`,
        watchError === null
          ? `  watch registry entry: ${watchEntry ? "removed" : "none"}`
          : `  watch registry entry: NOT dropped, the registry could not be updated: ${watchError}`,
        `  check-in records removed: ${checkins}`,
        removeImportLine(summary, nonce),
      ].join("\n"),
    );
    return 0;
  } catch (e) {
    io.out(removeImportFailedLine(msg(e), nonce));
    io.err(`error: ${msg(e)}`);
    return 1;
  }
}
