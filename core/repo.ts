/**
 * Read-only view of the target repository.
 *
 * This is the ONLY module in core/ that touches the target repo's filesystem,
 * and it imports read functions only (no write/mkdir/rm/rename).
 *
 * Confinement (Issue #122): every method except walkNoFollow resolves its
 * path through one private resolver, locate(). A path is inside when its
 * real path is the repo's real root or below it. A path that resolves
 * outside (a symlink out of the target) is treated as absent and its
 * shortest escaping prefix (the link itself) is recorded for outsideLinks().
 * A path that cannot be resolved (dangling link, ELOOP, EACCES, deleted
 * mid-scan) is absent too, and is not recorded.
 */
import { createHash } from "node:crypto";
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  openSync,
  readdirSync,
  readFileSync,
  readSync,
  realpathSync,
  statSync,
} from "node:fs";
import { basename, isAbsolute, join, relative, resolve, sep } from "node:path";

/**
 * A rule file's raw-byte digest (Issue #121), or why it has none:
 * - `outside-root`: its real path leaves the repo's real root (a symlink out
 *   of the target); nothing about it is read, sized or hashed;
 * - `not-regular`: not a regular file (a directory, FIFO, socket, device);
 * - `io-error`: it could not be resolved, opened or read (a dangling link,
 *   EACCES, deleted mid-scan).
 */
export type FileDigest =
  | { ok: true; bytes: number; sha256: string; symlink: boolean }
  | { ok: false; reason: "outside-root" | "io-error" | "not-regular" };

export interface Repo {
  /** Absolute path of the target repo root. */
  readonly root: string;
  readonly name: string;
  exists(rel: string): boolean;
  isDir(rel: string): boolean;
  isFile(rel: string): boolean;
  /**
   * UTF-8 text (BOM stripped) of a regular file, or undefined when missing,
   * unreadable or not a regular file (a FIFO is never opened).
   */
  read(rel: string): string | undefined;
  /** Sorted entry names in a directory ([] when missing). */
  list(rel: string): string[];
  /**
   * All regular files below rel (posix relative paths, depth-first in sorted
   * name order). Skips .git / node_modules. Directory links that stay inside
   * the root are descended, except a link to a directory already on the
   * current ancestor chain (a cycle). At most LINK_VISIT_BUDGET directory
   * links are followed per walk; past that, further directory links are not
   * followed and linkWalkTruncated() turns true. Real directories are never
   * cut.
   */
  walk(rel: string): string[];
  /**
   * Like walk, but never descends into a symlinked directory below rel (rel
   * itself is followed if it is a link). Every other entry that resolves is
   * listed, whatever its type: regular files, symlinks to non-directories,
   * FIFOs. Dangling symlinks are left out. Skips .git / node_modules. Not
   * confined (Issue #122 D5): the rules manifest lists what it then refuses
   * to digest.
   */
  walkNoFollow(rel: string): string[];
  /**
   * Repo-relative paths of the links found so far whose real path leaves the
   * root (the shortest escaping prefix of each path asked for), sorted and
   * de-duplicated. Nothing behind them was read. Dangling links are not
   * included.
   */
  outsideLinks(): string[];
  /** True once a walk stopped following directory links (budget spent). */
  linkWalkTruncated(): boolean;
  /**
   * SHA-256 and size of the raw bytes of rel, streamed over one descriptor
   * (never the text read() returns). The real path must stay inside the
   * repo's real root, otherwise nothing is read.
   */
  digest(rel: string): FileDigest;
}

const DIGEST_CHUNK = 64 * 1024;

const SKIP_DIRS = new Set([".git", "node_modules"]);

/**
 * Directory links one walk follows at most (Issue #122). An acyclic chain of
 * directories each holding two links to the next still grows exponentially;
 * past this many link visits the walk stops following directory links.
 */
export const LINK_VISIT_BUDGET = 10_000;

function abs(root: string, rel: string): string {
  return rel === "" ? root : join(root, ...rel.split("/").filter(Boolean));
}

/** Where a path resolves: inside the real root (with its real path), outside, or nowhere. */
type Location =
  { kind: "inside"; real: string } | { kind: "outside" } | { kind: "absent" };

