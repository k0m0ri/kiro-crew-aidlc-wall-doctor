// The recorded post-treatment adoption verdict (`treatment.adoption` of a
// snapshot): its schema check and its pass-through into the dashboard data.
//
// Kept out of snapshot.ts on purpose. snapshot.ts is an engine path
// (ENGINE_PATHS): any edit to it makes every committed snapshot stale and
// forces all of them to be re-measured. This block is a recorded value from a
// treat run, not something the measurement computes, so it does not belong to
// the engine.

import { ADOPTION_VERDICT_LABEL } from "../core/adoption.ts";
import type { AdoptionVerdictKey } from "../core/adoption.ts";
import { ADOPTION_RESULT_SCHEMA } from "../core/treat-cli.ts";
import { AIDLC_BASELINE_VERSION, TARGET_HARNESS } from "../core/adoption.ts";
import { datasetFromSnapshot } from "./snapshot.ts";
import type { RecordedTreatment, Snapshot } from "./snapshot.ts";
import type {
  AdoptionVerdictSide,
  Dataset,
  RecordedAdoptionVerdicts,
} from "../ui/src/data/types.ts";

/** A snapshot whose treatment record may carry the adoption block. */
export type SnapshotWithAdoption = Snapshot & {
  treatment?: RecordedTreatment & { adoption?: RecordedAdoptionVerdicts };
};

const SHA = /^[0-9a-f]{40}$/;
const COUNT_KEYS = [
  "total",
  "auto",
  "human",
  "unconfirmedTarget",
  "unconfirmedTool",
] as const;

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function checkSide(at: string, v: unknown): string[] {
  if (!isObj(v)) return [`${at} is not an adoption verdict`];
  const p: string[] = [];
  const key = v["verdictKey"] as AdoptionVerdictKey;
  if (!Object.hasOwn(ADOPTION_VERDICT_LABEL, key))
    p.push(`${at}.verdictKey "${String(key)}" is not an adoption verdict key`);
  else if (v["verdict"] !== ADOPTION_VERDICT_LABEL[key])
    p.push(
      `${at}.verdict "${String(v["verdict"])}" does not match verdictKey "${key}" (${ADOPTION_VERDICT_LABEL[key]})`,
    );
  const reasons = v["reasons"];
  if (
    !Array.isArray(reasons) ||
    reasons.length === 0 ||
    reasons.some((r) => typeof r !== "string")
  )
    p.push(`${at}.reasons must be a non-empty list of strings`);
  const counts = v["counts"];
  if (!isObj(counts) || COUNT_KEYS.some((k) => typeof counts[k] !== "number"))
    p.push(`${at}.counts must have ${COUNT_KEYS.join(", ")}`);
  else if (
    (counts["auto"] as number) + (counts["human"] as number) !==
    counts["total"]
  )
    p.push(`${at}.counts: auto + human != total`);
  return p;
}

/**
 * A recorded adoption block must be a well-formed result block from a real
 * treat run of this target, from the same run as the barrier block, and its
 * Before must agree with the untreated target's adoption verdict.
 */
export function checkRecordedAdoption(
  name: string,
  s: SnapshotWithAdoption,
): string[] {
  const a: unknown = s.treatment?.adoption;
  if (a === undefined) return [];
  const at = `${name}: treatment.adoption`;
  if (!isObj(a)) return [`${at} is not an object`];
  const r = a as Partial<RecordedAdoptionVerdicts>;
  const p: string[] = [];
  if (r.schema !== ADOPTION_RESULT_SCHEMA)
    p.push(`${at}.schema must be ${ADOPTION_RESULT_SCHEMA}`);
  if (r.provisional !== true) p.push(`${at}.provisional must be true`);
  if (
    r.baseline?.version !== AIDLC_BASELINE_VERSION ||
    r.baseline?.harness !== TARGET_HARNESS
  )
    p.push(
      `${at}.baseline must be AI-DLC ${AIDLC_BASELINE_VERSION} / ${TARGET_HARNESS}`,
    );
  const before = checkSide(`${at}.before`, r.before);
  const after = checkSide(`${at}.after`, r.after);
  p.push(...before, ...after);
  const m = r.measured;
  if (!SHA.test(m?.engineCommit ?? ""))
    p.push(`${at}.measured.engineCommit is not a 40-char SHA`);
  if (m?.targetCommit !== s.provenance.targetCommit)
    p.push(`${at}.measured.targetCommit must be the snapshot's targetCommit`);
  if (Number.isNaN(Date.parse(m?.at ?? "")))
    p.push(`${at}.measured.at is not a timestamp`);
  if (before.length > 0 || after.length > 0) return p;
  const b = r.before as AdoptionVerdictSide;
  const x = r.after as AdoptionVerdictSide;
  // Before is the untreated target, so it must agree with the adoption block.
  if (b.verdictKey !== s.adoption?.verdictKey)
    p.push(
      `${at}.before.verdictKey (${b.verdictKey}) != adoption.verdictKey (${s.adoption?.verdictKey}): re-record the treatment run`,
    );
  if (JSON.stringify(b.counts) !== JSON.stringify(s.adoption?.counts))
    p.push(
      `${at}.before.counts != adoption.counts: re-record the treatment run`,
    );
  // One run produces both blocks, so they must describe the same copies.
  const bar = s.treatment?.barriers;
  if (bar === undefined)
    p.push(`${at} needs the barrier block of the same treat run`);
  else {
    if (JSON.stringify(m) !== JSON.stringify(bar.measured))
      p.push(
        `${at}.measured != treatment.barriers.measured: both blocks must come from the same treat run`,
      );
    if (
      b.counts.total !== bar.before.total ||
      x.counts.total !== bar.after.total
    )
      p.push(
        `${at} barrier totals (${b.counts.total} -> ${x.counts.total}) != treatment.barriers (${bar.before.total} -> ${bar.after.total})`,
      );
  }
  return p;
}

/** Problems of every snapshot's recorded adoption block; empty when all are well-formed. */
export function treatmentRecordProblems(
  snapshots: readonly SnapshotWithAdoption[],
): string[] {
  return snapshots.flatMap((s) => checkRecordedAdoption(s.display.id, s));
}

/** Snapshot → dashboard dataset, with the recorded adoption verdict passed through. */
export function datasetOf(s: SnapshotWithAdoption): Dataset {
  const d = datasetFromSnapshot(s);
  const a = s.treatment?.adoption;
  if (d.treatment === undefined || a === undefined) return d;
  const { proposals, barriers, ...rest } = d.treatment;
  return {
    ...d,
    treatment: {
      proposals,
      ...(barriers ? { barriers } : {}),
      adoption: {
        schema: a.schema,
        baseline: a.baseline,
        provisional: a.provisional,
        before: a.before,
        after: a.after,
        measured: a.measured,
      },
      ...rest,
    },
  };
}
