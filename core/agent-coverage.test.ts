// Issue #152: agent definitions wherever the harness keeps them.
//
// Discovery (.kiro/agents/** JSON and front-matter Markdown, Crew app agents
// declared by app.json, .claude/agents listed), the YAML front matter reader,
// H1 / H2 / H4 / H5 over every population, the inventory classification of
// the new populations, the fixtures/crew-app-agents golden snapshot and the
// self-diagnosis of this repository.
//
// Golden file: core/__snapshots__/fixtures/crew-app-agents.json. To accept an
// intended change, run UPDATE_FIXTURE_SNAPSHOTS=1 npm test and review the diff.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { runAdoptionEvaluation } from "./adoption.ts";
import type { AdoptionResult } from "./adoption.ts";
import { discoverAgents, readCrewManifest } from "./checks/agents.ts";
import { parseFrontmatter, parseYamlSubset } from "./checks/frontmatter.ts";
import { checkH1, checkH2, checkH4, checkH5 } from "./checks/harness.ts";
import { classifyAsset } from "./evaluation.ts";
import { buildInventory, displayClass } from "./inventory.ts";
import type { InventoryAsset } from "./inventory.ts";
import type { Repo } from "./repo.ts";
import { withLinkedRepo, withOutside, withRepo } from "./test-helpers.ts";
import type { Finding } from "./types.ts";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const FIXTURE = join(ROOT, "fixtures", "crew-app-agents");
const NOW = new Date("2026-11-28T00:00:00Z");
const PKG = JSON.stringify({ type: "module", scripts: { test: "x" } });

const fm = (body: string): string => `---\n${body}\n---\n\nprompt body\n`;
const json = (v: unknown): string => JSON.stringify(v);

/** The same repo with some files made unreadable (read() returns undefined). */
const unreadable = (repo: Repo, paths: string[]): Repo => ({
  ...repo,
  read: (p) => (paths.includes(p) ? undefined : repo.read(p)),
});

const adoption = (files: Record<string, string>): AdoptionResult =>
  withRepo(files, (_r, dir) => runAdoptionEvaluation(dir, NOW).adoption);

const asset = (a: AdoptionResult, path: string): InventoryAsset => {
  const x = a.inventory.find((i) => i.path === path);
  assert.ok(x, `inventory has ${path}`);
  return x;
};

const files = (f: Finding): (string | undefined)[] =>
  f.evidence.map((e) => e.file);

// ------------------------------------------------------- front matter

describe("front matter reader", () => {
  test("no fence: no front matter", () => {
    assert.deepEqual(parseFrontmatter("# Title\n---\na: 1\n---\n"), {
      kind: "none",
    });
  });

  test("the Kiro configuration-reference example parses", () => {
    const r = parseFrontmatter(
      fm(
        [
          "name: backend-dev",
          "description: Backend development agent",
          'tools: ["read", "write", "shell", "web"]',
          "includeMcpJson: true",
          "mcpServers:",
          "  postgres:",
          "    command: npx",
          '    args: ["-y", "@modelcontextprotocol/server-postgres"]',
          "    env:",
          '      DATABASE_URL: "${DATABASE_URL}"',
          "resources:",
          "  - file://./ARCHITECTURE.md",
          "permissions:",
          "  rules:",
          "    - capability: shell",
          '      match: ["npm *", "node *"]',
          "      effect: allow",
        ].join("\n"),
      ),
    );
    assert.equal(r.kind, "ok");
    assert.deepEqual(r.kind === "ok" ? r.value : undefined, {
      name: "backend-dev",
      description: "Backend development agent",
      tools: ["read", "write", "shell", "web"],
      includeMcpJson: true,
      mcpServers: {
        postgres: {
          command: "npx",
          args: ["-y", "@modelcontextprotocol/server-postgres"],
          env: { DATABASE_URL: "${DATABASE_URL}" },
        },
      },
      resources: ["file://./ARCHITECTURE.md"],
      permissions: {
        rules: [
          { capability: "shell", match: ["npm *", "node *"], effect: "allow" },
        ],
      },
    });
  });

  test("block scalars, multi-line flow, comments, quotes, sequences at key indent", () => {
    const r = parseYamlSubset(
      [
        "description: |",
        "  line one",
        "  line two",
        "folded: >-",
        "  a",
        "  b",
        "tools: [",
        "  read, # comment",
        "  'it''s'",
        "]",
        "list:",
        "- a",
        '- "b\\tc"',
        "url: https://example.com/x # trailing comment",
        "empty:",
      ].join("\n"),
    );
    assert.deepEqual(r, {
      ok: true,
      value: {
        description: "line one\nline two\n",
        folded: "a b",
        tools: ["read", "it's"],
        list: ["a", "b\tc"],
        url: "https://example.com/x",
        empty: null,
      },
    });
  });

  test("an empty front matter is an empty configuration", () => {
    assert.deepEqual(parseFrontmatter("---\n---\nbody\n"), {
      kind: "ok",
      value: null,
    });
  });

  test("definite YAML errors are invalid (a defect), with the file line", () => {
    const cases: [string, RegExp, number][] = [
      ["---\nname: a\n", /閉じ/, 1],
      ["---\nmcp:\n\tcmd: x\n---\n", /タブ/, 3],
      ["---\ndescription: Use when: x\n---\n", /「: 」/, 2],
      ["---\ntools:\n  - @git\n---\n", /予約文字 @/, 3],
      ["---\nname: x\n  foo: y\n---\n", /インデント/, 3],
      ["---\nname: x\njust words\n---\n", /キー: 値/, 3],
      ['---\nname: "abc\n---\n', /引用符が閉じていない/, 2],
      ["---\ntools: [a, b\n---\n", /括弧/, 2],
      ["---\nkey: - a\n---\n", /同じ行に列/, 2],
    ];
    for (const [text, re, line] of cases) {
      const r = parseFrontmatter(text);
      assert.equal(r.kind, "invalid", text);
      if (r.kind === "invalid") {
        assert.match(r.reason, re, text);
        assert.equal(r.line, line, text);
      }
    }
  });

  test("tabs used as separation (not indentation) are valid: after a dash, inside a block scalar, in a plain continuation", () => {
    assert.deepEqual(parseYamlSubset("tools:\n-\tread\n-\twrite"), {
      ok: true,
      value: { tools: ["read", "write"] },
    });
    assert.deepEqual(parseYamlSubset("- \tread"), {
      ok: true,
      value: ["read"],
    });
    assert.deepEqual(parseYamlSubset("prompt: |\n  \tmake all\n  done"), {
      ok: true,
      value: { prompt: "\tmake all\ndone\n" },
    });
    assert.deepEqual(parseYamlSubset("d: foo\n \tbar"), {
      ok: true,
      value: { d: "foo bar" },
    });
    assert.deepEqual(parseYamlSubset("a: 1\r\nb: [x]\r\n"), {
      ok: true,
      value: { a: 1, b: ["x"] },
    });
    // A tab-led compact mapping has no column for its next keys: unsupported.
    assert.equal(
      parseYamlSubset("-\tname: a\n  v: 1").ok === false &&
        (parseYamlSubset("-\tname: a\n  v: 1") as { kind: string }).kind,
      "unsupported",
    );
  });

  test("YAML outside the subset is unsupported (a tool-side unknown), never invalid", () => {
    for (const text of [
      "---\na: &x 1\nb: *x\n---\n",
      "---\na: !!str 1\n---\n",
      "---\n? complex\n: v\n---\n",
      "---\n<<: {a: 1}\n---\n",
      "---\na: 1\na: 2\n---\n",
      "---\na: 1\n...\n",
      "---\n%YAML 1.2\na: 1\n---\n",
    ]) {
      const r = parseFrontmatter(text);
      assert.equal(r.kind, "unsupported", text);
    }
  });
});

