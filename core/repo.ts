/**
 * Read-only view of the target repository.
 *
 * This is the ONLY module in core/ that touches the target repo's filesystem,
 * and it imports read functions only (no write/mkdir/rm/rename).
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";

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
}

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
