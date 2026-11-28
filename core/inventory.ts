/**
 * Asset inventory for the AI-DLC v2 adoption-barrier premise (Issue #52).
 *
 * Every harness asset of the target gets {path, read by AI-DLC, receptacle,
 * state, confidence, evidence findings}. Internally an asset is a
 * (receptacle x state) pair; the six display classes are derived from it by
 * displayClass(). "Unconfirmed" is not a class: it is a confidence flag that
 * is either tool-side (the same for every repository) or target-specific.
 *
 * Read-only on the target (reads through Repo only).
 */
import { AGENTS_DIR, APP_MANIFEST, discoverAgents } from "./checks/agents.ts";
import type { AgentDefinition } from "./checks/agents.ts";
import { parseTasks } from "./checks/requirements.ts";
import { isRecord, iterLines, parseJson } from "./repo.ts";
import type { Repo } from "./repo.ts";
import { TECH_MD, splitTechSections } from "./treat.ts";
import type { Finding } from "./types.ts";

type F = Omit<Finding, "axis">;

/** Where the asset lands on the AI-DLC side. */
export type Receptacle = "as-is" | "plugin" | "memory" | "kb" | "none";
/**
 * ready         : can land as is
 * fixable-auto  : lands once a mechanical fix is made (the tool can make it)
 * fixable-human : lands once a human decides / rewrites
 * unconfirmed   : the asset itself could not be read or interpreted
 */
export type AssetState =
  "ready" | "fixable-auto" | "fixable-human" | "unconfirmed";
/** crew: declared by a Kiro Crew app manifest (app.json), outside .kiro/agents. */
export type Origin = "kiro" | "crew" | "claude" | "codex" | "aidlc";
export type AssetKind =
  | "steering"
  | "agent"
  | "hook"
  | "setting"
  | "spec"
  | "claude-md"
  | "claude-agent"
  | "claude-skill"
  | "claude-command"
  | "claude-hook"
  | "aidlc"
  | "codex"
  | "other";
export type ConfidenceLevel =
  "confirmed" | "tool-unconfirmed" | "target-unconfirmed";

export interface Confidence {
  /** target-unconfirmed wins over tool-unconfirmed when both apply. */
  level: ConfidenceLevel;
  /** Tool-side unknowns (same for every repository). */
  tool: string[];
  /** Target-specific unknowns (the asset cannot be read, no basis to judge). */
  target: string[];
}

export interface SpecInfo {
  requirements: boolean;
  design: boolean;
  tasks: boolean;
  progress: { done: number; total: number } | null;
  stage: "tasks なし" | "タスク記法なし" | "未着手" | "進行中" | "完了";
}

export interface InventoryAsset {
  path: string;
  /** Section heading (steering / CLAUDE.md) or hook name. */
  section?: string;
  origin: Origin;
  kind: AssetKind;
  /** Is the asset read by AI-DLC itself (not by the host harness)? */
  readByAidlc: boolean;
  receptacle: Receptacle;
  state: AssetState;
  confidence: Confidence;
  /** Ids of the findings this classification is based on. */
  findings: string[];
  detail: string[];
  /** Detected but not a migration source (Codex): shown, never tallied. */
  outOfScope: boolean;
  /** Loses its effect when AI-DLC is adopted (specs, agents, unmigrated rules). */
  lostOnAdoption: boolean;
  /** Same trigger + a writing command: a candidate for conflicting with AI-DLC guards. */
  conflictCandidate?: boolean;
  /** Number of extracted rule-like lines (steering / CLAUDE.md sections). */
  ruleLines?: number;
  /** 1-based inclusive line range of the section in its file. */
  lines?: [number, number];
  spec?: SpecInfo;
}

export type DisplayClass =
  "as-is" | "convert" | "memory" | "kb" | "manual" | "discard";

export const DISPLAY_CLASS_LABEL: Record<DisplayClass, string> = {
  "as-is": "そのまま載る",
  convert: "変換すれば載る",
  memory: "memory層へ移す",
  kb: "KBへ退避（参照のみ）",
  manual: "手作業",
  discard: "破棄",
};
export const RECEPTACLE_LABEL: Record<Receptacle, string> = {
  "as-is": "そのまま",
  plugin: "plugin",
  memory: "memory",
  kb: "KB",
  none: "受け皿なし",
};
export const STATE_LABEL: Record<AssetState, string> = {
  ready: "載せられる",
  "fixable-auto": "直せば載せられる（自動）",
  "fixable-human": "直せば載せられる（人判断）",
  unconfirmed: "未確認",
};
export const CONFIDENCE_LABEL: Record<ConfidenceLevel, string> = {
  confirmed: "確認済み",
  "tool-unconfirmed": "未確認（ツール側）",
  "target-unconfirmed": "未確認（対象固有）",
};

/**
 * Display class derived from (receptacle x state).
 *
 * Convert is only a mechanical, reversible format change that keeps meaning
 * and binding force. Anything that needs a rule to be re-expressed targets
 * memory, so memory/kb receptacles win over the state.
 */