// ---------------------------------------------------------- discovery

describe("agent discovery", () => {
  test(".kiro/agents is walked recursively: JSON at any depth, Markdown only with front matter", () => {
    withRepo(
      {
        ".kiro/agents/a.json": "{}",
        ".kiro/agents/team/b.json": "{}",
        ".kiro/agents/team/deep/c.md": fm("name: c"),
        ".kiro/agents/README.md": "# notes\n",
        ".kiro/agents/a.json.bak": "{}",
        ".kiro/agents/notes.txt": "x",
      },
      (repo) => {
        const d = discoverAgents(repo);
        assert.deepEqual(
          d.definitions.map((x) => [x.path, x.format, x.nested]),
          [
            [".kiro/agents/a.json", "json", false],
            [".kiro/agents/team/b.json", "json", true],
            [".kiro/agents/team/deep/c.md", "markdown", true],
          ],
        );
        assert.deepEqual(d.sideFiles, [
          { path: ".kiro/agents/README.md", promptOf: [] },
        ]);
      },
    );
  });

  test("a prompt file:// reference is resolved from the agent file's directory", () => {
    withRepo(
      {
        ".kiro/agents/team/h.json": json({
          prompt: "file://../prompts/h.md",
        }),
        ".kiro/agents/prompts/h.md": "# prompt\n",
        ".kiro/agents/x.json": json({ prompt: "file:///abs/p.md" }),
      },
      (repo) => {
        assert.deepEqual(discoverAgents(repo).sideFiles, [
          {
            path: ".kiro/agents/prompts/h.md",
            promptOf: [".kiro/agents/team/h.json"],
          },
        ]);
      },
    );
  });

  test("app.json agents are resolved relative to the app root; unsafe or missing entries are reported, not read", () => {
    withRepo(
      {
        "app.json": json({
          name: "x",
          agents: [
            "agents/bot.json",
            "./agents/bot.json",
            "agents/missing.json",
            "/etc/passwd",
            "../outside.json",
            "agents/dir",
          ],
        }),
        "agents/bot.json": json({ name: "bot" }),
        "agents/dir/x.json": "{}",
      },
      (repo) => {
        const m = readCrewManifest(repo);
        assert.equal(m.state, "ok");
        assert.deepEqual(m.declared, ["agents/bot.json"]);
        assert.deepEqual(
          m.problems.map((p) => [p.entry, p.reason]),
          [
            ["agents/missing.json", "宣言されたファイルが存在しない"],
            [
              "/etc/passwd",
              "絶対パス（Crew はインストール時に app root の外を指すパスを拒否する）",
            ],
            [
              "../outside.json",
              "`..` を含むパス（Crew はインストール時に app root の外を指すパスを拒否する）",
            ],
            ["agents/dir", "通常のファイルではない"],
          ],
        );
        const d = discoverAgents(repo).definitions;
        assert.deepEqual(
          d.map((x) => [x.path, x.sources]),
          [["agents/bot.json", ["crew"]]],
        );
      },
    );
  });

  test("an app.json without agents is not a Crew manifest; a root agents/ dir alone is never walked", () => {
    withRepo(
      {
        "app.json": json({ expo: { name: "x" } }),
        "agents/bot.json": "{}",
      },
      (repo) => {
        assert.equal(readCrewManifest(repo).state, "no-agents");
        assert.deepEqual(discoverAgents(repo).definitions, []);
      },
    );
    withRepo({ "agents/bot.json": "{}" }, (repo) => {
      assert.equal(readCrewManifest(repo).state, "absent");
      assert.deepEqual(discoverAgents(repo).definitions, []);
    });
  });

  test("a broken app.json is a Crew manifest only when it mentions agents; a malformed agents field is reported", () => {
    withRepo({ "app.json": '{ "agents": ["a.json"' }, (repo) => {
      assert.equal(readCrewManifest(repo).state, "broken");
    });
    withRepo({ "app.json": '{ "name": "x"' }, (repo) => {
      assert.equal(readCrewManifest(repo).state, "no-agents");
    });
    withRepo({ "app.json": json({ agents: "a.json" }) }, (repo) => {
      assert.equal(readCrewManifest(repo).state, "bad-agents");
    });
  });

  test("a file both in .kiro/agents and declared by app.json is one definition with both sources", () => {
    withRepo(
      {
        "app.json": json({ agents: [".kiro/agents/a.json"] }),
        ".kiro/agents/a.json": "{}",
      },
      (repo) => {
        assert.deepEqual(
          discoverAgents(repo).definitions.map((x) => x.sources),
          [["kiro", "crew"]],
        );
      },
    );
  });

  test("a Markdown file app.json declares without front matter is one definition (not also a side file), unsupported", () => {
    withRepo(
      {
        "app.json": json({ agents: [".kiro/agents/notes.md"] }),
        ".kiro/agents/notes.md": "# notes\n",
      },
      (repo) => {
        const d = discoverAgents(repo);
        assert.deepEqual(d.sideFiles, []);
        assert.deepEqual(
          d.definitions.map((x) => [x.path, x.sources, x.parse.status]),
          [[".kiro/agents/notes.md", ["crew"], "unsupported"]],
        );
      },
    );
    const a = adoption({
      "package.json": PKG,
      "app.json": json({ agents: [".kiro/agents/notes.md"] }),
      ".kiro/agents/notes.md": "# notes\n",
    });
    assert.equal(
      a.inventory.filter((x) => x.path === ".kiro/agents/notes.md").length,
      1,
    );
    assert.equal(
      a.lost.filter((x) => x.path === ".kiro/agents/notes.md").length,
      1,
    );
  });

  test("a prompt file that has front matter stays a definition and records who references it", () => {
    withRepo(
      {
        ".kiro/agents/a.json": json({ prompt: "file://./p/a.md" }),
        ".kiro/agents/p/a.md": fm("name: a-prompt"),
      },
      (repo) => {
        const d = discoverAgents(repo).definitions.find(
          (x) => x.path === ".kiro/agents/p/a.md",
        );
        assert.deepEqual(d?.promptOf, [".kiro/agents/a.json"]);
      },
    );
  });

  test("a declared entry that is a link out of the repository is named as such and not read", () => {
    withOutside({ "bot.json": "{}" }, (outside) =>
      withLinkedRepo(
        { "app.json": json({ agents: ["agents/bot.json"] }) },
        { "agents/bot.json": join(outside, "bot.json") },
        (repo) => {
          const m = readCrewManifest(repo);
          assert.deepEqual(m.declared, []);
          assert.deepEqual(
            m.problems.map((p) => p.reason),
            ["リポジトリの外を指すリンク（読まない）"],
          );
        },
      ),
    );
  });

  test(".claude/agents Markdown is listed for the coverage statement", () => {
    withRepo(
      { ".claude/agents/r.md": "x", ".claude/agents/notes.txt": "x" },
      (repo) => {
        assert.deepEqual(discoverAgents(repo).claudeAgents, [
          ".claude/agents/r.md",
        ]);
      },
    );
  });
});

