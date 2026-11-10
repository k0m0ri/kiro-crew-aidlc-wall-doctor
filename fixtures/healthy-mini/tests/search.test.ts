import { expect, test } from "vitest";
import { searchMemos } from "../src/index.ts";

test("partial match", () => {
  expect(searchMemos(["buy milk", "call bob"], "milk")).toEqual(["buy milk"]);
});
