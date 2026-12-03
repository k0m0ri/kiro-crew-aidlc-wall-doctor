import { basename } from "node:path";
import { CHECK_DEFINITIONS } from "../definitions.ts";
import { clip, isRecord, parseJson } from "../repo.ts";
import type { Repo } from "../repo.ts";
import type { Evidence, Finding } from "../types.ts";
import {
  AGENTS_DIR,
  APP_MANIFEST,
  discoverAgents,
  discoveryCounts,
  discoveryStatement,
  locationLabel,
} from "./agents.ts";
import type { AgentDefinition, AgentDiscovery } from "./agents.ts";

const AXIS = "harness" as const;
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

// ------------------------------------------------------ agent definitions
//
// H1 / H2 / H4 / H5 run over every discovered agent definition (Issue #152,
// see ./agents.ts for where they are discovered). Each finding's detail
// states what was discovered and how many of the definitions the check
// examined, so a clean result can never hide a definition that was skipped.

const parsedOk = (
  d: AgentDefinition,
): d is AgentDefinition & { parse: { status: "ok"; value: unknown } } =>
  d.parse.status === "ok";

/** Discovery statement + the check-specific coverage, as one detail text. */
function coverage(disc: AgentDiscovery, check: string, lead?: string): string {
  return `${lead ?? ""}${discoveryStatement(disc)}。${check}`;
}

/** Evidence for the definitions a check could not look into (H1 reports why). */
function notExamined(disc: AgentDiscovery, what: string): Evidence[] {
  return disc.definitions
    .filter((d) => d.parse.status !== "ok")
    .map((d) => ({
      file: d.path,
      note: `${what}を確認できない（parse できない・検査できない定義。H1 を参照）`,
    }));
}

/** Evidence entry pointing at app.json when one exists (so the reader sees it was looked at). */
function manifestEvidence(disc: AgentDiscovery): Evidence[] {
  const m = disc.manifest;
  if (m.state === "absent") return [];
  if (m.state === "no-agents")
    return [{ file: APP_MANIFEST, note: "agents の宣言なし" }];
  if (m.state === "ok")
    return [
      {
        file: APP_MANIFEST,
        note: `agents の宣言 ${m.declared.length + m.problems.length} 件`,
      },
    ];
  return [{ file: APP_MANIFEST, note: m.error ?? "解決できない" }];
}

/** H1: agent definitions parse (JSON bodies; Markdown front matter). */
export function checkH1(repo: Repo): Finding[] {
  const meaning = CHECK_DEFINITIONS.H1.meaning;
  const disc = discoverAgents(repo);
  const defs = disc.definitions;
  const m = disc.manifest;
  const broken = defs.filter((d) => d.parse.status === "broken");
  const blind = defs.filter(
    (d) => d.parse.status === "unreadable" || d.parse.status === "unsupported",
  );
  const ok = defs.filter(parsedOk);
  const detail = coverage(
    disc,
    `H1 の検査: parse できた ${ok.length} / 発見 ${defs.length} 件（parse できない ${broken.length}・検査できない ${blind.length}）。JSON は本体を、Markdown は front matter を YAML として読む（本文は system prompt なので検査しない）。`,
  );
  const out: Finding[] = [];
  if (
    m.state === "unreadable" ||
    m.state === "broken" ||
    m.state === "bad-agents"
  )
    out.push({
      axis: AXIS,
      id: "H1",
      severity: "sign",
      title:
        "app.json の agents 宣言を解決できず、Crew app のエージェント定義を検査できない",
      meaning,
      evidence: [{ file: APP_MANIFEST, value: clip(m.error ?? "") }],
      detail,
    });
  if (m.problems.length > 0)
    out.push({
      axis: AXIS,
      id: "H1",
      severity: "sign",
      title: `app.json の agents に読めない宣言が ${m.problems.length} 件ある`,
      meaning,
      evidence: m.problems.map((p) => ({
        file: APP_MANIFEST,
        value: `agents: ${JSON.stringify(p.entry)}`,
        note: p.reason,
      })),
      detail,
    });
  if (defs.length === 0) {
    if (out.length > 0) return out;
    return [
      {
        axis: AXIS,
        id: "H1",
        severity: "no-material",
        title:
          "エージェント定義（.kiro/agents/**/*.json・*.md、app.json の agents）が無く判定できない",
        meaning,
        evidence: [{ file: AGENTS_DIR }, ...manifestEvidence(disc)],
        detail,
      },
    ];
  }
  for (const d of broken) {
    const p = d.parse as { error: string; line?: number };
    out.push({
      axis: AXIS,
      id: "H1",
      severity: "death-cause-likely",
      title:
        d.format === "json"
          ? `${d.path} がJSONとしてparseできない`
          : `${d.path} の front matter がYAMLとしてparseできない`,
      meaning,
      evidence: [
        {
          file: d.path,
          ...(p.line !== undefined ? { line: p.line } : {}),
          value: clip(p.error),
          note: locationLabel(d),
        },
      ],
      detail,
    });
  }
  if (blind.length > 0)
    out.push({
      axis: AXIS,
      id: "H1",
      severity: "sign",
      title: `エージェント定義 ${blind.length} 件を検査できなかった（parse できるかを確認できない）`,
      meaning,
      evidence: blind.map((d) => {
        const p = d.parse as { error: string; line?: number };
        return {
          file: d.path,
          ...(p.line !== undefined ? { line: p.line } : {}),
          value: clip(p.error),
          note:
            d.parse.status === "unreadable"
              ? "対象固有: ファイルを読めない"
              : "ツール側: このツールでは parse できるかを判定できない（欠陥とは判定しない）",
        };
      }),
      detail,
    });
  if (broken.length === 0 && blind.length === 0) {
    const c = discoveryCounts(disc);
    out.push({
      axis: AXIS,
      id: "H1",
      severity: "info",
      title: `エージェント定義 ${defs.length} 件はすべて parse できた（JSON ${c.json}・Markdown front matter ${c.markdown}）`,
      meaning,
      evidence: ok.map((d) => ({
        file: d.path,
        note: `parse OK（${locationLabel(d)}）`,
      })),
      detail,
    });
  }
  return out;
}

