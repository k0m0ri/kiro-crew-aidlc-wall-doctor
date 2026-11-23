export type Axis = "requirements" | "conventions" | "harness" | "architecture";

/**
 * death-cause-likely : 死因濃厚（この所見だけでプロジェクトが止まりうる）
 * sign               : 兆候
 * info               : 情報（問題なし／参考）
 * no-material        : 判定材料なし（判定に必要な材料が対象リポジトリに無い）
 */
export type Severity = "death-cause-likely" | "sign" | "info" | "no-material";

export interface Evidence {
  /** Path relative to the target repo root (posix separators). */
  file?: string;
  line?: number;
  /** Line numbers (already capped by the check that produced them). */
  lines?: number[];
  /** Matched value / quoted line. */
  value?: string;
  note?: string;
}

export interface Finding {
  axis: Axis;
  id: string;
  severity: Severity;
  title: string;
  /** Checklist meaning in one sentence. */
  meaning: string;
  evidence: Evidence[];
  detail?: string;
}

/**
 * Links in the target whose real path leaves it (Issue #122). Nothing behind
 * them was read. A note, not a finding: it has no severity and no score.
 */
export interface OutsideLinksNote {
  /** Repo-relative link paths, sorted, at most MAX_OUTSIDE_LINK_PATHS. */
  paths: string[];
  /** Links not in `paths` (over the cap, or a path unsafe to print). */
  omitted: number;
  /** A walk stopped following directory links (LINK_VISIT_BUDGET spent). */
  truncated?: true;
}

export interface DiagnosisResult {
  repoPath: string;
  repoName: string;
  generatedAt: string;
  targetState: string;
  findings: Finding[];
  /** Present only when a link leaves the target or a walk was truncated. */
  outsideLinks?: OutsideLinksNote;
}

export const AXES: readonly Axis[] = [
  "requirements",
  "conventions",
  "harness",
  "architecture",
];

export const AXIS_LABEL: Record<Axis, string> = {
  requirements: "要件（Requirements）",
  conventions: "規約（Conventions）",
  harness: "ハーネス（Harness）",
  architecture: "アーキテクチャ（Architecture）",
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  "death-cause-likely": "死因濃厚",
  sign: "兆候",
  info: "情報",
  "no-material": "判定材料なし",
};

export const SEVERITY_ORDER: readonly Severity[] = [
  "death-cause-likely",
  "sign",
  "info",
  "no-material",
];
