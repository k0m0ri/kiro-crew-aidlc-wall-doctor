import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  APP_NAME,
  APP_RECORD_PATH,
  RECENT_MAX,
  RECENT_STORE_KEY,
  checkoutFromAppRecord,
  copyNameFor,
  deriveHome,
  detectCheckout,
  effectiveCopyDir,
  generatedCopyDir,
  homeFromImportsArea,
  homeFromPath,
  parseRecent,
  patientCandidates,
  runStamp,
  selectedCandidate,
  storageRecentStore,
  withRecent,
} from "./live-form.ts";
import {
  buildPrompt,
  classifyCommand,
  configFromPrompt,
  treatCommand,
  validateConfig,
} from "./live-treatment.ts";
import { IMPORTS_DIR_NAME as CORE_IMPORTS_DIR_NAME } from "../../core/import.ts";

const HOME = { home: "/home/user", source: "imports-area" as const };
const AT = new Date("2026-11-22T09:05:07.123Z");

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    raw: m,
  };
}

// --- Home directory -------------------------------------------------------------

test("the home comes from the default imports area the CLI resolved", () => {
  assert.equal(CORE_IMPORTS_DIR_NAME, "wall-doctor-imports");
  assert.equal(
    homeFromImportsArea("/home/user/.wall-doctor/wall-doctor-imports"),
    "/home/user",
  );
  assert.equal(
    homeFromImportsArea("/Users/a/.wall-doctor/wall-doctor-imports/"),
    "/Users/a",
  );
  // an area moved with WALL_DOCTOR_IMPORTS_DIR says nothing about the home
  assert.equal(homeFromImportsArea("/data/wall-doctor-imports"), null);
  assert.equal(homeFromImportsArea("/.wall-doctor/wall-doctor-imports"), null);
  assert.equal(
    homeFromImportsArea("/a b/.wall-doctor/wall-doctor-imports"),
    null,
  );
  assert.equal(homeFromImportsArea(undefined), null);
});

test("the home from a path covers /home/<user>, /Users/<user> and /root only", () => {
  assert.equal(homeFromPath("/home/user/src/wall-doctor"), "/home/user");
  assert.equal(homeFromPath("/Users/a/src/wd"), "/Users/a");
  assert.equal(homeFromPath("/root/wd"), "/root");
  assert.equal(homeFromPath("/home/user"), "/home/user");
  assert.equal(homeFromPath("/opt/wd"), null);
  assert.equal(homeFromPath("/home"), null);
  assert.equal(homeFromPath("relative/home/x"), null);
  assert.equal(homeFromPath("/home/../etc"), null);
});

test("deriveHome prefers the imports area over the checkout path", () => {
  assert.deepEqual(
    deriveHome("/home/a/.wall-doctor/wall-doctor-imports", "/home/b/wd"),
    { home: "/home/a", source: "imports-area" },
  );
  assert.deepEqual(deriveHome(undefined, " /home/b/wd "), {
    home: "/home/b",
    source: "checkout",
  });
  assert.equal(deriveHome("/data/wall-doctor-imports", "/opt/wd"), null);
});

// --- Copy directory -------------------------------------------------------------------

test("runStamp is UTC date, time and 4 hex digits", () => {
  assert.equal(
    runStamp(AT, () => 0.5),
    "20261122-090507-8000",
  );
  assert.equal(
    runStamp(AT, () => 0),
    "20261122-090507-0000",
  );
  assert.equal(
    runStamp(AT, () => 0.99999999),
    "20261122-090507-ffff",
  );
  assert.notEqual(
    runStamp(AT),
    runStamp(AT, () => 0.123456),
  );
});

test("the copy directory is generated under ~/.wall-doctor/copies per patient and run", () => {
  const stamp = runStamp(AT, () => 0.5);
  const v = generatedCopyDir("/home/user/src/dead-memo-cli/", HOME, stamp);
  assert.ok(v.ok);
  assert.equal(
    v.path,
    "/home/user/.wall-doctor/copies/dead-memo-cli-20261122-090507-8000",
  );
  const next = generatedCopyDir(
    "/home/user/src/dead-memo-cli",
    HOME,
    runStamp(new Date(AT.getTime() + 1000), () => 0.5),
  );
  assert.ok(next.ok);
  assert.notEqual(next.path, v.path);
});

test("without a patient or a home there is no generated path, and the reason says so", () => {
  const a = generatedCopyDir("  ", HOME, "s");
  assert.equal(a.ok, false);
  assert.match(!a.ok ? a.reason : "", /patient repo first/);
  const b = generatedCopyDir("/opt/p", null, "s");
  assert.equal(b.ok, false);
  assert.match(!b.ok ? b.reason : "", /home directory on the Crew host/);
});

test("copyNameFor keeps a path-safe last segment", () => {
  assert.equal(copyNameFor("/x/dead-link-cli"), "dead-link-cli");
  assert.equal(copyNameFor("/x/.hidden"), "hidden");
  assert.equal(copyNameFor("/x/a b"), "a-b");
  assert.equal(copyNameFor("/"), "patient");
});