export function displayClass(r: Receptacle, s: AssetState): DisplayClass {
  if (r === "memory") return "memory";
  if (r === "kb") return "kb";
  if (s === "unconfirmed") return "manual";
  if (s === "fixable-auto") return "convert";
  if (s === "fixable-human") return "manual";
  return r === "none" ? "discard" : "as-is";
}

export const TOOL_HOOK_CONFLICT =
  "既存 hooks と AI-DLC ガードの競合挙動は公式明文なし";
export const TOOL_SENSORS =
  "品質ゲート型 hooks を plugin sensors で受けられるかは一次情報で未確認";
export const TOOL_DENY =
  "deny 設定と AI-DLC ガードの競合挙動は公式明文なし（競合候補）";

function conf(tool: string[] = [], target: string[] = []): Confidence {
  return {
    level:
      target.length > 0
        ? "target-unconfirmed"
        : tool.length > 0
          ? "tool-unconfirmed"
          : "confirmed",
    tool,
    target,
  };
}

// ---------------------------------------------------------------- rule lines

/**
 * Rule-like lines (Forbidden / Mandated candidates). This is its own
 * detector, not C2's NEGATION_RE: it looks for imperative / prohibitive
 * wording in Japanese and English. Rules phrased without such wording are
 * missed, so a count means "what could be extracted", never a full list.
 */
