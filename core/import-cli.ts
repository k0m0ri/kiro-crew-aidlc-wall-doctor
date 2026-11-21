import type { CliIO } from "./cli.ts";
import {
  discardImport,
  importFailedLine,
  importRepository,
  importResultLine,
} from "./import.ts";
import type { ImportOptions } from "./import.ts";

export const USAGE =
  "Usage: npm run import-repo -- <https-repo-url> | npm run import-repo -- --discard <importPath>";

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
  if (argv.length !== 1 || argv[0]!.startsWith("-")) {
    io.err(`error: expected exactly one repository URL\n${USAGE}`);
    return 2;
  }
  const url = argv[0]!;
  try {
    const r = importRepository(url, deps);
    io.out(
      [
        `Wall Doctor - imported ${r.name}`,
        `  from: ${r.url}`,
        `  path: ${r.path}`,
        "  The clone is a read-only diagnosis subject; nothing is sent back to its repository.",
        importResultLine(r),
      ].join("\n"),
    );
    return 0;
  } catch (e) {
    const error = msg(e);
    io.out(importFailedLine(url, error));
    io.err(`error: ${error}`);
    return /^invalid repository URL/.test(error) ? 2 : 1;
  }
}
