// Repo-level confinement (Issue #122): locate() through the public methods,
// outsideLinks(), the cycle cut and the link-visit budget. Every layout is
// built at test time in temp dirs; no symlink is committed to fixtures/.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { describe, test } from "node:test";
import { LINK_VISIT_BUDGET, openRepo } from "./repo.ts";
import { renderReport } from "./report.ts";
import { runDiagnosis } from "./run.ts";
import { withLinkedRepo, withOutside, withRepo } from "./test-helpers.ts";

const STEER = ".kiro/steering";
const TOKEN = "OUTSIDE_TOKEN_7f3a";
// The directory-loop layouts hang (or run for minutes) on the pre-#122 walk.
const HANG_GUARD = { timeout: 20_000 };

describe("Repo confinement: links out of the root", () => {
  test("an escaping file link is absent and recorded as the link itself", () => {
    withOutside({ "secret.md": `${TOKEN}\n` }, (out) => {
      withLinkedRepo(
        { [`${STEER}/ok.md`]: "ok\n" },
        { [`${STEER}/x.md`]: join(out, "secret.md") },
        (repo) => {
          assert.equal(repo.read(`${STEER}/x.md`), undefined);
          assert.equal(repo.isFile(`${STEER}/x.md`), false);
          assert.equal(repo.exists(`${STEER}/x.md`), false);
          assert.deepEqual(repo.walk(STEER), [`${STEER}/ok.md`]);
          // The name itself lives inside the target.
          assert.deepEqual(repo.list(STEER), ["ok.md", "x.md"]);
          assert.deepEqual(repo.outsideLinks(), [`${STEER}/x.md`]);
        },
      );
    });
  });

  test("an escaping directory link is not listed or descended, and is recorded once", () => {
    withOutside({ "rules/a.md": TOKEN, "rules/b.md": TOKEN }, (out) => {
      withLinkedRepo(
        { [`${STEER}/ok.md`]: "ok\n" },
        { [`${STEER}/shared`]: join(out, "rules") },
        (repo) => {
          assert.deepEqual(repo.walk(""), [`${STEER}/ok.md`]);
          assert.deepEqual(repo.list(`${STEER}/shared`), []);
          assert.equal(repo.isDir(`${STEER}/shared`), false);
          assert.equal(repo.read(`${STEER}/shared/a.md`), undefined);
          assert.equal(repo.exists(`${STEER}/shared/b.md`), false);
          assert.deepEqual(repo.walk(`${STEER}/shared`), []);
          // Asked for the link and for two paths below it: one entry.
          assert.deepEqual(repo.outsideLinks(), [`${STEER}/shared`]);
        },
      );
    });
  });

  test("outsideLinks() is sorted and de-duplicated", () => {
    withOutside({ "f.md": TOKEN }, (out) => {
      const f = join(out, "f.md");
      withLinkedRepo({}, { "z.md": f, "a.md": f, "m/b.md": f }, (repo) => {
        repo.walk("");
        repo.walk("");
        repo.read("z.md");
        assert.deepEqual(repo.outsideLinks(), ["a.md", "m/b.md", "z.md"]);
      });
    });
  });

  test("a path that leaves the root lexically is absent and not recorded as a link", () => {
    withOutside({ "f.md": TOKEN }, (out) => {
      withRepo({ ".git/HEAD": "ref: refs/heads/main\n" }, (repo, dir) => {
        // Both temp dirs share a parent: ../<outside>/f.md names the file.
        assert.equal(dirname(dir), dirname(out));
        const up = `../${basename(out)}/f.md`;
        assert.equal(repo.read(up), undefined);
        assert.equal(repo.read(`.git/../${up}`), undefined);
        assert.equal(repo.exists(up), false);
        assert.deepEqual(repo.outsideLinks(), []);
      });
    });
  });
});

