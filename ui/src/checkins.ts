// Bot check-in results in the dashboard ledger (Issue #113; built in step 1
// part A, adopted into the page by bot-watch.ts).
//
// The wall-doctor Bot's worker writes one record per watched project to the
// check-in inbox on the Crew host (`npm run record-checkin`). The page reads
// the inbox through the pinned, read-only
// `npm run list-checkins -- --page P --nonce N`, one page per run (see
// watch.ts for the command pin and bot-watch.ts for the page sequence), and keeps what it adopted in a validated
// cache, `kiro-crew-aidlc-wall-doctor.ledger.v1`, so the entries render on
// mount before any listing. The inbox files stay the source of truth.
//
// Adoption is data intake only: no record string ever becomes a command, an
// approval, a session start or a path the panel runs. This module therefore
// imports no command classifier, and its entries carry no command fields.
// Records are parsed with the same strict validator as the live diagnosis
// line (parseDiagnosisLine); anything else is dropped and counted.
// No React here (tested in node).
import { isToolOutputRow, rowTexts, type HistoryRow } from "./gateway.ts";
import { PROJECT_KEY } from "./imports-area.ts";
import {
  DIAGNOSIS_MARKER,
  DIAGNOSIS_SCHEMA,
  parseDiagnosisLine,
  type LiveDiagnosis,
} from "./live-treatment.ts";
import {
  isRulesManifest,
  parseRulesObservations,
  type RulesObservation,
} from "./rules-manifest.ts";
import { parseExperiments, type ExperimentObservation } from "./experiments.ts";
import { parseProbes, type ProbeEntry } from "./probes.ts";

/** Must match core/checkin.ts CHECKIN_SCHEMA / CHECKIN_SOURCE / CHECKIN_LIST_* and wall-doctor-home.ts CHECKINS_DIR_NAME. */
export const CHECKIN_SCHEMA = "wall-doctor/checkin@1";
export const CHECKIN_SOURCE = "bot-checkin";
export const CHECKIN_LIST_MARKER = "WALL_DOCTOR_CHECKIN_LIST";
export const CHECKIN_LIST_FAILED_MARKER = "WALL_DOCTOR_CHECKIN_LIST_FAILED";
export const CHECKIN_LIST_SCHEMA = "wall-doctor/checkin-list@3";
export const CHECKINS_DIR_NAME = "checkins";

/** Slot name prefix of a check-in listing session (`wall-doctor-checkins-list-<ms>`). */
export const CHECKIN_LIST_SLOT_PREFIX = "wall-doctor-checkins-list-";

/** localStorage key of the adopted Bot check-in entries (the cache; the inbox is the source of truth). */
export const LEDGER_STORE_KEY = "kiro-crew-aidlc-wall-doctor.ledger.v1";
/** The cache keeps at most this many entries per project, and this many in total (newest first). */
export const LEDGER_MAX_PER_PROJECT = 20;
export const LEDGER_MAX = 200;

const SAFE_PATH = /^\/[A-Za-z0-9._/-]+$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const isIso = (v: unknown): v is string => {
  if (typeof v !== "string" || !ISO.test(v)) return false;
  const d = new Date(v);
  return !Number.isNaN(d.getTime()) && d.toISOString() === v;
};
const obj = (v: unknown): Record<string, unknown> | undefined =>
  v !== null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : undefined;
const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0;

/** One adopted Bot check-in, as the ledger shows it. */
export interface CheckinEntry {
  /** checkinEntryId(projectKey, diagnosis.generatedAt). */
  id: string;
  source: typeof CHECKIN_SOURCE;
  projectKey: string;
  recordedAt: string;
  diagnosis: LiveDiagnosis;
}

/** Entry id and dedup key: adopting the same id again is a no-op. */
export function checkinEntryId(
  projectKey: string,
  generatedAt: string,
): string {
  return `checkin:${projectKey}:${generatedAt}`;
}

/**
 * A wall-doctor/checkin@1 record as an entry, or null unless it matches
 * exactly: the five record fields, or six where the sixth is a `rules`
 * manifest that isRulesManifest accepts (Issue #121); a valid project key and
 * timestamps; and a diagnosis that parseDiagnosisLine accepts. The entry
 * never carries the manifest.
 */