const AUTO_CONV_NOTE =
  "Kiro CLI v3 の自動変換が警告を残しうるパターン（それ自体は欠陥ではない）";

/** CLI 2.x fields looked for in Markdown front matter (H2). */
const MD_LEGACY_KEYS = ["allowedTools", "toolsSettings", "useLegacyMcpJson"];

// Issue #156 (owner decisions, option B and the PR #170 review): a legacy
// toolsSettings is reported in a finding of its own, apart from the other
// legacy fields. It can carry deny rules (shell deniedCommands, path denies),
// and the Configuration reference says CLI V3 ignores toolsSettings, so those
// restrictions do not reach V3 unless they are rewritten as permissions deny
// rules. A dropped allowedTools only makes V3 ask more often (fail-safe).
// - JSON: one level above the allowedTools info (sign).
// - Markdown: the same sign as the other front-matter legacy fields. How V3
//   treats legacy fields in front matter is not documented (it may ignore
//   the field, or skip the whole definition), so a death-cause rung would
//   claim more than the docs carry, and the wording stays conditional.

/** What a legacy toolsSettings can carry, shared by the JSON and Markdown findings. */
const TOOLS_SETTINGS_CARRIES =
  "公式の設定リファレンスは toolsSettings を「CLI V3 では無視される」CLI 2.x のフィールドとしている。toolsSettings は shell の deniedCommands やパスの deny などの deny ルールを持ちうる";

/** JSON: what is at stake and why the level is one above allowedTools. */
const TOOLS_SETTINGS_STAKE = `${TOOLS_SETTINGS_CARRIES}ため、それが permissions.rules の effect: deny に写っていなければ、その制限は V3 では効かず、警告なしに外れる（fail-open）。allowedTools が落ちても確認が増えるだけ（安全側）なのとは違うため、ほかの legacy フィールドとは分けて一段上の重大度で報告する。`;

/** Docs status for legacy fields in Markdown front matter (not documented). */
const MD_LEGACY_DOCS =
  "公式文書は、Markdown の front matter には現行の設定フィールドを置くとだけ述べ、そこにある CLI 2.x の legacy フィールドを V3 がどう扱うか（無視する・警告する・定義ごと読まない）は記載していない。CLI 2.x のフィールドを permissions へ写す自動アップグレード（/upgrade-agent・kiro-cli agent upgrade）は *.json だけを対象にし、Markdown は変換しない。";

