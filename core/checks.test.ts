import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  checkC1,
  checkC2,
  checkC3,
  checkC4,
  extractModuleClaim,
  extractPathRefs,
  extractTestFrameworkClaims,
} from "./checks/conventions.ts";
import {
  checkH1,
  checkH2,
  checkH3,
  checkH4,
  checkH5,
} from "./checks/harness.ts";
import {
  checkR1,
  checkR2,
  checkR3,
  checkR4,
  checkR5,
} from "./checks/requirements.ts";
import { detectUnits } from "./checks/architecture.ts";
import { conventionSources } from "./checks/conventions.ts";
import { renderReport } from "./report.ts";
import { runDiagnosis } from "./run.ts";
import { withLinkedRepo, withOutside, withRepo } from "./test-helpers.ts";

const lines = (n: number): string =>
  Array.from({ length: n }, (_, i) => `line ${i + 1}`).join("\n");

describe("Issue #16 regression: H3 legacy hooks", () => {
  test("legacy .kiro.hook only: H3 sign, not no-material", () => {
    withRepo(
      {
        ".kiro/hooks/lint.kiro.hook":
          '{"name":"x","when":{"type":"fileEdited"}}',
      },
      (repo) => {
        const fs = checkH3(repo);
        assert.equal(fs.length, 1);
        assert.equal(fs[0]?.severity, "sign");
        assert.equal(fs[0]?.evidence[0]?.file, ".kiro/hooks/lint.kiro.hook");
      },
    );
  });
  test("legacy .kiro/hooks/*.hook and nested *.kiro.hook are found; broken content does not crash", () => {
    withRepo(
      {
        ".kiro/hooks/a.hook": "{ nope",
        "sub/dir/b.kiro.hook": "\u0000garbage",
      },
      (repo) => {
        const [f] = checkH3(repo);
        assert.equal(f?.severity, "sign");
        assert.equal(f?.evidence.length, 2);
      },
    );
  });
  test("legacy alongside v1 JSON hooks is still reported as a sign", () => {
    withRepo(
      {
        ".kiro/hooks/ok.json": JSON.stringify({
          version: "v1",
          hooks: [{ trigger: "PostFileSave", action: { type: "command" } }],
        }),
        ".kiro/hooks/old.kiro.hook": "{}",
      },
      (repo) => {
        const fs = checkH3(repo);
        assert.equal(fs.length, 1);
        assert.equal(fs[0]?.severity, "sign");
        assert.match(fs[0]?.title ?? "", /legacy hook format/);
      },
    );
  });
});

describe("Issue #16 regression: C2(b) ESM", () => {
  const b = (pkg: object, text: string) =>
    withRepo(
      {
        "package.json": JSON.stringify(pkg),
        ".kiro/steering/tech.md": text,
      },
      (repo) => checkC2(repo).filter((f) => /\(b\)/.test(f.title)),
    );
  test("ESM claims matching type=module yield no module finding", () => {
    for (const t of [
      "- Use ES module imports\n",
      "- Use ES modules\n- No CommonJS\n",
      "- ESM only\n- Don't use require()\n- Don't use CommonJS\n",
      "- Skip CJS; CommonJS is deprecated here\n",
    ])
      assert.deepEqual(b({ type: "module" }, t), [], t);
  });
  test("ESM claim with type=commonjs or missing type still fires", () => {
    assert.equal(b({ type: "commonjs" }, "- Use ES modules\n").length, 1);
    assert.equal(b({}, "- Use ES module imports\n").length, 1);
  });
  test("CommonJS claim vs type=module still fires", () => {
    assert.equal(b({ type: "module" }, "- Modules: CommonJS\n").length, 1);
  });
});

describe("R3 TBD count", () => {
  test("counts TBD / 未定 / 要確認 with file and line numbers", () => {
    withRepo(
      {
        ".kiro/specs/a/requirements.md":
          "# R\nTBD: 閾値\nok\n要確認 と 未定 が同じ行\n",
        ".kiro/steering/tech.md": "# T\nnothing\n",
      },
      (repo) => {
        const [f] = checkR3(repo);
        assert.equal(f?.severity, "sign");
        assert.match(f?.title ?? "", /合計3件/);
        const ev = f?.evidence[0];
        assert.equal(ev?.file, ".kiro/specs/a/requirements.md");
        assert.deepEqual(ev?.lines, [2, 4]);
      },
    );
  });

  test("does not count 未定義 and caps the line list at 10", () => {
    const many = Array.from({ length: 15 }, () => "TBD").join("\n");
    withRepo({ ".kiro/specs/a/design.md": `未定義の値\n${many}\n` }, (repo) => {
      const [f] = checkR3(repo);
      assert.equal(f?.evidence[0]?.lines?.length, 10);
      assert.match(f?.evidence[0]?.value ?? "", /^15件/);
    });
  });

  test("no material when there are no specs or steering", () => {
    withRepo({ "README.md": "x" }, (repo) => {
      assert.equal(checkR3(repo)[0]?.severity, "no-material");
    });
  });
});