export function parseCheckinRecord(v: unknown): CheckinEntry | null {
  const r = obj(v);
  if (!r) return null;
  const hasRules = Object.hasOwn(r, "rules");
  if (
    Object.keys(r).length !== (hasRules ? 6 : 5) ||
    (hasRules && !isRulesManifest(r.rules)) ||
    r.schema !== CHECKIN_SCHEMA ||
    r.source !== CHECKIN_SOURCE ||
    typeof r.projectKey !== "string" ||
    !PROJECT_KEY.test(r.projectKey) ||
    !isIso(r.recordedAt) ||
    !obj(r.diagnosis)
  )
    return null;
  // The record carries exactly the WALL_DOCTOR_DIAGNOSIS JSON: validate it as
  // that line, with the same strict parser.
  const diagnosis = parseDiagnosisLine(
    `${DIAGNOSIS_MARKER} ${JSON.stringify(r.diagnosis)}`,
  );
  if (!diagnosis || !isIso(diagnosis.generatedAt)) return null;
  return {
    id: checkinEntryId(r.projectKey, diagnosis.generatedAt),
    source: CHECKIN_SOURCE,
    projectKey: r.projectKey,
    recordedAt: r.recordedAt,
    diagnosis,
  };
}

/** The record an entry came from (what the cache stores; re-validated on load). */
export function recordOf(e: CheckinEntry): Record<string, unknown> {
  return {
    schema: CHECKIN_SCHEMA,
    source: e.source,
    projectKey: e.projectKey,
    recordedAt: e.recordedAt,
    diagnosis: { schema: DIAGNOSIS_SCHEMA, ...e.diagnosis },
  };
}

// --- Listing lines -----------------------------------------------------------

/** Upper bound of `part.of` the page accepts (core emits one part per few records). */
export const CHECKIN_LIST_MAX_PARTS = 10_000;
/** Upper bound of `page.of`; must match core/checkin.ts CHECKIN_LIST_MAX_PAGES. */
export const CHECKIN_LIST_MAX_PAGES = 1000;
/** core/checkin.ts checkinListingId: 16 hex characters. */
const LISTING_ID = /^[0-9a-f]{16}$/;

export interface CheckinList {
  area: string;
  /** False when the inbox does not exist yet. */
  exists: boolean;
  /** Valid entries, deduplicated, newest first. */
  entries: CheckinEntry[];
  /** What the CLI skipped on the host. */
  skipped: { invalid: number; symlink: number; oversized: number };
  /** Records the CLI left out by its per-project cap. */
  omitted: number;
  /** Records in the listing that this parser refused (tampered or malformed). */
  dropped: number;
  /** One rules observation per project (Issue #121). */
  rules: RulesObservation[];
  /** One entry per frozen experiment, judged in core (Issue #51). */
  experiments: ExperimentObservation[];
  /** One entry per probe task, outcomes derived in core (Issue #51, S3a). */
  probes: ProbeEntry[];
  /** How many lines (parts) the CLI printed for this listing (Issue #160). */
  parts: number;
  /**
   * Parts that were not found or did not parse (a line cut in the history
   * read, or a page never read, Issue #160). Above 0, the listing is
   * incomplete: what it holds is valid, but projects or counts may be missing.
   */
  missingParts: number;
  /** How many pages (runs) the listing has. */
  pages: number;
  /** Pages of which not one part was read (their parts are in missingParts). */
  missingPages: number;
}

/** One listing line: one part of a CheckinList (core/checkin.ts checkinListPages). */
export interface CheckinListPart extends Omit<
  CheckinList,
  "parts" | "missingParts" | "pages" | "missingPages"
> {
  index: number;
  of: number;
  /** null for part 0 (the inbox counts); else the one project of its items. */
  project: string | null;
  /** The listing's identity (core checkinListingId): equal on every page of one listing. */
  listing: string;
  /** The page (run) the part is on, and how many pages the listing has. */
  page: number;
  pages: number;
}

export type CheckinListLine =
  | { ok: true; nonce: string; part: CheckinListPart }
  | { ok: false; nonce: string; error: string };

