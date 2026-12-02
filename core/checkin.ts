/**
 * The Bot check-in inbox, `~/.wall-doctor/checkins/` (Issue #113).
 *
 * Writer: `npm run record-checkin -- <target>`, which the wall-doctor Bot's
 * worker runs once per watched project at each weekly check-in. It runs the
 * same read-only adoption evaluation as the treat dry run and stores the
 * exact `wall-doctor/diagnosis-result@1` object that diagnosisResultLine()
 * prints, wrapped in a `wall-doctor/checkin@1` record:
 *
 *   checkins/<projectKey>/<generatedAt as YYYYMMDDTHHMMSSZ>.json
 *
 * A record is written on every run, also when nothing changed, so the
 * dashboard never depends on the Bot noticing a change. Since Issue #121 it
 * also carries the project's rules manifest (core/rules-manifest.ts) as an
 * optional sixth key, `rules`; records without it stay valid.
 *
 * Since Issue #51 (S1) the same run also writes one observation per frozen
 * experiment of a manual project (core/experiment.ts), as separate records
 * under `observations/`. The check-in record is unchanged by them, and their
 * failure never fails the check-in.
 *
 * Reader: `npm run list-checkins -- [--page <n>] [--nonce <hex>]` prints the
 * newest records per project as `WALL_DOCTOR_CHECKIN_LIST` lines for the
 * dashboard (one part per line, each under a byte budget, grouped into
 * pages of which one run prints one, Issue #160), plus
 * one rules observation per project derived from all its manifest-bearing
 * records (the listed records never carry the manifests), and one entry per
 * frozen experiment with its harness-change segments and their verdicts
 * (Issue #51).
 *
 * Safety:
 * - The target is only read. The inbox must not lie inside it.
 * - Every directory is created one level at a time with mode 0700 and must be
 *   a real directory owned by the current user (wall-doctor-home.ts).
 * - Records are created with exclusive create (`wx`, mode 0600): an existing
 *   file is never overwritten.
 * - The listing reads only inside the inbox, never follows a symlink, skips
 *   (and counts) files that are symlinks, oversized or not strictly valid,
 *   and caps the output per project.
 */
