/**
 * Agent definition discovery (Issue #152). Shared by the harness checks
 * (H1 / H2 / H4 / H5) and the asset inventory, so both see the same set.
 *
 * Where agent definitions are discovered:
 * - `.kiro/agents/**` (recursive): every `*.json`, and every `*.md` that
 *   opens with a YAML front matter fence. Kiro IDE 1.0 / CLI V3 accept JSON
 *   and Markdown-with-front-matter agents. A `.md` without front matter is
 *   not taken as a definition: it is either the `prompt` file of a JSON agent
 *   (`"prompt": "file://..."`, resolved from the agent file's directory) or a
 *   plain Markdown file, and both are listed so nothing is dropped silently.
 *   Files in subdirectories are discovered, but the Kiro documentation names
 *   only `.kiro/agents/<name>.json` / `.md`, and its automatic upgrade does
 *   not search subdirectories, so whether Kiro loads them is a tool-side
 *   unknown carried by the inventory.
 * - Crew app agents: `app.json` at the repository root whose `agents` field
 *   lists paths relative to the app root (Crew manifest reference). Only a
 *   manifest that has an `agents` key is taken as a Crew manifest (app.json
 *   is also used by other tools). Paths that are absolute or contain `..`
 *   are not read: Crew rejects them at install time. A manifest under a
 *   subdirectory (a registry entry can name one) is not discovered, because
 *   the registry entry is not part of the repository.
 * - `.claude/agents/**`: Claude Code agent definitions (`*.md`), listed for
 *   the coverage statement only. The adoption target harness is kiro, so they
 *   are not judged with Kiro's agent rules.
 *
 * Read-only on the target (reads through Repo only).
 */
import { posix } from "node:path";
import { isRecord, parseJson } from "../repo.ts";
import type { Repo } from "../repo.ts";
import { hasFrontmatterFence, parseFrontmatter } from "./frontmatter.ts";

export const AGENTS_DIR = ".kiro/agents";
export const CLAUDE_AGENTS_DIR = ".claude/agents";
export const APP_MANIFEST = "app.json";

export type AgentFormat = "json" | "markdown";

/** Why a definition was discovered (a file can be both). */
export type AgentSource = "kiro" | "crew";

/**
 * Parse outcome of one definition:
 * - ok: the JSON body / the front matter parsed (value may be any YAML/JSON value);
 * - broken: it does not parse (a defect of the target);
 * - unreadable: the file exists but could not be read (target-specific unknown);
 * - unsupported: front matter outside the YAML subset this tool reads (tool-side unknown).
 */
export type AgentParse =
  | { status: "ok"; value: unknown }
  | { status: "broken"; error: string; line?: number }
  | { status: "unreadable"; error: string }
  | { status: "unsupported"; error: string; line?: number };

export interface AgentDefinition {
  path: string;
  format: AgentFormat;
  sources: AgentSource[];
  /** In a subdirectory of .kiro/agents (not at its top level). */
  nested: boolean;
  parse: AgentParse;
  /** Agent definitions whose `prompt` points at this file (empty: not referenced). */
  promptOf: string[];
}

/** A Markdown file under .kiro/agents that is not a definition. */
export interface AgentSideFile {
  path: string;
  /** Agent definitions whose `prompt` points at this file (empty: not referenced). */
  promptOf: string[];
}

export type ManifestState =
  /** No app.json at the root. */
  | "absent"
  /** app.json exists but has no `agents` key (not a Crew app, or an app without agents). */
  | "no-agents"
  /** `agents` read; `declared` and `problems` hold the entries. */
  | "ok"
  /** app.json exists but cannot be read. */
  | "unreadable"
  /** app.json does not parse and its text mentions an `agents` key. */
  | "broken"
  /** `agents` is not an array of strings. */
  | "bad-agents";

export interface ManifestProblem {
  entry: string;
  reason: string;
}

export interface CrewManifest {
  state: ManifestState;
  /** Why the manifest could not be resolved (unreadable / broken / bad-agents). */
  error?: string;
  /** Declared entries that resolve to a file in the repository. */
  declared: string[];
  /** Declared entries that were not read, with the reason. */
  problems: ManifestProblem[];
}

export interface AgentDiscovery {
  definitions: AgentDefinition[];
  /** Markdown under .kiro/agents without front matter. */
  sideFiles: AgentSideFile[];
  manifest: CrewManifest;
  /** Claude Code agent definitions (.claude/agents/**\/*.md), not judged with Kiro's rules. */
  claudeAgents: string[];
  /** Files under .kiro/agents whose extension is .json / .md in another case (not examined). */
  caseVariants: string[];
}

