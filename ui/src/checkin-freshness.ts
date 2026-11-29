// Check-in freshness per watched project (Issue #157, part B).
//
// Derived from the dashboard's ledger only (checkins.ts): nothing here is
// stored, and the checkin@1 record is unchanged. The age is the age of the
// newest landed check-in's evaluation (diagnosis.generatedAt), not of its
// approval or adoption. The panel cannot see the Bot thread, so it never
// claims that a report is waiting; it only says what the ledger proves.
// No React here (tested in node).
import type { CheckinEntry } from "./checkins.ts";

export const DAY_MS = 24 * 60 * 60 * 1000;
/**
 * A check-in older than this is overdue. Nine days, not seven: an on-time
 * weekly run whose record is approved a day or two later must not read as
 * overdue.
 */
export const CHECKIN_GRACE_DAYS = 9;
export const CHECKIN_GRACE_MS = CHECKIN_GRACE_DAYS * DAY_MS;

export type CheckinFreshness =
  /** No valid landed check-in for the project in this dashboard's ledger. */
  | { state: "none" }
  | {
      state: "current" | "overdue";
      /** diagnosis.generatedAt of the newest landed check-in. */
      lastAt: string;
      /** now − lastAt, clamped at 0 (a clock ahead on the Bot's host reads as current). */
      ageMs: number;
    };

/**
 * The freshness of `projectKey`'s check-ins at `now`. Only entries in the
 * ledger count: an invalid or unreadable inbox file never reaches the ledger
 * (parseCheckinRecord drops it), so it reads as "none", never as "overdue".
 */
export function checkinFreshness(
  ledger: readonly CheckinEntry[],
  projectKey: string,
  now: Date,
): CheckinFreshness {
  let lastAt: string | undefined;
  for (const e of ledger)
    if (
      e.projectKey === projectKey &&
      (lastAt === undefined || e.diagnosis.generatedAt > lastAt)
    )
      lastAt = e.diagnosis.generatedAt;
  const at = lastAt === undefined ? NaN : Date.parse(lastAt);
  if (lastAt === undefined || Number.isNaN(at)) return { state: "none" };
  const ageMs = Math.max(0, now.getTime() - at);
  return {
    state: ageMs > CHECKIN_GRACE_MS ? "overdue" : "current",
    lastAt,
    ageMs,
  };
}

/** Whole days in an age (display only). */
export const ageDays = (ageMs: number): number =>
  Math.floor(Math.max(0, ageMs) / DAY_MS);

const WAITING =
  "If the Bot ran since then, its results are waiting for approval in the Bot thread or for Check for Bot results.";

/**
 * Where to run a check-in now (overdue or no check-in yet). Guidance only: the
 * dashboard starts no session and requests no approval for a check-in; the
 * check-in's commands are approved only in the Bot thread (owner decision,
 * 2026-11-23, upheld for Issue #157).
 */
export const RUN_NOW_GUIDANCE =
  "To run a check-in now, use Run now on the wall-doctor Bot's schedule in Kiro Crew, or ask the Bot in its thread; approve its check-in commands there, then use Check for Bot results.";

/** The wording the dashboard shows for a freshness state. */
export function freshnessText(f: CheckinFreshness): {
  label: string;
  detail: string;
} {
  if (f.state === "none")
    return {
      label: "No check-in yet",
      detail: `No check-in in this dashboard yet. If the Bot ran, its results are waiting for approval in the Bot thread or for Check for Bot results. ${RUN_NOW_GUIDANCE}`,
    };
  const date = f.lastAt.slice(0, 10);
  const days = ageDays(f.ageMs);
  const last = `Last check-in in this dashboard: ${date} (the date the Bot evaluated the project). ${WAITING}`;
  if (f.state === "current") return { label: "Check-in current", detail: last };
  return {
    label: "Check-in overdue",
    detail: `${days} day${days === 1 ? "" : "s"} since the last landed check-in (overdue after ${CHECKIN_GRACE_DAYS} days). ${last} ${RUN_NOW_GUIDANCE}`,
  };
}