import {
  closeSync,
  fsyncSync,
  lstatSync,
  openSync,
  readdirSync,
  rmSync,
  statSync,
  unlinkSync,
  writeSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { isInside } from "./cli.ts";
import { runAdoptionEvaluation } from "./adoption.ts";
import type { AdoptionResult } from "./adoption.ts";
import {
  DIAGNOSIS_MARKER,
  DIAGNOSIS_SCHEMA,
  diagnosisResultLine,
} from "./treat-cli.ts";
import type { DiagnosisResultJson } from "./treat-cli.ts";
import { openRepo } from "./repo.ts";
import {
  MAX_RULES_HISTORY,
  captureRulesManifest,
  degradeRulesManifest,
  deriveRulesObservation,
  parseRulesManifest,
} from "./rules-manifest.ts";
import type { RulesManifest, RulesObservation } from "./rules-manifest.ts";
import { listExperiments, observeExperiments } from "./experiment.ts";
import { listProbes } from "./probe.ts";
import type { ProbeEntry } from "./probe.ts";
import type {
  CheckinChain,
  ExperimentObservation,
  ObserveResult,
} from "./experiment.ts";
import { PROJECT_KEY, WatchInputError, describeProject } from "./watch.ts";
import type { LocateOptions } from "./watch.ts";
import {
  CHECKINS_DIR_NAME,
  checkinsDir,
  childPath,
  ensureChildDir,
  ensureHome,
  exists,
  isIsoTimestamp,
  oneLine,
  readCapped,
  verifyPrivateDir,
  wallDoctorHome,
} from "./wall-doctor-home.ts";

export const CHECKIN_SCHEMA = "wall-doctor/checkin@1";
/** Where a record came from; the dashboard's own runs are "panel". */
export const CHECKIN_SOURCE = "bot-checkin";
/** Prefix of the one-line JSON listing the check-in records (read by the dashboard). */
export const CHECKIN_LIST_MARKER = "WALL_DOCTOR_CHECKIN_LIST";
/** Prefix of the one-line JSON printed when the inbox cannot be listed. */
export const CHECKIN_LIST_FAILED_MARKER = "WALL_DOCTOR_CHECKIN_LIST_FAILED";
/**
 * @2 (Issue #160): the listing is split into parts, one line each.
 * @3 (Issue #160 follow-up): the parts are grouped into pages, one page per
 * run (`--page N`), and every line names its page and the listing it belongs
 * to (checkinListPages). A device re-test showed the limit is per history
 * row (the whole tool output), so one run cannot carry the whole listing.
 */
export const CHECKIN_LIST_SCHEMA = "wall-doctor/checkin-list@3";
/**
 * Byte budget of one listing line (UTF-8, marker included). A line over it
 * holds a single item that cannot be split. On device a 9,372-character
 * single-line listing (6 records) was lost while one of 3 records was read
 * (Issue #160); a part stays under half the size of the lost line.
 */
export const CHECKIN_LIST_PART_BYTES = 4000;
/**
 * Byte budget of one page run's whole stdout (UTF-8): the page header plus
 * the page's part lines, each with its line feed. On device (2026-12-02) the
 * history row the panel reads kept summary + 4 part lines (about 8.6K
 * characters) and cut inside the 5th, so a row holds roughly 9-10K
 * characters; a page stays well under that. Bytes are never fewer than
 * characters, so a byte budget is also a character budget.
 */
export const CHECKIN_LIST_PAGE_BYTES = 6000;
/** Room kept on every page for its header line (checkinPageHeader), line feed included. */
export const CHECKIN_LIST_HEADER_BYTES = 400;
/** The listing has at most this many pages (the page accepts no more either). */
export const CHECKIN_LIST_MAX_PAGES = 1000;

/** Record file names: the diagnosis time to the second, UTC. */
export const CHECKIN_FILE = /^\d{8}T\d{6}Z\.json$/;
/** Larger record files are skipped (and counted). */
export const MAX_CHECKIN_BYTES = 256 * 1024;
/** The listing carries at most this many records per project, newest first. */
export const MAX_CHECKINS_PER_PROJECT = 5;
/** The listing reads at most this many project directories (sorted by key). */
export const MAX_CHECKIN_PROJECTS = 200;

const CHECKINS_NAME = /^checkins$/;

export interface CheckinRecord {
  schema: typeof CHECKIN_SCHEMA;
  source: typeof CHECKIN_SOURCE;
  /** Same key as the watch registry (core/watch.ts describeProject). */
  projectKey: string;
  /** When the record was written. */
  recordedAt: string;
  /** Exactly the JSON of the WALL_DOCTOR_DIAGNOSIS line. */
  diagnosis: DiagnosisResultJson;
  /** The rules manifest as of recording (Issue #121); absent in older records. */
  rules?: RulesManifest;
}

/** A record as the listing carries it: the five keys, never the manifest. */
export function withoutRules(r: CheckinRecord): CheckinRecord {
  return {
    schema: r.schema,
    source: r.source,
    projectKey: r.projectKey,
    recordedAt: r.recordedAt,
    diagnosis: r.diagnosis,
  };
}

/** `2026-11-23T00:00:05.123Z` -> `20261123T000005Z.json`. */
export function checkinFileName(generatedAt: string): string {
  if (!isIsoTimestamp(generatedAt))
    throw new Error(`not an ISO timestamp: ${generatedAt}`);
  return `${generatedAt.replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z")}.json`;
}

// ------------------------------------------------------------- validation

const VERDICT_KEYS = new Set([
  "adoptable",
  "conditional",
  "not-feasible",
  "undeterminable",
]);
const COUNT_KEYS = [
  "total",
  "auto",
  "human",
  "unconfirmedTarget",
  "unconfirmedTool",
] as const;
const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);
const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0;
const isStrs = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === "string");

/**
 * A diagnosis object, rebuilt from its known fields, or null unless it matches
 * wall-doctor/diagnosis-result@1 exactly (the same rule as the dashboard's
 * parseDiagnosisLine, plus a toISOString-shaped generatedAt).
 */
