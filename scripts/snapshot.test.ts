import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { describe, test } from "node:test";
import { runAdoptionEvaluation } from "../core/adoption.ts";
import { runDiagnosis } from "../core/run.ts";
import { makeRepo } from "../core/test-helpers.ts";
import type { EvalFinding } from "../core/evaluation.ts";
import { readSnapshots } from "./generate-dashboard-data.ts";
import {
  ENGINE_PATHS,
  TARGET_PLACEHOLDER,
  checkFreshness,
  checkNewLayer,
  checkProvenanceKept,
  checkSnapshot,
  datasetFromSnapshot,
  adoptionData,
  findAbsolutePaths,
  findingDetails,
  measure,
  targetCheckout,
  verifySnapshots,
} from "./snapshot.ts";
import type { GitQueries, Snapshot } from "./snapshot.ts";
import type { FindingDetail } from "../ui/src/data/types.ts";

const A = "a".repeat(40);
const B = "b".repeat(40);

function git(over: Partial<GitQueries>): GitQueries {
  return {
    commitExists: () => true,
    lastEngineCommit: () => A,
    isAncestor: () => true,
    ...over,
  };
}

describe("checkFreshness", () => {
  test("fresh when the last engine commit is the measured one or its ancestor", () => {
    assert.deepEqual(checkFreshness("x", A, git({})), []);
    assert.deepEqual(checkFreshness("x", B, git({})), []);
  });

  test("stale when the engine changed after the measured commit", () => {
    const p = checkFreshness("x", B, git({ isAncestor: () => false }));
    assert.equal(p.length, 1);
    assert.match(p[0] as string, /stale/);
  });

  test("unknown commit explains how to fix the clone", () => {
    const p = checkFreshness("x", B, git({ commitExists: () => false }));
    assert.match(p[0] as string, /fetch-depth: 0/);
  });
});

test("tests and the other scripts are not engine paths; snapshot.ts and treat.ts are", () => {
  for (const p of ENGINE_PATHS) {
    assert.ok(!p.endsWith(".test.ts"));
    if (p.startsWith("scripts/")) assert.equal(p, "scripts/snapshot.ts");
  }
  assert.ok(ENGINE_PATHS.includes("scripts/snapshot.ts"));
  assert.ok(ENGINE_PATHS.includes("core/treat.ts"));
  assert.ok(ENGINE_PATHS.includes("core/adoption.ts"));
  assert.ok(ENGINE_PATHS.includes("core/inventory.ts"));
  // The checks read Finding.meaning from it, so it shapes every finding.
  assert.ok(ENGINE_PATHS.includes("core/definitions.ts"));
});

describe("findAbsolutePaths", () => {
  test("finds POSIX and Windows absolute paths", () => {
    assert.deepEqual(findAbsolutePaths('{"t": "/home/u/repo"}'), [
      "/home/u/repo",
    ]);
    assert.equal(findAbsolutePaths("at C:\\Users\\u\\x").length, 1);
  });

  test("ignores relative paths and URLs", () => {
    assert.deepEqual(
      findAbsolutePaths(
        '"core/checks/a.ts" https://github.com/x/y ".kiro/specs"',
      ),
      [],
    );
  });
});

