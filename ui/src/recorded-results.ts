// The dashboard's one "Recorded result" pulldown (Issues #111, #113).
//
// Its options are the built-in datasets (pre-recorded results bundled with the
// app), the imported project that has an adopted Live session diagnosis, and
// the Bot's weekly check-ins adopted into the ledger. The Live session itself
// is not an option: it stays a separate button, the place where a new
// diagnosis or treatment is run.
//
// An import's recorded result is the live entry that PR #77 keeps (the saved
// session record: slot, paths, decisions; the diagnosis is re-read from the
// slot's own history on mount). So it survives a reload or remount exactly as
// the live entry does, and Discard in the Live session removes it. That
// record holds one session, so there is at most one imported result at a
// time; a later session on another patient replaces it.
//
// Bot check-ins come from the ledger cache (checkins.ts, owner decision 1 on
// Issue #113; the inbox files are the source of truth). The pulldown shows the
// newest check-in per project; the older ones the ledger holds are reached
// from that project's view (the selection's `history`).

import type { CheckinEntry } from "./checkins.ts";
import { IMPORTS_DIR_NAME } from "./imports-area.ts";
import type { RulesObservation } from "./rules-manifest.ts";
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

const dateOf = (iso: string) => /^\d{4}-\d{2}-\d{2}/.exec(iso)?.[0];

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
  const date = dateOf(diagnosis.generatedAt);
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

// --- Bot check-ins -------------------------------------------------------------

const newestFirst = (a: CheckinEntry, b: CheckinEntry) =>
  a.diagnosis.generatedAt < b.diagnosis.generatedAt
    ? 1
    : a.diagnosis.generatedAt > b.diagnosis.generatedAt
      ? -1
      : 0;

/** The ledger's check-ins by project, each newest first; projects ordered by their newest check-in. */
export function checkinProjects(
  ledger: readonly CheckinEntry[],
): CheckinEntry[][] {
  const by = new Map<string, CheckinEntry[]>();
  for (const e of ledger) {
    const list = by.get(e.projectKey) ?? [];
    if (!list.some((x) => x.id === e.id)) list.push(e);
    by.set(e.projectKey, list);
  }
  return [...by.values()]
    .map((l) => l.sort(newestFirst))
    .sort((a, b) => newestFirst(a[0]!, b[0]!));
}

/** The pulldown label of a check-in: "<project name> · Bot check-in · YYYY-MM-DD". */
export function checkinLabel(e: CheckinEntry): string {
  const date = dateOf(e.diagnosis.generatedAt);
  return `${e.diagnosis.targetName} · Bot check-in${date ? ` · ${date}` : ""}`;
}

// --- Rules since observation start (Issue #121) --------------------------------

/** At most this many files are named in the rules line; the rest are "and N more". */
export const RULES_LINE_MAX_FILES = 3;

/**
 * The one factual line about a project's rule files, from its rules
 * observation (derived in core over the whole inbox). It names the
 * observation start, because nothing is claimed about the time before it;
 * dates are the check-ins where a change was first seen, not when it was
 * made. Latest event per file, newest first, at most RULES_LINE_MAX_FILES
 * files; the rule-file count of the last compared check-in; and what the
 * observation could not see. File names only, never a hash.
 */
export function rulesSinceLine(o: RulesObservation): string {
  const day = (iso: string) => iso.slice(0, 10);
  const latest = new Map<string, RulesObservation["events"][number]>();
  for (const e of o.events) latest.set(e.path, e);
  const files = [...latest.values()].sort((a, b) =>
    a.seenAt < b.seenAt
      ? 1
      : a.seenAt > b.seenAt
        ? -1
        : a.path < b.path
          ? -1
          : a.path > b.path
            ? 1
            : 0,
  );
  const named = files
    .slice(0, RULES_LINE_MAX_FILES)
    .map(
      (e) =>
        `${e.path} ${e.change} (first seen in the ${day(e.seenAt)} check-in)`,
    );
  const more = files.length - named.length;
  const body =
    named.length === 0
      ? "no differences between check-ins"
      : [...named, ...(more > 0 ? [`and ${more} more`] : [])].join("; ");
  const parts = [
    `Rules since observation start (${day(o.observedSince)}): ${body}.`,
    `Rule files in the ${day(o.lastAt)} check-in: ${o.ruleFiles}.`,
  ];
  if (o.eventsOmitted > 0)
    parts.push(`${o.eventsOmitted} older change(s) not listed.`);
  if (o.definitionChangedAt !== null)
    parts.push(
      `The rule-file definition changed in the ${day(o.definitionChangedAt)} check-in; later check-ins are not compared.`,
    );
  if (o.incomplete)
    parts.push(
      "Incomplete: some rule files could not be read, were over the cap, or older check-ins were not read, so not every change is shown.",
    );
  return parts.join(" ");
}

// --- The options -----------------------------------------------------------------

export interface RecordedOption {
  value: string;
  label: string;
  group: "dataset" | "import" | "checkin";
}

/**
 * Every option of the pulldown: the built-in datasets first, then the imported
 * result, then the newest Bot check-in of each project in the ledger.
 */
export function recordedOptions(
  datasets: readonly { id: string; tabLabel: string }[],
  s: LiveState,
  ledger: readonly CheckinEntry[] = [],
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
    ...checkinProjects(ledger).map((l) => ({
      value: l[0]!.id,
      label: checkinLabel(l[0]!),
      group: "checkin" as const,
    })),
  ];
}

export type RecordedSelection<D> =
  | { kind: "live" }
  | { kind: "dataset"; dataset: D }
  | { kind: "import"; entry: RecordedImport }
  | {
      kind: "checkin";
      /** The check-in shown (the newest of its project, or an older one picked from the history). */
      entry: CheckinEntry;
      /** Every check-in of the same project in the ledger, newest first. */
      history: CheckinEntry[];
    };

/**
 * What the page shows for selection `id`: the Live session, a built-in
 * dataset, an imported project's recorded result, or a Bot check-in (any one
 * the ledger holds, also an older one reached from the project's history). An
 * id that is no longer an option (its live entry was discarded or replaced,
 * its check-ins were dropped) falls back to the first built-in dataset.
 */
export function resolveSelection<D extends { id: string }>(
  id: string,
  datasets: readonly D[],
  s: LiveState,
  ledger: readonly CheckinEntry[] = [],
): RecordedSelection<D> {
  if (id === LIVE_ENTRY_ID) return { kind: "live" };
  const entry = recordedImports(s).find((r) => r.id === id);
  if (entry) return { kind: "import", entry };
  for (const history of checkinProjects(ledger)) {
    const c = history.find((e) => e.id === id);
    if (c) return { kind: "checkin", entry: c, history };
  }
  return {
    kind: "dataset",
    dataset: datasets.find((d) => d.id === id) ?? datasets[0]!,
  };
}

/**
 * The pulldown's value: the shown recorded result, or "" (its placeholder) on
 * the Live session. An older check-in shows its project's option (the newest).
 */
export function pulldownValue<D extends { id: string }>(
  sel: RecordedSelection<D>,
): string {
  switch (sel.kind) {
    case "live":
      return "";
    case "dataset":
      return sel.dataset.id;
    case "import":
      return sel.entry.id;
    case "checkin":
      return sel.history[0]!.id;
  }
}