export function validateDiagnosis(v: unknown): DiagnosisResultJson | null {
  if (!isObj(v)) return null;
  const base = v.baseline;
  const c = v.counts;
  const byKind = v.barriersByKind;
  const aidlc = v.aidlc;
  if (
    v.schema !== DIAGNOSIS_SCHEMA ||
    typeof v.target !== "string" ||
    typeof v.targetName !== "string" ||
    typeof v.verdictKey !== "string" ||
    !VERDICT_KEYS.has(v.verdictKey) ||
    v.provisional !== true ||
    v.evaluation !== "static" ||
    !isObj(base) ||
    typeof base.version !== "string" ||
    typeof base.harness !== "string" ||
    !isObj(c) ||
    !COUNT_KEYS.every((k) => isCount(c[k])) ||
    !isObj(byKind) ||
    !Object.values(byKind).every(isCount) ||
    !Array.isArray(v.barriers) ||
    !Array.isArray(v.unconfirmedTarget) ||
    !isStrs(v.verdictReasons) ||
    !isObj(aidlc) ||
    typeof aidlc.present !== "boolean" ||
    !isStrs(aidlc.versions) ||
    !isIsoTimestamp(v.generatedAt)
  )
    return null;
  const barriers: DiagnosisResultJson["barriers"] = [];
  for (const b of v.barriers) {
    if (
      !isObj(b) ||
      typeof b.key !== "string" ||
      typeof b.id !== "string" ||
      typeof b.title !== "string" ||
      (b.asset !== undefined && typeof b.asset !== "string") ||
      (b.remediation !== "auto" && b.remediation !== "human")
    )
      return null;
    barriers.push({
      key: b.key,
      id: b.id,
      title: b.title,
      ...(typeof b.asset === "string" ? { asset: b.asset } : {}),
      remediation: b.remediation,
    } as DiagnosisResultJson["barriers"][number]);
  }
  const unconfirmed: DiagnosisResultJson["unconfirmedTarget"] = [];
  for (const u of v.unconfirmedTarget) {
    if (!isObj(u) || typeof u.message !== "string" || !isStrs(u.assets))
      return null;
    unconfirmed.push({ message: u.message, assets: [...u.assets] });
  }
  return {
    schema: DIAGNOSIS_SCHEMA,
    target: v.target,
    targetName: v.targetName,
    verdictKey: v.verdictKey as DiagnosisResultJson["verdictKey"],
    provisional: true,
    evaluation: "static",
    baseline: { version: base.version, harness: base.harness },
    counts: Object.fromEntries(
      COUNT_KEYS.map((k) => [k, c[k]]),
    ) as unknown as DiagnosisResultJson["counts"],
    barriersByKind: { ...(byKind as Record<string, number>) },
    barriers,
    unconfirmedTarget: unconfirmed,
    verdictReasons: [...v.verdictReasons],
    aidlc: { present: aidlc.present, versions: [...aidlc.versions] },
    generatedAt: v.generatedAt,
  };
}

/**
 * A check-in record, rebuilt from its known fields, or null unless it matches
 * wall-doctor/checkin@1 exactly: the five keys, or six where the sixth is
 * `rules` and parseRulesManifest accepts it.
 */
export function parseCheckinRecord(v: unknown): CheckinRecord | null {
  if (!isObj(v)) return null;
  const n = Object.keys(v).length;
  const hasRules = Object.hasOwn(v, "rules");
  if (n !== (hasRules ? 6 : 5)) return null;
  const rules = hasRules ? parseRulesManifest(v.rules) : undefined;
  if (rules === null) return null;
  if (
    v.schema !== CHECKIN_SCHEMA ||
    v.source !== CHECKIN_SOURCE ||
    typeof v.projectKey !== "string" ||
    !PROJECT_KEY.test(v.projectKey) ||
    !isIsoTimestamp(v.recordedAt)
  )
    return null;
  const diagnosis = validateDiagnosis(v.diagnosis);
  if (!diagnosis) return null;
  return {
    schema: CHECKIN_SCHEMA,
    source: CHECKIN_SOURCE,
    projectKey: v.projectKey,
    recordedAt: v.recordedAt,
    diagnosis,
    ...(rules ? { rules } : {}),
  };
}

// ------------------------------------------------------------------ record

export interface RecordOptions extends LocateOptions {
  now?: () => Date;
  /** The read-only adoption evaluation (tests inject one). */
  evaluate?: (
    target: string,
    now: Date,
  ) => { repoName: string; adoption: AdoptionResult };
  /** The rules manifest capture, read-only on the target (tests inject one). */
  captureRules?: (target: string) => RulesManifest;
  /** Per-file checker time cap of the experiment observations (tests shorten it). */
  checkerTimeoutMs?: number;
}

const captureFromTarget = (target: string) =>
  captureRulesManifest(openRepo(target));

