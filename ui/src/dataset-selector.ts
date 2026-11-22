// Imported projects in the dashboard's top dataset selector (Issue #108).
//
// The selector reads the same listing the Live panel's Imported projects
// pulldown reads (one ImportsList controller, created once in WallDoctor);
// nothing here starts or reads a listing session. Picking a project switches to
// the Live session entry and asks the Live panel to set its Patient repo field,
// the same effect as the Live panel's own picker.

import {
  pickTarget,
  pickerView,
  type ImportedProject,
  type ListState,
} from "./live-imports-list.ts";
import { LIVE_ENTRY_ID } from "./view.ts";

export interface SelectorImportOption {
  /** The project's absolute path (the select value). */
  value: string;
  /** Name and path, as shown in the pulldown. */
  label: string;
}

/**
 * The imported projects the top selector offers: the listed projects, or none
 * (no pulldown) before a listing completes, with no imports area, an empty
 * area, or while the last listing ended in failure. Diagnostics stay in the
 * Live panel.
 */
export function selectorImports(s: ListState): SelectorImportOption[] {
  if (s.phase === "failed") return [];
  return pickerView(s.list, "").options.map((p: ImportedProject) => ({
    value: p.path,
    label: `${p.name} · ${p.path}`,
  }));
}

/** A one-shot request for the Live panel to put `path` in its Patient repo field. */
export interface PatientRequest {
  path: string;
  /** Distinguishes two picks of the same path. */
  seq: number;
}

export interface SelectorPick {
  /** The dataset selection to switch to (always the Live session entry). */
  id: typeof LIVE_ENTRY_ID;
  request: PatientRequest;
}

/**
 * What picking `value` in the top selector's imports pulldown does: switch to
 * the Live session entry and set the patient to that project's path. Null for
 * the placeholder or a value that is not in the current list.
 */
export function pickFromSelector(
  s: ListState,
  value: string,
  seq: number,
): SelectorPick | null {
  if (selectorImports(s).length === 0) return null;
  const path = pickTarget(s.list, value, "");
  return path ? { id: LIVE_ENTRY_ID, request: { path, seq } } : null;
}

/** The Live panel's fields with a pending patient request applied (unchanged without one). */
export function applyPatientRequest<C extends { target: string }>(
  cfg: C,
  req: PatientRequest | null | undefined,
): C {
  return req ? { ...cfg, target: req.path } : cfg;
}

/**
 * The pending patient request after switching the selection to `nextId`.
 * Leaving the Live entry drops it: a pick the Live panel could not take yet
 * (Gateway still checking or unavailable) must not apply on a later return and
 * overwrite a path typed in the meantime.
 */
export function requestAfterSelect(
  req: PatientRequest | null,
  nextId: string,
): PatientRequest | null {
  return nextId === LIVE_ENTRY_ID ? req : null;
}
