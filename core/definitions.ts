/**
 * Check and treatment definitions: the single source for what each check id
 * (C1, R3, ...) and each treatment kind means.
 *
 * The checks take their `Finding.meaning` from here, and the dashboard
 * glossary (Issue #74) reads the same entries. Pure data with no Node
 * imports, so the UI bundle can import this file directly.
 */

/**
 * Where a check belongs: the engine's own axis keys (`Finding.axis`, and
 * `tests` / `review` from core/evaluation.ts). The id prefix letter names it.
 */
export type CheckArea =
  | "requirements"
  | "conventions"
  | "harness"
  | "architecture"
  | "tests"
  | "review";

export interface CheckAreaDefinition {
  /** Id prefix letter (R, C, H, A, T, V). */
  prefix: string;
  name: string;
  /** One plain-language line: what this area covers. */
  summary: string;
}

/** In the order an operator meets them: adoption checks first, then legacy. */
export const CHECK_AREAS: Record<CheckArea, CheckAreaDefinition> = {
  conventions: {
    prefix: "C",
    name: "Conventions (steering)",
    summary:
      "The rule files handed to the AI on every request: .kiro/steering, plus a root CLAUDE.md or AGENTS.md when present.",
  },
  requirements: {
    prefix: "R",
    name: "Requirements (specs)",
    summary:
      "The requirements, design and tasks documents of each spec under .kiro/specs.",
  },
  harness: {
    prefix: "H",
    name: "Harness",
    summary:
      "Kiro agent definitions, hooks and MCP settings: the automation around the AI.",
  },
  architecture: {
    prefix: "A",
    name: "Architecture",
    summary:
      "How units (packages) fit together. Judged only when the repository has two or more units.",
  },
  tests: {
    prefix: "T",
    name: "Test foundation",
    summary:
      "Test script, test files, CI and build script. Static traces only: nothing is run.",
  },
  review: {
    prefix: "V",
    name: "Review",
    summary: "Records that people review and approve changes.",
  },
};

export interface CheckDefinition {
  area: CheckArea;
  /** Short name, shown next to the id. */
  name: string;
  /** One plain-language line: what the check looks for. */
  summary: string;
  /** The engine's checklist meaning (Japanese), emitted as `Finding.meaning`. */
  meaning: string;
  /** Only for checks that can raise an adoption barrier: when they do. */
  barrier?: string;
  /**
   * Branch-specific meanings a check emits instead of `meaning` in a
   * particular situation (`when`, plain English).
   */
  branches?: Record<string, CheckBranch>;
}

export interface CheckBranch {
  when: string;
  /** Emitted as `Finding.meaning` in that situation. */
  meaning: string;
}

const TEST_MEANING =
  "自動テストが無い/回せないと、変更の安全性を担保できず再開後に壊れても気づけない。";