export interface Recorded {
  record: CheckinRecord;
  /** Absolute path of the record file. */
  file: string;
  /**
   * The harness observations written next to the check-in, one outcome per
   * frozen experiment of the project (Issue #51). They are separate records:
   * the check-in record itself never carries them, and a failure here never
   * fails the check-in.
   */
  observations: ObserveResult;
}

/**
 * Evaluate `target` read-only and write one check-in record to the inbox.
 * Throws WatchInputError for a path that cannot be a patient, and an Error
 * when the evaluation fails or the record cannot be created (an existing
 * record for the same second is never overwritten).
 */
export function recordCheckin(
  input: string,
  opts: RecordOptions = {},
): Recorded {
  const target = resolve(input);
  try {
    if (!statSync(target).isDirectory()) throw new Error("not a directory");
  } catch {
    throw new WatchInputError(
      `target repo path is not a readable directory: ${target}`,
    );
  }
  const home = opts.home ?? wallDoctorHome();
  if (isInside(target, home))
    throw new WatchInputError(
      `the check-in inbox (${home}) must be outside the target repo (it is never modified)`,
    );
  const info = describeProject(target, opts);
  const clock = opts.now ?? (() => new Date());
  const now = clock();
  const ev = (opts.evaluate ?? runAdoptionEvaluation)(target, now);
  // The same line the treat dry run prints, read back: the record carries
  // exactly the live-entry shape.
  const line = diagnosisResultLine({
    target,
    targetName: ev.repoName,
    adoption: ev.adoption,
    generatedAt: now.toISOString(),
  });
  const diagnosis = JSON.parse(
    line.slice(DIAGNOSIS_MARKER.length + 1),
  ) as DiagnosisResultJson;
  // The rules manifest, right after the evaluation (report-only data: it can
  // never fail the check-in). A capture that throws leaves the key out, which
  // reads as "not recorded", never as "no rule files".
  let rules: RulesManifest | undefined;
  try {
    const m = (opts.captureRules ?? captureFromTarget)(target);
    rules = parseRulesManifest(m) ?? undefined;
  } catch {
    rules = undefined;
  }
  const recordedAt = clock().toISOString();
  const build = (r: RulesManifest | undefined): CheckinRecord => ({
    schema: CHECKIN_SCHEMA,
    source: CHECKIN_SOURCE,
    projectKey: info.projectKey,
    recordedAt,
    diagnosis,
    ...(r ? { rules: r } : {}),
  });
  const serialise = (r: CheckinRecord) => `${JSON.stringify(r, null, 2)}\n`;
  let record = build(rules);
  let text = serialise(record);
  // Over the cap with its manifest: keep the record, drop the entries.
  if (
    rules &&
    rules.files.length > 0 &&
    Buffer.byteLength(text, "utf8") > MAX_CHECKIN_BYTES
  ) {
    record = build(degradeRulesManifest(rules));
    text = serialise(record);
  }
  if (!parseCheckinRecord(record))
    throw new Error("the check-in record does not match its schema");
  // The listing skips anything over the cap, so such a record could never be
  // adopted: refuse it here, before anything is created.
  const size = Buffer.byteLength(text, "utf8");
  if (size > MAX_CHECKIN_BYTES)
    throw new Error(
      `the check-in record for ${info.projectKey} is ${size} bytes, over the ${MAX_CHECKIN_BYTES}-byte cap the listing accepts; nothing was written`,
    );

  const homeReal = ensureHome(home);
  const inbox = ensureChildDir(
    homeReal,
    CHECKINS_DIR_NAME,
    CHECKINS_NAME,
    "check-in inbox",
  );
  const dir = ensureChildDir(
    inbox,
    info.projectKey,
    PROJECT_KEY,
    "check-in project directory",
  );
  const file = childPath(
    dir,
    checkinFileName(diagnosis.generatedAt),
    CHECKIN_FILE,
  );
  let fd: number;
  try {
    fd = openSync(file, "wx", 0o600);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "EEXIST")
      throw new Error(
        `a check-in record for ${info.projectKey} at this second already exists; nothing was overwritten: ${file}`,
      );
    throw e;
  }
  try {
    try {
      writeSync(fd, text);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
  } catch (e) {
    rmSync(file, { force: true });
    throw e;
  }
  // The check-in is complete here. Observing the project's frozen experiments
  // comes after it and can only add or leave out observation records.
  let observations: ObserveResult;
  try {
    observations = observeExperiments(info, diagnosis.generatedAt, {
      home,
      timeoutMs: opts.checkerTimeoutMs,
    });
  } catch (e) {
    observations = {
      outcomes: [],
      error: e instanceof Error ? e.message : String(e),
    };
  }
  return { record, file, observations };
}