const byNewest = (a: CheckinEntry, b: CheckinEntry) =>
  a.diagnosis.generatedAt < b.diagnosis.generatedAt
    ? 1
    : a.diagnosis.generatedAt > b.diagnosis.generatedAt
      ? -1
      : a.projectKey < b.projectKey
        ? -1
        : a.projectKey > b.projectKey
          ? 1
          : 0;

/**
 * Parse one listing line (one part). The marker must start the line and the
 * rest must be one JSON object with the exact envelope: schema, nonce,
 * `listing` (16 hex), `page` ({index, of}), `part` ({index, of, project}),
 * an absolute `.../checkins` area, counts, and
 * `rules`, `experiments` and `probes` that must each validate strictly as a
 * whole. Part 0 has no project and no items; any other part has zero counts
 * and items of its project only (a rules observation, experiment or probe
 * task of another project rejects the line). A record that fails
 * parseCheckinRecord, or names another project, is dropped and counted; it
 * never voids the other records.
 */
export function parseCheckinListLine(line: string): CheckinListLine | null {
  const t = line.trim();
  for (const [marker, failed] of [
    [CHECKIN_LIST_FAILED_MARKER, true],
    [CHECKIN_LIST_MARKER, false],
  ] as const) {
    if (!t.startsWith(`${marker} {`)) continue;
    let j: Record<string, unknown> | undefined;
    try {
      j = obj(JSON.parse(t.slice(marker.length + 1)));
    } catch {
      return null;
    }
    if (!j || j.schema !== CHECKIN_LIST_SCHEMA || typeof j.nonce !== "string")
      return null;
    if (failed)
      return typeof j.error === "string"
        ? { ok: false, nonce: j.nonce, error: j.error }
        : null;
    const part = obj(j.part);
    const page = obj(j.page);
    if (
      typeof j.listing !== "string" ||
      !LISTING_ID.test(j.listing) ||
      !page ||
      Object.keys(page).length !== 2 ||
      !isCount(page.index) ||
      !isCount(page.of) ||
      page.of < 1 ||
      page.of > CHECKIN_LIST_MAX_PAGES ||
      page.index >= page.of ||
      !part ||
      Object.keys(part).length !== 3 ||
      !isCount(part.index) ||
      !isCount(part.of) ||
      part.of < 1 ||
      part.of > CHECKIN_LIST_MAX_PARTS ||
      part.index >= part.of ||
      // Every page holds at least one part, consecutive; part 0 is on page 0.
      page.of > part.of ||
      page.index > part.index ||
      (part.index === 0 && page.index !== 0) ||
      (part.index === 0
        ? part.project !== null
        : typeof part.project !== "string" || !PROJECT_KEY.test(part.project))
    )
      return null;
    const project = part.project as string | null;
    const s = obj(j.skipped);
    if (
      typeof j.area !== "string" ||
      !SAFE_PATH.test(j.area) ||
      j.area.split("/").includes("..") ||
      j.area.split("/").pop() !== CHECKINS_DIR_NAME ||
      typeof j.exists !== "boolean" ||
      !Array.isArray(j.entries) ||
      !s ||
      !isCount(s.invalid) ||
      !isCount(s.symlink) ||
      !isCount(s.oversized) ||
      !isCount(j.omitted) ||
      (!j.exists && j.entries.length > 0)
    )
      return null;
    const rules = parseRulesObservations(j.rules);
    if (!rules || (!j.exists && rules.length > 0)) return null;
    // Experiments live outside the inbox: they may be listed before it exists.
    const experiments = parseExperiments(j.experiments);
    if (!experiments) return null;
    // Probe tasks live outside the inbox too; their own array, never inside an experiment.
    const probes = parseProbes(j.probes);
    if (!probes) return null;
    if (project === null) {
      // The inbox part: the counts, no items.
      if (
        (j.entries as unknown[]).length +
          rules.length +
          experiments.length +
          probes.length >
        0
      )
        return null;
    } else if (
      s.invalid + s.symlink + s.oversized + j.omitted > 0 ||
      [...rules, ...experiments, ...probes].some(
        (x) => x.projectKey !== project,
      )
    )
      return null;
    const seen = new Map<string, CheckinEntry>();
    let dropped = 0;
    for (const raw of j.entries as unknown[]) {
      const e = parseCheckinRecord(raw);
      if (!e || e.projectKey !== project) dropped++;
      else if (!seen.has(e.id)) seen.set(e.id, e);
    }
    return {
      ok: true,
      nonce: j.nonce,
      part: {
        index: part.index,
        of: part.of,
        project,
        listing: j.listing,
        page: page.index,
        pages: page.of,
        area: j.area,
        exists: j.exists,
        entries: [...seen.values()].sort(byNewest),
        skipped: {
          invalid: s.invalid,
          symlink: s.symlink,
          oversized: s.oversized,
        },
        omitted: j.omitted,
        dropped,
        rules,
        experiments,
        probes,
      },
    };
  }
  return null;
}