/** Markdown: what is at stake, conditional on the undocumented V3 behaviour, and why it stays a sign. */
const MD_TOOLS_SETTINGS_STAKE = `${TOOLS_SETTINGS_CARRIES}。${MD_LEGACY_DOCS}V3 がこの定義を読んで toolsSettings だけを無視するなら、その deny ルールは効かず、警告なしに外れる（fail-open）。定義ごと読まないなら、エージェント自体が使われない。どちらの場合も、Markdown の toolsSettings の deny ルールが V3 に届く経路は公式文書に無い。allowedTools が落ちても確認が増えるだけ（安全側）なのとは違うため、ほかの legacy フィールドとは分けて報告する。重大度はほかの legacy フィールドと同じ兆候にとどめる（V3 が Markdown の legacy フィールドをどう扱うかは文書化されておらず、死因濃厚とする根拠が無い）。deny は permissions.rules（effect: deny）に書き直す必要がある。`;

/**
 * Where the automatic upgrade does not reach: it scans only the top-level
 * *.json of .kiro/agents (and ~/.kiro/agents).
 */
function upgradeNote(d: AgentDefinition): string | undefined {
  if (d.sources.includes("kiro") && !d.nested) return undefined;
  if (d.sources.includes("kiro"))
    return "自動アップグレードの走査対象外（サブディレクトリは走査されない）";
  return "Crew app の定義（Crew が登録した後に自動アップグレードが及ぶかは未確認）";
}