// -------------------------------------------------------------------- list

export interface CheckinSkips {
  /** Wrong name, not a regular file or directory, unreadable, or not strictly valid. */
  invalid: number;
  symlink: number;
  oversized: number;
}

export interface CheckinList {
  /** Real path of the inbox, or the configured path when it does not exist. */
  area: string;
  exists: boolean;
  /** Valid records: by projectKey, then newest first; never with their manifest. */
  entries: CheckinRecord[];
  skipped: CheckinSkips;
  /** Records (and projects' records) left out by the caps, not read. */
  omitted: number;
  /** One rules observation per project with a manifest-bearing record, by projectKey. */
  rules: RulesObservation[];
  /**
   * One entry per frozen experiment (Issue #51), by projectKey then
   * experimentId, with its segments and their verdicts computed in core.
   * Read from the experiments and observations areas, so it is listed also
   * before the inbox exists; the project's check-in records (as read for the
   * rules observation) add the rule-file events and the supersede.
   */
  experiments: ExperimentObservation[];
  /**
   * One entry per probe-task definition (Issue #51, S3a), derived in core
   * from the probe-task records and the experiments above, with each run's
   * outcome. A separate array: probe tasks never enter an experiment entry
   * or its verdict.
   */
  probes: ProbeEntry[];
}

/** The verified inbox real path, or undefined when the home or the inbox does not exist. */
function inboxIfAny(home: string): string | undefined {
  if (!exists(home) || !exists(checkinsDir(home))) return undefined;
  const homeReal = verifyPrivateDir(home, "Wall Doctor home");
  const p = checkinsDir(homeReal);
  const real = verifyPrivateDir(p, "check-in inbox");
  if (real !== p)
    throw new Error(`check-in inbox is outside the home: ${real}`);
  return real;
}

/**
 * List the check-in records (read-only: nothing is created). Only real
 * directories named like a project key directly in the inbox are read, and in
 * them only files named like a record. Each file is read without following a
 * symlink, within MAX_CHECKIN_BYTES, and must parse strictly, name its own
 * directory's project key and match its file name; anything else is skipped
 * and counted. The newest `maxPerProject` valid records per project are kept.
 *
 * The rules observation of each project is derived from its newest
 * `maxRulesHistory` record files (all of them, usually), in file-name order;
 * a longer history marks it incomplete. Reading those files for the
 * observation does not change the counts above: they describe the listed
 * records only.
 */
