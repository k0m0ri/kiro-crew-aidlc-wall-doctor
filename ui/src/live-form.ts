// The Live session form's derived values and choices (Issue #110): the copy
// directory generated per run, the patient candidates (imported projects, the
// Bot's watched projects, recently used patients) and the Wall Doctor checkout
// read from the app's own install record. No React here (tested in node).
//
// Nothing derived here is hidden or sent on its own: every value lands in the
// form, the form shows it before the session starts, and the session's prompt
// and approval cards pin exactly what the form shows.

import { IMPORTS_DIR_NAME } from "./imports-area.ts";
import { targetName } from "./live-treatment.ts";

const SAFE_PATH = /^\/[A-Za-z0-9._/-]+$/;

/** An absolute path the Live panel accepts (validateConfig's character rule). */
export function isSafePath(p: string): boolean {
  return SAFE_PATH.test(p) && !p.split("/").includes("..");
}

function norm(p: string): string {
  return p.length > 1 ? p.replace(/\/+$/, "") : p;
}

// --- Home directory on the Crew host ------------------------------------------

/** Where a home directory was read from (shown next to the paths derived from it). */
export type HomeSource = "imports-area" | "checkout";

export interface DerivedHome {
  home: string;
  source: HomeSource;
}

/** Directory under the home that holds Wall Doctor's per-user state (core/import.ts). */
export const STATE_DIR_NAME = ".wall-doctor";

/**
 * The home directory from the imports area a listing or an import printed.
 * Only the default area (`<home>/.wall-doctor/wall-doctor-imports`, resolved by
 * the CLI with `os.homedir()`) says where the home is; an area moved with
 * WALL_DOCTOR_IMPORTS_DIR says nothing.
 */
export function homeFromImportsArea(area: string | undefined): string | null {
  if (!area || !isSafePath(area)) return null;
  const suffix = `/${STATE_DIR_NAME}/${IMPORTS_DIR_NAME}`;
  const a = norm(area);
  if (!a.endsWith(suffix)) return null;
  const home = a.slice(0, -suffix.length);
  return home.length > 1 ? home : null;
}

/** The home directory a path sits in, for the usual Linux and macOS layouts only. */
export function homeFromPath(path: string): string | null {
  if (!isSafePath(path)) return null;
  const m = /^(\/home\/[^/]+|\/Users\/[^/]+|\/root)(?:\/|$)/.exec(norm(path));
  return m ? m[1]! : null;
}

/** The imports area's home first (the CLI resolved it), else the checkout's. */
export function deriveHome(
  area: string | undefined,
  appDir: string,
): DerivedHome | null {
  const fromArea = homeFromImportsArea(area);
  if (fromArea) return { home: fromArea, source: "imports-area" };
  const fromCheckout = homeFromPath(appDir.trim());
  return fromCheckout ? { home: fromCheckout, source: "checkout" } : null;
}

export const HOME_SOURCE_LABEL: Record<HomeSource, string> = {
  "imports-area": "the imports area the last listing reported",
  checkout: "the Wall Doctor checkout path",
};

// --- Copy directory -------------------------------------------------------------

/** Where generated copies go, under the home: `~/.wall-doctor/copies`. */
export const COPIES_DIR = `${STATE_DIR_NAME}/copies`;

/** UTC `YYYYMMDD-HHMMSS` plus 4 hex digits, so two runs in one second still differ. */
export function runStamp(at: Date, rand: () => number = Math.random): string {
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  const date = `${at.getUTCFullYear()}${p(at.getUTCMonth() + 1)}${p(at.getUTCDate())}`;
  const time = `${p(at.getUTCHours())}${p(at.getUTCMinutes())}${p(at.getUTCSeconds())}`;
  const hex = Math.floor(rand() * 0x10000)
    .toString(16)
    .padStart(4, "0")
    .slice(-4);
  return `${date}-${time}-${hex}`;
}

