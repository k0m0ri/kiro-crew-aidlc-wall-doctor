/**
 * Read-only view of the target repository.
 *
 * This is the ONLY module in core/ that touches the target repo's filesystem,
 * and it imports read functions only (no write/mkdir/rm/rename).
 */
import { createHash } from "node:crypto";
import {
  closeSync,
  constants,
  existsSync,
  fstatSync,
  lstatSync,
  openSync,
  readdirSync,
  readFileSync,
  readSync,
  realpathSync,
  statSync,
} from "node:fs";
import { basename, join, resolve, sep } from "node:path";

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
  /** UTF-8 text (BOM stripped) or undefined when missing/unreadable. */
  read(rel: string): string | undefined;
  /** Sorted entry names in a directory ([] when missing). */
  list(rel: string): string[];
  /** All files below rel (posix relative paths, sorted). Skips .git / node_modules. */
  walk(rel: string): string[];
  /**
   * Like walk, but never descends into a symlinked directory below rel (rel
   * itself is resolved as walk does). Every other entry that resolves is
   * listed, whatever its type: regular files, symlinks to non-directories,
   * FIFOs. Dangling symlinks are left out. Skips .git / node_modules.
   */
  walkNoFollow(rel: string): string[];
  /**
   * SHA-256 and size of the raw bytes of rel, streamed over one descriptor
   * (never the text read() returns). The real path must stay inside the
   * repo's real root, otherwise nothing is read.
   */
  digest(rel: string): FileDigest;
}

const DIGEST_CHUNK = 64 * 1024;

const SKIP_DIRS = new Set([".git", "node_modules"]);

function abs(root: string, rel: string): string {
  return rel === "" ? root : join(root, ...rel.split("/").filter(Boolean));
}

export function openRepo(rootPath: string): Repo {
  const root = resolve(rootPath);
  const isDir = (rel: string): boolean => {
    try {
      return statSync(abs(root, rel)).isDirectory();
    } catch {
      return false;
    }
  };
  const isFile = (rel: string): boolean => {
    try {
      return statSync(abs(root, rel)).isFile();
    } catch {
      return false;
    }
  };
  const list = (rel: string): string[] => {
    try {
      return readdirSync(abs(root, rel)).sort();
    } catch {
      return [];
    }
  };
  const walk = (rel: string): string[] => {
    const out: string[] = [];
    const visit = (dir: string): void => {
      for (const name of list(dir)) {
        const child = dir === "" ? name : `${dir}/${name}`;
        if (isDir(child)) {
          if (!SKIP_DIRS.has(name)) visit(child);
        } else if (isFile(child)) {
          out.push(child);
        }
      }
    };
    if (isDir(rel)) visit(rel);
    return out;
  };
  const walkNoFollow = (rel: string): string[] => {
    const out: string[] = [];
    const visit = (dir: string): void => {
      for (const name of list(dir)) {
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
    if (isDir(rel)) visit(rel);
    return out;
  };
  let realRoot: string | undefined;
  const digest = (rel: string): FileDigest => {
    const p = abs(root, rel);
    let symlink: boolean;
    let real: string;
    try {
      symlink = lstatSync(p).isSymbolicLink();
      realRoot ??= realpathSync(root);
      real = realpathSync(p);
    } catch {
      return { ok: false, reason: "io-error" };
    }
    const inside = realRoot.endsWith(sep) ? realRoot : realRoot + sep;
    if (!real.startsWith(inside)) return { ok: false, reason: "outside-root" };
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
    exists: (rel) => existsSync(abs(root, rel)),
    isDir,
    isFile,
    read(rel) {
      try {
        return readFileSync(abs(root, rel), "utf8").replace(/^\uFEFF/, "");
      } catch {
        return undefined;
      }
    },
    list,
    walk,
    walkNoFollow,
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
