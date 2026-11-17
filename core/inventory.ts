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
export type Origin = "kiro" | "claude" | "codex" | "aidlc";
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
  | "codex";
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
const RULE_RE =
  /禁止|してはならない|しないこと|すること|してください|しない(?:[。.、]|$)|べき|必ず|常に|使わない|使用しない|避ける|\b(?:must|never|always|shall|should|required?|forbidden|prohibited|do not|don't|avoid)\b/i;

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

/** splitTechSections + 1-based line ranges, so findings can be mapped to sections. */
export function sectionSpans(md: string): SectionSpan[] {
  const lines = md.split(/\r?\n/);
  let cursor = 0;
  return splitTechSections(md).map((s) => {
    let start = 0;
    if (s.heading !== "(preamble)") {
      let i = cursor;
      while (i < lines.length && (lines[i] ?? "").trim() !== s.heading) i++;
      start = i < lines.length ? i : cursor;
      cursor = start + 1;
    }
    return {
      heading: s.heading,
      text: s.text,
      start: start + 1,
      end: start + s.text.split("\n").length,
    };
  });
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
      f.evidence.some(
        (e) =>
          e.file === path &&
          (inSection(e.line) || (e.lines ?? []).some(inSection)),
      ),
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

function hookAssets(
  repo: Repo,
  path: string,
  flavor: "kiro" | "claude",
  findings: readonly F[],
): InventoryAsset[] {
  const origin: Origin = flavor;
  const kind: AssetKind = flavor === "kiro" ? "hook" : "claude-hook";
  const unreadable = (why: string): InventoryAsset[] => [
    mkAsset({
      path,
      origin,
      kind,
      receptacle: "none",
      state: "unconfirmed",
      confidence: conf([], [why]),
      findings: idsOf(
        findings.filter(
          (f) => f.id === "H3" && f.evidence.some((e) => e.file === path),
        ),
      ),
    }),
  ];
  const text = repo.read(path);
  if (text === undefined) return unreadable("ファイルを読めない");
  const parsed = parseJson(text);
  if (!parsed.ok) return unreadable("JSON として parse できない");
  const entries = parseHooks(parsed.value, flavor);
  if (entries === undefined) return unreadable("hooks の形式を解釈できない");
  if (entries.length === 0) {
    return [
      mkAsset({
        path,
        origin,
        kind,
        receptacle: flavor === "kiro" ? "as-is" : "none",
        state: "ready",
        detail: ["hook の定義なし"],
      }),
    ];
  }
  const h3 = idsOf(
    findings.filter(
      (f) => f.id === "H3" && f.evidence.some((e) => e.file === path),
    ),
  );
  const writers = new Map<string, number>();
  for (const e of entries)
    if (e.kind === "command" && WRITEISH_RE.test(e.command ?? ""))
      writers.set(e.trigger, (writers.get(e.trigger) ?? 0) + 1);
  return entries.map((e) => {
    const base = { path, section: e.name, origin, kind, findings: h3 };
    if (flavor === "claude") {
      return mkAsset({
        ...base,
        receptacle: "none",
        state: e.kind === "unknown" ? "unconfirmed" : "ready",
        confidence:
          e.kind === "unknown"
            ? conf([], ["hook の内容を解釈できない"])
            : conf(),
        lostOnAdoption: true,
        detail: [
          "導入先ハーネスが kiro のため Claude 側の hooks は適用されない",
        ],
      });
    }
    if (e.kind === "unknown") {
      return mkAsset({
        ...base,
        receptacle: "none",
        state: "unconfirmed",
        confidence: conf([], ["hook の action を解釈できない"]),
      });
    }
    if (e.kind === "prompt") {
      return mkAsset({
        ...base,
        receptacle: "memory",
        state: "fixable-human",
        confidence: conf([TOOL_HOOK_CONFLICT]),
        lostOnAdoption: true,
        detail: [
          "規則を注入する型の hook。memory 層の規則として再表現するかは人が判断する",
        ],
      });
    }
    const cmd = e.command ?? "";
    const writes = WRITEISH_RE.test(cmd);
    const gate = QUALITY_GATE_RE.test(cmd) && !writes;
    const tool = [TOOL_HOOK_CONFLICT, ...(gate ? [TOOL_SENSORS] : [])];
    const conflict = writes && (writers.get(e.trigger) ?? 0) > 0;
    return mkAsset({
      ...base,
      receptacle: "as-is",
      state: "ready",
      confidence: conf(tool),
      conflictCandidate: conflict,
      detail: [
        `trigger ${e.trigger}: ${gate ? "品質ゲート型" : writes ? "書き込み系" : "command"}`,
        ...(conflict
          ? [
              `競合候補: 同じ trigger（${e.trigger}）で書き込み系 command を持つ（断定ではない）`,
            ]
          : []),
      ],
    });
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
  version?: string;
  source?: string;
  memoryFiles: string[];
}

const VERSION_FILE_RE = /(^|\/)(aidlc-version\.ts|VERSION|version\.txt)$/;
const VERSION_RE =
  /AIDLC_VERSION\s*=\s*["']([^"']+)["']|^\s*v?(\d+\.\d+\.\d+)\s*$/m;

/** Find an installed AI-DLC and its version (never throws; unknown = undefined). */
export function detectAidlc(repo: Repo): AidlcInstall {
  if (!repo.isDir("aidlc")) return { present: false, memoryFiles: [] };
  const files = repo.walk("aidlc").slice(0, 5000);
  let version: string | undefined;
  let source: string | undefined;
  for (const f of files.filter((p) => VERSION_FILE_RE.test(p))) {
    const m = VERSION_RE.exec(repo.read(f) ?? "");
    const v = m?.[1] ?? m?.[2];
    if (v !== undefined) {
      version = v;
      source = f;
      break;
    }
  }
  return {
    present: true,
    version,
    source,
    memoryFiles: files.filter((p) => /\/memory\/[^/]+\.md$/.test(p)),
  };
}

// -------------------------------------------------------------- inventory

const CODEX_FILES = ["AGENTS.md", "AGENTS.override.md"];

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

  for (const p of repo.walk(".kiro/agents")) {
    const broken = findings.some(
      (f) =>
        f.id === "H1" &&
        f.severity === "death-cause-likely" &&
        f.evidence.some((e) => e.file === p),
    );
    out.push(
      mkAsset({
        path: p,
        origin: "kiro",
        kind: "agent",
        receptacle: broken ? "none" : "plugin",
        state: broken ? "ready" : "fixable-human",
        findings: broken ? ["H1"] : [],
        lostOnAdoption: true,
        detail: broken
          ? [
              "JSON として parse できない。AI-DLC は使わないので無関係（破棄候補）",
            ]
          : [
              "AI-DLC は自前のエージェントで動き、この定義は使われない。plugin の agents として作り直すかは人が判断する",
            ],
      }),
    );
  }

  for (const p of repo.walk(".kiro/hooks"))
    out.push(...hookAssets(repo, p, "kiro", findings));

  for (const p of repo.walk(".kiro/settings")) {
    const mine = findings.filter(
      (f) =>
        f.id === "H4" &&
        (f.severity === "death-cause-likely" || f.severity === "sign") &&
        f.evidence.some((e) => e.file === p),
    );
    out.push(
      mkAsset({
        path: p,
        origin: "kiro",
        kind: "setting",
        receptacle: "as-is",
        state: mine.length > 0 ? "fixable-human" : "ready",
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
      ],
    });
  for (const p of repo.walk(".claude/agents"))
    out.push(claudeUnit(p, "claude-agent"));
  for (const n of repo.list(".claude/skills"))
    out.push(claudeUnit(`.claude/skills/${n}`, "claude-skill"));
  for (const p of repo.walk(".claude/commands"))
    out.push(claudeUnit(p, "claude-command"));
  if (repo.isFile(".claude/settings.json"))
    out.push(...hookAssets(repo, ".claude/settings.json", "claude", findings));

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