test("an override wins over the generated path; neither leaves an empty run path", () => {
  const v = generatedCopyDir(
    "/home/a/p",
    { home: "/home/a", source: "checkout" },
    "s",
  );
  assert.ok(v.ok);
  assert.equal(effectiveCopyDir("", v), v.path);
  assert.equal(effectiveCopyDir(" /tmp/mine ", v), "/tmp/mine");
  assert.equal(effectiveCopyDir("", { ok: false, reason: "r" }), "");
});

test("the generated path passes validation and is exactly what the prompt and pins carry", () => {
  const appDir = "/home/user/src/kiro-crew-aidlc-wall-doctor";
  const target = "/home/user/src/dead-memo-cli";
  const v = generatedCopyDir(
    target,
    deriveHome(undefined, appDir),
    runStamp(AT, () => 0.25),
  );
  assert.ok(v.ok);
  const c = { appDir, target, copyDir: v.path };
  assert.deepEqual(validateConfig(c), []);
  const prompt = buildPrompt(c);
  assert.ok(prompt.includes(`--copy-to ${v.path}`));
  assert.deepEqual(configFromPrompt(prompt), c);
  const dry = classifyCommand("run_command", treatCommand(c), c);
  assert.equal(dry.approvable, true);
  // a command naming another copy directory is still not approvable
  const other = classifyCommand(
    "run_command",
    treatCommand({ ...c, copyDir: `${v.path}-2` }),
    c,
  );
  assert.equal(other.approvable, false);
});

// --- Patient candidates ------------------------------------------------------------------

test("candidates: imported, then the Bot's watched projects, then recent, each path once", () => {
  const appDir = "/home/user/src/kiro-crew-aidlc-wall-doctor";
  const c = patientCandidates({
    imported: [
      {
        name: "repo-0123abcd",
        path: "/home/user/.wall-doctor/wall-doctor-imports/repo-0123abcd",
      },
    ],
    appDir: `${appDir}/`,
    recent: [
      "/home/user/src/dead-memo-cli",
      "/srv/other-patient",
      "/home/user/.wall-doctor/wall-doctor-imports/repo-0123abcd",
    ],
  });
  assert.deepEqual(
    c.map((x) => [x.group, x.name, x.path]),
    [
      [
        "imported",
        "repo-0123abcd",
        "/home/user/.wall-doctor/wall-doctor-imports/repo-0123abcd",
      ],
      ["watched", "dead-memo-cli", "/home/user/src/dead-memo-cli"],
      ["watched", "dead-link-cli", "/home/user/src/dead-link-cli"],
      ["watched", "healthy-mini (fixture)", `${appDir}/fixtures/healthy-mini`],
      ["recent", "other-patient", "/srv/other-patient"],
    ],
  );
});

test("candidates need a checkout for the sibling demo clones and the fixture", () => {
  assert.deepEqual(
    patientCandidates({ imported: [], appDir: "", recent: [] }),
    [],
  );
  const fromCheckout = patientCandidates({
    imported: [],
    appDir: "/opt/wd",
    recent: ["not/absolute", "/a b"],
  });
  assert.deepEqual(
    fromCheckout.map((x) => x.path),
    [
      "/opt/dead-memo-cli",
      "/opt/dead-link-cli",
      "/opt/wd/fixtures/healthy-mini",
    ],
  );
  // a checkout directly under / has no parent to hold sibling clones
  assert.deepEqual(
    patientCandidates({ imported: [], appDir: "/wd", recent: [] }).map(
      (x) => x.path,
    ),
    ["/wd/fixtures/healthy-mini"],
  );
});

test("the healthy-mini fixture inside the checkout is a valid patient; other checkout paths are not", () => {
  const appDir = "/home/a/wd";
  const ok = {
    appDir,
    target: `${appDir}/fixtures/healthy-mini`,
    copyDir: "/home/a/.wall-doctor/copies/healthy-mini-s",
  };
  assert.deepEqual(validateConfig(ok), []);
  assert.deepEqual(configFromPrompt(buildPrompt(ok)), ok);
  for (const target of [
    appDir,
    `${appDir}/core`,
    `${appDir}/fixtures`,
    `${appDir}/fixtures/healthy-mini/src`,
    "/home/a",
  ])
    assert.ok(
      validateConfig({ ...ok, target }).some((e) => /must be separate/.test(e)),
      target,
    );
  // the copy still has to be outside the checkout
  assert.ok(
    validateConfig({ ...ok, copyDir: `${appDir}/tmp-copy` }).some((e) =>
      /outside the Wall Doctor checkout/.test(e),
    ),
  );
});

