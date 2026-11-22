// The recorded harness-observation experiments (every ui/src/data/experiments/*.json,
// in file-name order): their schema check and their pass-through into the
// dashboard data (Issue #100).
//
// Kept out of snapshot.ts on purpose. snapshot.ts is an engine path
// (ENGINE_PATHS): any edit to it makes every committed snapshot stale. An
// experiment record is a recorded value from a run made outside the app, not
// something the measurement computes, so it does not belong to the engine.
//
// The check only rejects records whose numbers do not add up. It never
// derives the verdict: the recorded verdict is passed through as-is.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { EXPERIMENT_VERDICTS } from "../ui/src/data/types.ts";
import type { ExperimentRecord } from "../ui/src/data/types.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const EXPERIMENT_DIR = join(ROOT, "ui", "src", "data", "experiments");

/** A record as read from disk, before it is checked. */
export interface RawExperiment {
  name: string;
  record: unknown;
}

/**
 * Every `*.json` record in `dir`, in file-name order (plain code-unit sort, so
 * the order does not depend on the locale). Nothing in the directory is
 * skipped: a new record file is read, checked and shown.
 */
export function readExperiments(dir: string = EXPERIMENT_DIR): RawExperiment[] {
  const names = readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.slice(0, -".json".length))
    .sort();
  return names.map((name) => ({
    name,
    record: JSON.parse(
      readFileSync(join(dir, `${name}.json`), "utf8"),
    ) as unknown,
  }));
}

const SHA256 = /^[0-9a-f]{64}$/;
/** Tolerance for comparing the recorded rate with 1 - v/o (float printing only). */
const RATE_EPSILON = 1e-9;

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0;
const isText = (v: unknown): v is string =>
  typeof v === "string" && v.trim() !== "";
const isTimestamp = (v: unknown): boolean =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}T/.test(v) &&
  !Number.isNaN(Date.parse(v));

function checkTexts(at: string, v: unknown, keys: readonly string[]): string[] {
  if (!isObj(v)) return [`${at} is missing or not an object`];
  return keys
    .filter((k) => !isText(v[k]))
    .map((k) => `${at}.${k} is missing or empty`);
}

function checkMeasurement(at: string, v: unknown): string[] {
  if (!isObj(v)) return [`${at} is missing or not an object`];
  const p: string[] = [];
  const o = v["opportunities"];
  const x = v["violations"];
  const rate = v["complianceRate"];
  if (!isCount(o)) p.push(`${at}.opportunities is not a non-negative integer`);
  if (!isCount(x)) p.push(`${at}.violations is not a non-negative integer`);
  if (typeof rate !== "number" || !Number.isFinite(rate))
    p.push(`${at}.complianceRate is not a number`);
  if (typeof v["measuredRetrospectively"] !== "boolean")
    p.push(`${at}.measuredRetrospectively is not a boolean`);
  const files = v["perFile"];
  let filesOk = Array.isArray(files) && files.length > 0;
  if (!filesOk) p.push(`${at}.perFile must be a non-empty list`);
  else
    (files as unknown[]).forEach((f, i) => {
      const fa = `${at}.perFile[${i}]`;
      if (
        !isObj(f) ||
        !isText(f["path"]) ||
        !isCount(f["opportunities"]) ||
        !isCount(f["violations"])
      ) {
        p.push(`${fa} must have path, opportunities and violations`);
        filesOk = false;
      } else if (f["violations"] > f["opportunities"])
        p.push(`${fa}: violations > opportunities`);
    });
  if (!isCount(o) || !isCount(x)) return p;
  if (x > o) p.push(`${at}: violations (${x}) > opportunities (${o})`);
  if (filesOk) {
    const fs = files as { opportunities: number; violations: number }[];
    const so = fs.reduce((n, f) => n + f.opportunities, 0);
    const sx = fs.reduce((n, f) => n + f.violations, 0);
    if (so !== o)
      p.push(`${at}: perFile opportunities sum to ${so}, total is ${o}`);
    if (sx !== x)
      p.push(`${at}: perFile violations sum to ${sx}, total is ${x}`);
  }
  if (typeof rate === "number") {
    const expected = o === 0 ? 0 : 1 - x / o;
    if (Math.abs(rate - expected) > RATE_EPSILON)
      p.push(
        `${at}.complianceRate ${rate} != 1 - violations/opportunities (${expected})`,
      );
  }
  return p;
}