// ------------------------------------------------------------- checks

describe("H1 over every population", () => {
  test("JSON (top, nested, Crew) and Markdown front matter are all parsed and counted", () => {
    withRepo(
      {
        "app.json": json({ agents: ["agents/bot.json"] }),
        "agents/bot.json": "{}",
        ".kiro/agents/a.json": "{}",
        ".kiro/agents/sub/b.json": "{}",
        ".kiro/agents/m.md": fm("name: m"),
      },
      (repo) => {
        const [f, ...rest] = checkH1(repo);
        assert.equal(rest.length, 0);
        assert.equal(f?.severity, "info");
        assert.match(
          f?.title ?? "",
          /4 件はすべて parse できた（JSON 3・Markdown front matter 1）/,
        );
        assert.deepEqual(files(f as Finding).sort(), [
          ".kiro/agents/a.json",
          ".kiro/agents/m.md",
          ".kiro/agents/sub/b.json",
          "agents/bot.json",
        ]);
        assert.match(
          f?.detail ?? "",
          /発見 4 件（.kiro\/agents 直下 2・サブディレクトリ 1・Crew app 1 \/ JSON 3・Markdown 1）/,
        );
        assert.match(f?.detail ?? "", /parse できた 4 \/ 発見 4 件/);
      },
    );
  });

  test("broken JSON in a subdirectory or Crew app, and an unparseable front matter, are death-cause", () => {
    withRepo(
      {
        "app.json": json({ agents: ["agents/bot.json"] }),
        "agents/bot.json": "{oops",
        ".kiro/agents/sub/b.json": "{oops",
        ".kiro/agents/m.md": fm("description: Use when: x"),
      },
      (repo) => {
        const fs = checkH1(repo);
        assert.ok(fs.every((f) => f.severity === "death-cause-likely"));
        assert.deepEqual(fs.map((f) => f.evidence[0]?.file).sort(), [
          ".kiro/agents/m.md",
          ".kiro/agents/sub/b.json",
          "agents/bot.json",
        ]);
        const md = fs.find((f) => f.evidence[0]?.file === ".kiro/agents/m.md");
        assert.match(md?.title ?? "", /front matter がYAMLとしてparseできない/);
        assert.equal(md?.evidence[0]?.line, 2);
      },
    );
  });

  test("unexaminable definitions are a sign with the reason and scope, never a clean pass", () => {
    withRepo(
      {
        ".kiro/agents/a.json": "{}",
        ".kiro/agents/anchor.md": fm("a: &x 1\nb: *x"),
      },
      (repo) => {
        const fs = checkH1(unreadable(repo, [".kiro/agents/a.json"]));
        assert.equal(fs.length, 1);
        assert.equal(fs[0]?.severity, "sign");
        assert.match(fs[0]?.title ?? "", /2 件を検査できなかった/);
        assert.deepEqual(
          fs[0]?.evidence.map((e) => [e.file, e.note?.split(":")[0]]),
          [
            [".kiro/agents/a.json", "対象固有"],
            [".kiro/agents/anchor.md", "ツール側"],
          ],
        );
        assert.match(
          fs[0]?.detail ?? "",
          /parse できた 0 \/ 発見 2 件（parse できない 0・検査できない 2）/,
        );
      },
    );
  });

  test("app.json problems are signs; no definitions at all stays no-material", () => {
    withRepo(
      { "app.json": json({ agents: ["agents/missing.json"] }) },
      (repo) => {
        const fs = checkH1(repo);
        assert.equal(fs.length, 1);
        assert.equal(fs[0]?.severity, "sign");
        assert.match(fs[0]?.title ?? "", /読めない宣言が 1 件/);
      },
    );
    withRepo({ "app.json": '{"agents": [' }, (repo) => {
      assert.equal(checkH1(repo)[0]?.severity, "sign");
    });
    withRepo({ "README.md": "x" }, (repo) => {
      const [f] = checkH1(repo);
      assert.equal(f?.severity, "no-material");
      assert.deepEqual(files(f as Finding), [".kiro/agents"]);
    });
  });

  test("the coverage statement names the Markdown side files and the .claude/agents left out", () => {
    withRepo(
      {
        ".kiro/agents/a.json": "{}",
        ".kiro/agents/README.md": "x",
        ".claude/agents/r.md": "x",
      },
      (repo) => {
        const d = checkH1(repo)[0]?.detail ?? "";
        assert.match(d, /front matter の無い .md 1 件は定義として扱わない/);
        assert.match(d, /.claude\/agents の 1 件は Claude Code の定義/);
      },
    );
  });
});