describe("C3 referenced paths", () => {
  test("reports a missing referenced path and accepts an existing one", () => {
    withRepo(
      {
        ".kiro/steering/structure.md":
          "# S\n共通処理は `src/utils/` に置く。\nエントリは `src/index.ts`。\n",
        "src/index.ts": "export {};\n",
      },
      (repo) => {
        const [f] = checkC3(repo);
        assert.equal(f?.severity, "sign");
        assert.equal(f?.evidence.length, 1);
        assert.equal(f?.evidence[0]?.value, "src/utils");
        assert.equal(f?.evidence[0]?.file, ".kiro/steering/structure.md");
        assert.equal(f?.evidence[0]?.line, 2);
      },
    );
  });

  test("extractPathRefs ignores URLs, tree lines and prose like and/or", () => {
    assert.deepEqual(
      extractPathRefs("see https://example.com/a/b and/or CI/CD"),
      [],
    );
    assert.deepEqual(extractPathRefs("├── src/utils/   # helpers"), []);
    assert.deepEqual(extractPathRefs("use `src/utils/` and docs/guide.md"), [
      "src/utils",
      "docs/guide.md",
    ]);
    assert.deepEqual(extractPathRefs('"file://.kiro/steering/**/*.md"'), [
      ".kiro/steering",
    ]);
  });

  test("extractPathRefs counts only text clearly written as a path", () => {
    // not paths: URLs, package names, domains, plain words, bare directories
    assert.deepEqual(extractPathRefs("see https://example.com/a/b.md"), []);
    assert.deepEqual(
      extractPathRefs("install @scope/name and @scope/pkg/x.js"),
      [],
    );
    assert.deepEqual(
      extractPathRefs("`@scope/name` and `https://x.dev/a/b`"),
      [],
    );
    assert.deepEqual(extractPathRefs("visit `www.example.com/docs/a`"), []);
    assert.deepEqual(
      extractPathRefs("Express/Koa, client/server, docs/ and tests/"),
      [],
    );
    assert.deepEqual(
      extractPathRefs("the services/ folder and build/output dirs"),
      [],
    );
    assert.deepEqual(
      extractPathRefs("[spec](https://example.com/spec/a.md)"),
      [],
    );
    assert.deepEqual(extractPathRefs("[top](#intro) [mail](mailto:a@b.c)"), []);
    // paths: backticks, link targets, bare prefix / extension forms
    assert.deepEqual(extractPathRefs("`lib/missing/` is here"), [
      "lib/missing",
    ]);
    assert.deepEqual(extractPathRefs("see [guide](docs/guide.md#top)"), [
      "docs/guide.md",
    ]);
    assert.deepEqual(extractPathRefs('see ![img](assets/a.png "t")'), [
      "assets/a.png",
    ]);
    assert.deepEqual(
      extractPathRefs("run ./scripts/x.sh then src/app/ and .kiro/hooks/"),
      ["scripts/x.sh", "src/app", ".kiro/hooks"],
    );
    assert.deepEqual(extractPathRefs("edit config/app.yaml now"), [
      "config/app.yaml",
    ]);
  });

  test("a prose-only mention does not create a false missing path, but a backticked one is still detected", () => {
    withRepo(
      {
        ".kiro/steering/structure.md":
          "# S\nThe services/ and routes/ folders, see https://example.com/docs/a.md and @scope/pkg.\nUse [guide](docs/gone.md) and `lib/gone/`.\n",
      },
      (repo) => {
        const [f] = checkC3(repo);
        assert.equal(f?.severity, "sign");
        assert.deepEqual(
          f?.evidence.map((e) => e.value),
          ["lib/gone", "docs/gone.md"],
        );
      },
    );
  });

  test("no material without steering", () => {
    withRepo({ "README.md": "x" }, (repo) => {
      assert.equal(checkC3(repo)[0]?.severity, "no-material");
    });
  });
});

