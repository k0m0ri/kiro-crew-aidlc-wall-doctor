import assert from "node:assert/strict";
import { test } from "node:test";
import { status } from "../src/index.js";

test("status", () => {
  assert.equal(status(true), "build passed");
});
