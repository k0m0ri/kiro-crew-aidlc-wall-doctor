import { AppError, ValidationError } from "platform";
import { describe, expect, it } from "vitest";
import { calculateOrderTotal, type OrderLine } from "./orders.js";

describe("calculateOrderTotal", () => {
  it("sums lines and applies the discount", () => {
    const total = calculateOrderTotal(
      [
        { sku: "A-1", quantity: 2, unitPrice: 1250 },
        { sku: "B-2", quantity: 1, unitPrice: 499 },
      ],
      10,
    );
    expect(total).toEqual({ subtotal: 2999, discount: 299, total: 2700 });
  });

  it("returns zeros for an empty order", () => {
    expect(calculateOrderTotal([])).toEqual({ subtotal: 0, discount: 0, total: 0 });
  });

  it("rejects invalid input with the platform ValidationError", () => {
    expect(() => calculateOrderTotal([{ sku: "A-1", quantity: 0, unitPrice: 100 }])).toThrow(
      ValidationError,
    );
    expect(() => calculateOrderTotal([], 150)).toThrow(/discountPercent/);
  });

  it("rejects a NaN discountPercent instead of returning NaN totals", () => {
    const lines = [{ sku: "A-1", quantity: 1, unitPrice: 100 }];
    expect(() => calculateOrderTotal(lines, Number.NaN)).toThrow(ValidationError);
    expect(() => calculateOrderTotal(lines, Number.NaN)).toThrow(/discountPercent/);
  });

  it("accepts the discountPercent bounds 0 and 100", () => {
    const lines = [{ sku: "A-1", quantity: 1, unitPrice: 100 }];
    expect(calculateOrderTotal(lines, 0)).toEqual({ subtotal: 100, discount: 0, total: 100 });
    expect(calculateOrderTotal(lines, 100)).toEqual({ subtotal: 100, discount: 100, total: 0 });
  });

  it("rejects a missing or non-string sku, as the contract requires", () => {
    const missing = { quantity: 1, unitPrice: 100 } as unknown as OrderLine;
    const numeric = { sku: 42, quantity: 1, unitPrice: 100 } as unknown as OrderLine;
    expect(() => calculateOrderTotal([missing])).toThrow(ValidationError);
    expect(() => calculateOrderTotal([numeric])).toThrow(/sku must be a string/);
  });

  it("errors carry the shared envelope", () => {
    try {
      calculateOrderTotal([{ sku: "A-1", quantity: 1, unitPrice: -1 }]);
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect(JSON.parse(JSON.stringify(err))).toEqual({
        error: {
          code: "VALIDATION_FAILED",
          message: "unitPrice must be a non-negative integer",
          details: { sku: "A-1" },
        },
      });
    }
  });
});
