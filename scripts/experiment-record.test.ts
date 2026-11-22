import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "node:test";
import {
  checkExperimentRecord,
  EXPERIMENT_DIR,
  experimentRecordProblems,
  experimentsOf,
  readExperiments,
} from "./experiment-record.ts";
import type { RawExperiment } from "./experiment-record.ts";
import type { ExperimentRecord } from "../ui/src/data/types.ts";
import {
  readSnapshots,
  renderDashboardData,
} from "./generate-dashboard-data.ts";

const RECORD_FILE = join(EXPERIMENT_DIR, "harness-observation.json");
const NAME = "harness-observation";

/** A fresh, mutable copy of the committed record. */
const record = (): ExperimentRecord =>
  JSON.parse(readFileSync(RECORD_FILE, "utf8")) as ExperimentRecord;

const problemsOf = (mutate: (r: ExperimentRecord) => void): string[] => {
  const r = record();
  mutate(r);
  return checkExperimentRecord(NAME, r);
};

describe("experiment record check (ui/src/data/experiments)", () => {
  test("the committed record is well-formed", () => {
    assert.deepEqual(experimentRecordProblems(readExperiments()), []);
  });

  test("a missing field is reported", () => {
    assert.deepEqual(
      problemsOf((r) => delete (r as Partial<ExperimentRecord>).honestyNote),
      [`${NAME}: honestyNote is missing or empty`],
    );
    assert.deepEqual(
      problemsOf(
        (r) => delete (r.rule as Partial<ExperimentRecord["rule"]>).placedIn,
      ),
      [`${NAME}: rule.placedIn is missing or empty`],
    );
    assert.deepEqual(
      problemsOf(
        (r) =>
          delete (r.context as Partial<ExperimentRecord["context"]>)
            .harnessHash,
      ),
      [`${NAME}: context.harnessHash is missing or empty`],
    );
    assert.deepEqual(
      problemsOf((r) => delete (r as Partial<ExperimentRecord>).postChange),
      [`${NAME}: postChange is missing or not an object`],
    );
    assert.deepEqual(
      problemsOf((r) => delete (r as Partial<ExperimentRecord>).frozenAt),
      [`${NAME}: frozenAt is not a timestamp`],
    );
    assert.deepEqual(
      problemsOf(
        (r) =>
          delete (r.baseline as Partial<ExperimentRecord["baseline"]>)
            .measuredRetrospectively,
      ),
      [`${NAME}: baseline.measuredRetrospectively is not a boolean`],
    );
  });

  test("a per-file sum that does not match the total is reported", () => {
    assert.deepEqual(
      problemsOf((r) => (r.baseline.perFile[1].opportunities = 1)),
      [`${NAME}: baseline: perFile opportunities sum to 10, total is 9`],
    );
    assert.deepEqual(
      problemsOf((r) => (r.postChange.perFile[1].violations = 0.5)),
      [
        `${NAME}: postChange.perFile[1] must have path, opportunities and violations`,
      ],
    );
    const p = problemsOf((r) => (r.baseline.perFile[0].violations = 8));
    assert.deepEqual(p, [
      `${NAME}: baseline: perFile violations sum to 8, total is 9`,
    ]);
  });

  test("a compliance rate that is not 1 - violations/opportunities is reported", () => {
    assert.deepEqual(
      problemsOf((r) => (r.postChange.complianceRate = 0.99)),
      [
        `${NAME}: postChange.complianceRate 0.99 != 1 - violations/opportunities (1)`,
      ],
    );
    // Totals changed consistently with the files, but the rate left as is.
    assert.deepEqual(
      problemsOf((r) => {
        r.postChange.violations = 4;
        r.postChange.perFile[0].violations = 4;
      }),
      [
        `${NAME}: postChange.complianceRate 1 != 1 - violations/opportunities (0.75)`,
      ],
    );
    // No opportunities: the rate must be 0.
    assert.deepEqual(
      problemsOf((r) => {
        r.baseline.opportunities = 0;
        r.baseline.violations = 0;
        r.baseline.perFile = [
          { path: "src/cli.ts", opportunities: 0, violations: 0 },
        ];
        r.baseline.complianceRate = 1;
      }),
      [
        `${NAME}: baseline.complianceRate 1 != 1 - violations/opportunities (0)`,
      ],
    );
  });

  test("a verdict outside the three values, or without a reason, is reported", () => {
    assert.deepEqual(
      problemsOf((r) => ((r.verdict as { value: string }).value = "effective")),
      [
        `${NAME}: verdict.value "effective" is not one of working, not-working, undetermined`,
      ],
    );
    assert.deepEqual(
      problemsOf((r) => (r.verdict.reason = "  ")),
      [`${NAME}: verdict.reason is missing or empty`],
    );
    for (const value of ["working", "not-working", "undetermined"])
      assert.deepEqual(
        problemsOf((r) => ((r.verdict as { value: string }).value = value)),
        [],
      );
  });

  test("a verdict computed before the rule was frozen is reported", () => {
    assert.deepEqual(
      problemsOf((r) => (r.verdict.computedAt = "2026-11-22T08:54:19Z")),
      [
        `${NAME}: verdict.computedAt (2026-11-22T08:54:19Z) is earlier than frozenAt (2026-11-22T08:54:20Z)`,
      ],
    );
    // The same instant is not reversed.
    assert.deepEqual(
      problemsOf((r) => (r.verdict.computedAt = r.frozenAt)),
      [],
    );
  });

  test("every record file in the directory is read, in file-name order", () => {
    const dir = mkdtempSync(join(tmpdir(), "wd-experiments-"));
    try {
      const text = readFileSync(RECORD_FILE, "utf8");
      for (const n of ["b-second", "a-first", "c-third"])
        writeFileSync(join(dir, `${n}.json`), text);
      writeFileSync(join(dir, "README.md"), "not a record");
      assert.deepEqual(
        readExperiments(dir).map((e) => e.name),
        ["a-first", "b-second", "c-third"],
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("duplicate experiment ids are reported", () => {
    const e = readExperiments()[0] as RawExperiment;
    assert.deepEqual(experimentRecordProblems([e, { ...e, name: "copy" }]), [
      `copy: duplicate experimentId "exp-001-output-via-report"`,
    ]);
  });

  test("a malformed record fails generation (and so verify:snapshot), listing the problem", async () => {
    const r = record();
    (r.verdict as { value: string }).value = "effective";
    r.baseline.perFile[0].opportunities = 8;
    await assert.rejects(
      renderDashboardData(readSnapshots(), [{ name: NAME, record: r }]),
      (e: Error) =>
        e.message.startsWith("experiment record check failed:") &&
        e.message.includes(
          `- ${NAME}: baseline: perFile opportunities sum to 8, total is 9`,
        ) &&
        e.message.includes(`- ${NAME}: verdict.value "effective"`),
    );
  });
});

describe("experiment records pass through into dashboard-data.ts", () => {
  // ui/src/view.test.ts checks the generated EXPERIMENTS against the file too.
  test("the committed record is passed through exactly", () => {
    assert.deepEqual(experimentsOf(readExperiments()), [record()]);
  });

  test("the recorded verdict and numbers are the ones of the sample run", () => {
    const [e] = experimentsOf(readExperiments());
    assert.ok(e);
    assert.equal(e.experimentId, "exp-001-output-via-report");
    assert.equal(e.verdict.value, "working");
    assert.deepEqual(
      [
        e.baseline.opportunities,
        e.baseline.violations,
        e.baseline.complianceRate,
      ],
      [9, 9, 0],
    );
    assert.deepEqual(
      [
        e.postChange.opportunities,
        e.postChange.violations,
        e.postChange.complianceRate,
      ],
      [16, 0, 1],
    );
    assert.equal(e.baseline.measuredRetrospectively, true);
    assert.match(e.verdict.reason, /Caveat: the drop is not new-code-only\./);
  });

  test("a changed record changes the generated file", async () => {
    const committed = readFileSync(
      join(EXPERIMENT_DIR, "..", "dashboard-data.ts"),
      "utf8",
    );
    const r = record();
    r.verdict.reason += " (edited)";
    assert.notEqual(
      await renderDashboardData(readSnapshots(), [{ name: NAME, record: r }]),
      committed,
    );
  });
});
