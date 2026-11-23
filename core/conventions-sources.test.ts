import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, test } from "node:test";
import { runAdoptionEvaluation } from "./adoption.ts";
import {
  checkC1,
  checkC2,
  checkC3,
  checkC4,
  checkConventions,
  conventionLines,
  conventionSources,
  normalizeRuleLine,
  ruleFileCandidates,
} from "./checks/conventions.ts";
import { withLinkedRepo, withOutside, withRepo } from "./test-helpers.ts";
import type { Finding } from "./types.ts";

// Fixtures for issue #47 point 2 (conventions in root CLAUDE.md / AGENTS.md).
// Built in a temp dir per test, so no real CLAUDE.md / AGENTS.md is committed
// into this repository (tools reading this repo would load them).

const PKG = JSON.stringify({
  name: "x",
  type: "module",
  engines: { node: ">=22" },
  devDependencies: { vitest: "1.0.0" },
});

/** A full rule file: product / tech / structure headings, >= 10 lines. */
const RULES = [
  "# Project overview",
  "A small memo CLI.",
  "",
  "## Tech stack",
  "- Node 22, ESM only.",
  "- Tests: Vitest.",
  "",
  "## Directory structure",
  "- Sources live in `src/index.ts`.",
  "",
  "## Rules",
  "- Never commit secrets.",
  "- Keep functions small.",
  "- Run the tests before every commit.",
  "",
].join("\n");

const BASE = { "package.json": PKG, "src/index.ts": "export {};\n" };

const FIXTURES = {
  claudeOnly: { ...BASE, "CLAUDE.md": RULES },
  agentsOnly: { ...BASE, "AGENTS.md": RULES },
  bothPlusSteering: {
    ...BASE,
    ".kiro/steering/product.md": "# Product\nA small memo CLI.\n",
    ".kiro/steering/tech.md": "# Tech\n- Node 14\n- See `src/missing.ts`\n",
    ".kiro/steering/structure.md": "# Structure\n- `src/index.ts`\n",
    "CLAUDE.md":
      "# Rules\n* Node 14.\n  - See  `src/missing.ts`\n- Only here: `docs/gone.md`\n",
    "AGENTS.md": "# Rules\nNode 14\n",
  },
  neither: { ...BASE },
} satisfies Record<string, Record<string, string>>;

const c = (fs: Finding[], id: string): Finding[] =>
  fs.filter((f) => f.id === id);