test("selectedCandidate matches the field to a candidate, else the placeholder", () => {
  const c = patientCandidates({
    imported: [],
    appDir: "/home/user/src/kiro-crew-aidlc-wall-doctor",
    recent: [],
  });
  assert.equal(
    selectedCandidate(c, "/home/user/src/dead-link-cli/"),
    "/home/user/src/dead-link-cli",
  );
  assert.equal(selectedCandidate(c, "/somewhere/else"), "");
});

// --- Recently used patients -----------------------------------------------------------------

test("recent patients: newest first, deduplicated, capped, unusable entries dropped", () => {
  let list: string[] = [];
  for (let i = 0; i < RECENT_MAX + 3; i++) list = withRecent(list, `/p/${i}`);
  assert.equal(list.length, RECENT_MAX);
  assert.equal(list[0], `/p/${RECENT_MAX + 2}`);
  list = withRecent(list, "/p/5/");
  assert.equal(list[0], "/p/5");
  assert.equal(list.filter((x) => x === "/p/5").length, 1);
  assert.deepEqual(withRecent(["/a"], "relative"), ["/a"]);
  assert.deepEqual(
    parseRecent(JSON.stringify(["/a", "/a/", 3, "x", "/b/../c", "/d"])),
    ["/a", "/d"],
  );
  assert.deepEqual(parseRecent("{"), []);
  assert.deepEqual(parseRecent(JSON.stringify({ a: 1 })), []);
  assert.deepEqual(parseRecent(null), []);
});

test("the recent store persists across instances and degrades without storage", () => {
  const s = memoryStorage();
  const a = storageRecentStore(s);
  assert.deepEqual(a.add("/x/one"), ["/x/one"]);
  assert.deepEqual(a.add("/x/two"), ["/x/two", "/x/one"]);
  assert.deepEqual(storageRecentStore(s).load(), ["/x/two", "/x/one"]);
  assert.ok(s.raw.has(RECENT_STORE_KEY));
  const none = storageRecentStore(null);
  assert.deepEqual(none.add("/x"), ["/x"]);
  assert.deepEqual(none.load(), []);
  const throwing = storageRecentStore({
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  });
  assert.deepEqual(throwing.load(), []);
  assert.deepEqual(throwing.add("/x"), ["/x"]);
});

// --- Checkout from the install record ------------------------------------------------------------

test("the app name and the declared record path match app.json", () => {
  const manifest = JSON.parse(
    readFileSync(new URL("../../app.json", import.meta.url), "utf8"),
  ) as { name: string; permissions: { api: string[] } };
  assert.equal(APP_NAME, manifest.name);
  // exactly the record path (the `=` mark), nothing below it
  assert.ok(manifest.permissions.api.includes(`=${APP_RECORD_PATH}`));
  assert.ok(!manifest.permissions.api.some((p) => p.startsWith("/api/apps")));
});

test("a local install names its source folder as the checkout", () => {
  assert.deepEqual(
    checkoutFromAppRecord({
      name: APP_NAME,
      origin: "local",
      source: "/home/user/src/kiro-crew-aidlc-wall-doctor/",
    }),
    { path: "/home/user/src/kiro-crew-aidlc-wall-doctor" },
  );
});

test("registry, marketplace and malformed records name no checkout", () => {
  const cases: [unknown, RegExp][] = [
    [{ origin: "registry", source: "/tmp/staging" }, /origin: registry/],
    [{ origin: "builtin", source: "builtin" }, /origin: builtin/],
    [{ source: "/home/a/wd" }, /origin: not given/],
    [{ origin: "local", source: "market:x@1" }, /no usable folder/],
    [{ origin: "local", source: "/a b" }, /no usable folder/],
    [{ origin: "local", source: "/a/../b" }, /no usable folder/],
    [{ origin: "local", source: 3 }, /no usable folder/],
    [{ name: "other-app", origin: "local", source: "/x" }, /another app/],
    [null, /could not be read/],
    [[], /could not be read/],
    ["text", /could not be read/],
  ];
  for (const [rec, reason] of cases) {
    const r = checkoutFromAppRecord(rec);
    assert.ok("reason" in r, JSON.stringify(rec));
    assert.match(r.reason, reason);
  }
});

test("detectCheckout reads only the app's own record and reports failures", async () => {
  const asked: string[] = [];
  const found = await detectCheckout(async (p) => {
    asked.push(p);
    return { name: APP_NAME, origin: "local", source: "/opt/wd" };
  });
  assert.deepEqual(found, { status: "found", path: "/opt/wd" });
  assert.deepEqual(asked, [`/api/apps/${APP_NAME}`]);
  const denied = await detectCheckout(async () => {
    throw new Error('[app-sdk] App "x" not permitted');
  });
  assert.equal(denied.status, "unavailable");
  assert.match(
    denied.status === "unavailable" ? denied.reason : "",
    /could not be read \(\[app-sdk\]/,
  );
  assert.deepEqual(await detectCheckout(null), {
    status: "unavailable",
    reason: "no Gateway client",
  });
  const registry = await detectCheckout(async () => ({ origin: "registry" }));
  assert.equal(registry.status, "unavailable");
});