export const CHECK_DEFINITIONS = {
  C1: {
    area: "conventions",
    name: "Steering present",
    summary:
      "Product, tech and structure conventions exist: as steering files, or as headings in a root CLAUDE.md / AGENTS.md (then at most a warning sign).",
    meaning:
      "Steering（product/tech/structure）はAIに常時渡す規約の土台で、欠けるとAIがプロジェクト固有のルールを知らずに動く。",
  },
  C2: {
    area: "conventions",
    name: "Steering matches the code",
    summary:
      "What the conventions (steering, CLAUDE.md, AGENTS.md) say about the Node version, module system and test framework agrees with package.json.",
    meaning:
      "Steeringの記述が実コード・設定とズレる（陳腐化）と、AIは古い前提で実装し続けて壊す。",
    barrier:
      "A convention claim contradicts package.json (not counted for AGENTS.md, which is out of scope). Auto-fixable when it sits in a fact-only part of tech.md (the tech.md rewrite treatment regenerates it); otherwise a person decides.",
  },
  C3: {
    area: "conventions",
    name: "Steering paths exist",
    summary:
      "Every file path the conventions (steering, CLAUDE.md, AGENTS.md) mention exists in the repository.",
    meaning:
      "Steeringが存在しないパスを参照していると、AIは実在しない構造を前提に実装して迷走する（規約の陳腐化）。",
    barrier:
      "A convention file points to paths that do not exist (not counted for AGENTS.md, which is out of scope). A person picks the right target before the rules move to AI-DLC memory.",
  },
  C4: {
    area: "conventions",
    name: "Steering has substance",
    summary:
      "Each steering file has at least 10 non-empty lines. A short root CLAUDE.md / AGENTS.md is flagged only when no convention file reaches 10.",
    meaning:
      "内容が極端に薄いSteeringは実質的に規約を伝えられず、AIの判断基準が不足する。",
  },
  R1: {
    area: "requirements",
    name: "Spec documents complete",
    summary: "Each spec has its requirements, design and tasks documents.",
    meaning:
      "Inception成果物（requirements/design/tasks）が揃っていないと、AIが従うべき要件の拠り所が無く開発が壁にぶつかる。",
  },
  R2: {
    area: "requirements",
    name: "Requirements cover the edges",
    summary:
      "Requirements have sections for error cases, non-functional needs and acceptance criteria.",
    meaning:
      "例外・非機能・受け入れ条件が要件に無いと、完了の定義が曖昧になりAIが「できたつもり」で止まる/暴走する。",
  },
  R3: {
    area: "requirements",
    name: "No open decisions",
    summary:
      "Specs and steering carry no TBD / 未定 / 要確認 markers that the AI would fill in on its own.",
    meaning:
      "TBD/未定/要確認が残った仕様はAIが勝手に埋めて矛盾や手戻りを生むため、未決事項が開発停止の火種になる。",
    barrier:
      "Steering still has unresolved markers. An undecided rule cannot become a mandated AI-DLC rule, so a person decides it first.",
  },
  R4: {
    area: "requirements",
    name: "Tasks finished",
    summary:
      "No open tasks in tasks.md, and the last task is done (work did not stop midway).",
    meaning:
      "未完了タスクや最終タスクの未完は、実装が途中で止まったまま放置された（Unfinished work）兆候である。",
  },
  R5: {
    area: "requirements",
    name: "Requirements and design agree",
    summary:
      "Requirements and design state the same assumption (for example the search match mode).",
    meaning:
      "要件と設計で一致方式などの前提が食い違うと、実装がどちらかに倒れて受け入れ時に必ず手戻りする。",
  },
  H1: {
    area: "harness",
    name: "Agent files parse",
    summary:
      "Every discovered agent definition parses: JSON in .kiro/agents (any depth) and agents declared in a Crew app.json, and the YAML front matter of Markdown agents in .kiro/agents.",
    meaning:
      "エージェント定義がJSONとして壊れていると、そのエージェントは読み込まれず自動化が止まる。",
  },
  H2: {
    area: "harness",
    name: "Agents convert to Kiro CLI v3",
    summary:
      "Agent keys and values that the automatic Kiro CLI v3 conversion cannot carry over (JSON agents), and CLI 2.x fields in the front matter of Markdown agents, which the conversion does not touch.",
    meaning:
      "Kiro CLI v3 の自動変換で写せないキー/値は、変換後に警告や機能欠落を残し、手動の再設定が必要になる。",
  },
  H3: {
    area: "harness",
    name: "Hooks use the current format",
    summary:
      "Hooks use the current v1 schema with PascalCase triggers; older formats do not fire.",
    meaning:
      "現行の単独フックはv1スキーマ+PascalCaseトリガーで、旧形式のフックは発火しない/移行が必要になり、自動化が静かに止まる。",
  },
  H4: {
    area: "harness",
    name: "MCP commands exist",
    summary:
      "The command of every MCP server in .kiro/settings and in the discovered agent definitions exists, so the tool can start.",
    meaning:
      "MCPサーバーのcommandが実在しないと、そのツールは起動せずエージェントが必要な能力を失う。",
    barrier:
      "An MCP server's relative command path does not exist in the repository. A person fixes or removes it.",
  },
  H5: {
    area: "harness",
    name: "Deny rules defined",
    summary:
      "Agent definitions (JSON bodies and Markdown front matter) or settings define deny rules that forbid dangerous operations.",
    meaning:
      "denyルールが無いと、エージェントに危険な操作を禁じる防波堤が無く、暴走時の被害を止められない。",
  },
  A1: {
    area: "architecture",
    name: "Design decisions recorded",
    summary:
      "A repository with several units records why it is split that way (ADR, architecture doc or steering section).",
    meaning:
      "設計判断の記録が無いと、複数ユニットの構成理由が失われ、後から入る人やAIが前提を取り違える。",
  },
  A2: {
    area: "architecture",
    name: "Same stack across units",
    summary: "Units agree on module type, test framework, TypeScript and lint.",
    meaning:
      "ユニットごとにスタックが食い違うと、規約・テスト・ビルドの前提が割れて横断的な変更が止まりやすい。",
    barrier:
      "Units differ on two or more stack dimensions. A person decides the common stack (a single difference is shown as auxiliary only).",
  },
  A3: {
    area: "architecture",
    name: "Shared code not duplicated",
    summary:
      "Common functions live in one shared place instead of being copied into each unit.",
    meaning:
      "共通機能を共有せず各ユニットで重複実装すると、修正漏れと挙動の乖離が積み重なる。",
  },
  A4: {
    area: "architecture",
    name: "Contracts between units",
    summary:
      "Dependencies between units come with a written contract (schemas or contracts package).",
    meaning:
      "契約が明文化されていないユニット間依存は、一方の変更が他方を黙って壊す。",
  },
  T1: {
    area: "tests",
    name: "Automated tests",
    summary:
      "package.json has a test script and the repository has test files.",
    meaning: TEST_MEANING,
  },
  T2: {
    area: "tests",
    name: "Test files behind the script",
    summary:
      "A test script exists but no test files were found (or, without package.json, whether test files exist).",
    meaning: TEST_MEANING,
    branches: {
      noMaterial: {
        when: "No usable package.json and no test files: nothing to judge.",
        meaning: "テスト基盤の判定材料が無い。",
      },
      filesOnly: {
        when: "No usable package.json, but test files exist.",
        meaning: "テストファイルがある。",
      },
    },
  },
  T3: {
    area: "tests",
    name: "CI configured",
    summary: "A CI configuration runs the tests automatically.",
    meaning: "CIが無いと、テストがあっても自動では回らない。",
  },
  T4: {
    area: "tests",
    name: "Build script",
    summary:
      "package.json has a build script, so a successful build can be checked mechanically.",
    meaning: "build スクリプトが無いと、ビルド成功を機械的に確認できない。",
  },
  V1: {
    area: "review",
    name: "Review records",
    summary:
      "PR template, CODEOWNERS, a review ledger or review rules in steering exist.",
    meaning:
      "レビュー/承認の記録が薄いと、AI生成物の人間チェックが形骸化している可能性がある。",
  },
} as const satisfies Record<string, CheckDefinition>;