describe("snapshots", () => {
  const snaps = readSnapshots();

  test("measure() stores the placeholder, not the measured path", () => {
    const dir = process.cwd();
    const now = new Date("2026-01-01T00:00:00Z");
    const m = measure(runDiagnosis(dir, now), runAdoptionEvaluation(dir, now));
    assert.equal(m.evaluation.target, TARGET_PLACEHOLDER);
  });

  test("checkSnapshot flags an absolute target and a missing RECORDED caveat", () => {
    const s = structuredClone(snaps[0] as Snapshot);
    s.evaluation.target = "/home/u/x";
    s.provenance.caveats = [];
    s.treatment ??= {} as NonNullable<Snapshot["treatment"]>;
    const p = checkSnapshot("x", s);
    assert.ok(p.some((x) => x.includes("evaluation.target")));
    assert.ok(p.some((x) => x.includes("RECORDED")));
  });

  test("recorded barrier blocks are well formed and checkSnapshot flags a broken one", () => {
    const withBarriers = snaps.filter((x) => x.treatment?.barriers);
    assert.deepEqual(withBarriers.map((x) => x.provenance.repository).sort(), [
      "k0m0ri/dead-link-cli",
      "k0m0ri/dead-memo-cli",
    ]);
    for (const x of withBarriers) assert.deepEqual(checkSnapshot("ok", x), []);
    // Key order of byKind is not significant: a re-serialized block passes.
    const reordered = structuredClone(withBarriers[0] as Snapshot);
    const rb = reordered.treatment!.barriers!;
    for (const side of [rb.before, rb.after])
      side.byKind = Object.fromEntries(
        Object.entries(side.byKind).reverse(),
      ) as typeof side.byKind;
    assert.notEqual(Object.keys(rb.before.byKind)[0], "C2");
    assert.deepEqual(checkSnapshot("reordered", reordered), []);
    // A missing or extra kind still fails.
    const missing = structuredClone(withBarriers[0] as Snapshot);
    delete (missing.treatment!.barriers!.after.byKind as Record<string, number>)
      .A2;
    (missing.treatment!.barriers!.before.byKind as Record<string, number>).Z9 =
      0;
    const mp = checkSnapshot("missing", missing);
    assert.ok(mp.some((m) => m.includes("after.byKind keys must be")));
    assert.ok(mp.some((m) => m.includes("before.byKind keys must be")));
    const s = structuredClone(withBarriers[0] as Snapshot);
    const b = s.treatment!.barriers!;
    b.schema = "wall-doctor/treatment-barriers@0" as typeof b.schema;
    b.after.byKind.C3 = 5;
    b.before.total = 99;
    b.measured.targetCommit = A;
    const p = checkSnapshot("x", s);
    for (const want of [
      "schema must be",
      "after: byKind does not sum",
      "measured.targetCommit",
      "adoption.counts.total",
    ])
      assert.ok(
        p.some((m) => m.includes(want)),
        `${want}: ${p.join(" | ")}`,
      );
  });

  test("checkSnapshot flags a malformed provenance", () => {
    const s = structuredClone(snaps[0] as Snapshot);
    s.provenance.engineCommit = "abc";
    s.provenance.measuredOn = "yesterday";
    assert.equal(
      checkSnapshot("x", s).filter((x) => x.includes("provenance")).length,
      2,
    );
  });

  test("datasetFromSnapshot exposes short measurement provenance", () => {
    const s = snaps[0] as Snapshot;
    assert.deepEqual(datasetFromSnapshot(s).measurement, {
      generatedAt: s.provenance.measuredOn,
      engineCommit: s.provenance.engineCommit.slice(0, 7),
      targetCommit: s.provenance.targetCommit.slice(0, 7),
    });
  });

  test("verifySnapshots reports an unknown engine commit", async () => {
    const p = await verifySnapshots({
      root: process.cwd(),
      git: git({ commitExists: () => false }),
    });
    assert.ok(p.some((x) => x.includes("not in this clone")));
  });
});