describe("H2 over every population", () => {
  test("the JSON patterns apply to nested and Crew app agents, with the upgrade scope noted", () => {
    withRepo(
      {
        "app.json": json({ agents: ["agents/bot.json"] }),
        "agents/bot.json": json({ allowedTools: ["read"] }),
        ".kiro/agents/sub/b.json": json({
          allowedTools: ["web_fetch"],
          useLegacyMcpJson: true,
        }),
      },
      (repo) => {
        const fs = checkH2(repo);
        const web = fs.find((f) => /web_\*/.test(f.title));
        assert.equal(web?.evidence[0]?.file, ".kiro/agents/sub/b.json");
        assert.match(
          web?.evidence[0]?.note ?? "",
          /サブディレクトリは走査されない/,
        );
        assert.ok(fs.some((f) => /useLegacyMcpJson/.test(f.title)));
        const v2 = fs.find((f) => /v2形式/.test(f.title));
        assert.deepEqual(files(v2 as Finding).sort(), [
          ".kiro/agents/sub/b.json",
          "agents/bot.json",
        ]);
        const crew = v2?.evidence.find((e) => e.file === "agents/bot.json");
        assert.match(crew?.note ?? "", /Crew app の定義/);
        assert.match(v2?.detail ?? "", /H2 の検査: 2 \/ 発見 2 件/);
      },
    );
  });

  test("Markdown: CLI 2.x fields in the front matter are reported; toolsSettings apart from the others; the JSON-only patterns do not apply", () => {
    withRepo(
      {
        ".kiro/agents/m.md": fm(
          "name: m\nallowedTools: [web_fetch]\ntoolsSettings:\n  shell: {}",
        ),
      },
      (repo) => {
        const fs = checkH2(repo);
        assert.deepEqual(
          fs.map((f) => [f.severity, f.evidence.map((e) => e.value)]),
          [
            ["sign", ['front matter key "allowedTools"']],
            ["sign", ['front matter key "toolsSettings"']],
          ],
        );
        assert.match(fs[0]?.title ?? "", /Markdown の front matter に CLI 2.x/);
      },
    );
    withRepo({ ".kiro/agents/m.md": fm("name: m\ntools: [read]") }, (repo) => {
      const fs = checkH2(repo);
      assert.equal(fs[0]?.severity, "info");
      assert.match(fs[0]?.detail ?? "", /Markdown 定義 1 件/);
    });
  });

  test("a v2-key Crew app or nested agent is never 自動変換可 (the upgrade does not reach it)", () => {
    withRepo(
      {
        "package.json": PKG,
        "app.json": json({ agents: ["agents/bot.json"] }),
        "agents/bot.json": json({ allowedTools: ["read"] }),
        ".kiro/agents/sub/b.json": json({ allowedTools: ["read"] }),
        ".kiro/agents/top.json": json({ allowedTools: ["read"] }),
      },
      (repo) => {
        const all = checkH2(repo);
        assert.equal(
          classifyAsset(".kiro/agents/top.json", all).classification,
          "auto",
        );
        for (const p of ["agents/bot.json", ".kiro/agents/sub/b.json"])
          assert.equal(classifyAsset(p, all).classification, "keep", p);
      },
    );
  });
});

// Issue #156, owner decisions (option B, split per field; PR #170 review): a
// legacy toolsSettings can carry deny rules that do not reach V3, so it is
// reported in a finding of its own. In JSON it is one level above the
// allowedTools info (sign). In Markdown it stays a sign like the other
// front-matter legacy fields, because how V3 treats them is not documented;
// its title must not assert fail-open, since the detail also allows that the
// whole definition is skipped. allowedTools (fail-safe when dropped) and
// useLegacyMcpJson keep their level. Changing any of these levels has to edit
// these tests on purpose.
describe("H2 legacy fields, per field (Issue #156)", () => {
  const mdFinding = (body: string): Finding[] =>
    withRepo({ ".kiro/agents/m.md": fm(`name: m\n${body}`) }, (repo) =>
      checkH2(repo),
    );

  test("Markdown allowedTools alone stays a sign; useLegacyMcpJson alone too", () => {
    for (const body of ["allowedTools: [read]", "useLegacyMcpJson: true"]) {
      const fs = mdFinding(body);
      assert.equal(fs.length, 1, body);
      assert.equal(fs[0]?.severity, "sign", body);
      assert.notEqual(fs[0]?.severity, "death-cause-likely", body);
      assert.doesNotMatch(fs[0]?.title ?? "", /toolsSettings/, body);
    }
  });

  test("Markdown toolsSettings alone is a sign of its own (not death-cause-likely); title and detail say its deny rules have no route to V3, without asserting fail-open", () => {
    const fs = mdFinding("toolsSettings:\n  shell:\n    deniedCommands: [rm]");
    assert.equal(fs.length, 1);
    const f = fs[0] as Finding;
    assert.equal(f.severity, "sign");
    assert.notEqual(f.severity, "death-cause-likely");
    assert.deepEqual(files(f), [".kiro/agents/m.md"]);
    assert.equal(f.evidence[0]?.value, 'front matter key "toolsSettings"');
    assert.match(f.title, /toolsSettings/);
    assert.match(f.title, /deny ルールが V3 に届く経路が無い/);
    assert.match(f.title, /V3 での扱いは公式文書に記載なし/);
    // The title does not assert fail-open: the detail allows a skipped definition.
    assert.doesNotMatch(f.title, /fail-open/);
    assert.match(f.detail ?? "", /CLI V3 では無視される/);
    assert.match(
      f.detail ?? "",
      /toolsSettings だけを無視するなら、その deny ルールは効かず、警告なしに外れる（fail-open）/,
    );
    assert.match(
      f.detail ?? "",
      /定義ごと読まないなら、エージェント自体が使われない/,
    );
    assert.match(
      f.detail ?? "",
      /重大度はほかの legacy フィールドと同じ兆候にとどめる/,
    );
    assert.doesNotMatch(f.detail ?? "", /一段上/);
    assert.match(
      f.detail ?? "",
      /permissions\.rules（effect: deny）に書き直す/,
    );
  });

  test("Markdown wording does not claim how V3 treats front-matter legacy fields", () => {
    const all = mdFinding(
      "allowedTools: [read]\nuseLegacyMcpJson: true\ntoolsSettings: {}",
    );
    assert.equal(all.length, 2);
    for (const f of all) {
      assert.match(
        f.detail ?? "",
        /legacy フィールドを V3 がどう扱うか（無視する・警告する・定義ごと読まない）は記載していない/,
      );
      // No statement that V3 drops, rejects or does not create the agent.
      assert.doesNotMatch(
        `${f.title}${f.detail ?? ""}`,
        /作成されていない|定義ごと読まれない|読み込まれない|無効になる/,
      );
    }
    assert.ok(all.every((f) => f.severity === "sign"));
    const benign = all.find((f) => !/toolsSettings/.test(f.title));
    assert.match(benign?.title ?? "", /V3 での扱いは公式文書に記載なし/);
    assert.deepEqual(
      benign?.evidence.map((e) => e.value),
      [
        'front matter key "allowedTools"',
        'front matter key "useLegacyMcpJson"',
      ],
    );
  });

  test("JSON toolsSettings is a sign of its own; JSON allowedTools stays info", () => {
    withRepo(
      {
        "app.json": json({ agents: ["agents/bot.json"] }),
        "agents/bot.json": json({ toolsSettings: { shell: {} } }),
        ".kiro/agents/sub/b.json": json({ toolsSettings: {} }),
        ".kiro/agents/top.json": json({
          allowedTools: ["read"],
          toolsSettings: { shell: { deniedCommands: ["rm"] } },
        }),
      },
      (repo) => {
        const fs = checkH2(repo);
        const v2 = fs.filter((f) => /^v2形式/.test(f.title));
        assert.deepEqual(
          v2.map((f) => [f.severity, f.evidence.map((e) => e.value)]),
          [
            ["info", ['top-level key "allowedTools"']],
            [
              "sign",
              [
                'top-level key "toolsSettings"',
                'top-level key "toolsSettings"',
                'top-level key "toolsSettings"',
              ],
            ],
          ],
        );
        const ts = v2[1] as Finding;
        assert.doesNotMatch(v2[0]?.title ?? "", /toolsSettings/);
        assert.match(
          ts.title,
          /deny ルールは permissions に写るまで V3 に届かない/,
        );
        assert.match(ts.detail ?? "", /CLI V3 では無視される/);
        assert.match(ts.detail ?? "", /fail-open/);
        // The upgrade scope is noted per definition, as for the other JSON patterns.
        assert.match(
          ts.evidence.find((e) => e.file === ".kiro/agents/sub/b.json")?.note ??
            "",
          /サブディレクトリは走査されない/,
        );
        assert.match(
          ts.evidence.find((e) => e.file === "agents/bot.json")?.note ?? "",
          /Crew app の定義/,
        );
      },
    );
  });

  test("classification: toolsSettings makes the definition 手作業が要る; allowedTools alone keeps 自動変換可", () => {
    withRepo(
      {
        ".kiro/agents/ts.json": json({ toolsSettings: {} }),
        ".kiro/agents/at.json": json({ allowedTools: ["read"] }),
        ".kiro/agents/ts.md": fm("name: ts\ntoolsSettings: {}"),
        ".kiro/agents/at.md": fm("name: at\nallowedTools: [read]"),
      },
      (repo) => {
        const all = checkH2(repo);
        const cls = (p: string) => classifyAsset(p, all).classification;
        assert.equal(cls(".kiro/agents/ts.json"), "manual");
        assert.equal(cls(".kiro/agents/at.json"), "auto");
        assert.equal(cls(".kiro/agents/ts.md"), "manual");
        assert.equal(cls(".kiro/agents/at.md"), "manual");
      },
    );
  });
});