export function listCheckins(
  opts: {
    home?: string;
    maxPerProject?: number;
    maxRulesHistory?: number;
  } = {},
): CheckinList {
  const home = opts.home ?? wallDoctorHome();
  const max = opts.maxPerProject ?? MAX_CHECKINS_PER_PROJECT;
  const maxHistory = opts.maxRulesHistory ?? MAX_RULES_HISTORY;
  const skipped: CheckinSkips = { invalid: 0, symlink: 0, oversized: 0 };
  const inbox = inboxIfAny(home);
  if (!inbox) {
    const experiments = listExperiments({ home });
    return {
      area: checkinsDir(home),
      exists: false,
      entries: [],
      skipped,
      omitted: 0,
      rules: [],
      experiments,
      probes: listProbes({ home, experiments }),
    };
  }
  const entries: CheckinRecord[] = [];
  const rules: RulesObservation[] = [];
  // Each project's records as read for the rules observation, for the
  // experiments' rule-file events and supersede (Issue #51, S2).
  const chains = new Map<string, CheckinChain>();
  let omitted = 0;
  let projects = 0;
  const dirs = readdirSync(inbox, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const d of dirs) {
    if (d.isSymbolicLink()) {
      skipped.symlink++;
      continue;
    }
    if (!d.isDirectory() || !PROJECT_KEY.test(d.name)) {
      skipped.invalid++;
      continue;
    }
    const dir = join(inbox, d.name);
    let names: string[];
    try {
      verifyPrivateDir(dir, "check-in project directory");
      names = readdirSync(dir);
    } catch {
      skipped.invalid++;
      continue;
    }
    const records = names
      .filter((n) => CHECKIN_FILE.test(n))
      .sort()
      .reverse();
    skipped.invalid += names.length - records.length;
    if (++projects > MAX_CHECKIN_PROJECTS) {
      omitted += records.length;
      continue;
    }
    // Each file is read at most once; the observation reuses the results.
    const read = new Map<string, ReadRecord>();
    const readOnce = (name: string): ReadRecord => {
      let r = read.get(name);
      if (!r) {
        r = readRecord(join(dir, name), name, d.name);
        read.set(name, r);
      }
      return r;
    };
    let kept = 0;
    for (const name of records) {
      if (kept >= max) {
        omitted++;
        continue;
      }
      const r = readOnce(name);
      // A read that throws fails the listing, as before Issue #121.
      if (!r.ok && r.thrown !== undefined) throw r.thrown;
      if (!r.ok) {
        skipped[r.reason]++;
        continue;
      }
      entries.push(withoutRules(r.record));
      kept++;
    }
    const history = records.slice(0, maxHistory).reverse();
    const chain: CheckinRecord[] = [];
    for (const name of history) {
      const r = readOnce(name);
      if (r.ok) chain.push(r.record);
    }
    const truncated = records.length > history.length;
    const o = deriveRulesObservation(chain, { truncated });
    if (o) rules.push(o);
    chains.set(d.name, { records: chain, truncated });
  }
  const experiments = listExperiments({ home, checkins: chains });
  return {
    area: inbox,
    exists: true,
    entries,
    skipped,
    omitted,
    rules,
    experiments,
    probes: listProbes({ home, experiments }),
  };
}

type ReadRecord =
  | { ok: true; record: CheckinRecord }
  | { ok: false; reason: keyof CheckinSkips; thrown?: unknown };

/** One record file, strictly: it must name its own directory's key and match its file name. */
function readRecord(file: string, name: string, key: string): ReadRecord {
  let r;
  try {
    r = readCapped(file, MAX_CHECKIN_BYTES);
  } catch (e) {
    // Only the listed records fail the listing on this; an older record the
    // observation reads is just left out of it.
    return { ok: false, reason: "invalid", thrown: e };
  }
  if (!r.ok)
    return {
      ok: false,
      reason:
        r.reason === "symlink" || r.reason === "oversized"
          ? r.reason
          : "invalid",
    };
  let rec: CheckinRecord | null = null;
  try {
    rec = parseCheckinRecord(JSON.parse(r.text));
  } catch {
    rec = null;
  }
  if (
    !rec ||
    rec.projectKey !== key ||
    checkinFileName(rec.diagnosis.generatedAt) !== name
  )
    return { ok: false, reason: "invalid" };
  return { ok: true, record: rec };
}

/**
 * Remove a project's check-in records (`checkins/<projectKey>/`), for the
 * dashboard delete. Returns how many entries the directory held (0 when it was
 * absent). A symlink in its place is unlinked, never followed. Nothing is
 * created: a missing home or inbox means there is nothing to remove.
 */
export function removeCheckins(
  projectKey: string,
  opts: { home?: string } = {},
): number {
  if (!PROJECT_KEY.test(projectKey))
    throw new WatchInputError(`not a valid project key: ${projectKey}`);
  const inbox = inboxIfAny(opts.home ?? wallDoctorHome());
  if (!inbox) return 0;
  const p = childPath(inbox, projectKey, PROJECT_KEY);
  let st;
  try {
    st = lstatSync(p);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return 0;
    throw e;
  }
  if (st.isSymbolicLink() || !st.isDirectory()) {
    unlinkSync(p);
    return 0;
  }
  const n = readdirSync(p).length;
  rmSync(p, { recursive: true, force: true });
  return n;
}

// ------------------------------------------------------------ result lines

/** Where a listing part belongs: its place among all parts, and its project (null for the inbox part). */
export interface CheckinListPartRef {
  index: number;
  of: number;
  project: string | null;
}

/** Which page (run) of the listing a line belongs to. */
export interface CheckinListPageRef {
  index: number;
  of: number;
}

/** One page as its run prints it: a short human header, then its part lines. */
export interface CheckinListPage {
  header: string;
  lines: string[];
}

