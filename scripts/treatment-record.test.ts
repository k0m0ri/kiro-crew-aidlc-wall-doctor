import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { ADOPTION_RESULT_SCHEMA } from "../core/treat-cli.ts";
import {
  readSnapshots,
  renderDashboardData,
  SNAPSHOT_ORDER,
} from "./generate-dashboard-data.ts";
import { datasetFromSnapshot } from "./snapshot.ts";
import {
  checkRecordedAdoption,
  datasetOf,
  treatmentRecordProblems,
} from "./treatment-record.ts";
import type { SnapshotWithAdoption } from "./treatment-record.ts";

const snaps = (): SnapshotWithAdoption[] =>
  readSnapshots() as SnapshotWithAdoption[];
const byName = (name: string): SnapshotWithAdoption => {
  const i = SNAPSHOT_ORDER.indexOf(name as (typeof SNAPSHOT_ORDER)[number]);
  const s = snaps()[i];
  assert.ok(s, `snapshot ${name} not found`);
  return s;
};

describe("recorded post-treatment adoption verdict (treatment.adoption)", () => {
  test("the committed snapshots are well-formed", () => {
    assert.deepEqual(treatmentRecordProblems(snaps()), []);
  });

  test("exactly the two treated datasets carry it, with the recorded verdicts", () => {
    const withBlock = snaps()
      .filter((s) => s.treatment?.adoption)
      .map((s) => s.display.id);
    assert.deepEqual(withBlock.sort(), ["dead-link-cli", "dead-memo-cli"]);
    const link = byName("dead-link-cli").treatment!.adoption!;
    assert.equal(link.schema, ADOPTION_RESULT_SCHEMA);
    assert.deepEqual(
      [link.before.verdictKey, link.after.verdictKey],
      ["conditional", "adoptable"],
    );
    const memo = byName("dead-memo-cli").treatment!.adoption!;
    assert.deepEqual(
      [memo.before.verdictKey, memo.after.verdictKey],
      ["conditional", "conditional"],
    );
    assert.equal(memo.after.counts.unconfirmedTarget, 1);
  });

  test("the dashboard dataset passes the block through unchanged; older records are untouched", () => {
    for (const s of snaps()) {
      const d = datasetOf(s);
      assert.deepEqual(d.treatment?.adoption, s.treatment?.adoption);
      // Everything else is exactly what datasetFromSnapshot produces.
      const base = datasetFromSnapshot(s);
      if (d.treatment) delete d.treatment.adoption;
      assert.deepEqual(d, base);
    }
  });

  test("a malformed block is reported", () => {
    const cases: [string, (s: SnapshotWithAdoption) => void, RegExp][] = [
      [
        "schema",
        (s) => {
          (s.treatment!.adoption as { schema: string }).schema =
            "wall-doctor/treatment-adoption@0";
        },
        /schema must be wall-doctor\/treatment-adoption@1/,
      ],
      [
        "provisional",
        (s) => {
          (s.treatment!.adoption as { provisional: boolean }).provisional =
            false;
        },
        /provisional must be true/,
      ],
      [
        "old verdict key",
        (s) => {
          (s.treatment!.adoption!.after as { verdictKey: string }).verdictKey =
            "partial";
        },
        /after\.verdictKey "partial" is not an adoption verdict key/,
      ],
      [
        "label mismatch",
        (s) => {
          s.treatment!.adoption!.after.verdict = "導入可能";
        },
        /after\.verdict "導入可能" does not match verdictKey "conditional"/,
      ],
      [
        "no reasons",
        (s) => {
          s.treatment!.adoption!.after.reasons = [];
        },
        /after\.reasons must be a non-empty list/,
      ],
      [
        "before differs from the untreated target",
        (s) => {
          s.adoption.verdictKey = "adoptable";
        },
        /before\.verdictKey \(conditional\) != adoption\.verdictKey \(adoptable\)/,
      ],
      [
        "another run than the barriers",
        (s) => {
          s.treatment!.adoption!.measured = {
            ...s.treatment!.adoption!.measured,
            at: "2026-01-01T00:00:00.000Z",
          };
        },
        /both blocks must come from the same treat run/,
      ],
      [
        "barrier totals disagree",
        (s) => {
          s.treatment!.adoption!.after.counts = {
            ...s.treatment!.adoption!.after.counts,
            total: 1,
            auto: 1,
          };
        },
        /barrier totals \(4 -> 1\) != treatment\.barriers \(4 -> 0\)/,
      ],
      [
        "target commit",
        (s) => {
          s.treatment!.adoption!.measured = {
            ...s.treatment!.adoption!.measured,
            targetCommit: "0".repeat(40),
          };
        },
        /measured\.targetCommit must be the snapshot's targetCommit/,
      ],
    ];
    for (const [label, mutate, expected] of cases) {
      const s = structuredClone(byName("dead-memo-cli"));
      mutate(s);
      const p = checkRecordedAdoption("dead-memo-cli", s);
      assert.ok(
        p.some((x) => expected.test(x)),
        `${label}: ${JSON.stringify(p)}`,
      );
    }
  });

  test("generation (and so --verify) fails on a malformed block", async () => {
    const all = snaps();
    const i = SNAPSHOT_ORDER.indexOf("dead-link-cli");
    all[i]!.treatment!.adoption!.schema = "x" as typeof ADOPTION_RESULT_SCHEMA;
    await assert.rejects(
      renderDashboardData(all),
      /treatment record check failed:\n- dead-link-cli: treatment\.adoption\.schema/,
    );
  });
});