/** The patient's last path segment, reduced to the characters a path may hold. */
export function copyNameFor(target: string): string {
  const name = targetName(target.trim())
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^[.-]+/, "");
  return name || "patient";
}

export type CopyDirView =
  { ok: true; path: string; home: DerivedHome } | { ok: false; reason: string };

/**
 * The copy directory generated for one run: `<home>/.wall-doctor/copies/<patient>-<stamp>`.
 * The stamp is made once per run by the caller, so the path stays the same
 * from the moment it is shown until the session that pins it starts. The treat
 * CLI still refuses a copy directory that exists and is not empty.
 */
export function generatedCopyDir(
  target: string,
  home: DerivedHome | null,
  stamp: string,
): CopyDirView {
  if (!target.trim())
    return { ok: false, reason: "Choose the patient repo first." };
  if (!home)
    return {
      ok: false,
      reason:
        "The home directory on the Crew host is not known yet: load the imported projects (the listing reports it) or enter a Wall Doctor checkout under /home/<user>, /Users/<user> or /root. Or enter a copy directory yourself.",
    };
  const path = `${home.home}/${COPIES_DIR}/${copyNameFor(target)}-${stamp}`;
  if (!isSafePath(path))
    return { ok: false, reason: "The generated path is not usable." };
  return { ok: true, path, home };
}

/** The copy directory the session uses: the override when one is typed, else the generated one. */
export function effectiveCopyDir(override: string, view: CopyDirView): string {
  const o = override.trim();
  if (o) return o;
  return view.ok ? view.path : "";
}

// --- Patient candidates -----------------------------------------------------------

/**
 * Projects the wall-doctor Bot watches, as clones next to the Wall Doctor
 * checkout on the Crew host (siblings of the app repository root).
 */
export const WATCHED_SIBLING_PROJECTS = ["dead-memo-cli", "dead-link-cli"];
/** The healthy control inside the Wall Doctor checkout. */
export const WATCHED_FIXTURES = ["healthy-mini"];

export type CandidateGroup = "imported" | "watched" | "recent";

export const CANDIDATE_GROUP_LABEL: Record<CandidateGroup, string> = {
  imported: "Imported projects",
  watched: "Watched by the Bot (expected locations, not checked on the host)",
  recent: "Recently used on this page",
};

export interface PatientCandidate {
  group: CandidateGroup;
  name: string;
  path: string;
}

/**
 * The patient repos the pulldown offers, in this order: imported projects,
 * the Bot's watched projects, recently used patients. A path is listed once,
 * in the first group that has it; paths the panel would refuse are left out.
 */
export function patientCandidates(input: {
  imported: { name: string; path: string }[];
  appDir: string;
  recent: string[];
}): PatientCandidate[] {
  const out: PatientCandidate[] = [];
  const seen = new Set<string>();
  const add = (group: CandidateGroup, name: string, path: string) => {
    const p = norm(path.trim());
    if (!isSafePath(p) || seen.has(p)) return;
    seen.add(p);
    out.push({ group, name, path: p });
  };
  for (const p of input.imported) add("imported", p.name, p.path);
  const appDir = norm(input.appDir.trim());
  if (isSafePath(appDir)) {
    const parent = appDir.slice(0, appDir.lastIndexOf("/"));
    if (parent)
      for (const n of WATCHED_SIBLING_PROJECTS)
        add("watched", n, `${parent}/${n}`);
    for (const n of WATCHED_FIXTURES)
      add("watched", `${n} (fixture)`, `${appDir}/fixtures/${n}`);
  }
  for (const p of input.recent) add("recent", targetName(p), p);
  return out;
}

/** The pulldown value for the Patient repo field: its candidate's path, or "" (typed by hand). */
export function selectedCandidate(
  candidates: PatientCandidate[],
  target: string,
): string {
  const t = norm(target.trim());
  return candidates.some((c) => c.path === t) ? t : "";
}

// --- Recently used patients ---------------------------------------------------------

export const RECENT_STORE_KEY =
  "kiro-crew-aidlc-wall-doctor.recent-patients.v1";
