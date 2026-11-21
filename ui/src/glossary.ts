// Glossary for the short labels the dashboard shows (check ids such as C2 and
// treatment ids such as t1). Issue #74. Every text comes from the engine's own
// definitions in core/definitions.ts; nothing is restated here.
import {
  CHECK_AREAS,
  CHECK_DEFINITIONS,
  CHECK_IDS,
  TREATMENT_KINDS,
  checkDefinition,
  treatmentDefinition,
  type CheckArea,
  type CheckDefinition,
  type CheckId,
  type TreatmentDefinition,
  type TreatmentKind,
} from "../../core/definitions.ts";
import type { Dataset } from "./data/types.ts";

export {
  TREATMENT_LABEL_RULE,
  TREATMENT_SAFETY,
} from "../../core/definitions.ts";

/** Construction notes are written as `${id} ${title}` by core/adoption.ts. */
const NOTE_ID = /^([A-Z][0-9]+) /;

/**
 * The check ids this dataset prints on the page: barrier pills, auxiliary and
 * Kiro follow-up items, and construction notes.
 */
export function displayedCheckIds(d: Dataset): string[] {
  const a = d.adoption;
  const ids = [
    ...a.barriers.map((b) => b.id),
    ...a.auxiliary.map((x) => x.id),
    ...a.kiroFollow.map((x) => x.id),
    ...a.construction.notes.flatMap((n) => NOTE_ID.exec(n)?.[1] ?? []),
  ];
  return [...new Set(ids)];
}

/** Every check id in the dataset, including findings used only for evidence. */
export function datasetCheckIds(d: Dataset): string[] {
  return [
    ...new Set([...displayedCheckIds(d), ...d.findings.map((f) => f.id)]),
  ];
}

/** Treatment label (t1, t2, ...) and the kind it stands for. */
export interface TreatmentLabel {
  id: string;
  kind: string;
  /** Undefined only for a kind the engine does not define. */
  def: TreatmentDefinition | undefined;
}

/**
 * The treatment labels shown for this dataset: the recorded proposals (their
 * `name` is the engine's treatment kind) plus any live-session proposals.
 */
export function displayedTreatments(
  d: Dataset,
  live: readonly { id: string; kind: string }[] = [],
): TreatmentLabel[] {
  const out = new Map<string, TreatmentLabel>();
  const add = (id: string, kind: string): void => {
    if (!out.has(`${id}:${kind}`))
      out.set(`${id}:${kind}`, { id, kind, def: treatmentDefinition(kind) });
  };
  for (const p of d.treatment?.proposals ?? []) add(p.id, p.name);
  for (const p of live) add(p.id, p.kind);
  return [...out.values()];
}

/** Treatment kinds not already explained by a shown t-label. */
export function otherTreatmentKinds(shown: readonly TreatmentLabel[]): {
  kind: TreatmentKind;
  def: TreatmentDefinition;
}[] {
  const used = new Set(shown.map((t) => t.kind));
  return TREATMENT_KINDS.filter((k) => !used.has(k)).map((kind) => ({
    kind,
    def: treatmentDefinition(kind) as TreatmentDefinition,
  }));
}

export interface GlossaryCheck extends CheckDefinition {
  id: CheckId;
  /** True when this dataset shows the id somewhere on the page. */
  shown: boolean;
}

export interface GlossaryArea {
  area: CheckArea;
  prefix: string;
  name: string;
  summary: string;
  checks: GlossaryCheck[];
}

/** All checks grouped by area, in the engine's area order. */
export function glossaryAreas(d: Dataset): GlossaryArea[] {
  const shown = new Set(displayedCheckIds(d));
  return (Object.keys(CHECK_AREAS) as CheckArea[]).map((area) => ({
    area,
    ...CHECK_AREAS[area],
    checks: CHECK_IDS.filter((id) => CHECK_DEFINITIONS[id].area === area).map(
      (id) => ({ id, ...CHECK_DEFINITIONS[id], shown: shown.has(id) }),
    ),
  }));
}

/** Checks that can raise an adoption barrier, with when they do. */
export function barrierKinds(): {
  id: CheckId;
  name: string;
  barrier: string;
}[] {
  return CHECK_IDS.flatMap((id) => {
    const c: CheckDefinition = CHECK_DEFINITIONS[id];
    return c.barrier ? [{ id, name: c.name, barrier: c.barrier }] : [];
  });
}

/** Short name of a check id, shown next to the id where space allows. */
export function checkName(id: string): string | undefined {
  return checkDefinition(id)?.name;
}

/** Hover text for a check-id pill, e.g. "C2: Steering matches the code. ...". */
export function checkTitle(id: string): string | undefined {
  const c = checkDefinition(id);
  return c ? `${id}: ${c.name}. ${c.summary}` : undefined;
}

/** Hover text for a treatment-id pill. */
export function treatmentTitle(id: string, kind: string): string | undefined {
  const t = treatmentDefinition(kind);
  return t ? `${id}: ${t.name}. ${t.summary}` : undefined;
}
