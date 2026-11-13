import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { openRepo } from "./repo.ts";
import { renderReport } from "./report.ts";
import { runDiagnosis } from "./run.ts";
import { withRepo } from "./test-helpers.ts";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const FIXTURE = join(ROOT, "fixtures", "healthy-mini");
const CLI = join(ROOT, "core", "diagnose.ts");

/** Hash of every file path + content below a directory (detects any write into it). */
function snapshot(dir: string): string {
  const repo = openRepo(dir);
  const h = createHash("sha256");
  for (const f of repo.walk("")) {
    h.update(f);
    h.update(readFileSync(join(dir, f)));
  }
  return h.digest("hex");
}

describe("healthy-mini fixture", () => {
  test("yields zero death-cause-likely findings", () => {
    const r = runDiagnosis(FIXTURE, new Date("2026-11-10T00:00:00Z"));
    const bad = r.findings.filter((f) => f.severity === "death-cause-likely");
    assert.deepEqual(
      bad.map((f) => `${f.id}: ${f.title}`),
      [],
    );
  });

  test("has no 'no material' items and only the expected sign (H5: no deny rules)", () => {
    const r = runDiagnosis(FIXTURE);
    assert.equal(
      r.findings.filter(
        (f) => f.severity === "no-material" && f.axis !== "architecture",
      ).length,
      0,
    );
    assert.deepEqual(
      r.findings.filter((f) => f.severity === "sign").map((f) => f.id),
      ["H5"],
    );
  });

  test("every finding carries axis, id, severity, evidence and a meaning", () => {
    for (const f of runDiagnosis(FIXTURE).findings) {
      assert.ok(f.axis && f.id && f.severity && f.meaning && f.title, f.id);
      assert.ok(f.evidence.length > 0, `${f.id} has evidence`);
    }
  });

  test("report contains the required sections and the no-approval statement", () => {
    const md = renderReport(
      runDiagnosis(FIXTURE, new Date("2026-11-10T00:00:00Z")),
    );
    for (const h of [
      "# 死因診断レポート",
      "## 総合判定",
      "## 軸別の診断結果",
      "## 判定できなかった項目",
      "## 蘇生計画",
    ]) {
      assert.ok(md.includes(h), h);
    }
    assert.match(md, /2026-11-10T00:00:00\.000Z/);
    assert.match(md, /いかなる変更も適用していない/);
    assert.match(md, /人間の承認が必要/);
  });
});

describe("report on an unhealthy repo", () => {
  test("lists no-material items and proposes treatments for the top findings", () => {
    withRepo(
      {
        "package.json": JSON.stringify({
          type: "module",
          engines: { node: ">=22" },
        }),
        ".kiro/steering/tech.md": "Node 16\nTBD\n",
      },
      (_repo, dir) => {
        const r = runDiagnosis(dir);
        const md = renderReport(r);
        assert.match(
          md,
          /## 判定できなかった項目（判定材料なし）[\s\S]*\[H1\]/,
        );
        assert.match(md, /Steering再生成\/更新/);
        assert.match(md, /未適用/);
        assert.ok(
          r.findings.some(
            (f) => f.id === "C2" && f.severity === "death-cause-likely",
          ),
        );
      },
    );
  });
});

describe("sick repo (dead-memo-cli style plants)", () => {
  test("detects each planted problem with evidence", () => {
    withRepo(
      {
        "package.json": JSON.stringify({
          type: "module",
          engines: { node: ">=22" },
          devDependencies: { vitest: "4.1.12" },
        }),
        ".kiro/steering/product.md": "# P\nmemo cli\n",
        ".kiro/steering/tech.md": "# T\n- Node 16\n- Tests: Jest\n",
        ".kiro/specs/memo/requirements.md": "# R\n検索は部分一致。TBD\n",
        ".kiro/specs/memo/design.md": "# D\n前方一致で実装。未定\n",
        ".kiro/specs/memo/tasks.md": "- [x] 1. a\n- [ ] 2. 最終\n",
        ".kiro/agents/reviewer.json": JSON.stringify({
          allowedTools: ["web_search"],
          useLegacyMcpJson: true,
        }),
        ".kiro/hooks/check.json": JSON.stringify({
          name: "c",
          when: { type: "fileEdited" },
          then: {},
        }),
        ".kiro/settings/mcp.json": JSON.stringify({
          mcpServers: { x: { command: "./nope.sh" } },
        }),
      },
      (_repo, dir) => {
        const fs = runDiagnosis(dir).findings;
        const has = (id: string, sev: string, re: RegExp) =>
          assert.ok(
            fs.some(
              (f) => f.id === id && f.severity === sev && re.test(f.title),
            ),
            `${id}/${sev}/${re}`,
          );
        has("R2", "death-cause-likely", /受け入れ条件/);
        has("R3", "sign", /合計2件/);
        has("R4", "sign", /最終タスクも未完了/);
        has("R5", "death-cause-likely", /食い違う/);
        has("C1", "sign", /structure/);
        has("C2", "death-cause-likely", /Node 16/);
        has("C2", "death-cause-likely", /Jest/);
        has("H2", "sign", /web_\*/);
        has("H2", "sign", /useLegacyMcpJson/);
        has("H3", "sign", /legacy format/);
        has("H4", "death-cause-likely", /MCP server/);
        has("H5", "sign", /denyルール/);
      },
    );
  });
});

describe("CLI smoke", () => {
  const run = (args: string[]) =>
    spawnSync(process.execPath, [CLI, ...args], {
      cwd: ROOT,
      encoding: "utf8",
    });

  test("runs against the healthy fixture, exits 0, writes the report, leaves the fixture untouched", () => {
    const before = snapshot(FIXTURE);
    const tmp = mkdtempSync(join(tmpdir(), "wall-doctor-cli-"));
    try {
      const out = join(tmp, "nested", "report.md");
      const res = run([FIXTURE, "--out", out]);
      assert.equal(res.status, 0, res.stderr);
      assert.match(res.stdout, /死因濃厚=0/);
      assert.match(res.stdout, /report written/);
      assert.match(readFileSync(out, "utf8"), /# 死因診断レポート/);
      assert.equal(snapshot(FIXTURE), before, "target repo must be unchanged");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("without --out prints a summary and writes nothing", () => {
    const res = run([FIXTURE]);
    assert.equal(res.status, 0, res.stderr);
    assert.doesNotMatch(res.stdout, /report written/);
  });

  test("usage errors exit non-zero", () => {
    assert.equal(run([]).status, 2);
    assert.equal(run([FIXTURE, "--bogus"]).status, 2);
    assert.equal(run([FIXTURE, "--out"]).status, 2);
    assert.equal(run([join(ROOT, "does-not-exist")]).status, 1);
  });

  test("refuses to write the report inside the target repo", () => {
    const before = snapshot(FIXTURE);
    const res = run([FIXTURE, "--out", join(FIXTURE, "report.md")]);
    assert.equal(res.status, 2);
    assert.match(res.stderr, /outside the target repo/);
    assert.equal(snapshot(FIXTURE), before);
  });
});