describe("Repo confinement: links inside the root keep working", () => {
  test("internal file and directory links read, list and walk as today", () => {
    withLinkedRepo(
      {
        "AGENTS.md": "# rules\n",
        "docs/c.md": "common\n",
        "docs/rules/r.md": "rule\n",
      },
      {
        "CLAUDE.md": "AGENTS.md",
        [`${STEER}/common.md`]: "../../docs/c.md",
        [`${STEER}/shared`]: "../../docs/rules",
      },
      (repo) => {
        assert.equal(repo.read("CLAUDE.md"), "# rules\n");
        assert.equal(repo.isFile(`${STEER}/common.md`), true);
        assert.equal(repo.isDir(`${STEER}/shared`), true);
        assert.deepEqual(repo.list(`${STEER}/shared`), ["r.md"]);
        assert.deepEqual(repo.walk(STEER), [
          `${STEER}/common.md`,
          `${STEER}/shared/r.md`,
        ]);
        // A subtree reachable directly and through a link is listed under
        // both paths, as before.
        assert.deepEqual(repo.walk(""), [
          `${STEER}/common.md`,
          `${STEER}/shared/r.md`,
          "AGENTS.md",
          "CLAUDE.md",
          "docs/c.md",
          "docs/rules/r.md",
        ]);
        assert.deepEqual(repo.outsideLinks(), []);
        assert.equal(repo.linkWalkTruncated(), false);
      },
    );
  });

  test("a root that is itself a link is read normally", () => {
    withRepo({ "a.md": "a\n", "d/b.md": "b\n" }, (_r, dir) => {
      const holder = mkdtempSync(join(tmpdir(), "wall-doctor-rootlink-"));
      try {
        const link = join(holder, "repo");
        symlinkSync(dir, link);
        const repo = openRepo(link);
        assert.deepEqual(repo.walk(""), ["a.md", "d/b.md"]);
        assert.equal(repo.read("d/b.md"), "b\n");
        assert.equal(repo.exists(""), true);
        assert.deepEqual(repo.outsideLinks(), []);
      } finally {
        rmSync(holder, { recursive: true, force: true });
      }
    });
  });

  test("a root that does not resolve reads as absent everywhere (fail closed)", () => {
    const repo = openRepo(join(tmpdir(), "wall-doctor-no-such-root-0b1d"));
    assert.equal(repo.exists(""), false);
    assert.equal(repo.read("a.md"), undefined);
    assert.deepEqual(repo.list(""), []);
    assert.deepEqual(repo.walk(""), []);
    assert.deepEqual(repo.outsideLinks(), []);
  });
});

describe("Repo confinement: broken links", () => {
  test("dangling and self-referencing links are absent, silent and do not throw", () => {
    withLinkedRepo(
      { [`${STEER}/a.md`]: "a\n" },
      {
        [`${STEER}/gone.md`]: "missing.md",
        "x.md": "/nonexistent/wall-doctor/abs.md",
        "self.md": "self.md",
      },
      (repo) => {
        for (const p of [`${STEER}/gone.md`, "x.md", "self.md"]) {
          assert.equal(repo.exists(p), false, p);
          assert.equal(repo.isFile(p), false, p);
          assert.equal(repo.read(p), undefined, p);
        }
        assert.deepEqual(repo.walk(""), [`${STEER}/a.md`]);
        assert.deepEqual(repo.outsideLinks(), []);
      },
    );
  });
});