describe("conventions sources: CLAUDE.md only", () => {
  test("is read as conventions, not reported as 'no conventions'", () => {
    withRepo(FIXTURES.claudeOnly, (repo) => {
      assert.deepEqual(conventionSources(repo), [
        { file: "CLAUDE.md", origin: "CLAUDE.md" },
      ]);
      const [c1] = checkC1(repo);
      assert.equal(c1?.severity, "info");
      assert.equal(
        c1?.title,
        "CLAUDE.md の product/tech/structure が揃っている",
      );
      assert.deepEqual(
        c1?.evidence.map((e) => [e.file, e.line]),
        [
          ["CLAUDE.md", 1],
          ["CLAUDE.md", 4],
          ["CLAUDE.md", 8],
        ],
      );
      const all = checkConventions(repo);
      assert.ok(all.every((f) => f.severity !== "no-material"));
      assert.ok(all.every((f) => f.severity !== "death-cause-likely"));
    });
  });

  test("findings attribute CLAUDE.md as their source", () => {
    withRepo(
      {
        ...BASE,
        "CLAUDE.md": RULES.replace("Node 22", "Node 14").replace(
          "`src/index.ts`",
          "`src/missing.ts`",
        ),
      },
      (repo) => {
        const [c2] = checkC2(repo);
        assert.equal(c2?.severity, "death-cause-likely");
        assert.match(c2?.title ?? "", /^\(a\) CLAUDE\.md の Node 14 /);
        assert.equal(c2?.evidence[0]?.file, "CLAUDE.md");
        assert.equal(c2?.evidence[0]?.line, 5);
        assert.equal(c2?.evidence[1]?.file, "package.json");
        const [c3] = checkC3(repo);
        assert.equal(c3?.severity, "sign");
        assert.deepEqual(
          c3?.evidence.map((e) => [e.file, e.line, e.value]),
          [["CLAUDE.md", 9, "src/missing.ts"]],
        );
      },
    );
  });

  test("raises the conventions axis from 'no conventions' to scored", () => {
    withRepo(FIXTURES.claudeOnly, (_repo, dir) => {
      const conv = runAdoptionEvaluation(dir).axes.find(
        (a) => a.key === "conventions",
      );
      assert.equal(conv?.score, 100);
    });
    withRepo(FIXTURES.neither, (_repo, dir) => {
      const conv = runAdoptionEvaluation(dir).axes.find(
        (a) => a.key === "conventions",
      );
      assert.equal(conv?.score, 60);
    });
  });

  test("C1 heading match is whole-word: look-alike headings do not count as a kind", () => {
    withRepo(
      {
        ...BASE,
        "CLAUDE.md":
          "# About this file\n## Technical debt\n## Directory listing\n- Never commit secrets.\n",
      },
      (repo) => {
        const [c1] = checkC1(repo);
        assert.equal(c1?.severity, "sign");
        assert.equal(c1?.title, "CLAUDE.md に product, tech, structure が無い");
      },
    );
    withRepo(
      {
        ...BASE,
        "CLAUDE.md":
          "# About the project\n## Technology\n## Repository layout\n",
      },
      (repo) => assert.equal(checkC1(repo)[0]?.severity, "info"),
    );
  });

  test("a line repeated inside one CLAUDE.md is counted once, with both places", () => {
    withRepo({ ...BASE, "CLAUDE.md": "- Node 14\n- Node 14.\n" }, (repo) => {
      const node = checkC2(repo).filter((f) => /^\(a\)/.test(f.title));
      assert.equal(node.length, 1);
      assert.deepEqual(
        node[0]?.evidence.map((e) => [e.file, e.line, e.note]),
        [
          ["CLAUDE.md", 1, undefined],
          [
            "CLAUDE.md",
            2,
            "CLAUDE.md:1 と同一の規則（重複のため1件として数える）",
          ],
          ["package.json", undefined, undefined],
        ],
      );
    });
  });

  test("an empty CLAUDE.md is not a convention source", () => {
    withRepo({ ...BASE, "CLAUDE.md": "\n  \n" }, (repo) => {
      assert.deepEqual(conventionSources(repo), []);
      assert.equal(checkC1(repo)[0]?.severity, "death-cause-likely");
    });
  });

  test("missing kinds in a root file are a sign, never a death cause", () => {
    withRepo(
      { ...BASE, "CLAUDE.md": "# Rules\n- Never commit secrets.\n" },
      (repo) => {
        const [c1] = checkC1(repo);
        assert.equal(c1?.severity, "sign");
        assert.equal(c1?.title, "CLAUDE.md に product, tech, structure が無い");
        const [c4] = checkC4(repo);
        assert.equal(c4?.severity, "sign");
        assert.equal(c4?.evidence[0]?.file, "CLAUDE.md");
      },
    );
  });
});

describe("conventions sources: AGENTS.md only", () => {
  test("is read as conventions with AGENTS.md attribution", () => {
    withRepo(FIXTURES.agentsOnly, (repo) => {
      assert.deepEqual(conventionSources(repo), [
        { file: "AGENTS.md", origin: "AGENTS.md" },
      ]);
      const fs = checkConventions(repo);
      assert.deepEqual(
        fs.map((f) => [f.id, f.severity]),
        [
          ["C1", "info"],
          ["C2", "info"],
          ["C3", "info"],
          ["C4", "info"],
        ],
      );
      assert.match(c(fs, "C2")[0]?.title ?? "", /^AGENTS\.md と package\.json/);
      assert.deepEqual(c(fs, "C4")[0]?.evidence, [
        { file: "AGENTS.md", value: "非空行 11" },
      ]);
    });
  });

  test("a finding in AGENTS.md is reported but is not an adoption barrier (AGENTS.md is out of scope)", () => {
    withRepo(
      {
        ...BASE,
        "AGENTS.md": RULES.replace("`src/index.ts`", "`src/gone.ts`"),
      },
      (repo, dir) => {
        const [c3] = checkC3(repo);
        assert.equal(c3?.severity, "sign");
        assert.equal(c3?.evidence[0]?.file, "AGENTS.md");
        const r = runAdoptionEvaluation(dir);
        assert.ok(r.adoption.barriers.every((b) => b.asset !== "AGENTS.md"));
      },
    );
  });
});