/**
 * One listing from its parts (Issue #160), from one page or from several
 * page runs, or null when they conflict. The parts must be distinct by
 * content (the caller drops exact repeats of a line). They conflict when
 * they disagree on `listing`, `pages`, `area`, `exists` or `of`, when
 * two of them claim the same index, when the same record id comes with
 * different content, or when the union holds two rules observations of one
 * project, or the same experiment or probe task twice. Items are united,
 * counts summed; a part that is absent (cut, or on a page never read) is
 * only counted in `missingParts` (and its page in `missingPages` when no
 * part of that page was read) and never voids the others.
 */
export function assembleCheckinList(
  parts: readonly CheckinListPart[],
): CheckinList | null {
  const first = parts[0];
  if (!first) return null;
  const byIndex = new Map<number, CheckinListPart>();
  for (const p of parts) {
    if (
      p.listing !== first.listing ||
      p.pages !== first.pages ||
      p.area !== first.area ||
      p.exists !== first.exists ||
      p.of !== first.of ||
      byIndex.has(p.index)
    )
      return null;
    byIndex.set(p.index, p);
  }
  const ordered = [...byIndex.values()].sort((a, b) => a.index - b.index);
  const entries = new Map<string, CheckinEntry>();
  for (const p of ordered)
    for (const e of p.entries) {
      const had = entries.get(e.id);
      if (had && JSON.stringify(had) !== JSON.stringify(e)) return null;
      entries.set(e.id, e);
    }
  // The same whole-array validators as one line: one observation per
  // project, no experiment or probe task twice, the same caps.
  const rules = parseRulesObservations(ordered.flatMap((p) => p.rules));
  const experiments = parseExperiments(ordered.flatMap((p) => p.experiments));
  const probes = parseProbes(ordered.flatMap((p) => p.probes));
  if (!rules || !experiments || !probes) return null;
  const sum = (f: (p: CheckinListPart) => number) =>
    ordered.reduce((n, p) => n + f(p), 0);
  return {
    area: first.area,
    exists: first.exists,
    entries: [...entries.values()].sort(byNewest),
    skipped: {
      invalid: sum((p) => p.skipped.invalid),
      symlink: sum((p) => p.skipped.symlink),
      oversized: sum((p) => p.skipped.oversized),
    },
    omitted: sum((p) => p.omitted),
    dropped: sum((p) => p.dropped),
    rules,
    experiments,
    probes,
    parts: first.of,
    missingParts: first.of - ordered.length,
    pages: first.pages,
    missingPages: first.pages - new Set(ordered.map((p) => p.page)).size,
  };
}

/**
 * The listing in the tool-output rows of `rows` carrying `nonce`, assembled
 * from its parts. Rows that are not tool output are never read. Parts that
 * conflict (assembleCheckinList) return no list. A marker with no accepted
 * line sets `unrecognised`. Whether the session may be trusted at all
 * (approval, foreign commands) is pinnedResult's job in watch.ts, which
 * assembles the same way.
 */