/** Problems of one experiment record; empty when it is well-formed. */
export function checkExperimentRecord(name: string, r: unknown): string[] {
  if (!isObj(r)) return [`${name}: the record is not an object`];
  const p: string[] = [];
  if (!isText(r["experimentId"]))
    p.push(`${name}: experimentId is missing or empty`);
  p.push(
    ...checkTexts(`${name}: rule`, r["rule"], [
      "checkerId",
      "text",
      "placedIn",
    ]),
  );
  p.push(
    ...checkTexts(`${name}: context`, r["context"], [
      "project",
      "aidlcVersion",
      "harness",
      "model",
      "harnessHash",
    ]),
  );
  const ctx = r["context"];
  if (
    isObj(ctx) &&
    isText(ctx["harnessHash"]) &&
    !SHA256.test(ctx["harnessHash"])
  )
    p.push(`${name}: context.harnessHash is not a sha256 hex digest`);
  if (!isTimestamp(r["frozenAt"]))
    p.push(`${name}: frozenAt is not a timestamp`);
  p.push(...checkMeasurement(`${name}: baseline`, r["baseline"]));
  p.push(...checkMeasurement(`${name}: postChange`, r["postChange"]));
  const v = r["verdict"];
  if (!isObj(v)) p.push(`${name}: verdict is missing or not an object`);
  else {
    if (!(EXPERIMENT_VERDICTS as readonly unknown[]).includes(v["value"]))
      p.push(
        `${name}: verdict.value "${String(v["value"])}" is not one of ${EXPERIMENT_VERDICTS.join(", ")}`,
      );
    if (!isText(v["reason"]))
      p.push(`${name}: verdict.reason is missing or empty`);
    if (!isTimestamp(v["computedAt"]))
      p.push(`${name}: verdict.computedAt is not a timestamp`);
    else if (
      isTimestamp(r["frozenAt"]) &&
      Date.parse(v["computedAt"] as string) <
        Date.parse(r["frozenAt"] as string)
    )
      p.push(
        `${name}: verdict.computedAt (${String(v["computedAt"])}) is earlier than frozenAt (${String(r["frozenAt"])})`,
      );
  }
  if (!isText(r["honestyNote"]))
    p.push(`${name}: honestyNote is missing or empty`);
  return p;
}

/** Problems of every record, plus duplicate ids; empty when all are well-formed. */
export function experimentRecordProblems(
  experiments: readonly RawExperiment[],
): string[] {
  const p = experiments.flatMap((e) => checkExperimentRecord(e.name, e.record));
  const ids = experiments.map((e) =>
    isObj(e.record) ? e.record["experimentId"] : undefined,
  );
  ids.forEach((id, i) => {
    if (isText(id) && ids.indexOf(id) !== i)
      p.push(`${experiments[i]?.name}: duplicate experimentId "${id}"`);
  });
  return p;
}

/**
 * The checked records for the dashboard, passed through unchanged (no field
 * added, dropped, recomputed or rounded). Throws, listing every problem, when
 * a record is malformed.
 */
export function experimentsOf(
  experiments: readonly RawExperiment[],
): ExperimentRecord[] {
  const problems = experimentRecordProblems(experiments);
  if (problems.length > 0)
    throw new Error(
      `experiment record check failed:\n${problems.map((x) => `- ${x}`).join("\n")}`,
    );
  return experiments.map((e) => e.record as ExperimentRecord);
}