describe("H4 over agent-declared MCP servers", () => {
  test("a missing relative command in a .kiro/agents definition (JSON or front matter) is death-cause, like settings", () => {
    withRepo(
      {
        ".kiro/agents/a.json": json({
          mcpServers: { x: { command: "./bin/x" }, ok: { command: "npx" } },
        }),
        ".kiro/agents/m.md": fm("mcpServers:\n  y:\n    command: ./bin/y"),
      },
      (repo) => {
        const fs = checkH4(repo);
        assert.deepEqual(
          fs.map((f) => [
            f.severity,
            f.evidence[0]?.file,
            f.evidence[0]?.value,
          ]),
          [
            [
              "death-cause-likely",
              ".kiro/agents/a.json",
              'mcpServers.x.command = "./bin/x"',
            ],
            [
              "death-cause-likely",
              ".kiro/agents/m.md",
              'mcpServers.y.command = "./bin/y"',
            ],
          ],
        );
        assert.match(
          fs[0]?.detail ?? "",
          /mcpServers を宣言するエージェント定義 2 件/,
        );
      },
    );
  });

  test("a Crew app agent's missing relative command is a sign (where Crew starts it is not documented); an existing one passes", () => {
    withRepo(
      {
        "app.json": json({ agents: ["agents/bot.json"] }),
        "agents/bot.json": json({ mcpServers: { w: { command: "./bin/w" } } }),
      },
      (repo) => {
        const [f] = checkH4(repo);
        assert.equal(f?.severity, "sign");
        assert.match(
          f?.detail ?? "",
          /Crew がこの command をどのディレクトリから起動するか/,
        );
      },
    );
    withRepo(
      {
        "app.json": json({ agents: ["agents/bot.json"] }),
        "agents/bot.json": json({ mcpServers: { w: { command: "./bin/w" } } }),
        "bin/w": "#!/bin/sh\n",
      },
      (repo) => {
        const [f] = checkH4(repo);
        assert.equal(f?.severity, "info");
        assert.deepEqual(files(f as Finding), ["agents/bot.json"]);
      },
    );
  });

  test("no settings and no agent declares mcpServers: no-material, with the coverage", () => {
    withRepo({ ".kiro/agents/a.json": "{}" }, (repo) => {
      const [f] = checkH4(repo);
      assert.equal(f?.severity, "no-material");
      assert.match(f?.detail ?? "", /parse できた定義 1 \/ 発見 1 件/);
    });
  });
});