describe("adoption layer and findings detail in the snapshots", () => {
  const snaps = readSnapshots();

  test("every committed snapshot passes the new-layer checks", () => {
    for (const s of snaps) {
      assert.deepEqual(checkNewLayer("x", s), []);
      assert.deepEqual(checkProvenanceKept("x", s), []);
    }
  });

  test("duplicates are marked and add up to the legacy excluded count", () => {
    for (const s of snaps) {
      const dup = s.findings.filter((f) => f.scoring === "duplicate").length;
      assert.equal(dup, s.evaluation.excluded);
    }
    const b = snaps.find((s) => s.display.id === "third-party-dataset-b");
    assert.ok((b?.findings ?? []).some((f) => f.scoring === "duplicate"));
  });

  test("findings carry id, severity and evidence content; no absolute path is stored", () => {
    for (const s of snaps) {
      for (const f of s.findings) {
        assert.ok(f.id.length > 0);
        assert.ok(f.title.length > 0);
        assert.ok(
          ["death-cause-likely", "sign", "info", "no-material"].includes(
            f.severity,
          ),
        );
        for (const e of f.evidence) {
          assert.ok(Object.keys(e).length > 0, `${f.id}: empty evidence`);
          if (e.file !== undefined) {
            assert.ok(!e.file.startsWith("/"), e.file);
            assert.ok(!e.file.includes(".."), e.file);
          }
          if (e.line !== undefined) assert.ok(Number.isInteger(e.line));
        }
      }
      // every death-cause / sign finding points at something
      for (const f of s.findings)
        if (f.severity === "death-cause-likely" && f.axis !== "architecture")
          assert.ok(f.evidence.length > 0, `${f.id} has no evidence`);
    }
    const memo = snaps.find((s) => s.display.id === "dead-memo-cli");
    const c2 = memo?.findings.find((f) => f.id === "C2");
    assert.equal(c2?.severity, "death-cause-likely");
    assert.equal(c2?.evidence[0]?.file, ".kiro/steering/tech.md");
    assert.equal(typeof c2?.evidence[0]?.line, "number");
    assert.equal(c2?.evidence[1]?.file, "package.json");
    assert.deepEqual(findAbsolutePaths(JSON.stringify(snaps)), []);
  });

  test("the dataset passes the new layer through unchanged", () => {
    for (const s of snaps) {
      const d = datasetFromSnapshot(s);
      assert.equal(d.adoption.verdictKey, s.adoption.verdictKey);
      assert.deepEqual(d.adoption.barriers, s.adoption.barriers);
      assert.deepEqual(d.adoption.inventory, s.adoption.inventory);
      assert.deepEqual(d.findings, s.findings);
      assert.equal(d.verdictPremise, "legacy-axis-score");
    }
  });

  test("checkNewLayer flags an old verdict key, a lost finding mark and a count mismatch", () => {
    const s = structuredClone(snaps[0] as Snapshot);
    (s.adoption as { verdictKey: string }).verdictKey = "adopt";
    s.adoption.counts.total += 1;
    for (const f of s.findings) f.scoring = "scored";
    s.diagnosis.death += 1;
    const p = checkNewLayer("x", s);
    assert.ok(p.some((x) => x.includes("not a new key")));
    assert.ok(p.some((x) => x.includes("counts.total")));
    assert.ok(p.some((x) => x.includes("marked duplicate")));
    assert.ok(p.some((x) => x.includes("diagnosis counts")));
  });

  test("checkNewLayer flags missing blocks", () => {
    const s = structuredClone(snaps[0] as Snapshot) as Partial<Snapshot>;
    delete s.adoption;
    delete s.findings;
    const p = checkNewLayer("x", s as Snapshot);
    assert.equal(p.length, 2);
  });

  test("findingDetails marks architecture findings as unscored", () => {
    const dir = process.cwd();
    const now = new Date("2026-01-01T00:00:00Z");
    const diag = runDiagnosis(dir, now);
    const f = findingDetails(diag, runAdoptionEvaluation(dir, now));
    for (const x of f.filter((y) => y.axis === "architecture"))
      assert.equal(x.scoring, "unscored-axis");
  });
});

describe("duplicate marking (per-check-id deduction caps)", () => {
  const f = (
    id: string,
    severity: EvalFinding["severity"],
    file: string,
  ): EvalFinding => ({
    id,
    severity,
    title: `${id} ${file}`,
    meaning: "m",
    evidence: [{ file, line: 1 }],
  });
  const diagOf = (axes: { key: string; findings: EvalFinding[] }[]) => ({
    findings: axes.flatMap((a) =>
      a.findings.map((x) => ({ ...x, axis: a.key as "conventions" })),
    ),
  });
  const marks = (
    axis: string,
    findings: EvalFinding[],
  ): FindingDetail["scoring"][] => {
    const axes = [{ key: axis, findings }];
    return findingDetails(diagOf(axes), { axes }).map((x) => x.scoring);
  };

  test("three signs of one check: scored, duplicate, duplicate (cap 15)", () => {
    assert.deepEqual(
      marks("conventions", [
        f("C3", "sign", "a"),
        f("C3", "sign", "b"),
        f("C3", "sign", "c"),
      ]),
      ["scored", "duplicate", "duplicate"],
    );
  });

  test("three death-causes of one check: scored, scored, duplicate (cap 80)", () => {
    assert.deepEqual(
      marks("requirements", [
        f("R3", "death-cause-likely", "a"),
        f("R3", "death-cause-likely", "b"),
        f("R3", "death-cause-likely", "c"),
      ]),
      ["scored", "scored", "duplicate"],
    );
  });

  test("different ids, other severities and info are never duplicates; the cap is per axis", () => {
    assert.deepEqual(
      marks("conventions", [
        f("C3", "sign", "a"),
        f("C2", "sign", "a"),
        f("C1", "info", "a"),
        f("C1", "info", "b"),
        f("C4", "no-material", "a"),
      ]),
      ["scored", "scored", "scored", "scored", "scored"],
    );
    const axes = [
      { key: "conventions", findings: [f("X", "sign", "a")] },
      { key: "harness", findings: [f("X", "sign", "a")] },
    ];
    const two = findingDetails(diagOf(axes), { axes });
    assert.deepEqual(
      two.map((x) => x.scoring),
      ["scored", "scored"],
    );
  });

  test("the duplicate marks equal the engine's excluded count on every axis of a real run", () => {
    const dir = process.cwd();
    const now = new Date("2026-01-01T00:00:00Z");
    const ev = runAdoptionEvaluation(dir, now);
    const d = findingDetails(runDiagnosis(dir, now), ev);
    for (const a of ev.axes)
      assert.equal(
        d.filter((x) => x.axis === a.key && x.scoring === "duplicate").length,
        a.excluded,
      );
  });
});