/** H2: patterns the Kiro CLI v3 auto-conversion cannot map. */
export function checkH2(repo: Repo): Finding[] {
  const meaning = CHECK_DEFINITIONS.H2.meaning;
  const disc = discoverAgents(repo);
  const defs = disc.definitions;
  const records = defs.filter(parsedOk).filter((d) => isRecord(d.parse.value));
  const json = records.filter((d) => d.format === "json");
  const md = records.filter((d) => d.format === "markdown");
  const detail = coverage(
    disc,
    `H2 の検査: ${records.length} / 発見 ${defs.length} 件（parse できない・検査できない・オブジェクトでない定義 ${defs.length - records.length} 件は対象外）。JSON 定義 ${json.length} 件には変換パターン（allowedTools の web_*・useLegacyMcpJson・v2 形式のトップレベルキー）を、Markdown 定義 ${md.length} 件には front matter の CLI 2.x legacy フィールド（${MD_LEGACY_KEYS.join(" / ")}）の有無を当てた。自動アップグレードが走査するのは .kiro/agents 直下の *.json だけ。`,
  );
  if (records.length === 0) {
    return [
      {
        axis: AXIS,
        id: "H2",
        severity: "no-material",
        title: "parse可能なエージェント定義が無く変換パターンを判定できない",
        meaning,
        evidence: [{ file: AGENTS_DIR }, ...manifestEvidence(disc)],
        detail,
      },
    ];
  }
  const webEv: Evidence[] = [];
  const legacyEv: Evidence[] = [];
  const v2Ev: Evidence[] = [];
  const toolsSettingsEv: Evidence[] = [];
  const mdEv: Evidence[] = [];
  const mdToolsSettingsEv: Evidence[] = [];
  const ev = (d: AgentDefinition, value: string): Evidence => {
    const note = upgradeNote(d);
    return note === undefined
      ? { file: d.path, value }
      : { file: d.path, value, note };
  };
  for (const a of json) {
    const obj = a.parse.value as Record<string, unknown>;
    if (Array.isArray(obj.allowedTools)) {
      for (const t of obj.allowedTools) {
        if (typeof t === "string" && /(^|[/@:])web_/.test(t)) {
          webEv.push(ev(a, `allowedTools: "${t}"`));
        }
      }
    }
    if ("useLegacyMcpJson" in obj) {
      legacyEv.push(
        ev(a, `useLegacyMcpJson: ${JSON.stringify(obj.useLegacyMcpJson)}`),
      );
    }
    if ("allowedTools" in obj) v2Ev.push(ev(a, 'top-level key "allowedTools"'));
    if ("toolsSettings" in obj)
      toolsSettingsEv.push(ev(a, 'top-level key "toolsSettings"'));
  }
  for (const a of md) {
    const obj = a.parse.value as Record<string, unknown>;
    for (const k of MD_LEGACY_KEYS)
      if (k in obj)
        (k === "toolsSettings" ? mdToolsSettingsEv : mdEv).push({
          file: a.path,
          value: `front matter key "${k}"`,
        });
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
      detail: `${AUTO_CONV_NOTE}。${detail}`,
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
      detail: `${AUTO_CONV_NOTE}。${detail}`,
    });
  }
  if (v2Ev.length > 0) {
    out.push({
      axis: AXIS,
      id: "H2",
      severity: "info",
      title:
        "v2形式のトップレベルキー（allowedTools）あり — 自動変換で警告が出る可能性が高い",
      meaning,
      evidence: v2Ev,
      detail: `欠陥と断定するものではなく、${AUTO_CONV_NOTE}。${detail}`,
    });
  }
  if (toolsSettingsEv.length > 0) {
    out.push({
      axis: AXIS,
      id: "H2",
      severity: "sign",
      title:
        "v2形式のトップレベルキー toolsSettings あり — 持ちうる deny ルールは permissions に写るまで V3 に届かない",
      meaning,
      evidence: toolsSettingsEv,
      detail: `${TOOLS_SETTINGS_STAKE}自動アップグレードは .kiro/agents 直下の *.json の toolsSettings を permissions.rules に変換するが、サブディレクトリの定義には及ばず、Crew app の定義に及ぶかは未確認。permissions キーが既にあるファイルでは、CLI 3.5.0 以降、permissions に写っていない deny が deny-dropped として通知される。変換された場合も、deny が漏れなく写ったかは人が確かめる。${detail}`,
    });
  }
  if (mdEv.length > 0) {
    out.push({
      axis: AXIS,
      id: "H2",
      severity: "sign",
      title:
        "Markdown の front matter に CLI 2.x の legacy フィールドがある（自動アップグレードは *.json だけが対象で変換されない。V3 での扱いは公式文書に記載なし）",
      meaning,
      evidence: mdEv,
      detail: `${MD_LEGACY_DOCS}${detail}`,
    });
  }
  if (mdToolsSettingsEv.length > 0) {
    out.push({
      axis: AXIS,
      id: "H2",
      severity: "sign",
      title:
        "Markdown の front matter に CLI 2.x の toolsSettings がある — 持ちうる deny ルールが V3 に届く経路が無い（V3 での扱いは公式文書に記載なし）",
      meaning,
      evidence: mdToolsSettingsEv,
      detail: `${MD_TOOLS_SETTINGS_STAKE}${detail}`,
    });
  }
  if (out.length === 0) {
    out.push({
      axis: AXIS,
      id: "H2",
      severity: "info",
      title: "v3 自動変換で警告が出るパターンは検出されなかった",
      meaning,
      evidence: records.map((a) => ({
        file: a.path,
        note: "該当パターンなし",
      })),
      detail,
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

const H3_MEANING = CHECK_DEFINITIONS.H3.meaning;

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

/** One MCP server declaration source: a settings file or an agent definition. */
interface McpSource {
  file: string;
  servers: Record<string, unknown>;
  /** Crew app agents: the directory Crew starts the command from is not documented. */
  crew: boolean;
}

/** H4: MCP server commands exist (.kiro/settings and every discovered agent definition). */
export function checkH4(repo: Repo): Finding[] {
  const meaning = CHECK_DEFINITIONS.H4.meaning;
  const files = jsonFiles(repo, SETTINGS_DIR);
  const disc = discoverAgents(repo);
  const defs = disc.definitions;
  const okDefs = defs.filter(parsedOk);
  const agentSources: McpSource[] = okDefs.flatMap((d) =>
    isRecord(d.parse.value) && isRecord(d.parse.value.mcpServers)
      ? [
          {
            file: d.path,
            servers: d.parse.value.mcpServers,
            // A file both in .kiro/agents and declared by app.json is read by Kiro there.
            crew: !d.sources.includes("kiro"),
          },
        ]
      : [],
  );
  const parsedSettings = parseAll(repo, files);
  const settingsSources: McpSource[] = parsedSettings.flatMap((p) =>
    p.error === undefined && isRecord(p.value) && isRecord(p.value.mcpServers)
      ? [{ file: p.file, servers: p.value.mcpServers, crew: false }]
      : [],
  );
  const sources = [...settingsSources, ...agentSources];
  const serverCount = sources.reduce(
    (n, s) => n + Object.keys(s.servers).length,
    0,
  );
  const detail = coverage(
    disc,
    `H4 の検査: .kiro/settings の JSON ${files.length} 件と、mcpServers を宣言するエージェント定義 ${agentSources.length} 件（parse できた定義 ${okDefs.length} / 発見 ${defs.length} 件のうち）の MCP server ${serverCount} 件。エージェント定義の command も設定と同じ規則で探す（Crew app の定義の相対パスは app root からの相対として探す）。`,
  );
  const skipped = notExamined(disc, "mcpServers の有無");
  if (files.length === 0 && agentSources.length === 0) {
    return [
      {
        axis: AXIS,
        id: "H4",
        severity: "no-material",
        title:
          skipped.length === 0
            ? ".kiro/settings/*.json が無く、エージェント定義にも mcpServers の宣言が無いためMCP設定を判定できない"
            : `.kiro/settings/*.json が無く、読めたエージェント定義にも mcpServers の宣言が無いためMCP設定を判定できない（読めない定義 ${skipped.length} 件）`,
        meaning,
        evidence: [{ file: SETTINGS_DIR }, ...skipped],
        detail,
      },
    ];
  }
  const out: Finding[] = [];
  for (const p of parsedSettings) {
    if (p.error === undefined) continue;
    out.push({
      axis: AXIS,
      id: "H4",
      severity: "sign",
      title: `${p.file} がJSONとしてparseできない`,
      meaning,
      evidence: [{ file: p.file, value: clip(p.error) }],
      detail,
    });
  }
  for (const s of sources) {
    for (const [name, def] of Object.entries(s.servers)) {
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
      // A missing relative path is a defect, except for a Crew app agent:
      // where Crew starts the command from is not documented.
      const dead = pathLike && !isAbs && !s.crew;
      out.push({
        axis: AXIS,
        id: "H4",
        severity: dead ? "death-cause-likely" : "sign",
        title: `MCP server「${name}」の command が対象リポジトリに見つからない`,
        meaning,
        evidence: [
          { file: s.file, value: `mcpServers.${name}.command = "${cmd}"` },
        ],
        detail: `${
          pathLike
            ? isAbs
              ? "絶対パスのため対象リポジトリ内では検証できない（実行環境に存在するかは未確認）。"
              : s.crew
                ? "app root からの相対パスとしては存在しない。Crew がこの command をどのディレクトリから起動するかは公式文書に記載が無く、欠陥とは断定しない。"
                : "リポジトリ相対パスが存在しない。"
            : "PATH上のグローバルコマンドの可能性があるが、リポジトリ内にも無く、よく知られたランタイムでもない。"
        }${detail}`,
      });
    }
  }
  if (out.length === 0) {
    out.push({
      axis: AXIS,
      id: "H4",
      severity: "info",
      title:
        serverCount > 0
          ? `MCP server ${serverCount} 件の command に問題は検出されなかった`
          : "MCP server の定義が無い",
      meaning,
      evidence: [
        ...files.map((file) => ({ file, note: "OK" })),
        ...agentSources.map((s) => ({
          file: s.file,
          note: "OK（エージェント定義の mcpServers）",
        })),
        ...skipped,
      ],
      detail,
    });
  }
  return out;
}

interface DenyHit {
  path: string;
  empty: boolean;
}

/**
 * Deny rules in a parsed value: any key naming deny (CLI 2.x deniedCommands,
 * Claude-style deny lists, ...) and, for the IDE 1.0 / CLI V3 schema, a
 * permissions rule with `effect: "deny"`.
 */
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
      if (
        k === "effect" &&
        typeof x === "string" &&
        /^deny$/i.test(x) &&
        /(?:^|\.)permissions\.rules\[\d+\]$/.test(path)
      )
        out.push({ path: `${here} = "${x}"`, empty: false });
      findDeny(x, here, out);
    }
  }
}

