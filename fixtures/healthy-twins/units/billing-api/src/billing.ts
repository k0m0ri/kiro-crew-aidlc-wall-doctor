import { calculateOrderTotal, type OrderLine } from "orders-api";
import { ValidationError, createLogger } from "platform";

export interface Invoice {
  invoiceNumber: string;
  customerId: string;
  net: number;
  tax: number;
  gross: number;
}

const log = createLogger({ unit: "billing-api" });

/**
 * Builds an invoice from order lines. Net comes from orders-api's total
 * (contracts/orders-api.openapi.yaml, operation calculateOrderTotal);
 * tax is applied on top and rounded to the nearest minor unit.
 * Invalid input throws the platform ValidationError; orders-api's own
 * ValidationError passes through unchanged because both units share it.
 */
export function createInvoice(
  customerId: string,
  lines: OrderLine[],
  options: { discountPercent?: number; taxRate?: number; sequence?: number } = {},
): Invoice {
  const { discountPercent = 0, taxRate = 0.2, sequence = 1 } = options;
  if (!customerId) throw new ValidationError("customerId is required");
  if (lines.length === 0) throw new ValidationError("an invoice needs at least one line");
  if (!(Number.isFinite(taxRate) && taxRate >= 0)) {
    throw new ValidationError("taxRate must be a finite number >= 0", { taxRate });
  }
  if (!Number.isInteger(sequence) || sequence <= 0) {
    throw new ValidationError("sequence must be a positive integer", { sequence });
  }

  const net = calculateOrderTotal(lines, discountPercent).total;
  const tax = Math.round(net * taxRate);
  const invoice: Invoice = {
    invoiceNumber: `INV-${String(sequence).padStart(6, "0")}`,
    customerId,
    net,
    tax,
    gross: net + tax,
  };
  log.log("info", "invoice created", { invoiceNumber: invoice.invoiceNumber, gross: invoice.gross });
  return invoice;
}