describe("H2 auto-conversion patterns", () => {
  test("detects web_* in allowedTools and useLegacyMcpJson", () => {
    withRepo(
      {
        ".kiro/agents/reviewer.json": JSON.stringify({
          name: "reviewer",
          allowedTools: ["read", "web_search", "web_fetch"],
          useLegacyMcpJson: true,
        }),
      },
      (repo) => {
        const fs = checkH2(repo);
        const web = fs.find((f) => /web_\*/.test(f.title));
        assert.equal(web?.severity, "sign");
        assert.deepEqual(
          web?.evidence.map((e) => e.value),
          ['allowedTools: "web_search"', 'allowedTools: "web_fetch"'],
        );
        assert.ok(
          fs.some(
            (f) => /useLegacyMcpJson/.test(f.title) && f.severity === "sign",
          ),
        );
        const v2 = fs.find((f) =>
          /自動変換で警告が出る可能性が高い/.test(f.title),
        );
        assert.equal(v2?.severity, "info");
        assert.match(v2?.detail ?? "", /欠陥と断定するものではなく/);
      },
    );
  });

  test("a top-level toolsSettings is a sign apart from the allowedTools info (Issue #156)", () => {
    withRepo(
      {
        ".kiro/agents/a.json": JSON.stringify({
          name: "a",
          allowedTools: ["read"],
          toolsSettings: { shell: { deniedCommands: ["rm -rf"] } },
        }),
      },
      (repo) => {
        const fs = checkH2(repo);
        assert.deepEqual(
          fs.map((f) => [f.severity, f.evidence.map((e) => e.value)]),
          [
            ["info", ['top-level key "allowedTools"']],
            ["sign", ['top-level key "toolsSettings"']],
          ],
        );
        assert.match(fs[1]?.detail ?? "", /deny ルールを持ちうる/);
      },
    );
  });

  test("clean agent yields a single info finding", () => {
    withRepo(
      { ".kiro/agents/a.json": JSON.stringify({ name: "a", tools: ["read"] }) },
      (repo) => {
        const fs = checkH2(repo);
        assert.equal(fs.length, 1);
        assert.equal(fs[0]?.severity, "info");
      },
    );
  });
});

describe("H5 deny rules", () => {
  test("absence is a sign", () => {
    withRepo(
      {
        ".kiro/agents/a.json": JSON.stringify({ name: "a", tools: ["read"] }),
        ".kiro/settings/mcp.json": JSON.stringify({ mcpServers: {} }),
      },
      (repo) => {
        const [f] = checkH5(repo);
        assert.equal(f?.severity, "sign");
        assert.match(f?.title ?? "", /denyルールがどこにも定義されていない/);
      },
    );
  });

  test("a non-empty deny key anywhere counts; an empty one does not", () => {
    withRepo(
      {
        ".kiro/agents/a.json": JSON.stringify({
          name: "a",
          toolsSettings: { shell: { deniedCommands: ["rm -rf"] } },
        }),
      },
      (repo) => {
        const [f] = checkH5(repo);
        assert.equal(f?.severity, "info");
        assert.equal(
          f?.evidence[0]?.value,
          "toolsSettings.shell.deniedCommands",
        );
      },
    );
    withRepo(
      { ".kiro/agents/a.json": JSON.stringify({ name: "a", deny: [] }) },
      (repo) => {
        assert.equal(checkH5(repo)[0]?.severity, "sign");
      },
    );
  });

  test("no material when there are no agents or settings", () => {
    withRepo({ "README.md": "x" }, (repo) => {
      assert.equal(checkH5(repo)[0]?.severity, "no-material");
    });
  });
});

