import type { CliIO } from "./cli.ts";
import {
  WatchInputError,
  addWatch,
  listWatch,
  removeWatch,
  setWatched,
  watchFailedLine,
  watchResultLine,
} from "./watch.ts";
import type { WatchAction, WatchChange, WatchOptions } from "./watch.ts";
import { NONCE } from "./wall-doctor-home.ts";

export const USAGE = [
  "Usage: npm run watch -- add <path> [--diagnosed-at <iso>] [--nonce <hex>]",
  "       npm run watch -- set <projectKey> --watched true|false [--nonce <hex>]",
  "       npm run watch -- remove <projectKey> [--nonce <hex>]",
  "       npm run watch -- list [--nonce <hex>]",
].join("\n");

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** The options each action takes (each at most once, as `--flag value`). */
const FLAGS: Record<WatchAction, string[]> = {
  add: ["--diagnosed-at", "--nonce"],
  set: ["--watched", "--nonce"],
  remove: ["--nonce"],
  list: ["--nonce"],
};

interface Parsed {
  action: WatchAction;
  subject: string;
  flags: Map<string, string>;
}

function parse(argv: string[]): Parsed | string {
  const action = argv[0] as WatchAction;
  if (!Object.hasOwn(FLAGS, action ?? ""))
    return "expected add, set, remove or list";
  let i = 1;
  let subject = "";
  if (action !== "list") {
    subject = argv[1] ?? "";
    if (subject === "" || subject.startsWith("-"))
      return `${action} needs a ${action === "add" ? "<path>" : "<projectKey>"}`;
    i = 2;
  }
  const flags = new Map<string, string>();
  for (; i < argv.length; i += 2) {
    const f = argv[i]!;
    const v = argv[i + 1];
    if (!FLAGS[action].includes(f))
      return `unexpected argument for ${action}: ${f}`;
    if (flags.has(f)) return `${f} given twice`;
    if (v === undefined || v.startsWith("--")) return `${f} requires a value`;
    flags.set(f, v);
  }
  if (action === "set" && !flags.has("--watched"))
    return "set needs --watched true|false";
  const w = flags.get("--watched");
  if (w !== undefined && w !== "true" && w !== "false")
    return "--watched must be true or false";
  const nonce = flags.get("--nonce");
  if (nonce !== undefined && !NONCE.test(nonce))
    return "--nonce must be 16-64 lowercase hex characters";
  return { action, subject, flags };
}

function summary(c: WatchChange): string[] {
  const head =
    c.action === "list"
      ? `Wall Doctor - watch registry ${c.file}`
      : `Wall Doctor - watch ${c.action} ${c.projectKey}: ${c.changed ? "updated" : "no change"} (${c.file})`;
  if (!c.registry) return [head, "  (no registry yet)"];
  return [
    head,
    ...c.registry.projects.map(
      (p) =>
        `  ${p.watched ? "watched " : "opted out"} ${p.projectKey}  ${p.path}`,
    ),
  ];
}

/**
 * Exit code: 0 = done (also when nothing changed), 2 = usage or rejected
 * input (bad path, unknown project key), 1 = the registry cannot be read or
 * written safely.
 */
export function main(
  argv: string[],
  io: CliIO,
  deps: WatchOptions = {},
): number {
  if (argv.length === 1 && (argv[0] === "--help" || argv[0] === "-h")) {
    io.out(USAGE);
    return 0;
  }
  const p = parse(argv);
  if (typeof p === "string") {
    io.err(`error: ${p}\n${USAGE}`);
    return 2;
  }
  const nonce = p.flags.get("--nonce") ?? "";
  const opts: WatchOptions = { ...deps, now: deps.now ?? io.now };
  try {
    const c =
      p.action === "add"
        ? addWatch(p.subject, {
            ...opts,
            diagnosedAt: p.flags.get("--diagnosed-at"),
          })
        : p.action === "set"
          ? setWatched(p.subject, p.flags.get("--watched") === "true", opts)
          : p.action === "remove"
            ? removeWatch(p.subject, opts)
            : listWatch({ home: opts.home });
    io.out([...summary(c), watchResultLine(c, nonce)].join("\n"));
    return 0;
  } catch (e) {
    io.out(watchFailedLine(p.action, msg(e), nonce));
    io.err(`error: ${msg(e)}`);
    return e instanceof WatchInputError ? 2 : 1;
  }
}