describe("Repo confinement: loops and the link-visit budget", () => {
  test(
    "self, parent and two-sibling loops terminate with each file once",
    HANG_GUARD,
    () => {
      withLinkedRepo(
        { [`${STEER}/a.md`]: "a", [`${STEER}/sub/b.md`]: "b", "c.md": "c" },
        {
          [`${STEER}/loop`]: ".",
          [`${STEER}/sub/up`]: "..",
          a: ".",
          b: ".",
        },
        (repo) => {
          assert.deepEqual(repo.walk(STEER), [
            `${STEER}/a.md`,
            `${STEER}/sub/b.md`,
          ]);
          assert.deepEqual(repo.walk(""), [
            `${STEER}/a.md`,
            `${STEER}/sub/b.md`,
            "c.md",
          ]);
          assert.deepEqual(repo.outsideLinks(), []);
          assert.equal(repo.linkWalkTruncated(), false);
        },
      );
    },
  );

  test("a two-link cycle (x -> y, y/back -> ../x) is cut", HANG_GUARD, () => {
    withLinkedRepo({ "y/f.md": "f" }, { x: "y", "y/back": "../x" }, (repo) => {
      // x and y are the same real directory: the walk enters it once per
      // path from the root, never twice on one chain.
      assert.deepEqual(repo.walk(""), ["x/f.md", "y/f.md"]);
    });
  });

  test(
    `an exponential link DAG stops after ${LINK_VISIT_BUDGET} link visits; real directories are not cut`,
    HANG_GUARD,
    () => {
      // n0 .. n14, each holding f.txt and two links to the next: walking n0
      // through links would visit 2^15 - 2 directories.
      const depth = 14;
      const files: Record<string, string> = { "z/real.txt": "z" };
      const links: Record<string, string> = {};
      for (let i = 0; i <= depth; i++) {
        files[`n${i}/f.txt`] = String(i);
        if (i < depth) {
          links[`n${i}/a`] = `../n${i + 1}`;
          links[`n${i}/b`] = `../n${i + 1}`;
        }
      }
      withLinkedRepo(files, links, (repo) => {
        const n0 = repo.walk("n0");
        // One file per directory visited: n0 itself plus one per link visit.
        assert.equal(n0.length, 1 + LINK_VISIT_BUDGET);
        assert.equal(repo.linkWalkTruncated(), true);
        const all = repo.walk("");
        for (let i = 0; i <= depth; i++) assert.ok(all.includes(`n${i}/f.txt`));
        assert.ok(all.includes("z/real.txt"));
        assert.deepEqual(repo.outsideLinks(), []);
      });
    },
  );

  test(
    "a truncated walk is marked in the diagnosis note and the report line",
    HANG_GUARD,
    () => {
      const files: Record<string, string> = {};
      const links: Record<string, string> = {};
      for (let i = 0; i <= 14; i++) {
        files[`n${i}/f.txt`] = String(i);
        if (i < 14) {
          links[`n${i}/a`] = `../n${i + 1}`;
          links[`n${i}/b`] = `../n${i + 1}`;
        }
      }
      withLinkedRepo(files, links, (_r, dir) => {
        const d = runDiagnosis(dir, new Date("2026-01-01T00:00:00Z"));
        assert.deepEqual(d.outsideLinks, {
          paths: [],
          omitted: 0,
          truncated: true,
        });
        assert.match(
          renderReport(d),
          /^- 対象リポジトリの外を指すリンク: 0 件（リンク先は読んでいない）。リンク経由のディレクトリ走査は上限に達したため打ち切った$/m,
        );
      });
    },
  );

  test("a small link DAG is walked in full and not truncated", () => {
    withLinkedRepo(
      { "n0/f": "0", "n1/f": "1", "n2/f": "2" },
      { "n0/a": "../n1", "n0/b": "../n1", "n1/a": "../n2", "n1/b": "../n2" },
      (repo) => {
        assert.equal(repo.walk("n0").length, 1 + 2 + 4);
        assert.equal(repo.linkWalkTruncated(), false);
      },
    );
  });
});

describe("Repo.read: regular files only (D7)", () => {
  test(
    "a FIFO named package.json is not opened: read is undefined and the diagnosis finishes",
    {
      ...HANG_GUARD,
      skip: process.platform === "win32" ? "no mkfifo on Windows" : false,
    },
    () => {
      withRepo({ "README.md": "# x\n" }, (repo, dir) => {
        execFileSync("mkfifo", [join(dir, "package.json")]);
        assert.equal(repo.exists("package.json"), true);
        assert.equal(repo.isFile("package.json"), false);
        assert.equal(repo.read("package.json"), undefined);
        const d = runDiagnosis(dir, new Date("2026-01-01T00:00:00Z"));
        assert.ok(d.findings.length > 0);
        assert.equal("outsideLinks" in d, false);
      });
    },
  );
});
