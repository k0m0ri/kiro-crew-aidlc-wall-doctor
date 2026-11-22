import { ValidationError } from "platform";
import { describe, expect, it } from "vitest";
import { createInvoice } from "./billing.js";

describe("createInvoice", () => {
  it("builds an invoice from the orders-api total plus tax", () => {
    const invoice = createInvoice(
      "cust-42",
      [
        { sku: "A-1", quantity: 2, unitPrice: 1250 },
        { sku: "B-2", quantity: 1, unitPrice: 499 },
      ],
      { discountPercent: 10, sequence: 7 },
    );
    expect(invoice).toEqual({
      invoiceNumber: "INV-000007",
      customerId: "cust-42",
      net: 2700,
      tax: 540,
      gross: 3240,
    });
  });

  it("rejects an empty order with the platform ValidationError", () => {
    expect(() => createInvoice("cust-42", [])).toThrow(ValidationError);
    expect(() => createInvoice("", [{ sku: "A-1", quantity: 1, unitPrice: 100 }])).toThrow(
      /customerId/,
    );
  });

  it("passes orders-api validation failures through as the same error class", () => {
    expect(() => createInvoice("cust-42", [{ sku: "A-1", quantity: -1, unitPrice: 100 }])).toThrow(
      ValidationError,
    );
  });
});