const isTopLevel = (p: string): boolean => posix.dirname(p) === AGENTS_DIR;

function parseDefinition(
  repo: Repo,
  path: string,
  format: AgentFormat,
): AgentParse {
  const text = repo.read(path);
  if (text === undefined)
    return { status: "unreadable", error: "ファイルを読めない" };
  if (format === "markdown" && !hasFrontmatterFence(text))
    // Only reachable for a Markdown file app.json declares: the manifest
    // reference documents agent JSON files only.
    return {
      status: "unsupported",
      error:
        "Crew app の agents に front matter の無い Markdown が宣言されている（マニフェストの記載は agent JSON だけで、Crew の扱いは未確認）",
    };
  if (format === "json") {
    const r = parseJson(text);
    return r.ok
      ? { status: "ok", value: r.value }
      : { status: "broken", error: r.error };
  }
  const fm = parseFrontmatter(text);
  if (fm.kind === "ok") return { status: "ok", value: fm.value };
  if (fm.kind === "invalid")
    return { status: "broken", error: fm.reason, line: fm.line };
  if (fm.kind === "unsupported")
    return { status: "unsupported", error: fm.reason, line: fm.line };
  return { status: "unsupported", error: "front matter を読めない" };
}

/** `file://` prompt target of a JSON agent, as a repo-relative path (undefined if none / absolute). */
function promptTarget(agentPath: string, value: unknown): string | undefined {
  if (!isRecord(value) || typeof value.prompt !== "string") return undefined;
  const m = /^file:\/\/(.+)$/.exec(value.prompt.trim());
  if (m === null) return undefined;
  const ref = m[1] as string;
  if (ref.startsWith("/") || ref.startsWith("~")) return undefined;
  const p = posix.normalize(posix.join(posix.dirname(agentPath), ref));
  return p.startsWith("../") || p === ".." ? undefined : p;
}

