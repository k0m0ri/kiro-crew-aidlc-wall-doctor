import { basename } from "node:path";
import { clip, isRecord, parseJson } from "../repo.ts";
import type { Repo } from "../repo.ts";
import type { Evidence, Finding } from "../types.ts";

const AXIS = "harness" as const;
const AGENTS_DIR = ".kiro/agents";
const HOOKS_DIR = ".kiro/hooks";
const SETTINGS_DIR = ".kiro/settings";

function jsonFiles(repo: Repo, dir: string): string[] {
  return repo
    .list(dir)
    .filter((n) => n.endsWith(".json") && repo.isFile(`${dir}/${n}`))
    .map((n) => `${dir}/${n}`);
}

interface Parsed {
  file: string;
  value?: unknown;
  error?: string;
}

function parseAll(repo: Repo, files: string[]): Parsed[] {
  return files.map((file) => {
    const r = parseJson(repo.read(file) ?? "");
    return r.ok ? { file, value: r.value } : { file, error: r.error };
  });
}

/** H1: agent definitions parse as JSON. */
export function checkH1(repo: Repo): Finding[] {
  const meaning =
    "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。";
  const files = jsonFiles(repo, AGENTS_DIR);
  if (files.length === 0) {
    return [
      {
        axis: AXIS,
        id: "H1",
        severity: "no-material",
        title: ".kiro/agents/*.json が無くエージェント定義を判定できない",
        meaning,
        evidence: [{ file: AGENTS_DIR }],
      },
    ];
  }
  const parsed = parseAll(repo, files);
  const bad = parsed.filter((p) => p.error !== undefined);
  if (bad.length === 0) {
    return [
      {
        axis: AXIS,
        id: "H1",
        severity: "info",
        title: `エージェント定義 ${files.length} 件はすべてJSONとして有効`,
        meaning,
        evidence: files.map((file) => ({ file, note: "parse OK" })),
      },
    ];
  }
  return bad.map((p) => ({
    axis: AXIS,
    id: "H1",
    severity: "death-cause-likely" as const,
    title: `${p.file} がJSONとしてparseできない`,
    meaning,
    evidence: [{ file: p.file, value: clip(p.error ?? "") }],
  }));
}

const AUTO_CONV_NOTE =
  "Kiro CLI v3 の自動変換が警告を残しうるパターン（それ自体は欠陥ではない）";

/** H2: patterns the Kiro CLI v3 auto-conversion cannot map. */
export function checkH2(repo: Repo): Finding[] {
  const meaning =
    "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。";
  const files = jsonFiles(repo, AGENTS_DIR);
  const agents = parseAll(repo, files).filter(
    (p) => p.error === undefined && isRecord(p.value),
  );
  if (agents.length === 0) {
    return [
      {
        axis: AXIS,
        id: "H2",
        severity: "no-material",
        title: "parse可能なエージェント定義が無く変換パターンを判定できない",
        meaning,
        evidence: [{ file: AGENTS_DIR }],
      },
    ];
  }
  const webEv: Evidence[] = [];
  const legacyEv: Evidence[] = [];
  const v2Ev: Evidence[] = [];
  for (const a of agents) {
    const obj = a.value as Record<string, unknown>;
    if (Array.isArray(obj.allowedTools)) {
      for (const t of obj.allowedTools) {
        if (typeof t === "string" && /(^|[/@:])web_/.test(t)) {
          webEv.push({ file: a.file, value: `allowedTools: "${t}"` });
        }
      }
    }
    if ("useLegacyMcpJson" in obj) {
      legacyEv.push({
        file: a.file,
        value: `useLegacyMcpJson: ${JSON.stringify(obj.useLegacyMcpJson)}`,
      });
    }
    for (const k of ["allowedTools", "toolsSettings"]) {
      if (k in obj) v2Ev.push({ file: a.file, value: `top-level key "${k}"` });
    }
  }
  const out: Finding[] = [];
  if (webEv.length > 0) {
    out.push({
      axis: AXIS,
      id: "H2",
      severity: "sign",
      title: "allowedTools に web_* が含まれる（v3 自動変換で写せない可能性）",
      meaning,
      evidence: webEv,
      detail: AUTO_CONV_NOTE,
    });
  }
  if (legacyEv.length > 0) {
    out.push({
      axis: AXIS,
      id: "H2",
      severity: "sign",
      title: "useLegacyMcpJson が指定されている（v3 自動変換で写せない可能性）",
      meaning,
      evidence: legacyEv,
      detail: AUTO_CONV_NOTE,
    });
  }
  if (v2Ev.length > 0) {
    out.push({
      axis: AXIS,
      id: "H2",
      severity: "info",
      title:
        "v2形式のトップレベルキー（allowedTools / toolsSettings）あり — 自動変換で警告が出る可能性が高い",
      meaning,
      evidence: v2Ev,
      detail: `欠陥と断定するものではなく、${AUTO_CONV_NOTE}。`,
    });
  }
  if (out.length === 0) {
    out.push({
      axis: AXIS,
      id: "H2",
      severity: "info",
      title: "v3 自動変換で警告が出るパターンは検出されなかった",
      meaning,
      evidence: agents.map((a) => ({ file: a.file, note: "該当パターンなし" })),
    });
  }
  return out;
}