describe("conventions sources: steering + CLAUDE.md + AGENTS.md (dedupe)", () => {
  test("the same rule line is counted once and keeps every source", () => {
    withRepo(FIXTURES.bothPlusSteering, (repo) => {
      assert.deepEqual(
        conventionSources(repo).map((s) => s.origin),
        ["steering", "steering", "steering", "CLAUDE.md", "AGENTS.md"],
      );
      const node = checkC2(repo).filter((f) => /^\(a\)/.test(f.title));
      assert.equal(node.length, 1);
      assert.match(
        node[0]?.title ?? "",
        /^\(a\) steering \/ CLAUDE\.md \/ AGENTS\.md の Node 14 /,
      );
      assert.deepEqual(
        node[0]?.evidence.map((e) => [e.file, e.line]),
        [
          [".kiro/steering/tech.md", 2],
          ["CLAUDE.md", 2],
          ["AGENTS.md", 2],
          ["package.json", undefined],
        ],
      );
      assert.equal(node[0]?.evidence[0]?.note, undefined);
      assert.match(
        node[0]?.evidence[1]?.note ?? "",
        /^\.kiro\/steering\/tech\.md:2 と同一の規則/,
      );
    });
  });

  test("C3 counts a duplicated broken path once; a line only in CLAUDE.md counts on its own", () => {
    withRepo(FIXTURES.bothPlusSteering, (repo) => {
      const [c3] = checkC3(repo);
      assert.equal(c3?.severity, "sign");
      assert.match(c3?.title ?? "", / 2 個のパスが存在しない/);
      assert.deepEqual(
        c3?.evidence.map((e) => [e.file, e.line, e.value]),
        [
          [".kiro/steering/tech.md", 3, "src/missing.ts"],
          ["CLAUDE.md", 3, "src/missing.ts"],
          ["CLAUDE.md", 4, "docs/gone.md"],
        ],
      );
      assert.match(c3?.evidence[1]?.note ?? "", /同一の規則/);
      assert.equal(c3?.evidence[2]?.note, "対象リポジトリに存在しない");
    });
  });

  test("C1 counts steering kinds by file name; C4 lists every file", () => {
    withRepo(FIXTURES.bothPlusSteering, (repo) => {
      const [c1] = checkC1(repo);
      assert.equal(c1?.severity, "info");
      assert.equal(
        c1?.title,
        "steering / CLAUDE.md / AGENTS.md の product/tech/structure が揃っている",
      );
      const [c4] = checkC4(repo);
      assert.deepEqual(
        c4?.evidence.map((e) => e.file),
        [
          ".kiro/steering/product.md",
          ".kiro/steering/structure.md",
          ".kiro/steering/tech.md",
          "CLAUDE.md",
          "AGENTS.md",
        ],
      );
    });
  });

  test("steering lines are not deduplicated among themselves (steering-only output unchanged)", () => {
    withRepo(
      {
        ...BASE,
        ".kiro/steering/a.md": "- Node 14\n",
        ".kiro/steering/b.md": "- Node 14\n",
      },
      (repo) => {
        assert.equal(conventionLines(repo).length, 2);
        const node = checkC2(repo).filter((f) => /^\(a\)/.test(f.title));
        assert.equal(node.length, 2);
        assert.ok(node.every((f) => /^\(a\) steering の /.test(f.title)));
      },
    );
  });
});

describe("conventions sources: neither (unchanged behaviour)", () => {
  test("no steering, no CLAUDE.md, no AGENTS.md: same findings as before", () => {
    withRepo(FIXTURES.neither, (repo) => {
      assert.deepEqual(conventionSources(repo), []);
      assert.deepEqual(
        checkConventions(repo).map((f) => [f.id, f.severity, f.title]),
        [
          ["C1", "death-cause-likely", ".kiro/steering/ が存在しない"],
          ["C2", "no-material", "steering が無く実態との乖離を判定できない"],
          ["C3", "no-material", "steering が無く参照パスを判定できない"],
          ["C4", "no-material", "steering が無く厚みを判定できない"],
        ],
      );
    });
  });

  test("steering only: titles keep the 'steering' label", () => {
    withRepo(
      {
        ...BASE,
        ".kiro/steering/product.md": "x",
        ".kiro/steering/tech.md": "x",
      },
      (repo) => {
        const [c1] = checkC1(repo);
        assert.equal(c1?.severity, "sign");
        assert.equal(c1?.title, "steering に structure が無い");
        assert.equal(c1?.detail, "steering Markdown: 2件");
        assert.equal(
          checkC2(repo)[0]?.title,
          "steering と package.json の間に矛盾は検出されなかった（3プローブ）",
        );
      },
    );
  });
});