export const RULE_RE =
  /禁止|してはならない|しないこと|すること|してください|しない(?:[。.、]|$)|べき|必ず|常に|使わない|使用しない|避ける|\b(?:must|never|always|shall|should|required|forbidden|prohibited|do not|don't|avoid)\b/i;

export function extractRuleLines(text: string): string[] {
  const out: string[] = [];
  for (const l of iterLines(text)) {
    if (l.inFence || /^\s*#{1,6}\s/.test(l.text)) continue;
    if (RULE_RE.test(l.text)) out.push(l.text.trim());
  }
  return out;
}

interface SectionSpan {
  heading: string;
  text: string;
  start: number;
  end: number;
}

/**
 * Line indexes (0-based) of real headings, using the same fence tracking as
 * splitTechSections (headings inside code fences are not headings).
 */
function headingLineIndexes(lines: readonly string[]): number[] {
  const out: number[] = [];
  let fence: string | undefined;
  lines.forEach((line, i) => {
    const f = /^\s*(```|~~~)/.exec(line);
    if (f)
      fence = fence === undefined ? f[1] : fence === f[1] ? undefined : fence;
    if (fence === undefined && !f && /^#{1,6}\s/.test(line)) out.push(i);
  });
  return out;
}

/** splitTechSections + 1-based line ranges, so findings can be mapped to sections. */
export function sectionSpans(md: string): SectionSpan[] {
  const lines = md.split(/\r?\n/);
  const headings = headingLineIndexes(lines);
  let k = 0;
  return splitTechSections(md).map((s) => {
    const start = s.heading === "(preamble)" ? 0 : (headings[k++] ?? 0);
    return {
      heading: s.heading,
      text: s.text,
      start: start + 1,
      end: start + s.text.split("\n").length,
    };
  });
}

/**
 * A line that is itself a prohibition / instruction about the marker ("TBD を
 * 残さないこと") is a rule, not an unresolved marker.
 */
const MARKER_RULE_RE =
  /ない(?:こと|でください|よう)|\b(?:not|no|never|without)\b[^.。]*\b(?:TBD|TODO)\b|\b(?:TBD|TODO)\b[^.。]*\b(?:not|forbidden|prohibited)\b/i;

export function isRuleSentence(text: string): boolean {
  return RULE_RE.test(text) || MARKER_RULE_RE.test(text);
}

/** 1-based lines of an R3 evidence entry whose text is a real unresolved marker. */
export function markerLines(
  repo: Repo,
  e: { file?: string; line?: number; lines?: number[] },
): number[] {
  const nums = e.lines ?? (e.line !== undefined ? [e.line] : []);
  if (e.file === undefined) return nums;
  const text = (repo.read(e.file) ?? "").split(/\r?\n/);
  return nums.filter((n) => !isRuleSentence(text[n - 1] ?? ""));
}

const headingLabel = (h: string): string =>
  h === "(preamble)" ? "(冒頭)" : h.replace(/^#+\s*/, "");

// ------------------------------------------------------------------ helpers

const idsOf = (fs: readonly F[]): string[] => [...new Set(fs.map((f) => f.id))];

function mkAsset(
  a: Partial<InventoryAsset> &
    Pick<InventoryAsset, "path" | "origin" | "kind" | "receptacle" | "state">,
): InventoryAsset {
  return {
    readByAidlc: false,
    confidence: conf(),
    findings: [],
    detail: [],
    outOfScope: false,
    lostOnAdoption: false,
    ...a,
  };
}

const SECTION_FINDING_IDS = new Set(["C2", "C3", "R3"]);

/** Findings that can drive a steering section's state (C2 / C3 / R3). */
function sectionFindings(findings: readonly F[], path: string): F[] {
  return findings.filter(
    (f) =>
      SECTION_FINDING_IDS.has(f.id) &&
      (f.severity === "death-cause-likely" || f.severity === "sign") &&
      f.evidence.some((e) => e.file === path),
  );
}

// ----------------------------------------------------------- markdown rules

function markdownSections(
  repo: Repo,
  path: string,
  origin: Origin,
  kind: "steering" | "claude-md",
  findings: readonly F[],
): InventoryAsset[] {
  const md = repo.read(path);
  if (md === undefined) {
    return [
      mkAsset({
        path,
        origin,
        kind,
        receptacle: "none",
        state: "unconfirmed",
        confidence: conf([], ["ファイルを読めない"]),
      }),
    ];
  }
  const spans = sectionSpans(md);
  if (spans.length === 0) {
    return [
      mkAsset({
        path,
        origin,
        kind,
        receptacle: "kb",
        state: "ready",
        detail: ["空のファイル"],
      }),
    ];
  }
  const mine = sectionFindings(findings, path);
  return spans.map((s) => {
    const rules = extractRuleLines(s.text);
    const inSection = (n: number | undefined): boolean =>
      n !== undefined && n >= s.start && n <= s.end;
    const hits = mine.filter((f) =>
      f.evidence.some((e) => {
        if (e.file !== path) return false;
        const nums =
          f.id === "R3"
            ? markerLines(repo, e)
            : [...(e.lines ?? []), ...(e.line !== undefined ? [e.line] : [])];
        return nums.some(inSection);
      }),
    );
    const hasRules = rules.length > 0;
    // A fact-only section of tech.md that only C2 contradicts can be
    // regenerated from measured facts (treat.ts rewrite-steering-tech). A
    // section that also carries rule lines would lose them in that rewrite,
    // so it stays a human decision.
    const autoFix =
      path === TECH_MD &&
      !hasRules &&
      hits.length > 0 &&
      hits.every((f) => f.id === "C2");
    const state: AssetState =
      hits.length > 0
        ? autoFix
          ? "fixable-auto"
          : "fixable-human"
        : hasRules
          ? "fixable-human"
          : "ready";
    const detail: string[] = [];
    if (hasRules)
      detail.push(
        `規則らしい行 ${rules.length} 件（抽出できた分。漏れうる）。Forbidden/Mandated への再表現は人が行う`,
      );
    for (const f of hits) detail.push(`${f.id}: ${f.title}`);
    return mkAsset({
      path,
      section: headingLabel(s.heading),
      origin,
      kind,
      receptacle: hasRules ? "memory" : "kb",
      state,
      findings: idsOf(hits),
      detail,
      lostOnAdoption: hasRules,
      ruleLines: rules.length,
      lines: [s.start, s.end],
    });
  });
}

// ------------------------------------------------------------------- hooks

interface HookEntry {
  name: string;
  trigger: string;
  kind: "command" | "prompt" | "unknown";
  command?: string;
}

const QUALITY_GATE_RE =
  /\b(lint|test|tests|build|typecheck|tsc|check|eslint|vitest|jest|pytest)\b/i;
const WRITEISH_RE =
  /\b(format|fmt|fix|write|prettier|sed|rm|mv|cp|tee)\b|--fix|--write|\bgit\s+(add|commit|push|checkout|reset|stash)\b|>>?\s*\S/i;
const READ_ONLY_RE = /(?:--check|--dry-run|:check)(?![\w-])/;

/**
 * Does the command write files? Read-only gates (`format:check`,
 * `prettier --check`) and redirects that only discard or merge streams
 * (`2>&1`, `> /dev/null`) do not count.
 */
export function isWritingCommand(cmd: string): boolean {
  const cleaned = cmd
    .replace(/\d*>&\d+/g, " ")
    .replace(/&?\d*>>?\s*\/dev\/null/g, " ");
  if (/--write|--fix|:fix\b/.test(cleaned)) return true;
  if (READ_ONLY_RE.test(cleaned)) return false;
  return WRITEISH_RE.test(cleaned);
}

const str = (v: unknown): string | undefined =>
  typeof v === "string" ? v : undefined;

/** Interpret Kiro v1 hooks, legacy single-hook JSON, and Claude settings hooks. */
function parseHooks(
  value: unknown,
  flavor: "kiro" | "claude",
): HookEntry[] | undefined {
  if (!isRecord(value)) return undefined;
  if (flavor === "claude") {
    if (!isRecord(value.hooks)) return [];
    const out: HookEntry[] = [];
    for (const [event, groups] of Object.entries(value.hooks)) {
      const list = Array.isArray(groups) ? (groups as unknown[]) : [];
      let any = false;
      for (const g of list) {
        const inner =
          isRecord(g) && Array.isArray(g.hooks) ? (g.hooks as unknown[]) : [];
        for (const h of inner) {
          any = true;
          const cmd = isRecord(h) ? str(h.command) : undefined;
          out.push({
            name: event,
            trigger: event,
            kind: cmd !== undefined ? "command" : "unknown",
            command: cmd,
          });
        }
      }
      if (!any) out.push({ name: event, trigger: event, kind: "unknown" });
    }
    return out;
  }
  if (Array.isArray(value.hooks)) {
    return value.hooks.map((h, i): HookEntry => {
      const o = isRecord(h) ? h : {};
      const a = isRecord(o.action) ? o.action : {};
      const name = str(o.name) ?? `hook[${i}]`;
      const trigger = str(o.trigger) ?? "?";
      const cmd = str(a.command);
      if (str(a.type) === "command" || cmd !== undefined)
        return { name, trigger, kind: "command", command: cmd };
      if (str(a.type) !== undefined || str(a.prompt) !== undefined)
        return { name, trigger, kind: "prompt" };
      return { name, trigger, kind: "unknown" };
    });
  }
  if (isRecord(value.when) || isRecord(value.then)) {
    const w = isRecord(value.when) ? value.when : {};
    const t = isRecord(value.then) ? value.then : {};
    const name = str(value.name) ?? "hook";
    const trigger = str(w.type) ?? "?";
    const cmd = str(t.command);
    if (cmd !== undefined || str(t.type) === "runCommand")
      return [{ name, trigger, kind: "command", command: cmd }];
    if (str(t.type) !== undefined || str(t.prompt) !== undefined)
      return [{ name, trigger, kind: "prompt" }];
    return [{ name, trigger, kind: "unknown" }];
  }
  return undefined;
}

/**
 * Files H3 treats as hook definitions: .kiro/hooks/*.json, .kiro/hooks/*.hook
 * and *.kiro.hook anywhere. Anything else under .kiro/hooks is not a hook.
 */
export function kiroHookFiles(repo: Repo): string[] {
  const found = new Set<string>();
  for (const n of repo.list(".kiro/hooks")) {
    const p = `.kiro/hooks/${n}`;
    if ((n.endsWith(".json") || n.endsWith(".hook")) && repo.isFile(p))
      found.add(p);
  }
  for (const f of repo.walk("")) if (f.endsWith(".kiro.hook")) found.add(f);
  return [...found].sort();
}

interface ParsedHooks {
  path: string;
  entries?: HookEntry[];
  /** Why the file could not be interpreted (undefined when it was). */
  error?: string;
}

function readHooks(
  repo: Repo,
  path: string,
  flavor: "kiro" | "claude",
): ParsedHooks {
  const text = repo.read(path);
  if (text === undefined) return { path, error: "ファイルを読めない" };
  const parsed = parseJson(text);
  if (!parsed.ok) return { path, error: "JSON として parse できない" };
  const entries = parseHooks(parsed.value, flavor);
  if (entries === undefined)
    return { path, error: "hooks の形式を解釈できない" };
  return { path, entries };
}

/** trigger -> ids of writing hooks (`path#index`), over every Kiro hook file. */
function collectWriters(parsed: readonly ParsedHooks[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const p of parsed)
    (p.entries ?? []).forEach((e, i) => {
      if (e.kind === "command" && isWritingCommand(e.command ?? "")) {
        const list = out.get(e.trigger) ?? [];
        list.push(`${p.path}#${i}`);
        out.set(e.trigger, list);
      }
    });
  return out;
}

function hookAssets(
  p: ParsedHooks,
  flavor: "kiro" | "claude",
  findings: readonly F[],
  writers: Map<string, string[]>,
): InventoryAsset[] {
  const { path } = p;
  const origin: Origin = flavor;
  const kind: AssetKind = flavor === "kiro" ? "hook" : "claude-hook";
  const h3All = findings.filter(
    (f) => f.id === "H3" && f.evidence.some((e) => e.file === path),
  );
  const h3Bad = h3All.filter(
    (f) => f.severity === "death-cause-likely" || f.severity === "sign",
  );
  const claudeNote =
    "導入先ハーネスが kiro のため Claude 側の hooks は適用されない（内容を解釈できなくても確認対象にしない）";
  if (flavor === "claude") {
    if (p.entries === undefined || p.entries.length === 0)
      return [
        mkAsset({
          path,
          origin,
          kind,
          receptacle: "as-is",
          state: "ready",
          detail: [
            p.error !== undefined
              ? `${p.error}。${claudeNote}`
              : "hooks の定義なし（permissions など hooks 以外の設定のみ）",
          ],
        }),
      ];
    return p.entries.map((e) =>
      mkAsset({
        path,
        section: e.name,
        origin,
        kind,
        receptacle: "none",
        state: "ready",
        lostOnAdoption: true,
        detail: [claudeNote],
      }),
    );
  }
  if (p.entries === undefined)
    return [
      mkAsset({
        path,
        origin,
        kind,
        receptacle: "none",
        state: "unconfirmed",
        confidence: conf([], [p.error ?? "解釈できない"]),
        findings: idsOf(h3All),
      }),
    ];
  if (p.entries.length === 0)
    return [
      mkAsset({
        path,
        origin,
        kind,
        receptacle: "as-is",
        state: h3Bad.length > 0 ? "fixable-human" : "ready",
        findings: idsOf(h3Bad),
        detail: ["hook の定義なし", ...h3Bad.map((f) => `${f.id}: ${f.title}`)],
      }),
    ];
  return p.entries.map((e, i) => {
    const base = {
      path,
      section: e.name,
      origin,
      kind,
      findings: idsOf(h3Bad),
    };
    const h3Detail = h3Bad.map(
      (f) => `${f.id}: ${f.title}（発火しない可能性がある）`,
    );
    if (e.kind === "unknown")
      return mkAsset({
        ...base,
        receptacle: "none",
        state: "unconfirmed",
        confidence: conf([], ["hook の action を解釈できない"]),
        detail: h3Detail,
      });
    if (e.kind === "prompt")
      return mkAsset({
        ...base,
        receptacle: "memory",
        state: "fixable-human",
        confidence: conf([TOOL_HOOK_CONFLICT]),
        lostOnAdoption: true,
        detail: [
          "規則を注入する型の hook。memory 層の規則として再表現するかは人が判断する",
          ...h3Detail,
        ],
      });
    const cmd = e.command ?? "";
    const writes = isWritingCommand(cmd);
    const gate = QUALITY_GATE_RE.test(cmd) && !writes;
    const tool = [TOOL_HOOK_CONFLICT, ...(gate ? [TOOL_SENSORS] : [])];
    // A conflict candidate shares its trigger with ANOTHER writing hook.
    const others = (writers.get(e.trigger) ?? []).filter(
      (id) => id !== `${path}#${i}`,
    );
    const conflict = others.length > 0;
    return mkAsset({
      ...base,
      receptacle: "as-is",
      // A hook H3 says may not fire cannot be "loaded as is".
      state: h3Bad.length > 0 ? "fixable-human" : "ready",
      confidence: conf(tool),
      conflictCandidate: conflict,
      detail: [
        `trigger ${e.trigger}: ${gate ? "品質ゲート型" : writes ? "書き込み系" : "command"}`,
        ...(conflict
          ? [
              `競合候補: 同じ trigger（${e.trigger}）に別の書き込み系 hook がある（断定ではない）`,
            ]
          : []),
        ...h3Detail,
      ],
    });
  });
}

// ------------------------------------------------------------------ agents

export const TOOL_NESTED_AGENT =
  "Kiro が .kiro/agents のサブディレクトリにあるエージェント定義を読み込むかは公式文書に記載が無い（文書が挙げるのは .kiro/agents/<name>.json / .md で、自動アップグレードもサブディレクトリを走査しない）";
export const TOOL_CREW_AGENT =
  "Crew が app の agent JSON をどこに登録し、Kiro CLI V3 の profile 規則（自動アップグレードを含む）をどう適用するかは公式文書で未確認";
export const TOOL_PLAIN_MD_AGENT =
  "front matter の無い .kiro/agents の .md を Kiro がエージェント定義として読み込むかは公式文書に記載が無い（front matter + 本文の形だけを定義として扱った）";
export const TOOL_EXT_CASE =
  "拡張子の大文字小文字だけが異なるファイル（例: .JSON / .MD）を Kiro がエージェント定義として読み込むかは公式文書に記載が無い";
export const TOOL_UNSUPPORTED_AGENT =
  "このツールでは parse できるかを判定できないエージェント定義がある（front matter がこのツールの解釈しない YAML の記法を使う、または Crew が扱いを定めていない形式）";

const AGENT_UNUSED =
  "AI-DLC は自前のエージェントで動き、この定義は使われない。plugin の agents として作り直すかは人が判断する";

/** H4 findings of an MCP server declared inside this agent definition. */
function agentMcpFindings(findings: readonly F[], path: string): F[] {
  return findings.filter(
    (f) =>
      f.id === "H4" &&
      (f.severity === "death-cause-likely" || f.severity === "sign") &&
      f.evidence.some((e) => e.file === path),
  );
}

/**
 * One discovered agent definition. Whatever its location or format, AI-DLC
 * does not use it (lost on adoption) and rebuilding it as a plugin agent is
 * a human decision; a definition that does not parse is a discard candidate.
 */
function agentAsset(
  d: AgentDefinition,
  findings: readonly F[],
): InventoryAsset {
  const crew = d.sources.includes("crew");
  const origin: Origin = d.sources.includes("kiro") ? "kiro" : "crew";
  const where: string[] = [];
  if (crew)
    where.push(
      "Crew app のエージェント定義（app.json の agents で宣言され、Crew が登録する）",
    );
  if (d.format === "markdown")
    where.push("Markdown 形式（front matter が設定、本文が system prompt）");
  if (d.nested) where.push(".kiro/agents のサブディレクトリにある定義");
  if (d.promptOf.length > 0)
    where.push(
      `エージェント定義 ${d.promptOf.join(", ")} の prompt（file://）としても参照される（front matter があるため定義としても扱った）`,
    );
  const tool = [
    ...(d.nested ? [TOOL_NESTED_AGENT] : []),
    ...(crew ? [TOOL_CREW_AGENT] : []),
  ];
  const mcp = agentMcpFindings(findings, d.path);
  const mcpDetail = mcp.map(
    (f) =>
      `${f.id}: ${f.title}（このエージェント定義の mcpServers。AI-DLC はこの定義を使わないので導入の障壁には数えない）`,
  );
  const base = {
    path: d.path,
    origin,
    kind: "agent" as const,
    lostOnAdoption: true,
  };
  const p = d.parse;
  if (p.status === "unreadable")
    return mkAsset({
      ...base,
      receptacle: "none",
      state: "unconfirmed",
      confidence: conf(tool, ["エージェント定義のファイルを読めない"]),
      findings: ["H1"],
      detail: [...where, "読めないため、作り直すか破棄するかを判断できない"],
    });
  if (p.status === "unsupported")
    return mkAsset({
      ...base,
      receptacle: "plugin",
      state: "unconfirmed",
      confidence: conf([...tool, TOOL_UNSUPPORTED_AGENT]),
      findings: ["H1"],
      detail: [
        ...where,
        `parse できるかを判定できない: ${p.error}${p.line !== undefined ? `（${p.line} 行目）` : ""}`,
        AGENT_UNUSED,
      ],
    });
  if (p.status === "broken")
    return mkAsset({
      ...base,
      receptacle: "none",
      state: "ready",
      confidence: conf(tool),
      findings: ["H1"],
      detail: [
        ...where,
        d.format === "json"
          ? "JSON として parse できない。AI-DLC は使わないので無関係（破棄候補）"
          : `front matter を YAML として parse できない（${p.error}）。AI-DLC は使わないので無関係（破棄候補）`,
      ],
    });
  return mkAsset({
    ...base,
    receptacle: "plugin",
    state: "fixable-human",
    confidence: conf(tool),
    findings: idsOf(mcp),
    detail: [...where, AGENT_UNUSED, ...mcpDetail],
  });
}

// ----------------------------------------------------------------- specs

function specAssets(repo: Repo, findings: readonly F[]): InventoryAsset[] {
  const root = ".kiro/specs";
  return repo
    .list(root)
    .filter((n) => repo.isDir(`${root}/${n}`))
    .map((name) => {
      const dir = `${root}/${name}`;
      const has = (f: string): boolean => repo.isFile(`${dir}/${f}`);
      const tasksText = has("tasks.md")
        ? (repo.read(`${dir}/tasks.md`) ?? "")
        : undefined;
      const tasks = tasksText === undefined ? [] : parseTasks(tasksText);
      const done = tasks.filter((t) => t.checked).length;
      const stage: SpecInfo["stage"] =
        tasksText === undefined
          ? "tasks なし"
          : tasks.length === 0
            ? "タスク記法なし"
            : done === 0
              ? "未着手"
              : done === tasks.length
                ? "完了"
                : "進行中";
      const mine = findings.filter(
        (f) =>
          ["R3", "R4", "R5"].includes(f.id) &&
          (f.severity === "death-cause-likely" || f.severity === "sign") &&
          f.evidence.some((e) => e.file?.startsWith(`${dir}/`) === true),
      );
      const conflict = mine.some(
        (f) => f.id === "R5" && f.severity === "death-cause-likely",
      );
      const detail = [
        "AI-DLC からは読まれない。KB へ原文で取り込めるが参照のみで拘束力は無い",
        ...mine.map((f) => `${f.id}: ${f.title}`),
        ...(conflict
          ? ["要件と設計の食い違いがある。KB へ退避するなら矛盾の注記が要る"]
          : []),
      ];
      return mkAsset({
        path: dir,
        origin: "kiro",
        kind: "spec",
        receptacle: "kb",
        state: conflict ? "fixable-human" : "ready",
        findings: idsOf(mine),
        detail,
        lostOnAdoption: true,
        spec: {
          requirements: has("requirements.md"),
          design: has("design.md"),
          tasks: has("tasks.md"),
          progress: tasks.length > 0 ? { done, total: tasks.length } : null,
          stage,
        },
      });
    });
}

// ------------------------------------------------------------------ aidlc

export interface AidlcInstall {
  present: boolean;
  /** Chosen deterministically: shallowest, then aidlc-version.ts first, then path order. */
  version?: string;
  source?: string;
  /** Every distinct version found (more than one means it is ambiguous). */
  versions: string[];
  memoryFiles: string[];
}

const VERSION_FILE_RE = /(^|\/)(aidlc-version\.ts|VERSION|version\.txt)$/;
const VERSION_RE =
  /AIDLC_VERSION\s*=\s*["']([^"']+)["']|^\s*v?(\d+\.\d+\.\d+)\s*$/m;

const versionRank = (p: string): [number, number, string] => [
  p.split("/").length,
  /aidlc-version\.ts$/.test(p) ? 0 : 1,
  p,
];

/** Find an installed AI-DLC and its version (never throws; unknown = undefined). */
export function detectAidlc(repo: Repo): AidlcInstall {
  if (!repo.isDir("aidlc"))
    return { present: false, versions: [], memoryFiles: [] };
  const files = repo.walk("aidlc").slice(0, 5000);
  const candidates = files
    .filter((p) => VERSION_FILE_RE.test(p))
    .sort((x, y) => {
      const a = versionRank(x);
      const b = versionRank(y);
      return a[0] - b[0] || a[1] - b[1] || a[2].localeCompare(b[2]);
    });
  const found: { v: string; f: string }[] = [];
  for (const f of candidates) {
    const m = VERSION_RE.exec(repo.read(f) ?? "");
    const v = m?.[1] ?? m?.[2];
    if (v !== undefined) found.push({ v, f });
  }
  return {
    present: true,
    version: found[0]?.v,
    source: found[0]?.f,
    versions: [...new Set(found.map((x) => x.v))],
    memoryFiles: files.filter((p) => /\/memory\/[^/]+\.md$/.test(p)),
  };
}

// -------------------------------------------------------------- inventory

const CODEX_FILES = ["AGENTS.md", "AGENTS.override.md"];

const CLAUDE_AGENT_NOTE =
  "Claude Code のエージェント定義。導入先ハーネスが kiro のため、Kiro のエージェント規則（H1 / H2 / H4 / H5）では検査しない";

export function buildInventory(
  repo: Repo,
  findings: readonly F[],
): InventoryAsset[] {
  const out: InventoryAsset[] = [];

  for (const p of repo.walk(".kiro/steering")) {
    if (p.endsWith(".md"))
      out.push(...markdownSections(repo, p, "kiro", "steering", findings));
    else
      out.push(
        mkAsset({
          path: p,
          origin: "kiro",
          kind: "steering",
          receptacle: "kb",
          state: "ready",
          detail: ["Markdown 以外のファイル"],
        }),
      );
  }

  out.push(...specAssets(repo, findings));

  const otherFile = (p: string, origin: Origin, what: string): InventoryAsset =>
    mkAsset({
      path: p,
      origin,
      kind: "other",
      receptacle: "as-is",
      state: "ready",
      detail: [`${what}（読み取った上で、移行対象ではないと確認済み）`],
    });

  // Agent definitions (Issue #152): the same discovery the H checks use.
  const agents = discoverAgents(repo);
  const defs = new Map(agents.definitions.map((d) => [d.path, d]));
  const sides = new Map(agents.sideFiles.map((s) => [s.path, s]));
  for (const p of repo.walk(AGENTS_DIR)) {
    const d = defs.get(p);
    if (d !== undefined) {
      out.push(agentAsset(d, findings));
      continue;
    }
    const s = sides.get(p);
    if (s !== undefined && s.promptOf.length > 0)
      out.push(
        otherFile(
          p,
          "kiro",
          `エージェント定義 ${s.promptOf.join(", ")} の prompt（file://）として参照されるファイル`,
        ),
      );
    else if (s !== undefined)
      out.push(
        mkAsset({
          path: p,
          origin: "kiro",
          kind: "other",
          receptacle: "as-is",
          state: "ready",
          confidence: conf([TOOL_PLAIN_MD_AGENT]),
          detail: [
            "front matter の無い Markdown。エージェント定義（front matter + 本文）の形ではないので agent としては扱わない（読み取った上で、移行対象ではないと確認済み）",
          ],
        }),
      );
    else if (/\.(?:json|md)$/i.test(p))
      // Discovery matches the extensions case-sensitively (.json / .md).
      out.push(
        mkAsset({
          path: p,
          origin: "kiro",
          kind: "other",
          receptacle: "as-is",
          state: "ready",
          confidence: conf([TOOL_EXT_CASE]),
          detail: [
            "拡張子の大文字小文字が .json / .md と異なるため、エージェント定義としては検査していない",
          ],
        }),
      );
    else out.push(otherFile(p, "kiro", "agent 定義以外のファイル"));
  }
  // Crew app agents that live outside .kiro/agents (the walk above already
  // listed any declared file inside it). One declared inside another asset
  // directory (steering, specs, hooks, settings, .claude) is listed there
  // once; see crewAlsoDeclared below.
  const crewElsewhere = agents.definitions.filter(
    (d) => !d.path.startsWith(`${AGENTS_DIR}/`),
  );
  const manifest = agents.manifest;
  if (
    manifest.state === "unreadable" ||
    manifest.state === "broken" ||
    manifest.state === "bad-agents"
  )
    out.push(
      mkAsset({
        path: APP_MANIFEST,
        origin: "crew",
        kind: "other",
        receptacle: "none",
        state: "unconfirmed",
        confidence: conf(
          [],
          [
            `${manifest.error ?? "app.json を解決できない"}。Crew app のエージェント定義を特定できない`,
          ],
        ),
        findings: ["H1"],
        detail: [
          "Crew app のマニフェスト。agents の宣言を読めず、宣言されたエージェント定義を棚卸しできない",
        ],
      }),
    );

  const hookFiles = new Set(kiroHookFiles(repo));
  const parsedHooks = [...hookFiles].map((p) => readHooks(repo, p, "kiro"));
  const writers = collectWriters(parsedHooks);
  for (const ph of parsedHooks)
    out.push(...hookAssets(ph, "kiro", findings, writers));
  for (const p of repo.walk(".kiro/hooks"))
    if (!hookFiles.has(p))
      out.push(otherFile(p, "kiro", "hook 以外のファイル"));

  for (const p of repo.walk(".kiro/settings")) {
    // H4 reads only top-level *.json.
    if (!/^\.kiro\/settings\/[^/]+\.json$/.test(p)) {
      out.push(otherFile(p, "kiro", "設定 JSON 以外のファイル"));
      continue;
    }
    const mine = findings.filter(
      (f) =>
        f.id === "H4" &&
        (f.severity === "death-cause-likely" || f.severity === "sign") &&
        f.evidence.some((e) => e.file === p),
    );
    // death-cause: a relative command that does not exist (a barrier).
    // sign: only unverifiable (absolute path / PATH command) or unreadable.
    const dead = mine.filter((f) => f.severity === "death-cause-likely");
    const unverifiable = mine.filter((f) => f.severity === "sign");
    const target = unverifiable.map((f) =>
      /parseできない/.test(f.title)
        ? "JSON として parse できない（MCP の有無と無関係に読めない）"
        : `${f.title}（このリポジトリ内では検証できない）`,
    );
    out.push(
      mkAsset({
        path: p,
        origin: "kiro",
        kind: "setting",
        receptacle: "as-is",
        state:
          target.length > 0
            ? "unconfirmed"
            : dead.length > 0
              ? "fixable-human"
              : "ready",
        confidence: conf([], target),
        findings: idsOf(mine),
        detail: [
          "設定は AI-DLC が保持する設計（manifest ハッシュ管理）",
          ...mine.map((f) => `${f.id}: ${f.title}`),
        ],
      }),
    );
  }

  // Claude Code (inventory + classification only).
  if (repo.isFile("CLAUDE.md"))
    out.push(
      ...markdownSections(repo, "CLAUDE.md", "claude", "claude-md", findings),
    );
  const claudeUnit = (
    path: string,
    kind: "claude-agent" | "claude-skill" | "claude-command",
    note?: string,
  ): InventoryAsset =>
    mkAsset({
      path,
      origin: "claude",
      kind,
      receptacle: "plugin",
      state: "fixable-human",
      lostOnAdoption: true,
      detail: [
        "claude ハーネスとは共存できるが、AI-DLC のワークフローからは使われない。plugin として作り直すかは人が判断する",
        ...(note !== undefined ? [note] : []),
      ],
    });
  // Same visibility rule as .kiro/agents: every file is listed, Markdown
  // files are the agent definitions. They are not judged with Kiro's agent
  // rules (H1 / H2 / H4 / H5 say so in their coverage statement).
  const claudeAgents = new Set(agents.claudeAgents);
  for (const p of repo.walk(".claude/agents"))
    out.push(
      claudeAgents.has(p)
        ? claudeUnit(p, "claude-agent", CLAUDE_AGENT_NOTE)
        : otherFile(p, "claude", "agent 定義（.md）以外のファイル"),
    );
  for (const n of repo.list(".claude/skills"))
    out.push(claudeUnit(`.claude/skills/${n}`, "claude-skill"));
  for (const p of repo.walk(".claude/commands"))
    out.push(claudeUnit(p, "claude-command"));
  if (repo.isFile(".claude/settings.json"))
    out.push(
      ...hookAssets(
        readHooks(repo, ".claude/settings.json", "claude"),
        "claude",
        findings,
        writers,
      ),
    );

  // Existing AI-DLC.
  const aidlc = detectAidlc(repo);
  if (aidlc.present)
    out.push(
      mkAsset({
        path: "aidlc",
        origin: "aidlc",
        kind: "aidlc",
        readByAidlc: true,
        receptacle: "as-is",
        state: "ready",
        detail: [
          aidlc.version !== undefined
            ? `導入済みの版: ${aidlc.version}（${aidlc.source}）`
            : "導入済みの版を特定できなかった",
          `memory ファイル ${aidlc.memoryFiles.length} 件`,
        ],
      }),
    );

  // Crew app agents: listed after every directory walk, so a declared file
  // that another walk already listed keeps that one asset (with a note) and
  // is never counted twice.
  for (const d of crewElsewhere) {
    const listed = out.filter((a) => a.path === d.path);
    if (listed.length === 0) out.push(agentAsset(d, findings));
    else
      for (const a of listed)
        a.detail.push(
          "Crew app の agents でもエージェント定義として宣言されている（H1 / H2 / H4 / H5 はエージェント定義として検査する）",
        );
  }

  // Codex: detected, out of scope, never silently ignored.
  for (const f of CODEX_FILES)
    if (repo.isFile(f))
      out.push(
        mkAsset({
          path: f,
          origin: "codex",
          kind: "codex",
          receptacle: "none",
          state: "ready",
          outOfScope: true,
          detail: [
            "Codex 関連資産を検出したが、今回の対象外（移行元として扱わない）",
          ],
        }),
      );
  if (repo.isDir(".codex"))
    out.push(
      mkAsset({
        path: ".codex",
        origin: "codex",
        kind: "codex",
        receptacle: "none",
        state: "ready",
        outOfScope: true,
        detail: [
          "Codex 関連資産を検出したが、今回の対象外（移行元として扱わない）",
        ],
      }),
    );

  return out;
}