export function openRepo(rootPath: string): Repo {
  const root = resolve(rootPath);

  // ------------------------------------------------ confinement (Issue #122)
  // The real root is resolved once (on first use) and cached. If it cannot
  // be resolved, every path is absent.
  let realRoot: string | undefined;
  let insidePrefix = "";
  const getRealRoot = (): string | undefined => {
    if (realRoot === undefined) {
      try {
        realRoot = realpathSync(root);
      } catch {
        return undefined;
      }
      insidePrefix = realRoot.endsWith(sep) ? realRoot : realRoot + sep;
    }
    return realRoot;
  };
  const isInside = (real: string, rr: string): boolean =>
    real === rr || real.startsWith(insidePrefix);
  const outside = new Set<string>();
  let truncated = false;

  /**
   * Records the shortest prefix of rel whose real path leaves the root (the
   * link itself). A path that leaves the root lexically (`..`) is not a link
   * and is not recorded.
   */
  const recordEscape = (rel: string, rr: string): void => {
    const lexical = relative(root, abs(root, rel));
    if (
      lexical === "" ||
      lexical === ".." ||
      lexical.startsWith(`..${sep}`) ||
      isAbsolute(lexical)
    )
      return;
    const segs = lexical.split(sep);
    for (let i = 1; i <= segs.length; i++) {
      let real: string;
      try {
        real = realpathSync(join(root, ...segs.slice(0, i)));
      } catch {
        return;
      }
      if (!isInside(real, rr)) {
        outside.add(segs.slice(0, i).join("/"));
        return;
      }
    }
  };

  /**
   * The one resolver every confined method goes through. `at` is the
   * absolute path to resolve when the caller already knows the parent is
   * inside (walk): an escape is then the entry rel itself. `record: false`
   * resolves without recording an escape.
   */
  const locate = (rel: string, at?: string, record = true): Location => {
    const rr = getRealRoot();
    if (rr === undefined) return { kind: "absent" };
    let real: string;
    try {
      real = realpathSync(at ?? abs(root, rel));
    } catch {
      return { kind: "absent" };
    }
    if (isInside(real, rr)) return { kind: "inside", real };
    if (!record) return { kind: "outside" };
    if (at === undefined) recordEscape(rel, rr);
    else outside.add(rel);
    return { kind: "outside" };
  };

  const statOf = (rel: string) => {
    const loc = locate(rel);
    if (loc.kind !== "inside") return undefined;
    try {
      return { real: loc.real, st: statSync(loc.real) };
    } catch {
      return undefined;
    }
  };
  const isDir = (rel: string): boolean =>
    statOf(rel)?.st.isDirectory() ?? false;
  const isFile = (rel: string): boolean => statOf(rel)?.st.isFile() ?? false;
  const list = (rel: string): string[] => {
    const loc = locate(rel);
    if (loc.kind !== "inside") return [];
    try {
      return readdirSync(loc.real).sort();
    } catch {
      return [];
    }
  };
  const read = (rel: string): string | undefined => {
    const s = statOf(rel);
    // Checked before reading: reading a FIFO would block forever.
    if (!s?.st.isFile()) return undefined;
    try {
      return readFileSync(s.real, "utf8").replace(/^\uFEFF/, "");
    } catch {
      return undefined;
    }
  };
  const walk = (rel: string): string[] => {
    const out: string[] = [];
    const start = statOf(rel);
    if (!start?.st.isDirectory()) return out;
    let budget = LINK_VISIT_BUDGET;
    // Real paths of the directories from the walk start to the current one.
    const chain = new Set<string>([start.real]);
    const visit = (dir: string, dirReal: string): void => {
      let names: string[];
      try {
        names = readdirSync(dirReal).sort();
      } catch {
        return;
      }
      for (const name of names) {
        const child = dir === "" ? name : `${dir}/${name}`;
        // A non-link child of an inside directory is inside by construction:
        // only links are resolved.
        let real = join(dirReal, name);
        let st;
        try {
          st = lstatSync(real);
        } catch {
          continue;
        }
        let viaLink = false;
        if (st.isSymbolicLink()) {
          // A link named .git / node_modules is not walked into whatever it
          // points to, so an escape there is not noted either.
          const loc = locate(child, real, !SKIP_DIRS.has(name));
          if (loc.kind !== "inside") continue;
          real = loc.real;
          viaLink = true;
          try {
            st = statSync(real);
          } catch {
            continue;
          }
        }
        if (st.isDirectory()) {
          if (SKIP_DIRS.has(name)) continue;
          if (viaLink) {
            if (chain.has(real)) continue; // a cycle
            if (budget === 0) {
              truncated = true;
              continue;
            }
            budget--;
          }
          chain.add(real);
          visit(child, real);
          chain.delete(real);
        } else if (st.isFile()) {
          out.push(child);
        }
      }
    };
    visit(rel, start.real);
    return out;
  };

  // ------------------------------------------- unconfined, for walkNoFollow
  // walkNoFollow keeps its pre-#122 behaviour (D5): the rules manifest built
  // on it must not change. It never reads contents; digest refuses outside
  // targets.
  const rawIsDir = (rel: string): boolean => {
    try {
      return statSync(abs(root, rel)).isDirectory();
    } catch {
      return false;
    }
  };
  const rawList = (rel: string): string[] => {
    try {
      return readdirSync(abs(root, rel)).sort();
    } catch {
      return [];
    }
  };
  const walkNoFollow = (rel: string): string[] => {
    const out: string[] = [];
    const visit = (dir: string): void => {
      for (const name of rawList(dir)) {
        const child = dir === "" ? name : `${dir}/${name}`;
        let st;
        try {
          st = lstatSync(abs(root, child));
        } catch {
          continue;
        }
        if (st.isDirectory()) {
          if (!SKIP_DIRS.has(name)) visit(child);
        } else if (st.isSymbolicLink()) {
          // A link to a directory is never descended into (no loops, no
          // fan-out); a dangling link has nothing to list.
          try {
            if (!statSync(abs(root, child)).isDirectory()) out.push(child);
          } catch {
            // dangling
          }
        } else {
          out.push(child);
        }
      }
    };
    if (rawIsDir(rel)) visit(rel);
    return out;
  };

  const digest = (rel: string): FileDigest => {
    let symlink: boolean;
    try {
      symlink = lstatSync(abs(root, rel)).isSymbolicLink();
    } catch {
      return { ok: false, reason: "io-error" };
    }
    const loc = locate(rel);
    if (loc.kind === "absent") return { ok: false, reason: "io-error" };
    if (loc.kind === "outside") return { ok: false, reason: "outside-root" };
    const real = loc.real;
    try {
      // Checked before opening: opening a FIFO for reading would block.
      if (!statSync(real).isFile()) return { ok: false, reason: "not-regular" };
    } catch {
      return { ok: false, reason: "io-error" };
    }
    let fd: number;
    try {
      fd = openSync(
        real,
        constants.O_RDONLY |
          (constants.O_NOFOLLOW ?? 0) |
          (constants.O_NONBLOCK ?? 0),
      );
    } catch {
      return { ok: false, reason: "io-error" };
    }
    try {
      // The size and the hash come from the same descriptor.
      if (!fstatSync(fd).isFile()) return { ok: false, reason: "not-regular" };
      const h = createHash("sha256");
      const buf = Buffer.alloc(DIGEST_CHUNK);
      let bytes = 0;
      for (;;) {
        const n = readSync(fd, buf, 0, buf.length, null);
        if (n === 0) break;
        h.update(buf.subarray(0, n));
        bytes += n;
      }
      return { ok: true, bytes, sha256: h.digest("hex"), symlink };
    } catch {
      return { ok: false, reason: "io-error" };
    } finally {
      closeSync(fd);
    }
  };
  return {
    root,
    name: basename(root),
    exists: (rel) => locate(rel).kind === "inside",
    isDir,
    isFile,
    read,
    list,
    walk,
    walkNoFollow,
    outsideLinks: () => [...outside].sort(),
    linkWalkTruncated: () => truncated,
    digest,
  };
}

export type JsonResult =
  { ok: true; value: unknown } | { ok: false; error: string };

export function parseJson(text: string): JsonResult {
  try {
    return {
      ok: true,
      value: JSON.parse(text.replace(/^\uFEFF/, "")) as unknown,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Truncate and flatten a string for use as evidence. */
export function clip(s: string, max = 200): string {
  const flat = s.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max)}…` : flat;
}

/** Per-line iteration with 1-based line numbers; tracks fenced code blocks. */
export function* iterLines(
  text: string,
): Generator<{ n: number; text: string; inFence: boolean }> {
  let fence = false;
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i] ?? "";
    const isFenceMarker = /^\s*(```|~~~)/.test(t);
    if (isFenceMarker) {
      yield { n: i + 1, text: t, inFence: true };
      fence = !fence;
      continue;
    }
    yield { n: i + 1, text: t, inFence: fence };
  }
}