export type CheckId = keyof typeof CHECK_DEFINITIONS;

export const CHECK_IDS = Object.keys(CHECK_DEFINITIONS) as CheckId[];

/** The definition of a check id, or undefined for an id the engine does not define. */
export function checkDefinition(id: string): CheckDefinition | undefined {
  return Object.hasOwn(CHECK_DEFINITIONS, id)
    ? CHECK_DEFINITIONS[id as CheckId]
    : undefined;
}

// --------------------------------------------------------------- treatments

export type TreatmentKind = "fix-rename-miss" | "rewrite-steering-tech";

export interface TreatmentDefinition {
  name: string;
  /** What the treatment changes, in plain language. */
  summary: string;
  /** What it is meant to remove. */
  removes: string;
}

export const TREATMENT_DEFINITIONS: Record<TreatmentKind, TreatmentDefinition> =
  {
    "fix-rename-miss": {
      name: "Fix a missed rename",
      summary:
        "When the TypeScript build fails with 'Cannot find name' (TS2304 / TS2552), picks the new name per file in this order: (1) the file's only unused import, even if its name is not close; otherwise (2) the near-match exports (small edit distance or a case-only difference) of the modules the file imports; otherwise (3) the near-match exports of any module. It is proposed only when every affected file gets exactly one candidate and all agree; otherwise it is left for a person. Only code references change, not strings or comments.",
      removes: "A build failure left behind by an incomplete rename.",
    },
    "rewrite-steering-tech": {
      name: "Rewrite steering tech.md from facts",
      summary:
        "Rewrites .kiro/steering/tech.md from facts measured in the repository (package.json and files). Human-written sections that make no factual claim are kept, and recognised rule lines from replaced sections are preserved.",
      removes:
        "C2 contradictions between tech.md and the code (the auto-fixable C2 barriers).",
    },
  };

export const TREATMENT_KINDS = Object.keys(
  TREATMENT_DEFINITIONS,
) as TreatmentKind[];

/** How the t1, t2, ... labels are assigned (core/treat.ts planTreatments). */
export const TREATMENT_LABEL_RULE =
  "t1, t2, ... number the treatment proposals for one target in plan order: missed-rename fixes first, then the tech.md rewrite. The same number can mean a different treatment on another target.";

/** Applies to every treatment (product rule: human-in-the-loop, copy only). */
export const TREATMENT_SAFETY =
  "A treatment runs only after a person approves it, only on a copy of the target, and the copy's build and tests are run afterwards. The target itself is never modified.";

export function treatmentDefinition(
  kind: string,
): TreatmentDefinition | undefined {
  return Object.hasOwn(TREATMENT_DEFINITIONS, kind)
    ? TREATMENT_DEFINITIONS[kind as TreatmentKind]
    : undefined;
}