describe("snapshot of a target without diagnostic material (README only)", () => {
  test("severity has one source: findings and diagnosis counts agree and the new-layer checks pass", () => {
    const { dir, cleanup } = makeRepo({ "README.md": "# hello\n" });
    try {
      const now = new Date("2026-11-17T00:00:00Z");
      const m = measure(
        runDiagnosis(dir, now),
        runAdoptionEvaluation(dir, now),
      );
      const s: Snapshot = {
        provenance: {
          repository: "x/readme-only",
          measuredOn: "2026-11-17",
          engineCommit: A,
          targetCommit: B,
          targetCommitDate: "2026-11-17",
          method: "test",
        },
        display: {
          id: "readme-only",
          tabLabel: "r",
          targetName: "readme-only",
          status: "s",
          meta: [],
        },
        ...m,
      };
      assert.deepEqual(checkNewLayer("readme-only", s), []);
      assert.deepEqual(checkSnapshot("readme-only", s), []);
      assert.equal(s.adoption.verdictKey, "undeterminable");
      // diagnosis keeps its own severity; the evaluation demotion is recorded, not mixed in
      const demoted = s.findings.filter(
        (x) => x.evaluatedSeverity === "no-material",
      );
      assert.ok(demoted.length > 0);
      assert.ok(demoted.every((x) => x.severity !== "no-material"));
      assert.equal(s.evaluation.excluded, 0);
    } finally {
      cleanup();
    }
  });
});

describe("checkNewLayer robustness and cross-checks", () => {
  const base = (): Snapshot => structuredClone(readSnapshots()[0] as Snapshot);

  test("counts.auto / counts.human are matched against the barrier list", () => {
    const s = base();
    s.adoption.counts.auto += 1;
    s.adoption.counts.human -= 1;
    assert.ok(
      checkNewLayer("x", s).some((p) => p.includes("counts auto/human")),
    );
  });

  test("a partial or malformed adoption block is reported, never a TypeError", () => {
    for (const mutate of [
      (a: Record<string, unknown>) => delete a["barriers"],
      (a: Record<string, unknown>) => delete a["counts"],
      (a: Record<string, unknown>) => (a["unconfirmed"] = "nope"),
      (a: Record<string, unknown>) => (a["inventory"] = null),
      (a: Record<string, unknown>) => delete a["construction"],
      (a: Record<string, unknown>) => delete a["aidlc"],
    ]) {
      const s = base();
      mutate(s.adoption as unknown as Record<string, unknown>);
      let p: string[] = [];
      assert.doesNotThrow(() => (p = checkNewLayer("x", s)));
      assert.ok(p.length > 0);
    }
    const s = base();
    (s as unknown as Record<string, unknown>)["adoption"] = {};
    assert.doesNotThrow(() => checkNewLayer("x", s));
    (s as unknown as Record<string, unknown>)["findings"] = {};
    assert.ok(
      checkNewLayer("x", s).some((p) => p.includes("findings is not a list")),
    );
  });
});