describe("requirements axis", () => {
  test("R1 flags absence of any spec as death-cause-likely", () => {
    withRepo({ "README.md": "x" }, (repo) => {
      assert.equal(checkR1(repo)[0]?.severity, "death-cause-likely");
    });
  });

  test("R1 reports missing sibling docs per spec", () => {
    withRepo({ ".kiro/specs/a/requirements.md": "# r" }, (repo) => {
      const [f] = checkR1(repo);
      assert.equal(f?.severity, "sign");
      assert.match(f?.title ?? "", /design\.md, tasks\.md/);
    });
  });

  test("R2 missing acceptance criteria is death-cause-likely", () => {
    withRepo(
      {
        ".kiro/specs/a/requirements.md":
          "# R\n## 例外系\nx\n## 非機能要件\ny\n",
      },
      (repo) => {
        const [f] = checkR2(repo);
        assert.equal(f?.severity, "death-cause-likely");
        assert.match(f?.title ?? "", /受け入れ条件/);
      },
    );
  });

  test("R2 ignores headings inside code fences", () => {
    withRepo(
      { ".kiro/specs/a/requirements.md": "# R\n```\n## 受け入れ条件\n```\n" },
      (repo) => assert.equal(checkR2(repo)[0]?.severity, "death-cause-likely"),
    );
  });

  test("R4 counts checked/unchecked and notes unchecked final task", () => {
    withRepo(
      {
        ".kiro/specs/a/tasks.md":
          "- [x] 1. one\n- [ ] 2. two\n  - [ ] 2.1 sub\n- [ ] 3. final check\n",
      },
      (repo) => {
        const [f] = checkR4(repo);
        assert.equal(f?.severity, "sign");
        assert.match(
          f?.evidence[0]?.value ?? "",
          /checked=1 \/ unchecked=3 \/ total=4/,
        );
        assert.deepEqual(
          f?.evidence.slice(1).map((e) => e.value),
          ["2. two", "2.1 sub", "3. final check"],
        );
        assert.match(f?.title ?? "", /最終タスクも未完了/);
      },
    );
  });

  test("R5 flags 部分一致 vs 前方一致 and quotes both lines", () => {
    withRepo(
      {
        ".kiro/specs/memo/requirements.md": "# R\n検索は部分一致とする。\n",
        ".kiro/specs/memo/design.md": "# D\n- 検索は前方一致で実装する。\n",
      },
      (repo) => {
        const [f] = checkR5(repo);
        assert.equal(f?.severity, "death-cause-likely");
        assert.deepEqual(
          f?.evidence.map((e) => [e.file, e.line, e.value]),
          [
            [".kiro/specs/memo/requirements.md", 2, "検索は部分一致とする。"],
            [".kiro/specs/memo/design.md", 2, "- 検索は前方一致で実装する。"],
          ],
        );
      },
    );
  });

  test("R5 is no-material when one side states no strategy", () => {
    withRepo(
      {
        ".kiro/specs/memo/requirements.md": "# R\n検索は部分一致とする。\n",
        ".kiro/specs/memo/design.md": "# D\nnothing\n",
      },
      (repo) => assert.equal(checkR5(repo)[0]?.severity, "no-material"),
    );
  });
});

describe("conventions axis", () => {
  test("C1 missing steering dir is death-cause-likely; missing structure is a sign", () => {
    withRepo({ "README.md": "x" }, (repo) => {
      assert.equal(checkC1(repo)[0]?.severity, "death-cause-likely");
    });
    withRepo(
      { ".kiro/steering/product.md": "x", ".kiro/steering/tech.md": "x" },
      (repo) => {
        const [f] = checkC1(repo);
        assert.equal(f?.severity, "sign");
        assert.match(f?.title ?? "", /structure/);
      },
    );
  });

  test("C2(a) Node 16 vs engines >=22", () => {
    withRepo(
      {
        "package.json": JSON.stringify({
          type: "module",
          engines: { node: ">=22" },
        }),
        ".kiro/steering/tech.md": "# T\nRuntime: Node 16\n",
      },
      (repo) => {
        const f = checkC2(repo).find((x) => /Node 16/.test(x.title));
        assert.equal(f?.severity, "death-cause-likely");
        assert.equal(f?.evidence[0]?.line, 2);
        assert.equal(f?.evidence[1]?.file, "package.json");
      },
    );
  });

  test("C2(b) CommonJS in steering vs type=module (and the reverse)", () => {
    withRepo(
      {
        "package.json": JSON.stringify({ type: "module" }),
        ".kiro/steering/tech.md": "- Modules: CommonJS (require)\n",
      },
      (repo) =>
        assert.ok(
          checkC2(repo).some(
            (f) => /\(b\)/.test(f.title) && f.severity === "death-cause-likely",
          ),
        ),
    );
    withRepo(
      {
        "package.json": JSON.stringify({}),
        ".kiro/steering/tech.md": "- ESM only\n",
      },
      (repo) => assert.ok(checkC2(repo).some((f) => /\(b\)/.test(f.title))),
    );
  });

  test("C2(c) Jest in steering vs Vitest in devDependencies", () => {
    withRepo(
      {
        "package.json": JSON.stringify({
          type: "module",
          devDependencies: { vitest: "4.1.12" },
        }),
        ".kiro/steering/tech.md": "- Tests: Jest\n",
      },
      (repo) => {
        const f = checkC2(repo).find((x) => /\(c\)/.test(x.title));
        assert.equal(f?.severity, "death-cause-likely");
        assert.match(f?.title ?? "", /Vitest/);
      },
    );
  });

  test("C2 is no-material without package.json", () => {
    withRepo({ ".kiro/steering/tech.md": "Node 16\n" }, (repo) => {
      assert.equal(checkC2(repo)[0]?.severity, "no-material");
    });
  });

  test("C4 flags thin steering files (<10 non-empty lines)", () => {
    withRepo(
      { ".kiro/steering/a.md": "x\n\n\ny\n", ".kiro/steering/b.md": lines(12) },
      (repo) => {
        const [f] = checkC4(repo);
        assert.equal(f?.severity, "sign");
        assert.deepEqual(
          f?.evidence.map((e) => e.file),
          [".kiro/steering/a.md"],
        );
      },
    );
  });
});