/** Normalizes one app.json `agents` entry, or says why it is not read. */
function manifestEntry(
  repo: Repo,
  entry: string,
): { path: string } | { reason: string } {
  const e = entry.trim();
  if (e === "") return { reason: "空のパス" };
  if (e.startsWith("/") || /^[A-Za-z]:[\\/]/.test(e) || e.startsWith("\\"))
    return {
      reason:
        "絶対パス（Crew はインストール時に app root の外を指すパスを拒否する）",
    };
  // `..` is refused on either separator (conservative); the path itself is
  // kept as written, so a backslash is never turned into a directory.
  if (e.split(/[\\/]/).includes(".."))
    return {
      reason:
        "`..` を含むパス（Crew はインストール時に app root の外を指すパスを拒否する）",
    };
  const path = posix.normalize(e).replace(/^\.\//, "");
  if (!repo.exists(path)) {
    const out = repo
      .outsideLinks()
      .some((l) => path === l || path.startsWith(`${l}/`));
    return {
      reason: out
        ? "リポジトリの外を指すリンク（読まない）"
        : "宣言されたファイルが存在しない",
    };
  }
  if (!repo.isFile(path)) return { reason: "通常のファイルではない" };
  return { path };
}

export function readCrewManifest(repo: Repo): CrewManifest {
  const none = { declared: [], problems: [] };
  if (!repo.exists(APP_MANIFEST)) return { state: "absent", ...none };
  const text = repo.read(APP_MANIFEST);
  if (text === undefined)
    return { state: "unreadable", error: "app.json を読めない", ...none };
  const r = parseJson(text);
  if (!r.ok)
    return /"agents"\s*:/.test(text)
      ? {
          state: "broken",
          error: `app.json が JSON として parse できない（${r.error}）`,
          ...none,
        }
      : { state: "no-agents", ...none };
  if (!isRecord(r.value) || !("agents" in r.value))
    return { state: "no-agents", ...none };
  const agents = r.value.agents;
  if (!Array.isArray(agents) || agents.some((a) => typeof a !== "string"))
    return {
      state: "bad-agents",
      error: "app.json の agents が文字列の配列ではない",
      ...none,
    };
  const declared: string[] = [];
  const problems: ManifestProblem[] = [];
  for (const a of agents as string[]) {
    const m = manifestEntry(repo, a);
    if ("path" in m) {
      if (!declared.includes(m.path)) declared.push(m.path);
    } else problems.push({ entry: a, reason: m.reason });
  }
  return { state: "ok", declared, problems };
}

export function discoverAgents(repo: Repo): AgentDiscovery {
  const byPath = new Map<string, AgentDefinition>();
  const add = (path: string, format: AgentFormat, source: AgentSource) => {
    const have = byPath.get(path);
    if (have) {
      if (!have.sources.includes(source)) have.sources.push(source);
      return;
    }
    byPath.set(path, {
      path,
      format,
      sources: [source],
      nested: path.startsWith(`${AGENTS_DIR}/`) && !isTopLevel(path),
      parse: parseDefinition(repo, path, format),
      promptOf: [],
    });
  };
  const markdown: string[] = [];
  const caseVariants: string[] = [];
  for (const p of repo.walk(AGENTS_DIR)) {
    if (!/\.(?:json|md)$/.test(p) && /\.(?:json|md)$/i.test(p))
      caseVariants.push(p);
    if (p.endsWith(".json")) add(p, "json", "kiro");
    else if (p.endsWith(".md")) {
      const text = repo.read(p);
      // An unreadable .md cannot be told apart: it is kept as a definition
      // whose parse is "unreadable", so it surfaces as unexamined.
      if (text === undefined || hasFrontmatterFence(text))
        add(p, "markdown", "kiro");
      else markdown.push(p);
    }
  }
  const manifest = readCrewManifest(repo);
  for (const p of manifest.declared)
    add(p, p.endsWith(".md") ? "markdown" : "json", "crew");

  const definitions = [...byPath.values()];
  const prompts = new Map<string, string[]>();
  for (const d of definitions) {
    if (d.parse.status !== "ok") continue;
    const t = promptTarget(d.path, d.parse.value);
    if (t !== undefined) prompts.set(t, [...(prompts.get(t) ?? []), d.path]);
  }
  for (const d of definitions) d.promptOf = prompts.get(d.path) ?? [];
  return {
    definitions,
    // A Markdown file app.json declares is a definition, not a side file.
    sideFiles: markdown
      .filter((path) => !byPath.has(path))
      .map((path) => ({ path, promptOf: prompts.get(path) ?? [] })),
    manifest,
    claudeAgents: repo.walk(CLAUDE_AGENTS_DIR).filter((p) => p.endsWith(".md")),
    caseVariants,
  };
}

/** Where a definition was found, for evidence notes and the inventory. */
export function locationLabel(d: AgentDefinition): string {
  const parts: string[] = [];
  if (d.sources.includes("kiro"))
    parts.push(
      d.nested ? ".kiro/agents のサブディレクトリ" : ".kiro/agents 直下",
    );
  if (d.sources.includes("crew")) parts.push("Crew app（app.json の agents）");
  return `${parts.join(" / ")}・${d.format === "json" ? "JSON" : "Markdown"}`;
}

/** Counts of the discovered definitions by where they live and their format. */
export function discoveryCounts(d: AgentDiscovery): {
  total: number;
  top: number;
  nested: number;
  crew: number;
  json: number;
  markdown: number;
} {
  const defs = d.definitions;
  return {
    total: defs.length,
    top: defs.filter((x) => x.sources.includes("kiro") && !x.nested).length,
    nested: defs.filter((x) => x.sources.includes("kiro") && x.nested).length,
    crew: defs.filter((x) => x.sources.includes("crew")).length,
    json: defs.filter((x) => x.format === "json").length,
    markdown: defs.filter((x) => x.format === "markdown").length,
  };
}

/**
 * One-line statement of what was discovered and what is left out, shared by
 * the H1 / H2 / H4 / H5 findings (the check-specific part is added by each).
 */
export function discoveryStatement(d: AgentDiscovery): string {
  const c = discoveryCounts(d);
  const parts = [
    `エージェント定義の発見 ${c.total} 件（.kiro/agents 直下 ${c.top}・サブディレクトリ ${c.nested}・Crew app ${c.crew} / JSON ${c.json}・Markdown ${c.markdown}）`,
  ];
  const side = d.sideFiles.length;
  if (side > 0)
    parts.push(
      `.kiro/agents の front matter の無い .md ${side} 件は定義として扱わない（prompt として参照されるもの ${d.sideFiles.filter((s) => s.promptOf.length > 0).length} 件）`,
    );
  if (d.caseVariants.length > 0)
    parts.push(
      `.kiro/agents の拡張子の大文字小文字が異なるファイル ${d.caseVariants.length} 件（${d.caseVariants.join(", ")}）は定義として検査していない`,
    );
  if (d.manifest.state === "no-agents")
    parts.push("app.json はあるが agents の宣言は無い");
  if (d.claudeAgents.length > 0)
    parts.push(
      `.claude/agents の ${d.claudeAgents.length} 件は Claude Code の定義で、導入先ハーネス kiro の規則では検査しない`,
    );
  return parts.join("。");
}