test("adoptionData passes the AI-DLC version note, the decision rule and the construction notes to the dashboard", () => {
  for (const s of readSnapshots()) {
    const a = adoptionData(s.adoption);
    assert.deepEqual(a.aidlc, s.adoption.aidlc);
    assert.deepEqual(a.construction, s.adoption.construction);
    assert.equal(a.decisionRule, s.adoption.decisionRule);
    assert.ok(a.construction.notes.length > 0);
  }
});

describe("verdict consistency in --verify", () => {
  const base = (id: string): Snapshot =>
    structuredClone(
      readSnapshots().find((s) => s.display.id === id) as Snapshot,
    );
  const set = (s: Snapshot, k: string, v: unknown): void => {
    (s.adoption as unknown as Record<string, unknown>)[k] = v;
  };

  test("the committed snapshots follow their own verdict rule", () => {
    for (const s of readSnapshots())
      assert.deepEqual(checkNewLayer(s.display.id, s), []);
  });

  test("adoptable with a barrier, not-feasible without 2 human C2 in one steering file, and a wrong label are flagged", () => {
    const s = base("dead-memo-cli");
    set(s, "verdictKey", "adoptable");
    set(s, "verdict", "導入可能");
    assert.ok(checkNewLayer("x", s).some((p) => p.includes("adoptable but")));

    const t = base("dead-memo-cli");
    set(t, "verdictKey", "not-feasible");
    set(t, "verdict", "まだ無理");
    assert.ok(
      checkNewLayer("x", t).some((p) => p.includes("not-feasible but")),
    );

    const u = base("dead-memo-cli");
    set(u, "verdict", "まだ無理");
    assert.ok(
      checkNewLayer("x", u).some((p) =>
        p.includes("does not match verdictKey"),
      ),
    );
  });

  test("two human C2 barriers in one steering file require not-feasible; a clean adoptable needs 0 barriers and 0 target unconfirmed", () => {
    const s = base("dead-link-cli");
    for (const b of s.adoption.barriers)
      if (b.id === "C2") b.remediation = "human";
    s.adoption.counts.auto = 0;
    s.adoption.counts.human = 4;
    assert.ok(
      checkNewLayer("x", s).some((p) => p.includes("2+ human C2 barriers")),
    );

    const c = base("third-party-dataset-b");
    set(c, "barriers", []);
    set(c, "verdictKey", "adoptable");
    set(c, "verdict", "導入可能");
    c.adoption.counts = {
      ...c.adoption.counts,
      total: 0,
      auto: 0,
      human: 0,
    };
    assert.deepEqual(checkNewLayer("x", c), []);
    c.adoption.counts.unconfirmedTarget = 1;
    c.adoption.unconfirmed = [
      { scope: "target", message: "m", assets: [] },
      ...c.adoption.unconfirmed.filter((u) => u.scope === "tool"),
    ];
    assert.ok(checkNewLayer("x", c).some((p) => p.includes("adoptable but")));
  });

  test("null entries in the lists are reported, not thrown", () => {
    for (const k of ["barriers", "unconfirmed", "inventory", "lost"]) {
      const s = base("third-party-dataset-a");
      (s.adoption as unknown as Record<string, unknown[]>)[k]?.push(
        null as never,
      );
      let p: string[] = [];
      assert.doesNotThrow(() => (p = checkNewLayer("x", s)));
      assert.ok(
        p.some((x) => x.includes("not an object")),
        k,
      );
    }
    const s = base("third-party-dataset-a");
    s.findings.push(null as never);
    let p: string[] = [];
    assert.doesNotThrow(() => (p = checkNewLayer("x", s)));
    assert.ok(p.some((x) => x.includes("findings has an entry")));
  });
});

test("findingDetails throws when diagnosis and evaluation disagree on the number of findings", () => {
  const f = (id: string): EvalFinding => ({
    id,
    severity: "sign",
    title: id,
    meaning: "m",
    evidence: [],
  });
  const diag = (n: number) => ({
    findings: Array.from({ length: n }, (_, i) => ({
      ...f(`C${i}`),
      axis: "conventions" as const,
    })),
  });
  const ev = {
    axes: [{ key: "conventions", findings: [f("C0"), f("C1")] }],
  };
  assert.doesNotThrow(() => findingDetails(diag(2), ev));
  assert.throws(() => findingDetails(diag(3), ev), /out of step/);
  assert.throws(() => findingDetails(diag(1), ev), /out of step/);
});