/**
 * The listing's identity across runs: 16 hex characters of the SHA-256 of
 * its content (not the nonce). Every line carries it, so the page can tell
 * when the inbox changed between two page runs of one check (the pages then
 * belong to different listings and are not put together).
 */
export function checkinListingId(l: CheckinList): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        area: l.area,
        exists: l.exists,
        entries: l.entries,
        skipped: l.skipped,
        omitted: l.omitted,
        rules: l.rules,
        experiments: l.experiments,
        probes: l.probes,
      }),
    )
    .digest("hex")
    .slice(0, 16);
}

export interface CheckinPageBudget {
  /** Per line (CHECKIN_LIST_PART_BYTES). */
  partBytes?: number;
  /** Per run's whole stdout (CHECKIN_LIST_PAGE_BYTES). */
  pageBytes?: number;
  /** Kept for the header (CHECKIN_LIST_HEADER_BYTES). */
  headerBytes?: number;
}

const utf8 = (s: string) => Buffer.byteLength(s, "utf8");

/**
 * The listing as pages of `WALL_DOCTOR_CHECKIN_LIST {json}` lines (Issue
 * #160). Every line is a complete envelope with the same schema, nonce,
 * `listing` (checkinListingId), `area` and `exists`, plus
 * `page: {index, of}` and `part: {index, of, project}`:
 *
 * - part 0 (`project: null`, always on page 0) carries the inbox counts
 *   (`skipped`, `omitted`) and no items, so an empty inbox is still one
 *   line on one page;
 * - every other part carries items of one project only (its records, rules
 *   observation, experiments and probe tasks, in that order) and zero counts.
 *   Items are packed greedily: a part line stays within `partBytes` UTF-8
 *   bytes, and a page's header plus lines (line feeds included) within
 *   `pageBytes`. An item that alone exceeds a budget gets a part (and, past
 *   the page room, a page) of its own; a record is never split.
 *
 * Projects come in key order and items keep their order, so concatenating
 * the parts in index order gives back `l`'s arrays. Part indexes run across
 * pages; a page holds consecutive parts.
 */
export function checkinListPages(
  l: CheckinList,
  nonce = "",
  budget: CheckinPageBudget = {},
): CheckinListPage[] {
  const partBytes = budget.partBytes ?? CHECKIN_LIST_PART_BYTES;
  const headerBytes = budget.headerBytes ?? CHECKIN_LIST_HEADER_BYTES;
  const room = (budget.pageBytes ?? CHECKIN_LIST_PAGE_BYTES) - headerBytes;
  type Items = Pick<
    CheckinList,
    "entries" | "rules" | "experiments" | "probes"
  >;
  type Kind = keyof Items;
  const KINDS: Kind[] = ["entries", "rules", "experiments", "probes"];
  const empty = (): Items => ({
    entries: [],
    rules: [],
    experiments: [],
    probes: [],
  });
  const noSkips: CheckinSkips = { invalid: 0, symlink: 0, oversized: 0 };
  const listing = checkinListingId(l);
  const line = (
    page: CheckinListPageRef,
    part: CheckinListPartRef,
    items: Items,
    skipped: CheckinSkips,
    omitted: number,
  ) =>
    `${CHECKIN_LIST_MARKER} ${JSON.stringify({
      schema: CHECKIN_LIST_SCHEMA,
      nonce,
      listing,
      page,
      part,
      area: l.area,
      exists: l.exists,
      entries: items.entries,
      skipped,
      omitted,
      rules: items.rules,
      experiments: items.experiments,
      probes: items.probes,
    })}`;

  const byProject = new Map<string, Items>();
  for (const k of KINDS)
    for (const item of l[k]) {
      let g = byProject.get(item.projectKey);
      if (!g) byProject.set(item.projectKey, (g = empty()));
      (g[k] as unknown[]).push(item);
    }
  const keys = [...byProject.keys()].sort((a, b) =>
    a < b ? -1 : a > b ? 1 : 0,
  );

  // Sizes are measured with room for the widest page and part refs.
  const WIDE = 99_999;
  const widePage = { index: WIDE, of: WIDE };
  type Part = { project: string | null; items: Items };
  type Page = { parts: Part[]; used: number };
  const pages: Page[] = [];
  let page: Page = {
    parts: [{ project: null, items: empty() }],
    used:
      utf8(
        line(
          widePage,
          { index: WIDE, of: WIDE, project: null },
          empty(),
          l.skipped,
          l.omitted,
        ),
      ) + 1,
  };
  for (const project of keys) {
    const g = byProject.get(project)!;
    // An empty part of this project, plus one comma per item.
    const base = utf8(
      line(widePage, { index: WIDE, of: WIDE, project }, empty(), noSkips, 0),
    );
    let cur: Part | undefined;
    let size = 0;
    for (const k of KINDS)
      for (const item of g[k] as unknown[]) {
        const add = utf8(JSON.stringify(item)) + 1;
        if (cur && size + add <= partBytes && page.used + add <= room) {
          (cur.items[k] as unknown[]).push(item);
          size += add;
          page.used += add;
          continue;
        }
        if (page.parts.length > 0 && page.used + base + 1 + add > room) {
          pages.push(page);
          page = { parts: [], used: 0 };
        }
        cur = { project, items: empty() };
        (cur.items[k] as unknown[]).push(item);
        page.parts.push(cur);
        size = base + add;
        page.used += base + 1 + add;
      }
  }
  pages.push(page);
  if (pages.length > CHECKIN_LIST_MAX_PAGES)
    throw new Error(
      `the check-in listing needs ${pages.length} pages, over the cap of ${CHECKIN_LIST_MAX_PAGES}`,
    );
  const of = pages.reduce((n, p) => n + p.parts.length, 0);
  let index = 0;
  return pages.map((p, k) => {
    const ref = { index: k, of: pages.length };
    const lines = p.parts.map((part) => {
      const i = index++;
      return i === 0
        ? line(
            ref,
            { index: 0, of, project: null },
            part.items,
            l.skipped,
            l.omitted,
          )
        : line(
            ref,
            { index: i, of, project: part.project },
            part.items,
            noSkips,
            0,
          );
    });
    const header = checkinPageHeader(
      l,
      ref,
      p.parts.map((x) => x.items),
    );
    if (utf8(header) + 1 > headerBytes)
      throw new Error(
        `the check-in listing page header is over its ${headerBytes}-byte room`,
      );
    return { header, lines };
  });
}