describe("C4 and short root pointer files", () => {
  const LINES = (n: number, w: string): string =>
    Array.from({ length: n }, (_, i) => `- ${w} rule ${i + 1}`).join("\n") +
    "\n";
  const STEERING = {
    ".kiro/steering/product.md": `# Product\n${LINES(10, "product")}`,
    ".kiro/steering/tech.md": `# Tech\n${LINES(10, "tech")}`,
    ".kiro/steering/structure.md": `# Structure\n${LINES(10, "structure")}`,
  };
  const CLAUDE_POINTER =
    "# CLAUDE.md\nSee .kiro/steering for the rules.\n@AGENTS.md\n";
  const AGENTS_POINTER = "# AGENTS.md\nSee .kiro/steering for the rules.\n";
  const c4 = (files: Record<string, string>): Finding | undefined =>
    withRepo({ ...BASE, ...files }, (repo) => checkC4(repo)[0]);
  const convScore = (
    files: Record<string, string>,
  ): number | null | undefined =>
    withRepo(
      { ...BASE, ...files },
      (_repo, dir) =>
        runAdoptionEvaluation(dir).axes.find((a) => a.key === "conventions")
          ?.score,
    );

  test("(i) healthy steering + short root pointers: C4 info, same score as steering only", () => {
    const files = {
      ...STEERING,
      "CLAUDE.md": CLAUDE_POINTER,
      "AGENTS.md": AGENTS_POINTER,
    };
    const f = c4(files);
    assert.equal(f?.severity, "info");
    assert.match(f?.title ?? "", /参照用として除外/);
    const pointers = f?.evidence.filter((e) => e.note !== undefined) ?? [];
    assert.deepEqual(
      pointers.map((e) => [e.file, e.value]),
      [
        ["CLAUDE.md", "非空行 3"],
        ["AGENTS.md", "非空行 2"],
      ],
    );
    assert.equal(convScore(files), convScore(STEERING));
  });

  test("(ii) root files only, all thin: sign listing both", () => {
    const f = c4({ "CLAUDE.md": CLAUDE_POINTER, "AGENTS.md": AGENTS_POINTER });
    assert.equal(f?.severity, "sign");
    assert.deepEqual(
      f?.evidence.map((e) => e.file),
      ["CLAUDE.md", "AGENTS.md"],
    );
  });

  test("(iii) root files only, one full + one pointer: info", () => {
    const f = c4({ "CLAUDE.md": CLAUDE_POINTER, "AGENTS.md": RULES });
    assert.equal(f?.severity, "info");
    assert.equal(
      f?.evidence.find((e) => e.file === "CLAUDE.md")?.note !== undefined,
      true,
    );
    assert.equal(
      f?.evidence.find((e) => e.file === "AGENTS.md")?.note,
      undefined,
    );
  });

  test("(iv) CLAUDE.md only, thin: sign (unchanged)", () => {
    const f = c4({ "CLAUDE.md": CLAUDE_POINTER });
    assert.equal(f?.severity, "sign");
    assert.equal(f?.title, "極端に薄い CLAUDE.md が 1 件（非空行 < 10）");
  });

  test("(v) steering only: a thin steering file is still a sign even next to a thick one", () => {
    const f = c4({
      ".kiro/steering/a.md": "# a\n",
      ".kiro/steering/b.md": LINES(12, "b"),
    });
    assert.equal(f?.severity, "sign");
    assert.equal(f?.title, "極端に薄い steering が 1 件（非空行 < 10）");
    assert.deepEqual(f?.evidence, [
      { file: ".kiro/steering/a.md", value: "非空行 1" },
    ]);
    const ok = c4(STEERING);
    assert.equal(ok?.severity, "info");
    assert.equal(ok?.title, "すべての steering が非空行 10 以上");
    assert.ok(ok?.evidence.every((e) => e.note === undefined));
  });

  test("a thin steering file next to a root pointer: both flagged when nothing is thick", () => {
    const f = c4({
      ".kiro/steering/a.md": "# a\n",
      "CLAUDE.md": CLAUDE_POINTER,
    });
    assert.equal(f?.severity, "sign");
    assert.deepEqual(
      f?.evidence.map((e) => e.file),
      [".kiro/steering/a.md", "CLAUDE.md"],
    );
  });
});