describe("H5 over every population", () => {
  test("a deny-less Crew app agent and Markdown agent are in the sign's evidence", () => {
    withRepo(
      {
        "app.json": json({ agents: ["agents/bot.json"] }),
        "agents/bot.json": json({ tools: ["read"] }),
        ".kiro/agents/m.md": fm(
          "permissions:\n  rules:\n    - capability: shell\n      effect: allow",
        ),
      },
      (repo) => {
        const [f] = checkH5(repo);
        assert.equal(f?.severity, "sign");
        assert.deepEqual(files(f as Finding), [
          ".kiro/agents/m.md",
          "agents/bot.json",
        ]);
        assert.match(f?.evidence[0]?.note ?? "", /front matter/);
        assert.match(f?.detail ?? "", /Crew の deny 設定/);
        assert.match(
          f?.detail ?? "",
          /parse できたエージェント定義 2 \/ 発見 2 件/,
        );
      },
    );
  });

  test("a definition H5 could not read is in the evidence even when another one defines deny", () => {
    withRepo(
      {
        ".kiro/agents/a.json": json({
          permissions: { rules: [{ capability: "shell", effect: "deny" }] },
        }),
        ".kiro/agents/odd.md": fm("a: &x 1"),
      },
      (repo) => {
        const [f] = checkH5(repo);
        assert.equal(f?.severity, "info");
        const odd = f?.evidence.find((e) => e.file === ".kiro/agents/odd.md");
        assert.match(odd?.note ?? "", /deny ルールの有無を確認できない/);
        const [h4] = checkH4(repo);
        assert.ok(h4?.evidence.some((e) => e.file === ".kiro/agents/odd.md"));
      },
    );
  });

  test("effect: deny counts only inside permissions.rules", () => {
    withRepo(
      {
        ".kiro/agents/a.json": json({
          toolsSettings: { shell: { effect: "deny" } },
          metadata: { effect: "deny" },
        }),
      },
      (repo) => {
        assert.equal(checkH5(repo)[0]?.severity, "sign");
      },
    );
  });

  test("a V3 permissions rule with effect: deny counts, in JSON and in front matter", () => {
    withRepo(
      {
        ".kiro/agents/m.md": fm(
          'permissions:\n  rules:\n    - capability: shell\n      match: ["rm -rf *"]\n      effect: deny',
        ),
      },
      (repo) => {
        const [f] = checkH5(repo);
        assert.equal(f?.severity, "info");
        assert.deepEqual(f?.evidence, [
          {
            file: ".kiro/agents/m.md",
            value: 'permissions.rules[0].effect = "deny"',
          },
        ]);
      },
    );
    withRepo(
      {
        ".kiro/agents/sub/a.json": json({
          permissions: { rules: [{ capability: "shell", effect: "deny" }] },
        }),
      },
      (repo) => {
        assert.equal(checkH5(repo)[0]?.severity, "info");
      },
    );
  });
});

describe("H5 deny rules inside a legacy toolsSettings (Issue #171)", () => {
  const CAVEAT =
    /すべて legacy toolsSettings の中にあり、permissions\.rules の effect: deny に書き直すまで V3 に届かない/;

  test("JSON: deny rules only inside toolsSettings are counted, with the V3 caveat in title, evidence and detail", () => {
    withRepo(
      {
        ".kiro/agents/a.json": json({
          toolsSettings: {
            shell: { deniedCommands: ["rm -rf *"] },
            fs_write: { deniedPaths: [".env"] },
          },
        }),
      },
      (repo) => {
        const [f] = checkH5(repo);
        assert.equal(checkH5(repo).length, 1);
        assert.equal(f?.severity, "info");
        assert.match(f?.title ?? "", /^denyルールが定義されている（2 箇所）/);
        assert.match(f?.title ?? "", CAVEAT);
        assert.deepEqual(
          f?.evidence.map((e) => e.value),
          [
            "toolsSettings.shell.deniedCommands",
            "toolsSettings.fs_write.deniedPaths",
          ],
        );
        for (const e of f?.evidence ?? [])
          assert.match(
            e.note ?? "",
            /legacy toolsSettings の中（CLI V3 では無視される。permissions\.rules の effect: deny に写るまで V3 に届かない）/,
          );
        const d = f?.detail ?? "";
        assert.match(d, /「CLI V3 では無視される」CLI 2\.x のフィールド/);
        assert.match(d, /deny ルール 2 箇所はすべて legacy toolsSettings の中/);
        assert.match(
          d,
          /permissions\.rules の effect: deny に写っていなければ V3 では効かず、警告なしに外れる（fail-open）/,
        );
        assert.match(d, /H2 が兆候として報告する/);
        assert.doesNotMatch(d, /Markdown の front matter の toolsSettings/);
      },
    );
  });

  test("Markdown: the caveat says there is no documented route to V3 and does not assert fail-open", () => {
    withRepo(
      {
        ".kiro/agents/m.md": fm(
          'toolsSettings:\n  shell:\n    deniedCommands: ["rm -rf *"]',
        ),
      },
      (repo) => {
        const [f] = checkH5(repo);
        assert.equal(f?.severity, "info");
        assert.match(f?.title ?? "", CAVEAT);
        assert.match(
          f?.evidence[0]?.note ?? "",
          /front matter の legacy toolsSettings の中（V3 に届く経路が公式文書に無い/,
        );
        const d = f?.detail ?? "";
        assert.match(
          d,
          /Markdown の front matter の toolsSettings の deny ルールが V3 に届く経路は公式文書に無く、permissions\.rules（effect: deny）に書き直す必要がある/,
        );
        assert.doesNotMatch(d, /fail-open/);
      },
    );
  });

  test("deny rules in permissions.rules are unaffected: same title, no note, no toolsSettings caveat", () => {
    withRepo(
      {
        ".kiro/agents/a.json": json({
          permissions: {
            rules: [
              { capability: "shell", match: ["rm -rf *"], effect: "deny" },
            ],
          },
        }),
      },
      (repo) => {
        const [f] = checkH5(repo);
        assert.equal(f?.severity, "info");
        assert.equal(f?.title, "denyルールが定義されている（1 箇所）");
        assert.deepEqual(f?.evidence, [
          {
            file: ".kiro/agents/a.json",
            value: 'permissions.rules[0].effect = "deny"',
          },
        ]);
        assert.doesNotMatch(f?.detail ?? "", /toolsSettings の中/);
      },
    );
  });

  test("mixed: permissions.rules plus toolsSettings keeps the plain title; only the toolsSettings hit carries the note", () => {
    withRepo(
      {
        ".kiro/agents/a.json": json({
          toolsSettings: { shell: { deniedCommands: ["rm -rf *"] } },
          permissions: { rules: [{ capability: "shell", effect: "deny" }] },
        }),
      },
      (repo) => {
        const [f] = checkH5(repo);
        assert.equal(f?.severity, "info");
        assert.equal(f?.title, "denyルールが定義されている（2 箇所）");
        const ts = f?.evidence.find(
          (e) => e.value === "toolsSettings.shell.deniedCommands",
        );
        const v3 = f?.evidence.find(
          (e) => e.value === 'permissions.rules[0].effect = "deny"',
        );
        assert.match(ts?.note ?? "", /legacy toolsSettings の中/);
        assert.equal(v3?.note, undefined);
        assert.match(
          f?.detail ?? "",
          /deny ルール 2 箇所のうち 1 箇所は legacy toolsSettings の中/,
        );
      },
    );
  });

  test("no deny rules at all still gives the existing no-deny sign", () => {
    withRepo(
      {
        ".kiro/agents/a.json": json({
          toolsSettings: { shell: { allowedCommands: ["ls"] } },
        }),
      },
      (repo) => {
        const [f] = checkH5(repo);
        assert.equal(f?.severity, "sign");
        assert.equal(f?.title, "denyルールがどこにも定義されていない");
        assert.doesNotMatch(f?.detail ?? "", /toolsSettings の中/);
      },
    );
  });

  test("a toolsSettings key in a .kiro/settings JSON is not treated as an agent's legacy field", () => {
    withRepo(
      {
        ".kiro/settings/x.json": json({
          toolsSettings: { shell: { deniedCommands: ["rm -rf *"] } },
        }),
      },
      (repo) => {
        const [f] = checkH5(repo);
        assert.equal(f?.title, "denyルールが定義されている（1 箇所）");
        assert.equal(f?.evidence[0]?.note, undefined);
      },
    );
  });
});