/**
 * The human line a page run prints before its part lines. Page 1 states the
 * whole listing's counts (the full listing's per-record lines do not fit a
 * page); every page states what it carries. Bounded: numbers only, no path
 * or name.
 */
export function checkinPageHeader(
  l: CheckinList,
  page: CheckinListPageRef,
  parts: Pick<CheckinList, "entries" | "rules" | "experiments" | "probes">[],
): string {
  const records = parts.reduce((n, p) => n + p.entries.length, 0);
  const others = parts.reduce(
    (n, p) => n + p.rules.length + p.experiments.length + p.probes.length,
    0,
  );
  const at = `page ${page.index + 1} of ${page.of}`;
  const here = `this page: ${parts.length} line(s), ${records} record(s), ${others} other item(s)`;
  if (page.index > 0)
    return `Wall Doctor - check-in listing ${at}; ${here}. Read-only.`;
  const s = l.skipped;
  const projects = new Set(l.entries.map((e) => e.projectKey)).size;
  const whole = l.exists
    ? `${l.entries.length} check-in record(s) of ${projects} project(s), ${l.rules.length} rules observation(s), ${l.experiments.length} experiment(s), ${l.probes.length} probe task(s)${s.invalid + s.symlink + s.oversized + l.omitted > 0 ? `; skipped: invalid=${s.invalid}, symlink=${s.symlink}, oversized=${s.oversized}; older records not listed: ${l.omitted}` : ""}`
    : `no check-in inbox yet; ${l.experiments.length} experiment(s), ${l.probes.length} probe task(s)`;
  return `Wall Doctor - check-in listing ${at}: ${whole}; ${here}. Read-only.`;
}

/** Every page's lines in order: the whole listing (the CLI without --page). */
export function checkinListLines(
  l: CheckinList,
  nonce = "",
  budget: CheckinPageBudget = {},
): string[] {
  return checkinListPages(l, nonce, budget).flatMap((p) => p.lines);
}

/** `WALL_DOCTOR_CHECKIN_LIST_FAILED {json}` on a single line. */
export function checkinListFailedLine(error: string, nonce = ""): string {
  return `${CHECKIN_LIST_FAILED_MARKER} ${JSON.stringify({
    schema: CHECKIN_LIST_SCHEMA,
    nonce,
    error: oneLine(error),
  })}`;
}