describe("normalizeRuleLine", () => {
  test("drops list / quote / checkbox markers, extra spaces and a trailing period; keeps case", () => {
    for (const s of [
      "Node 14",
      "- Node 14",
      "* Node 14.",
      "  + Node   14 ",
      "1. Node 14。",
      "> - [x] Node 14",
    ])
      assert.equal(normalizeRuleLine(s), "Node 14", s);
    assert.equal(normalizeRuleLine("CommonJS"), "CommonJS");
    assert.notEqual(normalizeRuleLine("commonjs"), "CommonJS");
    assert.equal(normalizeRuleLine("   "), "");
  });
});

describe("conventions sources: root rule files that are links (Issue #122)", () => {
  const TOKEN = "OUTSIDE_RULE_4d2b";
  const leaky = RULES.replace("`src/index.ts`", `\`src/${TOKEN}.ts\``);
  const shape = (fs: Finding[]) =>
    fs.map((f) => [f.id, f.severity, f.title, f.evidence]);

  test("CLAUDE.md / AGENTS.md linked out of the root are not conventions: same findings as neither", () => {
    withOutside({ "CLAUDE.md": leaky, "AGENTS.md": leaky }, (out) => {
      const expected = withRepo(FIXTURES.neither, (repo) =>
        shape(checkConventions(repo)),
      );
      withLinkedRepo(
        BASE,
        {
          "CLAUDE.md": join(out, "CLAUDE.md"),
          "AGENTS.md": join(out, "AGENTS.md"),
        },
        (repo) => {
          assert.deepEqual(conventionSources(repo), []);
          const fs = checkConventions(repo);
          assert.deepEqual(shape(fs), expected);
          assert.doesNotMatch(JSON.stringify(fs), new RegExp(TOKEN));
          assert.deepEqual(repo.outsideLinks(), ["AGENTS.md", "CLAUDE.md"]);
          // The rules manifest still lists them (and records outside-root).
          assert.deepEqual(
            ruleFileCandidates(repo).map((c) => c.file),
            ["CLAUDE.md", "AGENTS.md"],
          );
        },
      );
    });
  });

  test("CLAUDE.md -> AGENTS.md inside the root reads like two regular copies", () => {
    const expected = withRepo(
      { ...BASE, "CLAUDE.md": RULES, "AGENTS.md": RULES },
      (repo) => shape(checkConventions(repo)),
    );
    withLinkedRepo(
      { ...BASE, "AGENTS.md": RULES },
      { "CLAUDE.md": "AGENTS.md" },
      (repo) => {
        assert.deepEqual(conventionSources(repo), [
          { file: "CLAUDE.md", origin: "CLAUDE.md" },
          { file: "AGENTS.md", origin: "AGENTS.md" },
        ]);
        assert.deepEqual(shape(checkConventions(repo)), expected);
        assert.deepEqual(repo.outsideLinks(), []);
      },
    );
  });

  test("an outside rule file does not change the adoption result of a target without it", () => {
    withOutside({ "CLAUDE.md": leaky }, (out) => {
      const at = new Date("2026-01-01T00:00:00Z");
      const expected = withRepo(FIXTURES.neither, (_r, dir) =>
        JSON.stringify(runAdoptionEvaluation(dir, at).adoption),
      );
      withLinkedRepo(
        BASE,
        { "CLAUDE.md": join(out, "CLAUDE.md") },
        (_r, dir) => {
          const r = runAdoptionEvaluation(dir, at);
          assert.equal(JSON.stringify(r.adoption), expected);
          assert.deepEqual(r.outsideLinks, {
            paths: ["CLAUDE.md"],
            omitted: 0,
          });
        },
      );
    });
  });
});
