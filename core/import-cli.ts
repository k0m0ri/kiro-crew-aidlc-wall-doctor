import type { CliIO } from "./cli.ts";
import {
  NONCE,
  discardImport,
  importFailedLine,
  importListFailedLine,
  importListLine,
  importRepository,
  importResultLine,
  listImports,
} from "./import.ts";
import type { ImportOptions } from "./import.ts";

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