const CANONICAL_TRIGGERS = new Set([
  "SessionStart",
  "SessionEnd",
  "Stop",
  "UserPromptSubmit",
  "PreToolUse",
  "PostToolUse",
  "PostFileCreate",
  "PostFileSave",
  "PostFileDelete",
  "PreTaskExec",
  "PostTaskExec",
  "PreCompact",
  "PostCompact",
  "Manual",
]);
const ALIAS_TRIGGERS: Record<string, string> = {
  agentSpawn: "SessionStart",
  userPromptSubmit: "UserPromptSubmit",
  preToolUse: "PreToolUse",
  postToolUse: "PostToolUse",
  stop: "Stop",
};
const LEGACY_IDE_TYPES: Record<string, string> = {
  fileEdited: "PostFileSave",
  fileCreated: "PostFileCreate",
  fileDeleted: "PostFileDelete",
  promptSubmit: "UserPromptSubmit",
  agentStop: "Stop",
  preTaskExecution: "PreTaskExec",
  postTaskExecution: "PostTaskExec",
};

export type TriggerClass =
  "canonical" | "alias" | "legacy-user-triggered" | "legacy-or-unknown";

export function classifyTrigger(value: string): {
  cls: TriggerClass;
  suggestion?: string;
} {
  if (CANONICAL_TRIGGERS.has(value)) return { cls: "canonical" };
  if (value in ALIAS_TRIGGERS)
    return { cls: "alias", suggestion: ALIAS_TRIGGERS[value] };
  if (value === "userTriggered") return { cls: "legacy-user-triggered" };
  return { cls: "legacy-or-unknown", suggestion: LEGACY_IDE_TYPES[value] };
}

const H3_MEANING =
  "現行の単独フックはv1スキーマ+PascalCaseトリガーで、旧形式のフックは発火しない/移行が必要になり、自動化が静かに止まる。";

function triggerFinding(
  file: string,
  where: string,
  value: string,
  structure: "v1" | "when.type",
): Finding | undefined {
  const { cls, suggestion } = classifyTrigger(value);
  const ev: Evidence = { file, value: `${where} = "${value}"` };
  if (cls === "canonical" && structure === "v1") return undefined;
  if (cls === "alias") {
    return {
      axis: AXIS,
      id: "H3",
      severity: "info",
      title: `legacy alias — migration recommended（${value} → ${suggestion}）`,
      meaning: H3_MEANING,
      evidence: [ev],
      detail:
        "camelCase の CLI 2.x 名は CLI V3 が互換エイリアスとして受理するため、非発火とは判定しない。",
    };
  }
  if (cls === "legacy-user-triggered") {
    return {
      axis: AXIS,
      id: "H3",
      severity: "info",
      title: "legacy, no v1 equivalent（userTriggered）",
      meaning: H3_MEANING,
      evidence: [ev],
      detail:
        "旧IDEフックとしては手動実行が可能で、v1 に対応するトリガーは無い。",
    };
  }
  return {
    axis: AXIS,
    id: "H3",
    severity: "sign",
    title: `legacy format / likely non-firing in the current schema（${where} = "${value}"）`,
    meaning: H3_MEANING,
    evidence: [ev],
    detail: suggestion
      ? `v1 の候補トリガー: ${suggestion}（提案のみ）。`
      : "標準トリガー一覧に無い値。",
  };
}