// Issue #171: H2 says the deny rules of a legacy toolsSettings do not reach V3
// unless they are rewritten as permissions.rules with effect: deny. H5 still
// counts them (they are written down, and H2 already carries the sign), but
// each such hit says so in its evidence, and when every deny rule H5 found
// sits in a legacy toolsSettings the title and detail say that none of them
// reaches V3 as written.

/** A deny hit inside the top-level toolsSettings of an agent definition. */
const IN_TOOLS_SETTINGS = /^toolsSettings[.[]/;

const H5_TOOLS_SETTINGS_NOTE_JSON =
  "legacy toolsSettings の中（CLI V3 では無視される。permissions.rules の effect: deny に写るまで V3 に届かない）";
const H5_TOOLS_SETTINGS_NOTE_MD =
  "front matter の legacy toolsSettings の中（V3 に届く経路が公式文書に無い。permissions.rules の effect: deny に書き直す必要がある）";

/** H5 detail for deny hits inside a legacy toolsSettings, mirroring H2's wording. */
function h5ToolsSettingsDetail(
  n: number,
  total: number,
  json: boolean,
  md: boolean,
): string {
  const head =
    n === total
      ? `ここで数えた deny ルール ${n} 箇所はすべて legacy toolsSettings の中にある。`
      : `ここで数えた deny ルール ${total} 箇所のうち ${n} 箇所は legacy toolsSettings の中にある。`;
  const jsonPart = json
    ? "JSON 定義の toolsSettings の deny ルールは、permissions.rules の effect: deny に写っていなければ V3 では効かず、警告なしに外れる（fail-open）。"
    : "";
  const mdPart = md
    ? "Markdown の front matter の toolsSettings の deny ルールが V3 に届く経路は公式文書に無く、permissions.rules（effect: deny）に書き直す必要がある。"
    : "";
  const tail =
    n === total
      ? "書き直されるまで、V3 に届く deny ルールはこのリポジトリで見つかっていない。重大度は info のままとし、toolsSettings そのものは H2 が兆候として報告する。"
      : "toolsSettings の中のものは、書き直されるまで V3 に届かない（H2 が兆候として報告する）。";
  return `${TOOLS_SETTINGS_CARRIES}。${head}${jsonPart}${mdPart}${tail}`;
}

/** H5: deny rules defined anywhere in agent definitions / settings. */
export function checkH5(repo: Repo): Finding[] {
  const meaning = CHECK_DEFINITIONS.H5.meaning;
  const disc = discoverAgents(repo);
  const defs = disc.definitions;
  const agents = defs.filter(parsedOk);
  const settings = parseAll(repo, jsonFiles(repo, SETTINGS_DIR)).filter(
    (p) => p.error === undefined,
  );
  const parsed: {
    file: string;
    value: unknown;
    md: boolean;
    agent: boolean;
  }[] = [
    ...agents.map((d) => ({
      file: d.path,
      value: d.parse.value,
      md: d.format === "markdown",
      agent: true,
    })),
    ...settings.map((p) => ({
      file: p.file,
      value: p.value,
      md: false,
      agent: false,
    })),
  ];
  const crewNote = defs.some((d) => d.sources.includes("crew"))
    ? "Crew の deny 設定（Settings → Security）はリポジトリの外にあり、ここでは検査できない。"
    : "";
  const detail = coverage(
    disc,
    `H5 の検査: parse できたエージェント定義 ${agents.length} / 発見 ${defs.length} 件（JSON は本体、Markdown は front matter）と .kiro/settings の JSON ${settings.length} 件。名前に deny を含むキーと permissions の effect: deny を数える。${crewNote}`,
  );
  if (parsed.length === 0) {
    return [
      {
        axis: AXIS,
        id: "H5",
        severity: "no-material",
        title: "agent定義/設定JSONが無くdenyルールを判定できない",
        meaning,
        evidence: [{ file: AGENTS_DIR }, { file: SETTINGS_DIR }],
        detail,
      },
    ];
  }
  const skipped = notExamined(disc, "deny ルールの有無");
  const hits: Evidence[] = [];
  let legacyJson = 0;
  let legacyMd = 0;
  for (const p of parsed) {
    const found: DenyHit[] = [];
    findDeny(p.value, "", found);
    for (const h of found) {
      if (h.empty) continue;
      if (p.agent && IN_TOOLS_SETTINGS.test(h.path)) {
        if (p.md) legacyMd++;
        else legacyJson++;
        hits.push({
          file: p.file,
          value: h.path,
          note: p.md ? H5_TOOLS_SETTINGS_NOTE_MD : H5_TOOLS_SETTINGS_NOTE_JSON,
        });
      } else hits.push({ file: p.file, value: h.path });
    }
  }
  if (hits.length > 0) {
    const legacy = legacyJson + legacyMd;
    const onlyLegacy = legacy === hits.length;
    return [
      {
        axis: AXIS,
        id: "H5",
        severity: "info",
        title: onlyLegacy
          ? `denyルールが定義されている（${hits.length} 箇所）— ただしすべて legacy toolsSettings の中にあり、permissions.rules の effect: deny に書き直すまで V3 に届かない`
          : `denyルールが定義されている（${hits.length} 箇所）`,
        meaning,
        evidence: [...hits, ...skipped],
        detail:
          legacy > 0
            ? `${h5ToolsSettingsDetail(legacy, hits.length, legacyJson > 0, legacyMd > 0)}${detail}`
            : detail,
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
      evidence: [
        ...parsed.map((p) => ({
          file: p.file,
          note: p.md
            ? "front matter に deny キー・effect: deny なし（または空）"
            : "deny キーなし（または空）",
        })),
        ...skipped,
      ],
      detail: `空の deny 配列/オブジェクトは未定義として扱う。${detail}`,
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