describe("harness axis", () => {
  test("H1 reports JSON parse failures", () => {
    withRepo({ ".kiro/agents/bad.json": "{ nope" }, (repo) => {
      const [f] = checkH1(repo);
      assert.equal(f?.severity, "death-cause-likely");
      assert.equal(f?.evidence[0]?.file, ".kiro/agents/bad.json");
    });
  });

  test("H3 distinguishes alias, legacy when.type, userTriggered and canonical", () => {
    withRepo(
      {
        ".kiro/hooks/alias.json": JSON.stringify({
          version: "v1",
          hooks: [
            {
              name: "a",
              trigger: "preToolUse",
              action: { type: "command", command: "x" },
            },
          ],
        }),
        ".kiro/hooks/legacy.json": JSON.stringify({
          name: "check",
          when: { type: "fileEdited", patterns: ["*.ts"] },
          then: { type: "askAgent", prompt: "x" },
        }),
        ".kiro/hooks/manual.json": JSON.stringify({
          name: "m",
          when: { type: "userTriggered" },
          then: {},
        }),
        ".kiro/hooks/unknown.json": JSON.stringify({
          version: "v1",
          hooks: [
            {
              name: "u",
              trigger: "OnSaveish",
              action: { type: "command", command: "x" },
            },
          ],
        }),
        ".kiro/hooks/good.json": JSON.stringify({
          version: "v1",
          hooks: [
            {
              name: "g",
              trigger: "PostFileSave",
              action: { type: "command", command: "x" },
            },
          ],
        }),
      },
      (repo) => {
        const fs = checkH3(repo);
        const by = (re: RegExp) =>
          fs.find(
            (f) =>
              re.test(f.title) ||
              f.evidence.some((e) => re.test(e.value ?? "")),
          );
        const alias = by(/legacy alias — migration recommended/);
        assert.equal(alias?.severity, "info");
        assert.equal(
          alias?.evidence[0]?.value,
          'hooks[0].trigger = "preToolUse"',
        );
        const legacy = fs.find((f) =>
          f.evidence.some((e) => e.value === 'when.type = "fileEdited"'),
        );
        assert.equal(legacy?.severity, "sign");
        assert.match(legacy?.title ?? "", /legacy format \/ likely non-firing/);
        const manual = by(/legacy, no v1 equivalent/);
        assert.equal(manual?.severity, "info");
        const unknown = fs.find((f) =>
          f.evidence.some((e) => e.value === 'hooks[0].trigger = "OnSaveish"'),
        );
        assert.equal(unknown?.severity, "sign");
        assert.ok(
          !fs.some((f) =>
            f.evidence.some((e) => e.file === ".kiro/hooks/good.json"),
          ),
        );
      },
    );
  });

  test("H3 v1-shaped file with legacy trigger 'fileEdited' in hooks[] is a sign; canonical PostFileSave yields none", () => {
    const hook = (trigger: string) => ({
      name: "h",
      trigger,
      action: { type: "command", command: "npm test" },
    });
    withRepo(
      {
        ".kiro/hooks/legacy-in-v1.json": JSON.stringify({
          version: "v1",
          hooks: [hook("fileEdited")],
        }),
      },
      (repo) => {
        const fs = checkH3(repo);
        assert.equal(fs.length, 1);
        assert.equal(fs[0]?.severity, "sign");
        assert.match(
          fs[0]?.title ?? "",
          /legacy format \/ likely non-firing in the current schema/,
        );
        assert.equal(
          fs[0]?.evidence[0]?.value,
          'hooks[0].trigger = "fileEdited"',
        );
      },
    );
    withRepo(
      {
        ".kiro/hooks/ok.json": JSON.stringify({
          version: "v1",
          hooks: [hook("PostFileSave")],
        }),
      },
      (repo) => {
        const fs = checkH3(repo);
        assert.equal(fs.length, 1);
        assert.equal(fs[0]?.severity, "info");
        assert.match(
          fs[0]?.title ?? "",
          /v1スキーマ\+標準トリガーに沿っている/,
        );
      },
    );
  });

  test("H3 alias recommendations map to the right v1 triggers", () => {
    const expected: Record<string, string> = {
      agentSpawn: "SessionStart",
      userPromptSubmit: "UserPromptSubmit",
      preToolUse: "PreToolUse",
      postToolUse: "PostToolUse",
      stop: "Stop",
    };
    for (const [alias, target] of Object.entries(expected)) {
      withRepo(
        {
          ".kiro/hooks/a.json": JSON.stringify({
            version: "v1",
            hooks: [
              {
                name: "h",
                trigger: alias,
                action: { type: "command", command: "x" },
              },
            ],
          }),
        },
        (repo) => {
          const [f] = checkH3(repo);
          assert.equal(f?.severity, "info");
          assert.match(
            f?.title ?? "",
            new RegExp(
              `legacy alias — migration recommended（${alias} → ${target}）`,
            ),
          );
        },
      );
    }
  });

  test("H4 flags a non-existent relative command, ignores well-known runtimes", () => {
    withRepo(
      {
        ".kiro/settings/mcp.json": JSON.stringify({
          mcpServers: {
            ok: { command: "node" },
            ok2: { command: "npx", args: ["x"] },
            gone: { command: "./tools/missing-server.sh" },
            bare: { command: "memo-mcp" },
            remote: { url: "https://example.invalid/mcp" },
          },
        }),
      },
      (repo) => {
        const fs = checkH4(repo);
        assert.equal(fs.length, 2);
        const gone = fs.find((f) => /gone/.test(f.title));
        assert.equal(gone?.severity, "death-cause-likely");
        assert.equal(
          gone?.evidence[0]?.value,
          'mcpServers.gone.command = "./tools/missing-server.sh"',
        );
        assert.equal(fs.find((f) => /bare/.test(f.title))?.severity, "sign");
      },
    );
  });

  test("H4 accepts a command that exists in the repo", () => {
    withRepo(
      {
        ".kiro/settings/mcp.json": JSON.stringify({
          mcpServers: { s: { command: "./bin/server.sh" } },
        }),
        "bin/server.sh": "#!/bin/sh\n",
      },
      (repo) => assert.equal(checkH4(repo)[0]?.severity, "info"),
    );
  });
});