/** How many recent patients are kept (oldest dropped first). */
export const RECENT_MAX = 8;

/** A stored list; anything that is not a list of usable paths is dropped. */
export function parseRecent(raw: unknown): string[] {
  if (typeof raw !== "string") return [];
  try {
    const j: unknown = JSON.parse(raw);
    if (!Array.isArray(j)) return [];
    const out: string[] = [];
    for (const v of j) {
      if (typeof v !== "string" || v.length > 4096) continue;
      const p = norm(v);
      if (isSafePath(p) && !out.includes(p)) out.push(p);
    }
    return out.slice(0, RECENT_MAX);
  } catch {
    return [];
  }
}

/** `path` moved to the front (newest first), capped at RECENT_MAX. */
export function withRecent(list: string[], path: string): string[] {
  const p = norm(path.trim());
  if (!isSafePath(p)) return list.slice(0, RECENT_MAX);
  return [p, ...list.filter((x) => x !== p)].slice(0, RECENT_MAX);
}

export interface RecentStore {
  load(): string[];
  /** Records a patient a session was started for; returns the new list. */
  add(path: string): string[];
}

/** A recent-patients list over Web Storage; every failure degrades to "nothing kept". */
export function storageRecentStore(
  storage: Pick<Storage, "getItem" | "setItem"> | null,
  key = RECENT_STORE_KEY,
): RecentStore {
  const load = () => {
    try {
      return storage ? parseRecent(storage.getItem(key)) : [];
    } catch {
      return [];
    }
  };
  return {
    load,
    add(path) {
      const next = withRecent(load(), path);
      try {
        storage?.setItem(key, JSON.stringify(next));
      } catch {
        // storage full or blocked: the list lives for this mount only
      }
      return next;
    },
  };
}

// --- Wall Doctor checkout from the app's install record ------------------------------

/** Must match app.json `name`. */
export const APP_NAME = "kiro-crew-aidlc-wall-doctor";
/** The app's own install record on the Gateway (app.json declares exactly this path). */
export const APP_RECORD_PATH = `/api/apps/${APP_NAME}`;

export type CheckoutDetection =
  | { status: "checking" }
  | { status: "found"; path: string }
  | { status: "unavailable"; reason: string };

/**
 * The checkout the app was installed from, read from its install record
 * (`GET /api/apps/<name>`). Crew copies an installed app to
 * `~/.kiro/crew/apps/<name>/` and records the folder it was installed from as
 * `source` with `origin: "local"`. Only that case names a checkout; a registry
 * or marketplace install records no usable folder.
 */
export function checkoutFromAppRecord(
  record: unknown,
): { path: string } | { reason: string } {
  if (!record || typeof record !== "object" || Array.isArray(record))
    return { reason: "the install record could not be read" };
  const r = record as Record<string, unknown>;
  if (r.name !== undefined && r.name !== APP_NAME)
    return { reason: "the install record names another app" };
  if (r.origin !== "local")
    return {
      reason: `the app was not installed from a local folder (origin: ${typeof r.origin === "string" && r.origin ? r.origin : "not given"})`,
    };
  const source = typeof r.source === "string" ? norm(r.source.trim()) : "";
  if (!isSafePath(source))
    return {
      reason: "the install record names no usable folder as its source",
    };
  return { path: source };
}

/** Reads the install record through `get`; any failure is reported, never guessed around. */
export async function detectCheckout(
  get: ((path: string) => Promise<unknown>) | null,
): Promise<CheckoutDetection> {
  if (!get) return { status: "unavailable", reason: "no Gateway client" };
  let record: unknown;
  try {
    record = await get(APP_RECORD_PATH);
  } catch (e) {
    return {
      status: "unavailable",
      reason: `the install record could not be read (${e instanceof Error ? e.message : String(e)})`,
    };
  }
  const r = checkoutFromAppRecord(record);
  return "path" in r
    ? { status: "found", path: r.path }
    : { status: "unavailable", reason: r.reason };
}