/** IDE-era legacy hook files: any `*.kiro.hook`, plus `.kiro/hooks/*.hook`. */
function legacyHookFiles(repo: Repo): string[] {
  const found = new Set<string>();
  for (const f of repo.walk("")) {
    if (f.endsWith(".kiro.hook")) found.add(f);
  }
  for (const n of repo.list(HOOKS_DIR)) {
    if (n.endsWith(".hook") && repo.isFile(`${HOOKS_DIR}/${n}`))
      found.add(`${HOOKS_DIR}/${n}`);
  }
  return [...found].sort();
}

function legacyHookFinding(repo: Repo, files: string[]): Finding {
  return {
    axis: AXIS,
    id: "H3",
    severity: "sign",
    title: `legacy hook format（IDE時代の .hook ファイル ${files.length} 件）— v1 JSON 形式への移行を推奨`,
    meaning: H3_MEANING,
    evidence: files.map((file) =>
      repo.read(file) === undefined
        ? { file, note: "読み取れないファイル（内容は未検証）" }
        : { file, note: "legacy .hook 形式" },
    ),
    detail:
      "IDE 時代のレガシー hook 形式。現在の Kiro CLI v3 / Kiro Web では実行されないため、v1 JSON 形式への移行を推奨。",
  };
}

/** H3: hooks follow the v1 standalone schema. */
export function checkH3(repo: Repo): Finding[] {
  const files = jsonFiles(repo, HOOKS_DIR);
  const legacy = legacyHookFiles(repo);
  if (files.length === 0 && legacy.length > 0) {
    return [legacyHookFinding(repo, legacy)];
  }
  if (files.length === 0) {
    return [
      {
        axis: AXIS,
        id: "H3",
        severity: "no-material",
        title: ".kiro/hooks/*.json が無くフック定義を判定できない",
        meaning: H3_MEANING,
        evidence: [{ file: HOOKS_DIR }],
      },
    ];
  }
  const out: Finding[] = [];
  for (const p of parseAll(repo, files)) {
    if (p.error !== undefined) {
      out.push({
        axis: AXIS,
        id: "H3",
        severity: "sign",
        title: `${p.file} がJSONとしてparseできない`,
        meaning: H3_MEANING,
        evidence: [{ file: p.file, value: clip(p.error) }],
      });
      continue;
    }
    const obj = p.value;
    if (!isRecord(obj) || !Array.isArray(obj.hooks)) {
      const when = isRecord(obj) && isRecord(obj.when) ? obj.when : undefined;
      const whenType = typeof when?.type === "string" ? when.type : undefined;
      if (
        whenType !== undefined &&
        classifyTrigger(whenType).cls === "legacy-user-triggered"
      ) {
        const f = triggerFinding(p.file, "when.type", whenType, "when.type");
        if (f) out.push(f);
        continue;
      }
      const f =
        whenType !== undefined
          ? triggerFinding(p.file, "when.type", whenType, "when.type")
          : undefined;
      out.push({
        axis: AXIS,
        id: "H3",
        severity: "sign",
        title:
          "legacy format / likely non-firing in the current schema（トップレベルに hooks 配列が無い）",
        meaning: H3_MEANING,
        evidence: [
          {
            file: p.file,
            note: 'v1スキーマ { version: "v1", hooks: [...] } の形ではない',
          },
          ...(whenType !== undefined
            ? [{ file: p.file, value: `when.type = "${whenType}"` }]
            : []),
        ],
        detail: f?.detail,
      });
      continue;
    }
    if (obj.version !== "v1") {
      out.push({
        axis: AXIS,
        id: "H3",
        severity: "info",
        title: `version が "v1" ではない`,
        meaning: H3_MEANING,
        evidence: [
          { file: p.file, value: `version = ${JSON.stringify(obj.version)}` },
        ],
      });
    }
    obj.hooks.forEach((h: unknown, i: number) => {
      const label = `hooks[${i}]`;
      if (!isRecord(h)) {
        out.push({
          axis: AXIS,
          id: "H3",
          severity: "sign",
          title: `${label} がオブジェクトではない`,
          meaning: H3_MEANING,
          evidence: [{ file: p.file, value: clip(JSON.stringify(h) ?? "") }],
        });
        return;
      }
      if (isRecord(h.when) && typeof h.when.type === "string") {
        const f = triggerFinding(
          p.file,
          `${label}.when.type`,
          h.when.type,
          "when.type",
        );
        if (f) out.push(f);
      }
      if (typeof h.trigger === "string") {
        const f = triggerFinding(p.file, `${label}.trigger`, h.trigger, "v1");
        if (f) out.push(f);
      } else if (!isRecord(h.when)) {
        out.push({
          axis: AXIS,
          id: "H3",
          severity: "sign",
          title: `${label} に trigger が無い（v1スキーマ外）`,
          meaning: H3_MEANING,
          evidence: [{ file: p.file, note: "trigger 欠落" }],
        });
      }
      if (h.action === undefined) {
        out.push({
          axis: AXIS,
          id: "H3",
          severity: "sign",
          title: `${label} に action が無い（v1スキーマ外）`,
          meaning: H3_MEANING,
          evidence: [{ file: p.file, note: "action 欠落" }],
        });
      }
    });
  }
  if (legacy.length > 0) out.push(legacyHookFinding(repo, legacy));
  if (out.length === 0) {
    out.push({
      axis: AXIS,
      id: "H3",
      severity: "info",
      title: `フック定義 ${files.length} 件はv1スキーマ+標準トリガーに沿っている`,
      meaning: H3_MEANING,
      evidence: files.map((file) => ({ file, note: "OK" })),
    });
  }
  return out;
}