// ---------------------------------------------------------- inventory

describe("inventory of the new populations", () => {
  test("a Crew app agent is an agent asset of origin crew: plugin / human decision / lost, tool-side note", () => {
    const a = adoption({
      "package.json": PKG,
      "app.json": json({ agents: ["agents/bot.json"] }),
      "agents/bot.json": json({ name: "bot" }),
    });
    const x = asset(a, "agents/bot.json");
    assert.deepEqual(
      [x.kind, x.origin, x.receptacle, x.state, x.lostOnAdoption, x.outOfScope],
      ["agent", "crew", "plugin", "fixable-human", true, false],
    );
    assert.equal(x.confidence.level, "tool-unconfirmed");
    assert.match(x.detail[0] ?? "", /Crew app のエージェント定義/);
    assert.ok(a.lost.some((l) => l.path === "agents/bot.json"));
    assert.equal(a.verdict.key, "adoptable");
  });

  test("Markdown agents: parsed is 手作業, unparseable is 破棄候補, unsupported YAML is a tool-side unknown", () => {
    const a = adoption({
      "package.json": PKG,
      ".kiro/agents/ok.md": fm("name: ok"),
      ".kiro/agents/bad.md": fm("description: Use when: x"),
      ".kiro/agents/odd.md": fm("a: &x 1"),
    });
    const ok = asset(a, ".kiro/agents/ok.md");
    assert.equal(ok.kind, "agent");
    assert.equal(displayClass(ok.receptacle, ok.state), "manual");
    assert.equal(ok.lostOnAdoption, true);
    const bad = asset(a, ".kiro/agents/bad.md");
    assert.equal(displayClass(bad.receptacle, bad.state), "discard");
    assert.deepEqual(bad.findings, ["H1"]);
    const odd = asset(a, ".kiro/agents/odd.md");
    assert.equal(odd.state, "unconfirmed");
    assert.equal(odd.confidence.level, "tool-unconfirmed");
    assert.equal(a.counts.unconfirmedTarget, 0);
    assert.equal(a.barriers.length, 0);
  });

  test("a nested JSON agent is an agent with the subdirectory note; a prompt file and plain Markdown are other", () => {
    const a = adoption({
      "package.json": PKG,
      ".kiro/agents/team/h.json": json({ prompt: "file://../prompts/h.md" }),
      ".kiro/agents/prompts/h.md": "# prompt\n",
      ".kiro/agents/README.md": "x",
    });
    const h = asset(a, ".kiro/agents/team/h.json");
    assert.equal(h.kind, "agent");
    assert.match(h.confidence.tool[0] ?? "", /サブディレクトリ/);
    const p = asset(a, ".kiro/agents/prompts/h.md");
    assert.equal(p.kind, "other");
    assert.match(p.detail[0] ?? "", /prompt（file:\/\/）として参照される/);
    assert.equal(p.confidence.level, "confirmed");
    const r = asset(a, ".kiro/agents/README.md");
    assert.equal(r.kind, "other");
    assert.equal(r.confidence.level, "tool-unconfirmed");
  });

  test("an unresolvable app.json is a target-specific unconfirmed asset", () => {
    const a = adoption({ "package.json": PKG, "app.json": '{"agents": [' });
    const m = asset(a, "app.json");
    assert.equal(m.origin, "crew");
    assert.equal(m.state, "unconfirmed");
    assert.equal(a.counts.unconfirmedTarget, 1);
    assert.equal(a.verdict.key, "conditional");
  });

  test("an unreadable agent definition is a target-specific unconfirmed asset", () => {
    withRepo({ "package.json": PKG, ".kiro/agents/a.json": "{}" }, (repo) => {
      const r = unreadable(repo, [".kiro/agents/a.json"]);
      const x = buildInventory(r, checkH1(r)).find(
        (i) => i.path === ".kiro/agents/a.json",
      );
      assert.equal(x?.state, "unconfirmed");
      assert.equal(x?.confidence.level, "target-unconfirmed");
    });
  });

  test("an MCP defect inside an agent definition is not an adoption barrier; the same in settings is", () => {
    const inAgent = adoption({
      "package.json": PKG,
      ".kiro/agents/a.json": json({ mcpServers: { x: { command: "./nope" } } }),
    });
    assert.equal(inAgent.counts.total, 0);
    assert.deepEqual(asset(inAgent, ".kiro/agents/a.json").findings, ["H4"]);
    const inSettings = adoption({
      "package.json": PKG,
      ".kiro/settings/mcp.json": json({
        mcpServers: { x: { command: "./nope" } },
      }),
    });
    assert.equal(inSettings.counts.total, 1);
  });

  test("a file app.json declares inside another asset directory is listed once, with a note, and still examined as an agent", () => {
    const repoFiles = {
      "package.json": PKG,
      "app.json": json({
        agents: [".claude/agents/a.json", ".kiro/hooks/h.json"],
      }),
      ".claude/agents/a.json": json({ name: "a" }),
      ".kiro/hooks/h.json": json({ version: "v1", hooks: [] }),
    };
    const a = adoption(repoFiles);
    for (const p of [".claude/agents/a.json", ".kiro/hooks/h.json"]) {
      const listed = a.inventory.filter((x) => x.path === p);
      assert.equal(listed.length, 1, p);
      assert.match(
        listed[0]?.detail.join(" ") ?? "",
        /Crew app の agents でも/,
        p,
      );
    }
    withRepo(repoFiles, (repo, dir) => {
      const h1 = checkH1(repo)[0];
      assert.deepEqual(files(h1 as Finding).sort(), [
        ".claude/agents/a.json",
        ".kiro/hooks/h.json",
      ]);
      const legacy = runAdoptionEvaluation(dir, NOW).migration.assets.map(
        (x) => x.path,
      );
      assert.equal(new Set(legacy).size, legacy.length);
    });
  });

  test("a case-variant extension in .kiro/agents is not examined, and says so", () => {
    withRepo({ ".kiro/agents/Dev.JSON": "{}" }, (repo) => {
      assert.match(
        checkH1(repo)[0]?.detail ?? "",
        /大文字小文字が異なるファイル 1 件（.kiro\/agents\/Dev.JSON）/,
      );
    });
    const a = adoption({ "package.json": PKG, ".kiro/agents/Dev.JSON": "{}" });
    const x = asset(a, ".kiro/agents/Dev.JSON");
    assert.equal(x.kind, "other");
    assert.equal(x.confidence.level, "tool-unconfirmed");
  });

  test(".claude/agents keeps the same visibility rule: .md is a claude-agent, anything else is other", () => {
    const a = adoption({
      "package.json": PKG,
      ".claude/agents/r.md": "x",
      ".claude/agents/notes.txt": "x",
    });
    const r = asset(a, ".claude/agents/r.md");
    assert.equal(r.kind, "claude-agent");
    assert.match(
      r.detail.join(" "),
      /Kiro のエージェント規則（H1 \/ H2 \/ H4 \/ H5）では検査しない/,
    );
    assert.equal(asset(a, ".claude/agents/notes.txt").kind, "other");
  });
});

