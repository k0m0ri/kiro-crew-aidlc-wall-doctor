// The dashboard's one "Recorded result" pulldown (Issue #111).
//
// Its options are the built-in datasets (pre-recorded results bundled with the
// app) and the imported projects that have an adopted Live session diagnosis.
// The Live session itself is not an option: it stays a separate button, the
// place where a new diagnosis or treatment is run.
//
// No store of its own: an import's recorded result is the live entry that
// PR #77 keeps (the saved session record: slot, paths, decisions; the
// diagnosis is re-read from the slot's own history on mount). So it survives
// a reload or remount exactly as the live entry does, and Discard in the Live
// session removes it. That record holds one session, so there is at most one
// imported result at a time; a later session on another patient replaces it.

import { IMPORTS_DIR_NAME } from "./imports-area.ts";
import {
  targetName,
  type LiveDiagnosis,
  type LiveState,
} from "./live-treatment.ts";
import { LIVE_ENTRY_ID } from "./view.ts";

/** Selection ids of imported results: this prefix plus the project's path. */
export const IMPORT_RESULT_PREFIX = "import:";

const PROJECT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;

/**
 * Is `path` an imported project: a direct child of a `.../wall-doctor-imports`
 * area, named as the listing accepts? Read from the path alone, so it does not
 * depend on a listing having run in this page.
 */
export function isImportedPath(path: string): boolean {
  if (!path.startsWith("/") || path.split("/").includes("..")) return false;
  const parts = path.split("/").filter(Boolean);
  return (
    parts.length >= 2 &&
    parts.at(-2) === IMPORTS_DIR_NAME &&
    PROJECT_NAME.test(parts.at(-1)!)
  );
}

export interface RecordedImport {
  /** Selection id: IMPORT_RESULT_PREFIX + path. */
  id: string;
  name: string;
  path: string;
  /** The adopted diagnosis (read from the command's own output, never relayed). */
  diagnosis: LiveDiagnosis;
  /** YYYY-MM-DD from the diagnosis line's generatedAt, when it carries one. */
  date?: string;
}

/**
 * The imported projects with an adopted diagnosis result: the live entry,
 * when its patient is an imported project and its diagnosis was read from the
 * command's own output. Empty otherwise (no session yet, still running, only a
 * relayed line, or a patient outside the imports area).
 */
export function recordedImports(s: LiveState): RecordedImport[] {
  const path = s.config?.target;
  const diagnosis = s.diagnosis?.fromTool ? s.diagnosis.diagnosis : undefined;
  if (!path || !diagnosis || !isImportedPath(path)) return [];
  const date = /^\d{4}-\d{2}-\d{2}/.exec(diagnosis.generatedAt)?.[0];
  return [
    {
      id: `${IMPORT_RESULT_PREFIX}${path}`,
      name: targetName(path),
      path,
      diagnosis,
      ...(date ? { date } : {}),
    },
  ];
}

export interface RecordedOption {
  value: string;
  label: string;
  group: "dataset" | "import";
}

/** Every option of the pulldown: the built-in datasets first, then the imported results. */
export function recordedOptions(
  datasets: readonly { id: string; tabLabel: string }[],
  s: LiveState,
): RecordedOption[] {
  return [
    ...datasets.map((d) => ({
      value: d.id,
      label: d.tabLabel,
      group: "dataset" as const,
    })),
    ...recordedImports(s).map((r) => ({
      value: r.id,
      label: r.date ? `${r.name} · diagnosed ${r.date}` : r.name,
      group: "import" as const,
    })),
  ];
}

export type RecordedSelection<D> =
  | { kind: "live" }
  | { kind: "dataset"; dataset: D }
  | { kind: "import"; entry: RecordedImport };

/**
 * What the page shows for selection `id`: the Live session, a built-in
 * dataset, or an imported project's recorded result. An id that is no longer
 * an option (its live entry was discarded or replaced) falls back to the
 * first built-in dataset.
 */
export function resolveSelection<D extends { id: string }>(
  id: string,
  datasets: readonly D[],
  s: LiveState,
): RecordedSelection<D> {
  if (id === LIVE_ENTRY_ID) return { kind: "live" };
  const entry = recordedImports(s).find((r) => r.id === id);
  if (entry) return { kind: "import", entry };
  return {
    kind: "dataset",
    dataset: datasets.find((d) => d.id === id) ?? datasets[0]!,
  };
}

/** The pulldown's value: the shown recorded result, or "" (its placeholder) on the Live session. */
export function pulldownValue<D extends { id: string }>(
  sel: RecordedSelection<D>,
): string {
  if (sel.kind === "live") return "";
  return sel.kind === "dataset" ? sel.dataset.id : sel.entry.id;
}
