import { describe, expect, it } from "vitest";
import { AppError, ValidationError, createLogger } from "./index.js";

describe("createLogger", () => {
  it("writes one JSON object per line in the canonical shape", () => {
    const lines: string[] = [];
    createLogger({ unit: "orders-api" }, (l) => lines.push(l)).log("info", "hello", { id: 7 });
    expect(lines).toHaveLength(1);
    const entry = JSON.parse(lines[0]!);
    expect(entry).toMatchObject({ level: "info", msg: "hello", unit: "orders-api", id: 7 });
    expect(typeof entry.ts).toBe("string");
  });

  it("child loggers keep the base fields and add their own", () => {
    const lines: string[] = [];
    createLogger({ unit: "billing-api" }, (l) => lines.push(l))
      .child({ requestId: "r-1" })
      .log("warn", "slow");
    expect(JSON.parse(lines[0]!)).toMatchObject({ unit: "billing-api", requestId: "r-1", level: "warn" });
  });

  it("per-call fields override base fields", () => {
    const lines: string[] = [];
    createLogger({ unit: "billing-api", stage: "base" }, (l) => lines.push(l)).log("info", "x", {
      stage: "call",
    });
    expect(JSON.parse(lines[0]!)).toMatchObject({ unit: "billing-api", stage: "call" });
  });

  it("base and caller fields cannot overwrite ts, level or msg", () => {
    const lines: string[] = [];
    createLogger({ level: "base-level", msg: "base-msg", ts: "base-ts" }, (l) => lines.push(l)).log(
      "error",
      "real message",
      { ts: "1970-01-01T00:00:00.000Z", level: "debug", msg: "spoofed" },
    );
    const entry = JSON.parse(lines[0]!);
    expect(entry.level).toBe("error");
    expect(entry.msg).toBe("real message");
    expect(entry.ts).not.toBe("1970-01-01T00:00:00.000Z");
    expect(entry.ts).not.toBe("base-ts");
    expect(Number.isNaN(Date.parse(entry.ts))).toBe(false);
  });
});

describe("errors", () => {
  it("ValidationError is an AppError with code, status and details", () => {
    const err = new ValidationError("quantity must be a positive integer", { sku: "A-1" });
    expect(err).toBeInstanceOf(AppError);
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe("ValidationError");
    expect(err.code).toBe("VALIDATION_FAILED");
    expect(err.status).toBe(422);
  });

  it("serialises to the one error envelope", () => {
    const err = new AppError("NOT_FOUND", "order not found", 404, { id: "o-1" });
    expect(JSON.parse(JSON.stringify(err))).toEqual({
      error: { code: "NOT_FOUND", message: "order not found", details: { id: "o-1" } },
    });
  });
});
