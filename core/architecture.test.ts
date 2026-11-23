import assert from "node:assert/strict";
import { test } from "node:test";
import { checkArchitecture, detectUnits } from "./checks/architecture.ts";
import { runEvaluation } from "./evaluation.ts";
import { openRepo } from "./repo.ts";
import { renderReport } from "./report.ts";
import { runDiagnosis } from "./run.ts";
import { withLinkedRepo, withOutside, withRepo } from "./test-helpers.ts";
import type { Finding } from "./types.ts";

const pkg = (o: Record<string, unknown>): string => JSON.stringify(o);
const sev = (fs: Finding[], id: string): string | undefined =>
  fs.find((f) => f.id === id)?.severity;

const divergent: Record<string, string> = {
  "package.json": pkg({ name: "root", private: true }),
  "api/package.json": pkg({
    name: "api",
    type: "module",
    devDependencies: { vitest: "1", typescript: "5", eslint: "9" },
  }),
  "api/src/logger.ts": "export {};",
  "api/src/config.ts": "export {};",
  "web/package.json": pkg({
    name: "web",
    devDependencies: { jest: "29" },
    dependencies: { api: "1.0.0" },
  }),
  "web/src/logger.js": "module.exports = {};",
  "web/src/config.js": "module.exports = {};",
};

test("divergent two-unit repo fires A1..A4", () => {
  withRepo(divergent, (repo) => {
    const fs = checkArchitecture(repo);
    assert.equal(sev(fs, "A1"), "sign");
    assert.equal(sev(fs, "A2"), "death-cause-likely");
    assert.equal(sev(fs, "A3"), "death-cause-likely");
    assert.equal(sev(fs, "A4"), "sign");
    const a2 = fs.find((f) => f.id === "A2");
    assert.ok(a2?.evidence.some((e) => e.value?.includes("vitest")));
    assert.ok(
      fs
        .find((f) => f.id === "A3")
        ?.evidence.some((e) => e.file === "web/src/logger.js"),
    );
  });
});

test("aligned two-unit repo with ADR, shared package and contract is info", () => {
  withRepo(
    {
      "a/package.json": pkg({
        name: "a",
        type: "module",
        dependencies: { "@x/shared": "1", b: "1" },
      }),
      "a/src/logger.ts": "",
      "b/package.json": pkg({ name: "b", type: "module" }),
      "b/src/logger.ts": "",
      "shared/package.json": pkg({ name: "@x/shared", type: "module" }),
      "docs/adr/0001-split.md": "# split",
      "openapi.yaml": "openapi: 3.0.0",
    },
    (repo) => {
      const fs = checkArchitecture(repo);
      assert.deepEqual(
        fs.map((f) => f.severity),
        ["info", "info", "info", "info"],
      );
    },
  );
});

test("A2: one divergent dimension is a sign; A3: one kind is a sign", () => {
  withRepo(
    {
      "a/package.json": pkg({ name: "a", type: "module" }),
      "a/logger.ts": "",
      "b/package.json": pkg({ name: "b" }),
      "b/logger.ts": "",
    },
    (repo) => {
      const fs = checkArchitecture(repo);
      assert.equal(sev(fs, "A2"), "sign");
      assert.equal(sev(fs, "A3"), "sign");
    },
  );
});

test("A4 fires on cross-boundary relative import and is cleared by contracts/", () => {
  const files = {
    "a/package.json": pkg({ name: "a" }),
    "a/index.js": 'const x = require("../b/lib.js");',
    "b/package.json": pkg({ name: "b" }),
    "b/lib.js": "",
  };
  withRepo(files, (repo) =>
    assert.equal(sev(checkArchitecture(repo), "A4"), "sign"),
  );
  withRepo({ ...files, "contracts/a.md": "x" }, (repo) =>
    assert.equal(sev(checkArchitecture(repo), "A4"), "info"),
  );
});