const WELL_KNOWN_RUNTIMES = new Set([
  "node",
  "npx",
  "npm",
  "pnpm",
  "yarn",
  "bun",
  "bunx",
  "deno",
  "python",
  "python3",
  "uv",
  "uvx",
  "pipx",
  "docker",
]);

function commandLooksLikePath(cmd: string): boolean {
  return /[\\/]/.test(cmd) || cmd.startsWith(".");
}

/** H4: MCP server commands exist. */
export function checkH4(repo: Repo): Finding[] {
  const meaning =
    "MCPサーバーのcommandが実在しないと、そのツールは起動せずエージェントが必要な能力を失う。";
  const files = jsonFiles(repo, SETTINGS_DIR);
  if (files.length === 0) {
    return [
      {
        axis: AXIS,
        id: "H4",
        severity: "no-material",
        title: ".kiro/settings/*.json が無くMCP設定を判定できない",
        meaning,
        evidence: [{ file: SETTINGS_DIR }],
      },
    ];
  }
  const out: Finding[] = [];
  let servers = 0;
  for (const p of parseAll(repo, files)) {
    if (p.error !== undefined) {
      out.push({
        axis: AXIS,
        id: "H4",
        severity: "sign",
        title: `${p.file} がJSONとしてparseできない`,
        meaning,
        evidence: [{ file: p.file, value: clip(p.error) }],
      });
      continue;
    }
    if (!isRecord(p.value) || !isRecord(p.value.mcpServers)) continue;
    for (const [name, def] of Object.entries(p.value.mcpServers)) {
      servers++;
      if (!isRecord(def) || typeof def.command !== "string") continue; // url-based etc.
      if (def.disabled === true) continue;
      const cmd = def.command.trim();
      const bare = basename(cmd)
        .replace(/\.(exe|cmd|bat)$/i, "")
        .toLowerCase();
      if (WELL_KNOWN_RUNTIMES.has(bare) && !commandLooksLikePath(cmd)) continue;
      const rel = cmd.replace(/^\.\//, "");
      const isAbs = cmd.startsWith("/");
      const found = isAbs
        ? false // absolute paths cannot be verified inside the target repo
        : repo.exists(rel) || repo.exists(`node_modules/.bin/${cmd}`);
      if (found) continue;
      const pathLike = commandLooksLikePath(cmd);
      out.push({
        axis: AXIS,
        id: "H4",
        severity: pathLike && !isAbs ? "death-cause-likely" : "sign",
        title: `MCP server「${name}」の command が対象リポジトリに見つからない`,
        meaning,
        evidence: [
          { file: p.file, value: `mcpServers.${name}.command = "${cmd}"` },
        ],
        detail: pathLike
          ? isAbs
            ? "絶対パスのため対象リポジトリ内では検証できない（実行環境に存在するかは未確認）。"
            : "リポジトリ相対パスが存在しない。"
          : "PATH上のグローバルコマンドの可能性があるが、リポジトリ内にも無く、よく知られたランタイムでもない。",
      });
    }
  }
  if (out.length === 0) {
    out.push({
      axis: AXIS,
      id: "H4",
      severity: "info",
      title:
        servers > 0
          ? `MCP server ${servers} 件の command に問題は検出されなかった`
          : "MCP server の定義が無い",
      meaning,
      evidence: files.map((file) => ({ file, note: "OK" })),
    });
  }
  return out;
}

interface DenyHit {
  path: string;
  empty: boolean;
}

function findDeny(v: unknown, path: string, out: DenyHit[]): void {
  if (Array.isArray(v)) {
    v.forEach((x, i) => findDeny(x, `${path}[${i}]`, out));
  } else if (isRecord(v)) {
    for (const [k, x] of Object.entries(v)) {
      const here = path === "" ? k : `${path}.${k}`;
      if (/deny|denied/i.test(k)) {
        const empty =
          x === null ||
          (Array.isArray(x) && x.length === 0) ||
          (isRecord(x) && Object.keys(x).length === 0);
        out.push({ path: here, empty });
      }
      findDeny(x, here, out);
    }
  }
}

/** H5: deny rules defined anywhere in agents / settings. */
export function checkH5(repo: Repo): Finding[] {
  const meaning =
    "denyルールが無いと、エージェントに危険な操作を禁じる防波堤が無く、暴走時の被害を止められない。";
  const files = [
    ...jsonFiles(repo, AGENTS_DIR),
    ...jsonFiles(repo, SETTINGS_DIR),
  ];
  const parsed = parseAll(repo, files).filter((p) => p.error === undefined);
  if (parsed.length === 0) {
    return [
      {
        axis: AXIS,
        id: "H5",
        severity: "no-material",
        title: "agent定義/設定JSONが無くdenyルールを判定できない",
        meaning,
        evidence: [{ file: AGENTS_DIR }, { file: SETTINGS_DIR }],
      },
    ];
  }
  const hits: Evidence[] = [];
  for (const p of parsed) {
    const found: DenyHit[] = [];
    findDeny(p.value, "", found);
    for (const h of found) {
      if (!h.empty) hits.push({ file: p.file, value: h.path });
    }
  }
  if (hits.length > 0) {
    return [
      {
        axis: AXIS,
        id: "H5",
        severity: "info",
        title: `denyルールが定義されている（${hits.length} 箇所）`,
        meaning,
        evidence: hits,
      },
    ];
  }
  return [
    {
      axis: AXIS,
      id: "H5",
      severity: "sign",
      title: "denyルールがどこにも定義されていない",
      meaning,
      evidence: parsed.map((p) => ({
        file: p.file,
        note: "deny キーなし（または空）",
      })),
      detail: "空の deny 配列/オブジェクトは未定義として扱う。",
    },
  ];
}

export function checkHarness(repo: Repo): Finding[] {
  return [
    ...checkH1(repo),
    ...checkH2(repo),
    ...checkH3(repo),
    ...checkH4(repo),
    ...checkH5(repo),
  ];
}
