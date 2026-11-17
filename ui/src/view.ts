// Pure helpers for the dashboard view (kept out of App.tsx so they can be tested).
import type {
  AdoptionAsset,
  AdoptionBarrier,
  AdoptionVerdictKey,
  DisplayClassKey,
  FindingDetail,
  FindingEvidence,
  Score,
  Verdict,
} from "./data/types.ts";
import { DISPLAY_CLASS_KEYS } from "./data/types.ts";

export type Tone = "green" | "gray" | "red" | "yellow" | "slate";

export const ADOPTION_VERDICT_VIEW: Record<
  AdoptionVerdictKey,
  { label: string; tone: Tone; blurb: string }
> = {
  adoptable: {
    label: "Adoptable",
    tone: "green",
    blurb: "No blocking barriers and nothing target-specific left unconfirmed.",
  },
  conditional: {
    label: "Conditional",
    tone: "yellow",
    blurb: "Adoptable once the listed barriers are removed and confirmed.",
  },
  "not-feasible": {
    label: "Not feasible",
    tone: "red",
    blurb: "Adoption needs a rebuild of the project's rules, not a fix-up.",
  },
  undeterminable: {
    label: "Undeterminable",
    tone: "gray",
    blurb: "Not enough material to judge adoption.",
  },
};

export const REMEDIATION_VIEW: Record<
  AdoptionBarrier["remediation"],
  { label: string; tone: Tone }
> = {
  auto: { label: "auto-fixable", tone: "green" },
  human: { label: "needs human judgment", tone: "yellow" },
};

/** Evidence behind one barrier, taken from the findings detail. */
export function evidenceFor(
  barrier: AdoptionBarrier,
  findings: FindingDetail[],
): FindingEvidence[] {
  const sameId = findings.filter((f) => f.id === barrier.id);
  const byTitle = sameId.filter((f) => f.title === barrier.title);
  const pool = byTitle.length > 0 ? byTitle : sameId;
  const all = pool.flatMap((f) => f.evidence);
  if (byTitle.length > 0 || barrier.asset === undefined) return all;
  // A finding can span several files (e.g. C3): keep the barrier's own file.
  return all.filter((e) => e.file === barrier.asset);
}

/** Count assets per display class. Out-of-scope assets are not counted (same as the engine). */
export function classCounts(
  inventory: AdoptionAsset[],
): Record<DisplayClassKey, number> {
  const c = Object.fromEntries(DISPLAY_CLASS_KEYS.map((k) => [k, 0])) as Record<
    DisplayClassKey,
    number
  >;
  for (const a of inventory) {
    if (a.outOfScope) continue;
    if (a.displayClass in c) c[a.displayClass as DisplayClassKey]++;
  }
  return c;
}

// --- Before / After direction -------------------------------------------

export type Direction = "improved" | "worse" | "changed" | "unchanged";

/** Exit codes: 0 is success, so lower is better (2 -> 1 improved, 1 -> 2 worse). */
export function exitDirection(before: number, after: number): Direction {
  if (before === after) return "unchanged";
  return after < before ? "improved" : "worse";
}

/** Scores: higher is better. A change to or from "no material" has no direction. */
export function scoreDirection(
  before: Score | undefined,
  after: Score | undefined,
): Direction {
  if (before === after) return "unchanged";
  if (typeof before !== "number" || typeof after !== "number") return "changed";
  return after > before ? "improved" : "worse";
}

/** Counts of death causes: lower is better. */
export function countDirection(before: number, after: number): Direction {
  if (before === after) return "unchanged";
  return after < before ? "improved" : "worse";
}

const VERDICT_RANK: Partial<Record<Verdict, number>> = {
  "too early": 0,
  "partial adoption": 1,
  ready: 2,
};

/** Legacy verdict; "cannot judge" is not on the scale. */
export function verdictDirection(before: Verdict, after: Verdict): Direction {
  if (before === after) return "unchanged";
  const b = VERDICT_RANK[before];
  const a = VERDICT_RANK[after];
  if (b === undefined || a === undefined) return "changed";
  return a > b ? "improved" : "worse";
}

/** Only an improvement is green; a worsening is red; anything else is neutral. */
export const DIRECTION_TONE: Record<Direction, Tone> = {
  improved: "green",
  worse: "red",
  changed: "slate",
  unchanged: "gray",
};

export const DIRECTION_WORD: Record<Direction, string> = {
  improved: "improved",
  worse: "worse",
  changed: "changed (no clear direction)",
  unchanged: "unchanged",
};

// --- Score bars -----------------------------------------------------------

export function scoreBarLabel(axisLabel: string, score: Score): string {
  return score === null
    ? `${axisLabel}: no material (excluded)`
    : `${axisLabel}: ${score} out of 100`;
}

export function scoreTone(score: Score): Tone {
  if (score === null) return "gray";
  if (score >= 70) return "green";
  if (score >= 40) return "yellow";
  return "red";
}

/** Assets the engine left out of classification. */
export function outOfScopeCount(inventory: AdoptionAsset[]): number {
  return inventory.filter((a) => a.outOfScope).length;
}

/** "file:12", "file:15-19" (two-element lines = range) or "file:3,8,21". */
export function evidenceLocation(e: FindingEvidence): string {
  const file = e.file ?? "";
  if (e.lines && e.lines.length > 0) {
    const l = e.lines;
    const range = l.length === 2 ? `${l[0]}-${l[1]}` : l.join(",");
    return `${file}:${range}`;
  }
  return e.line !== undefined ? `${file}:${e.line}` : file;
}