describe("targetCheckout", () => {
  const git = (cwd: string, ...args: string[]): void => {
    execFileSync(
      "git",
      [
        "-c",
        "user.name=t",
        "-c",
        "user.email=t@example.com",
        "-c",
        "commit.gpgsign=false",
        ...args,
      ],
      { cwd, stdio: "pipe" },
    );
  };

  test("returns HEAD and the UTC committer date for a checkout's own top level", () => {
    const { dir, cleanup } = makeRepo({ "a.txt": "x" });
    try {
      git(dir, "init", "-q");
      git(dir, "add", "a.txt");
      execFileSync(
        "git",
        [
          "-C",
          dir,
          "-c",
          "user.name=t",
          "-c",
          "user.email=t@example.com",
          "-c",
          "commit.gpgsign=false",
          "commit",
          "-q",
          "-m",
          "m",
          "--date=2026-11-12T00:56:04+09:00",
        ],
        {
          stdio: "pipe",
          env: {
            ...process.env,
            GIT_COMMITTER_DATE: "2026-11-12T00:56:04+09:00",
          },
        },
      );
      const c = targetCheckout(dir);
      assert.match(c?.head ?? "", /^[0-9a-f]{40}$/);
      assert.equal(c?.date, "2026-11-11");
    } finally {
      cleanup();
    }
  });

  test("a directory inside an outer repository is not mistaken for a checkout", () => {
    const { dir, cleanup } = makeRepo({ "inner/a.txt": "x" });
    try {
      git(dir, "init", "-q");
      git(dir, "add", ".");
      git(dir, "commit", "-q", "-m", "m");
      assert.ok(targetCheckout(dir) !== undefined);
      assert.equal(targetCheckout(join(dir, "inner")), undefined);
    } finally {
      cleanup();
    }
  });

  test("a plain directory (tarball) is not a checkout", () => {
    const { dir, cleanup } = makeRepo({ "a.txt": "x" });
    try {
      assert.equal(targetCheckout(dir), undefined);
    } finally {
      cleanup();
    }
  });
});

describe("undeterminable is for targets without diagnostic material only", () => {
  const readmeOnly = (): Snapshot => {
    const { dir, cleanup } = makeRepo({ "README.md": "# hello\n" });
    try {
      const now = new Date("2026-11-17T00:00:00Z");
      return {
        provenance: {
          repository: "x/readme-only",
          measuredOn: "2026-11-17",
          engineCommit: A,
          targetCommit: B,
          targetCommitDate: "2026-11-17",
          method: "test",
        },
        display: {
          id: "readme-only",
          tabLabel: "r",
          targetName: "readme-only",
          status: "s",
          meta: [],
        },
        ...measure(runDiagnosis(dir, now), runAdoptionEvaluation(dir, now)),
      };
    } finally {
      cleanup();
    }
  };

  test("a README-only target is undeterminable and passes", () => {
    const s = readmeOnly();
    assert.equal(s.adoption.verdictKey, "undeterminable");
    assert.ok(s.evaluation.axes.every((a) => a.score === null));
    assert.deepEqual(checkNewLayer("x", s), []);
  });

  test("another verdict for a target without material is flagged", () => {
    const s = readmeOnly();
    s.adoption.verdictKey = "adoptable";
    s.adoption.verdict = "導入可能";
    assert.ok(
      checkNewLayer("x", s).some((p) => p.includes("not undeterminable")),
    );
  });

  test("undeterminable for a target with material is flagged", () => {
    for (const s of readSnapshots()) {
      const t = structuredClone(s);
      t.adoption.verdictKey = "undeterminable";
      t.adoption.verdict = "判定不能";
      assert.ok(
        checkNewLayer("x", t).some((p) =>
          p.includes("has diagnostic material"),
        ),
        s.display.id,
      );
    }
  });

  test("an unreadable evaluation block does not throw", () => {
    const s = structuredClone(readSnapshots()[0] as Snapshot);
    (s as unknown as Record<string, unknown>)["evaluation"] = { axes: "x" };
    assert.doesNotThrow(() => checkNewLayer("x", s));
  });
});