export function checkinListFromRows(
  rows: HistoryRow[],
  nonce: string,
): {
  list?: CheckinList;
  error?: string;
  conflict?: boolean;
  unrecognised?: boolean;
} {
  const parts = new Map<string, CheckinListPart>();
  let error: string | undefined;
  let sawMarker = false;
  for (const r of rows) {
    if (!isToolOutputRow(r)) continue;
    for (const text of rowTexts(r))
      for (const line of text.split(/\r?\n/)) {
        // CHECKIN_LIST_FAILED_MARKER starts with CHECKIN_LIST_MARKER.
        if (line.includes(CHECKIN_LIST_MARKER)) sawMarker = true;
        const p = parseCheckinListLine(line);
        if (!p || p.nonce !== nonce) continue;
        if (p.ok) parts.set(JSON.stringify(p.part), p.part);
        else error ??= p.error;
      }
  }
  if (parts.size > 0) {
    const list = assembleCheckinList([...parts.values()]);
    return list ? { list } : { conflict: true };
  }
  if (error !== undefined) return { error };
  return sawMarker ? { unrecognised: true } : {};
}

// --- Ledger cache ------------------------------------------------------------

/**
 * Merge newly listed entries into the ledger. An id already in the ledger is
 * kept as it is (adopting it again is a no-op). The result is newest first,
 * capped per project and in total.
 */
export function adoptCheckins(
  current: readonly CheckinEntry[],
  incoming: readonly CheckinEntry[],
): { entries: CheckinEntry[]; added: number } {
  const byId = new Map(current.map((e) => [e.id, e]));
  const fresh = new Set<string>();
  for (const e of incoming)
    if (!byId.has(e.id)) {
      byId.set(e.id, e);
      fresh.add(e.id);
    }
  const perProject = new Map<string, number>();
  const entries: CheckinEntry[] = [];
  for (const e of [...byId.values()].sort(byNewest)) {
    const n = perProject.get(e.projectKey) ?? 0;
    if (n >= LEDGER_MAX_PER_PROJECT || entries.length >= LEDGER_MAX) continue;
    perProject.set(e.projectKey, n + 1);
    entries.push(e);
  }
  // Only new entries that survived the caps count as added.
  const added = entries.filter((e) => fresh.has(e.id)).length;
  return { entries, added };
}

/**
 * A cache without a project's items (after the project was deleted): the
 * ledger's entries, or the rules observations.
 */
export function dropProject<T extends { projectKey: string }>(
  items: readonly T[],
  projectKey: string,
): T[] {
  return items.filter((e) => e.projectKey !== projectKey);
}

export interface LedgerStore {
  /** The cached entries, each re-validated (anything invalid is dropped). */
  load(): CheckinEntry[];
  save(entries: readonly CheckinEntry[]): void;
  clear(): void;
}

/** Validate a stored cache value; invalid entries are dropped, a malformed value is empty. */
export function parseLedger(raw: unknown): CheckinEntry[] {
  if (typeof raw !== "string") return [];
  try {
    const o = obj(JSON.parse(raw));
    if (!o || o.v !== 1 || !Array.isArray(o.entries)) return [];
    const out: CheckinEntry[] = [];
    for (const r of o.entries as unknown[]) {
      const e = parseCheckinRecord(r);
      if (e && !out.some((x) => x.id === e.id)) out.push(e);
    }
    return adoptCheckins([], out).entries;
  } catch {
    return [];
  }
}

const serialize = (entries: readonly CheckinEntry[]) =>
  JSON.stringify({ v: 1, entries: entries.map(recordOf) });

/** A store over a Web Storage object; every failure degrades to "nothing kept". */
export function storageLedgerStore(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null,
): LedgerStore {
  const attempt = <T>(fn: (s: NonNullable<typeof storage>) => T, or: T): T => {
    try {
      return storage ? fn(storage) : or;
    } catch {
      return or;
    }
  };
  return {
    load: () => attempt((s) => parseLedger(s.getItem(LEDGER_STORE_KEY)), []),
    save: (entries) =>
      attempt(
        (s) => s.setItem(LEDGER_STORE_KEY, serialize(entries)),
        undefined,
      ),
    clear: () => attempt((s) => s.removeItem(LEDGER_STORE_KEY), undefined),
  };
}

export const memoryLedgerStore = (): LedgerStore => {
  let raw: string | null = null;
  return {
    load: () => parseLedger(raw),
    save: (entries) => {
      raw = serialize(entries);
    },
    clear: () => {
      raw = null;
    },
  };
};