test("single-unit and root-only repos are all no-material", () => {
  withRepo({ "package.json": pkg({ name: "solo" }) }, (repo) => {
    const fs = checkArchitecture(repo);
    assert.deepEqual(
      fs.map((f) => `${f.id}:${f.severity}`),
      ["A1:no-material", "A2:no-material", "A3:no-material", "A4:no-material"],
    );
  });
  withRepo({ "README.md": "x" }, (repo) =>
    assert.ok(
      checkArchitecture(repo).every((f) => f.severity === "no-material"),
    ),
  );
});

test("root package.json is excluded when sub packages exist; depth and node_modules limits", () => {
  withRepo(
    {
      "package.json": pkg({ name: "root" }),
      "a/package.json": pkg({ name: "a" }),
      "a/b/c/package.json": pkg({ name: "deep3" }),
      "a/b/c/d/package.json": pkg({ name: "deep4" }),
      "node_modules/x/package.json": pkg({ name: "x" }),
      "noname/package.json": pkg({ private: true }),
    },
    (repo) => {
      const names = detectUnits(repo).units.map((u) => u.name);
      assert.deepEqual(names, ["a", "deep3"]);
    },
  );
});

test("report renders the architecture axis heading; evaluation ignores it", () => {
  withRepo(divergent, (repo, dir) => {
    const r = runDiagnosis(dir, new Date(0));
    assert.match(renderReport(r), /### アーキテクチャ（Architecture）/);
    assert.ok(r.findings.some((f) => f.axis === "architecture"));
    const ev = runEvaluation(dir, new Date(0));
    assert.ok(
      ev.axes.every((a) => a.findings.every((f) => !/^A\d$/.test(f.id))),
    );
    assert.ok(repo.exists("package.json"));
  });
});

test("fixtures/healthy-mini: A1..A4 are all no-material", () => {
  const repo = openRepo("fixtures/healthy-mini");
  const fs = checkArchitecture(repo);
  assert.deepEqual(
    fs.map((f) => `${f.id}:${f.severity}`),
    ["A1:no-material", "A2:no-material", "A3:no-material", "A4:no-material"],
  );
});

test("A1: steering architecture heading counts as a design record", () => {
  withRepo(
    {
      "a/package.json": pkg({ name: "a" }),
      "b/package.json": pkg({ name: "b" }),
      ".kiro/steering/structure.md": "# Notes\n\n## Architecture decisions\n",
    },
    (repo) => assert.equal(sev(checkArchitecture(repo), "A1"), "info"),
  );
  withRepo(
    {
      "a/package.json": pkg({ name: "a" }),
      "b/package.json": pkg({ name: "b" }),
      ".kiro/steering/structure.md": "# Notes\n\nno headings of interest\n",
    },
    (repo) => assert.equal(sev(checkArchitecture(repo), "A1"), "sign"),
  );
});

test("A4 fires on dependencies-only inter-unit dependency", () => {
  withRepo(
    {
      "a/package.json": pkg({ name: "a", dependencies: { b: "1" } }),
      "b/package.json": pkg({ name: "b" }),
    },
    (repo) => assert.equal(sev(checkArchitecture(repo), "A4"), "sign"),
  );
});

test("A2: missing type equals commonjs; lint dependency vs config file is aligned", () => {
  withRepo(
    {
      "a/package.json": pkg({ name: "a", type: "commonjs" }),
      "b/package.json": pkg({ name: "b" }),
    },
    (repo) => assert.equal(sev(checkArchitecture(repo), "A2"), "info"),
  );
  withRepo(
    {
      "a/package.json": pkg({
        name: "a",
        devDependencies: { eslint: "9" },
      }),
      "b/package.json": pkg({ name: "b" }),
      "b/eslint.config.mjs": "export default [];",
    },
    (repo) => assert.equal(sev(checkArchitecture(repo), "A2"), "info"),
  );
  withRepo(
    {
      "a/package.json": pkg({ name: "a", type: "module" }),
      "b/package.json": pkg({ name: "b" }),
    },
    (repo) => assert.equal(sev(checkArchitecture(repo), "A2"), "sign"),
  );
});

test("A3: third-party 'common-tags' dependency is not a shared module", () => {
  withRepo(
    {
      "a/package.json": pkg({
        name: "a",
        dependencies: { "common-tags": "1" },
      }),
      "a/logger.ts": "",
      "b/package.json": pkg({ name: "b" }),
      "b/logger.ts": "",
    },
    (repo) => assert.equal(sev(checkArchitecture(repo), "A3"), "sign"),
  );
});

test("A3: shared dependency or referenced shared directory resolves duplication", () => {
  const base = {
    "a/logger.ts": "",
    "b/package.json": pkg({ name: "b" }),
    "b/logger.ts": "",
  };
  withRepo(
    {
      ...base,
      "a/package.json": pkg({ name: "a", dependencies: { "@x/shared": "1" } }),
      "libs/shared/package.json": pkg({ name: "@x/shared" }),
    },
    (repo) => assert.equal(sev(checkArchitecture(repo), "A3"), "info"),
  );
  withRepo(
    {
      ...base,
      "a/package.json": pkg({ name: "a" }),
      "a/index.ts": 'import { l } from "../shared/log.ts";',
      "shared/log.ts": "",
    },
    (repo) => assert.equal(sev(checkArchitecture(repo), "A3"), "info"),
  );
  withRepo(
    {
      ...base,
      "a/package.json": pkg({ name: "a" }),
      "shared/log.ts": "",
    },
    (repo) => assert.equal(sev(checkArchitecture(repo), "A3"), "sign"),
  );
});

// Issue #122: monorepo links inside the root keep working; a unit linked in
// from outside the root is not read.
const linkedMonorepo: Record<string, string> = {
  "package.json": pkg({
    name: "root",
    private: true,
    workspaces: ["apps/*", "packages/*"],
  }),
  "apps/web/package.json": pkg({
    name: "web",
    type: "module",
    dependencies: { lib: "1" },
  }),
  "apps/web/src/logger.ts": "export {};",
  "packages/lib/package.json": pkg({ name: "lib", type: "module" }),
  "packages/lib/src/index.ts": "export {};",
};

test("an internal monorepo link (apps/web/lib -> ../../packages/lib) gives the same units and findings as a copy", () => {
  const copy = {
    ...linkedMonorepo,
    "apps/web/lib/package.json":
      linkedMonorepo["packages/lib/package.json"] ?? "",
    "apps/web/lib/src/index.ts": "export {};",
  };
  const expected = withRepo(copy, (repo) => ({
    units: detectUnits(repo),
    findings: checkArchitecture(repo),
  }));
  withLinkedRepo(
    linkedMonorepo,
    { "apps/web/lib": "../../packages/lib" },
    (repo) => {
      assert.deepEqual(detectUnits(repo), expected.units);
      assert.deepEqual(checkArchitecture(repo), expected.findings);
      assert.deepEqual(repo.outsideLinks(), []);
    },
  );
});

test("a unit linked in from outside the root is not a unit and is noted", () => {
  withOutside(
    { "package.json": pkg({ name: "outside-unit", type: "commonjs" }) },
    (out) => {
      const expected = withRepo(linkedMonorepo, (repo) => detectUnits(repo));
      withLinkedRepo(linkedMonorepo, { "apps/ext": out }, (repo, dir) => {
        assert.deepEqual(detectUnits(repo), expected);
        assert.doesNotMatch(
          JSON.stringify(checkArchitecture(repo)),
          /outside-unit/,
        );
        const d = runDiagnosis(dir, new Date("2026-01-01T00:00:00Z"));
        assert.deepEqual(d.outsideLinks, { paths: ["apps/ext"], omitted: 0 });
      });
    },
  );
});
