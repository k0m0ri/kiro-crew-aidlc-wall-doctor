import { AppError, ValidationError } from "platform";
import { describe, expect, it } from "vitest";
import { calculateOrderTotal } from "./orders.js";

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