// ------------------------------------------- fixture golden snapshot

const SNAP = new URL(
  "./__snapshots__/fixtures/crew-app-agents.json",
  import.meta.url,
);

/** The stable, path-free part of the evaluation that #152 is about. */
function fixtureView(): unknown {
  const r = runAdoptionEvaluation(FIXTURE, NOW);
  const harness = r.axes.find((a) => a.key === "harness");
  const agentish = (p: string): boolean =>
    p.startsWith(".kiro/agents") || p.startsWith("agents/") || p === "app.json";
  return {
    harness: {
      score: harness?.score ?? null,
      findings: (harness?.findings ?? [])
        .filter((f) => /^H[1245]$/.test(f.id))
        .map((f) => ({
          id: f.id,
          severity: f.severity,
          title: f.title,
          evidence: f.evidence,
          detail: f.detail ?? null,
        })),
    },
    adoption: {
      verdictKey: r.adoption.verdict.key,
      counts: r.adoption.counts,
      unconfirmed: r.adoption.unconfirmed,
      lost: r.adoption.lost
        .filter((l) => agentish(l.path))
        .map((l) => ({ path: l.path, kind: l.kind, why: l.why })),
      inventory: r.adoption.inventory
        .filter((x) => agentish(x.path))
        .map((x) => ({
          path: x.path,
          kind: x.kind,
          origin: x.origin,
          receptacle: x.receptacle,
          state: x.state,
          displayClass: displayClass(x.receptacle, x.state),
          confidence: x.confidence,
          findings: x.findings,
          detail: x.detail,
        })),
    },
    legacyMigration: r.migration.assets
      .filter((x) => agentish(x.path))
      .map((x) => ({
        path: x.path,
        classification: x.classification,
        evidence: x.evidence,
      })),
  };
}

describe("fixtures/crew-app-agents (golden snapshot)", () => {
  test("matches the committed snapshot", () => {
    const text = JSON.stringify(fixtureView(), null, 2) + "\n";
    const file = fileURLToPath(SNAP);
    if (process.env.UPDATE_FIXTURE_SNAPSHOTS === "1" || !existsSync(file)) {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, text, "utf8");
      if (process.env.UPDATE_FIXTURE_SNAPSHOTS !== "1")
        assert.fail("snapshot crew-app-agents.json was missing; written now");
      return;
    }
    assert.equal(
      text,
      readFileSync(file, "utf8"),
      "crew-app-agents differs from its snapshot. If the change is intended, run UPDATE_FIXTURE_SNAPSHOTS=1 npm test and review the diff.",
    );
  });

  test("the planted defects are caught by the new coverage", () => {
    const r = runAdoptionEvaluation(FIXTURE, NOW);
    const f = r.axes.find((a) => a.key === "harness")?.findings ?? [];
    const h1 = f.find(
      (x) => x.id === "H1" && x.severity === "death-cause-likely",
    );
    assert.equal(h1?.evidence[0]?.file, ".kiro/agents/release-notes.md");
    const h5 = f.find((x) => x.id === "H5");
    assert.equal(h5?.severity, "sign");
    assert.ok(h5?.evidence.some((e) => e.file === "agents/watcher.json"));
    const h4 = f.find((x) => x.id === "H4");
    assert.equal(h4?.evidence[0]?.file, "agents/watcher.json");
    assert.equal(
      r.adoption.inventory.find((x) => x.path === "agents/watcher.json")
        ?.origin,
      "crew",
    );
  });
});

// ------------------------------------------------ self-diagnosis

describe("self-diagnosis of this repository (Issue #152 acceptance)", () => {
  const r = runAdoptionEvaluation(ROOT, NOW);
  const harness = r.axes.find((a) => a.key === "harness")?.findings ?? [];
  const BOT = "agents/diagnostician.json";

  test("the new coverage adds one agent asset and the H5 sign, and nothing else moves the adoption verdict", () => {
    // Before #152: 18 assets, harness 100, adoptable (no barrier). The fixtures
    // directory must not add units of its own (it would shift A2). Issue #51
    // S3b adds the two probe-task agents (probe-runner, probe-worker): 21.
    assert.equal(r.adoption.inventory.filter((x) => !x.outOfScope).length, 21);
    assert.equal(r.axes.find((a) => a.key === "harness")?.score, 85);
    assert.equal(r.adoption.verdict.key, "adoptable");
    assert.equal(r.adoption.counts.total, 0);
  });

  test("agents/diagnostician.json is an agent asset of origin crew", () => {
    const x = r.adoption.inventory.find((i) => i.path === BOT);
    assert.equal(x?.kind, "agent");
    assert.equal(x?.origin, "crew");
    assert.equal(x?.lostOnAdoption, true);
  });

  test("H1 / H2 / H5 have it in their evidence; H4 has nothing to check (it declares no mcpServers)", () => {
    for (const id of ["H1", "H2", "H5"])
      assert.ok(
        harness.some(
          (f) => f.id === id && f.evidence.some((e) => e.file === BOT),
        ),
        id,
      );
    const bot = JSON.parse(readFileSync(join(ROOT, BOT), "utf8")) as {
      mcpServers?: unknown;
    };
    assert.equal(bot.mcpServers, undefined);
    const h4 = harness.find((f) => f.id === "H4");
    // The diagnostician and the two probe-task agents (Issue #51 S3b).
    assert.match(h4?.detail ?? "", /Crew app 3/);
  });
});