describe("C2 probe (c): negation is judged per clause", () => {
  test("extractTestFrameworkClaims splits at ';'", () => {
    assert.deepEqual(extractTestFrameworkClaims("Use Vitest; Jest is banned"), [
      "Vitest",
    ]);
    assert.deepEqual(
      extractTestFrameworkClaims("Always use Jest; never skip tests"),
      ["Jest"],
    );
    assert.deepEqual(extractTestFrameworkClaims("Jest は禁止"), []);
    assert.deepEqual(extractTestFrameworkClaims("Use Jest；Mocha is banned"), [
      "Jest",
    ]);
  });

  test("checkC2 does not flag 'Use Vitest; Jest is banned' in a Vitest repo, flags the claimed clause", () => {
    const pkg = JSON.stringify({ devDependencies: { vitest: "3.0.0" } });
    withRepo(
      {
        "package.json": pkg,
        ".kiro/steering/tech.md": "# T\nUse Vitest; Jest is banned\n",
      },
      (repo) => {
        assert.ok(
          checkC2(repo).every((f) => f.severity !== "death-cause-likely"),
        );
      },
    );
    withRepo(
      {
        "package.json": pkg,
        ".kiro/steering/tech.md": "# T\nAlways use Jest; never skip tests\n",
      },
      (repo) => {
        assert.ok(
          checkC2(repo).some(
            (f) => f.severity === "death-cause-likely" && /Jest/.test(f.title),
          ),
        );
      },
    );
  });
});

describe("C2 probe (b): negation is judged per clause", () => {
  test("extractModuleClaim splits at ';'", () => {
    assert.equal(extractModuleClaim("Use ESM; CommonJS is banned"), "esm");
    assert.equal(
      extractModuleClaim("Always use CommonJS; never skip tests"),
      "commonjs",
    );
    assert.equal(extractModuleClaim("CommonJS は禁止"), undefined);
  });

  test("checkC2 does not flag 'Use ESM; CommonJS is banned' in an ESM repo, flags the claimed clause", () => {
    const pkg = JSON.stringify({ type: "module" });
    withRepo(
      {
        "package.json": pkg,
        ".kiro/steering/tech.md": "# T\nUse ESM; CommonJS is banned\n",
      },
      (repo) => {
        assert.ok(
          checkC2(repo).every((f) => f.severity !== "death-cause-likely"),
        );
      },
    );
    withRepo(
      {
        "package.json": pkg,
        ".kiro/steering/tech.md":
          "# T\nAlways use CommonJS; never skip tests\n",
      },
      (repo) => {
        assert.ok(
          checkC2(repo).some(
            (f) =>
              f.severity === "death-cause-likely" && /CommonJS/.test(f.title),
          ),
        );
      },
    );
  });
});

