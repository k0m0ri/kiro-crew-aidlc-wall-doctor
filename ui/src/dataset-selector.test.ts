import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  applyPatientRequest,
  pickFromSelector,
  requestAfterSelect,
  selectorImports,
} from "./dataset-selector.ts";
import { pickerView, type ListState } from "./live-imports-list.ts";
import { LIVE_ENTRY_ID } from "./view.ts";

const AREA = "/home/u/.wall-doctor/wall-doctor-imports";

const listed = (names: string[]): ListState => ({
  phase: "listed",
  slot: "wall-doctor-imports-list-1",
  pending: [],
  list: {
    area: AREA,
    exists: true,
    projects: names.map((name) => ({ name, path: `${AREA}/${name}` })),
  },
});

// --- Imports present ----------------------------------------------------------

test("selector lists every imported project by name and path", () => {
  assert.deepEqual(selectorImports(listed(["dead-memo-cli", "other-app"])), [
    {
      value: `${AREA}/dead-memo-cli`,
      label: `dead-memo-cli · ${AREA}/dead-memo-cli`,
    },
    { value: `${AREA}/other-app`, label: `other-app · ${AREA}/other-app` },
  ]);
});

test("selector offers exactly the projects the Live panel's picker offers", () => {
  const s = listed(["a", "b", "c"]);
  assert.deepEqual(
    selectorImports(s).map((o) => o.value),
    pickerView(s.list, "").options.map((p) => p.path),
  );
});

test("a listing running again keeps the last list in the selector", () => {
  const s: ListState = { ...listed(["a"]), phase: "waiting" };
  assert.equal(selectorImports(s).length, 1);
});

// --- Picking one ------------------------------------------------------------------

test("picking an import switches to the Live entry and requests that patient", () => {
  const s = listed(["dead-memo-cli", "other-app"]);
  const pick = pickFromSelector(s, `${AREA}/other-app`, 7);
  assert.deepEqual(pick, {
    id: LIVE_ENTRY_ID,
    request: { path: `${AREA}/other-app`, seq: 7 },
  });
});

test("any listed project can be picked, not only the first", () => {
  const s = listed(["first", "second", "third"]);
  for (const name of ["second", "third", "first"]) {
    const pick = pickFromSelector(s, `${AREA}/${name}`, 3);
    assert.equal(pick?.id, LIVE_ENTRY_ID);
    assert.equal(pick?.request.path, `${AREA}/${name}`);
  }
});

test("the pulldown does not depend on the current selection: it always targets the Live entry", () => {
  // Neither function takes the current dataset selection.
  assert.equal(selectorImports.length, 1);
  assert.equal(pickFromSelector.length, 3);
  const src = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  const top = src.slice(src.indexOf("export default function WallDoctor"));
  const at = top.indexOf("<SelectorImports");
  assert.ok(at > 0);
  // Rendered in the selector group next to the built-in dataset buttons, not gated on the Live entry.
  const before = top.slice(top.indexOf('aria-label="Dataset"'), at);
  assert.match(before, /DATASETS\.map/);
  assert.doesNotMatch(before.slice(before.lastIndexOf("</Btn>")), /onLive/);
});

test("the request sets the Live panel's patient field and keeps the other paths", () => {
  const cfg = { appDir: "/w/app", target: "/old/patient", copyDir: "/tmp/c" };
  const pick = pickFromSelector(listed(["x"]), `${AREA}/x`, 1);
  assert.ok(pick);
  assert.deepEqual(applyPatientRequest(cfg, pick.request), {
    appDir: "/w/app",
    target: `${AREA}/x`,
    copyDir: "/tmp/c",
  });
  assert.equal(applyPatientRequest(cfg, null), cfg);
});

test("leaving the Live entry drops a pending request, so it never applies on a later return", () => {
  const pick = pickFromSelector(listed(["x"]), `${AREA}/x`, 1);
  assert.ok(pick);
  // Staying on (or re-selecting) the Live entry keeps the pick pending.
  assert.equal(requestAfterSelect(pick.request, LIVE_ENTRY_ID), pick.request);
  // The Gateway was still checking: the panel never took it. The user leaves...
  const afterLeave = requestAfterSelect(pick.request, "dead-memo-cli");
  assert.equal(afterLeave, null);
  // ...types a path meanwhile, and returns: the stale pick does not overwrite it.
  const typed = { appDir: "/w/app", target: "/typed/patient", copyDir: "/c" };
  const back = requestAfterSelect(afterLeave, LIVE_ENTRY_ID);
  assert.equal(back, null);
  assert.equal(applyPatientRequest(typed, back).target, "/typed/patient");
});

test("App.tsx routes every dataset switch through requestAfterSelect", () => {
  const src = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  const top = src.slice(src.indexOf("export default function WallDoctor"));
  assert.match(
    top,
    /const select = \(next: string\) => \{\s*setPatientRequest\(\(r\) => requestAfterSelect\(r, next\)\);\s*setId\(next\);/,
  );
  assert.match(top, /onClick=\{\(\) => select\(x\.id\)\}/);
  assert.match(top, /onClick=\{\(\) => select\(LIVE_ENTRY_ID\)\}/);
  // The only direct setId outside select() is the pick, which targets the Live entry.
  assert.deepEqual(top.match(/setId\([^)]*\)/g), [
    "setId(next)",
    "setId(pick.id)",
  ]);
});

test("the placeholder or a path not in the list picks nothing", () => {
  const s = listed(["x"]);
  assert.equal(pickFromSelector(s, "", 1), null);
  assert.equal(pickFromSelector(s, "/etc", 1), null);
  assert.equal(pickFromSelector(s, `${AREA}/y`, 1), null);
});

// --- No imports: the selector looks as before -----------------------------------

test("no pulldown before any listing completes", () => {
  assert.deepEqual(selectorImports({ phase: "idle", pending: [] }), []);
  assert.deepEqual(selectorImports({ phase: "waiting", pending: [] }), []);
  assert.equal(pickFromSelector({ phase: "idle", pending: [] }, "/x", 1), null);
});

test("no pulldown without an imports area or with an empty one", () => {
  assert.deepEqual(
    selectorImports({
      phase: "listed",
      pending: [],
      list: { area: AREA, exists: false, projects: [] },
    }),
    [],
  );
  assert.deepEqual(selectorImports(listed([])), []);
});

test("no pulldown and no pick when the listing failed", () => {
  const s: ListState = {
    ...listed(["a"]),
    phase: "failed",
    error: "Listing rejected.",
  };
  assert.deepEqual(selectorImports(s), []);
  assert.equal(pickFromSelector(s, `${AREA}/a`, 1), null);
});

// --- Wiring in App.tsx ------------------------------------------------------------

test("App.tsx feeds the selector from the one listing the Live panel uses", () => {
  const src = readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  // One listing controller in the whole page.
  assert.equal(src.split("createImportsList(").length - 1, 1);
  const top = src.slice(src.indexOf("export default function WallDoctor"));
  assert.equal(top.split("useLiveImport()").length - 1, 1);
  assert.match(top, /<SelectorImports\s+list=\{imp\.pickerState\}/);
  // The selector renders nothing without options (no empty pulldown).
  const sel = src.slice(src.indexOf("function SelectorImports"));
  const body = sel.slice(0, sel.indexOf("\nexport default function"));
  assert.match(body, /if \(options\.length === 0\) return null;/);
  assert.doesNotMatch(body, /\.error|Note|Muted/);
});