// ------------------------------------------------ confinement (Issue #122)

describe("confinement: diagnosis reads stay inside the target root", () => {
  const STEER = ".kiro/steering";
  const TOKEN = "OUTSIDE_SECRET_9c1e";
  const AT = new Date("2026-01-01T00:00:00Z");
  const LEAKY_TECH = `# Tech\n- Build with \`scripts/${TOKEN}_build.sh\`\n`;
  const PKG = JSON.stringify({ name: "x", type: "module" });
  /** Findings only: repoPath / repoName / generatedAt differ between temp dirs. */
  const findingsOf = (dir: string): string =>
    JSON.stringify(runDiagnosis(dir, AT).findings);

  test("reproducer: the same tech.md as a regular file puts its token into C3", () => {
    withRepo({ [`${STEER}/tech.md`]: LEAKY_TECH }, (repo, dir) => {
      assert.ok(
        checkC3(repo).some((f) =>
          f.evidence.some((e) => e.value?.includes(TOKEN)),
        ),
      );
      assert.match(findingsOf(dir), new RegExp(TOKEN));
    });
  });

  test("escaping file links (steering, CLAUDE.md, package.json) are not read and are noted", () => {
    withOutside(
      {
        "tech.md": LEAKY_TECH,
        "CLAUDE.md": `# Rules\n- Run \`${TOKEN}/x.sh\`\n`,
        "package.json": JSON.stringify({ name: TOKEN, scripts: { t: TOKEN } }),
      },
      (out) => {
        withLinkedRepo(
          { [`${STEER}/product.md`]: "# Product\nA CLI.\n" },
          {
            [`${STEER}/tech.md`]: join(out, "tech.md"),
            "CLAUDE.md": join(out, "CLAUDE.md"),
            "package.json": join(out, "package.json"),
          },
          (repo, dir) => {
            assert.deepEqual(repo.walk(STEER), [`${STEER}/product.md`]);
            assert.equal(repo.read("package.json"), undefined);
            assert.equal(repo.exists("CLAUDE.md"), false);
            const d = runDiagnosis(dir, AT);
            const json = JSON.stringify(d);
            assert.doesNotMatch(json, new RegExp(TOKEN));
            assert.ok(!json.includes(out), "the link target is never shown");
            assert.deepEqual(d.outsideLinks, {
              paths: [`${STEER}/tech.md`, "CLAUDE.md", "package.json"],
              omitted: 0,
            });
            const md = renderReport(d);
            assert.match(
              md,
              /^- 対象リポジトリの外を指すリンク: 3 件（リンク先は読んでいない）: `\.kiro\/steering\/tech\.md`, `CLAUDE\.md`, `package\.json`$/m,
            );
            assert.ok(!md.includes(out));
            assert.doesNotMatch(md, new RegExp(TOKEN));
          },
        );
      },
    );
  });

  test("escaping directory links (steering/shared, .claude/skills) are not descended; each is noted once", () => {
    withOutside(
      {
        "rules/a.md": LEAKY_TECH,
        "rules/deep/b.md": LEAKY_TECH,
        [`skills/${TOKEN}-skill/SKILL.md`]: "# skill\n",
      },
      (out) => {
        withLinkedRepo(
          {
            [`${STEER}/product.md`]: "# Product\nA CLI.\n",
            "package.json": PKG,
          },
          {
            [`${STEER}/shared`]: join(out, "rules"),
            ".claude/skills": join(out, "skills"),
          },
          (repo, dir) => {
            assert.deepEqual(repo.list(".claude/skills"), []);
            const d = runDiagnosis(dir, AT);
            assert.doesNotMatch(JSON.stringify(d), new RegExp(TOKEN));
            assert.doesNotMatch(JSON.stringify(d), /shared\//);
            assert.deepEqual(d.outsideLinks, {
              paths: [`${STEER}/shared`, ".claude/skills"].sort(),
              omitted: 0,
            });
          },
        );
      },
    );
  });

  test("internal links give the same findings as regular files, with no note", () => {
    const rules = "# Rules\n- Node 22, ESM only.\n- See `src/index.ts`.\n";
    const base = {
      "package.json": PKG,
      "src/index.ts": "export {};\n",
      "AGENTS.md": rules,
      "docs/c.md": "# Common\n- Keep `src/missing.ts` in mind.\n",
      "docs/rules/r.md": "# R\n- Use CommonJS (require).\n",
    };
    const copied = {
      ...base,
      "CLAUDE.md": rules,
      [`${STEER}/common.md`]: base["docs/c.md"],
      [`${STEER}/shared/r.md`]: base["docs/rules/r.md"],
    };
    const expected = withRepo(copied, (_r, dir) => findingsOf(dir));
    withLinkedRepo(
      base,
      {
        "CLAUDE.md": "AGENTS.md",
        [`${STEER}/common.md`]: "../../docs/c.md",
        [`${STEER}/shared`]: "../../docs/rules",
      },
      (_r, dir) => {
        assert.equal(findingsOf(dir), expected);
        assert.equal("outsideLinks" in runDiagnosis(dir, AT), false);
      },
    );
  });

  test("broken links are absent everywhere, silent and do not throw", () => {
    const files = { [`${STEER}/tech.md`]: LEAKY_TECH, "package.json": PKG };
    const expected = withRepo(files, (_r, dir) => findingsOf(dir));
    withLinkedRepo(
      files,
      {
        [`${STEER}/gone.md`]: "missing.md",
        "x.md": "/nonexistent/wall-doctor/abs.md",
      },
      (repo, dir) => {
        assert.equal(repo.exists(`${STEER}/gone.md`), false);
        assert.equal(findingsOf(dir), expected);
        assert.equal("outsideLinks" in runDiagnosis(dir, AT), false);
      },
    );
  });

  test(
    "directory loops terminate: each steering file is read once, no note",
    { timeout: 20_000 },
    () => {
      const files = {
        [`${STEER}/a.md`]: "# A\n- Node 22\n",
        [`${STEER}/sub/b.md`]: "# B\n- ESM only\n",
        "package.json": PKG,
      };
      // All four axes, architecture included: detectUnits uses Repo.walk, so
      // the root self-links add no units.
      const expected = withRepo(files, (_r, dir) => findingsOf(dir));
      withLinkedRepo(
        files,
        { [`${STEER}/loop`]: ".", [`${STEER}/sub/up`]: "..", a: ".", b: "." },
        (repo, dir) => {
          assert.deepEqual(
            conventionSources(repo).map((s) => s.file),
            [`${STEER}/a.md`, `${STEER}/sub/b.md`],
          );
          assert.deepEqual(repo.walk(""), [
            `${STEER}/a.md`,
            `${STEER}/sub/b.md`,
            "package.json",
          ]);
          assert.equal(detectUnits(repo).packageJsonCount, 1);
          assert.equal(findingsOf(dir), expected);
          assert.equal("outsideLinks" in runDiagnosis(dir, AT), false);
        },
      );
    },
  );

  test("a root that is a link is diagnosed like the directory itself", () => {
    const files = { [`${STEER}/tech.md`]: LEAKY_TECH, "package.json": PKG };
    withRepo(files, (_r, dir) => {
      const holder = mkdtempSync(join(tmpdir(), "wall-doctor-rootlink-"));
      try {
        const link = join(holder, "target");
        symlinkSync(dir, link);
        const d = runDiagnosis(link, AT);
        assert.equal(JSON.stringify(d.findings), findingsOf(dir));
        assert.equal("outsideLinks" in d, false);
      } finally {
        rmSync(holder, { recursive: true, force: true });
      }
    });
  });

  test("the report line lists at most 20 links, counts the rest and never prints an unsafe name", () => {
    withOutside({ "f.md": "x" }, (out) => {
      const links: Record<string, string> = {
        "evil\u202emd.txt": join(out, "f.md"),
      };
      for (let i = 0; i < 25; i++)
        links[`l${String(i).padStart(2, "0")}.md`] = join(out, "f.md");
      withLinkedRepo({ "package.json": PKG }, links, (_r, dir) => {
        const d = runDiagnosis(dir, AT);
        assert.equal(d.outsideLinks?.paths.length, 20);
        assert.equal(d.outsideLinks?.paths[0], "l00.md");
        assert.equal(d.outsideLinks?.omitted, 6);
        const line = renderReport(d)
          .split("\n")
          .find((l) => l.startsWith("- 対象リポジトリの外を指すリンク"));
        assert.ok(line?.startsWith("- 対象リポジトリの外を指すリンク: 26 件"));
        assert.ok(line?.endsWith("`l19.md` 他 6 件"));
        assert.ok(!line?.includes("\u202e"));
      });
    });
  });

  test("a repo without such links has no note and no report line", () => {
    withRepo({ "package.json": PKG }, (_r, dir) => {
      const d = runDiagnosis(dir, AT);
      assert.equal("outsideLinks" in d, false);
      assert.ok(!renderReport(d).includes("対象リポジトリの外を指すリンク"));
    });
  });
});
