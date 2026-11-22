import { ValidationError, createLogger } from "platform";

// Implements the calculateOrderTotal operation of contracts/orders-api.openapi.yaml.

/** Schema `OrderLine` in the contract. */
export interface OrderLine {
  sku: string;
  quantity: number;
  /** Unit price in minor currency units (e.g. cents). */
  unitPrice: number;
}

/** Schema `OrderTotal` in the contract. */
export interface OrderTotal {
  subtotal: number;
  discount: number;
  total: number;
}

const log = createLogger({ unit: "orders-api" });

/**
 * Sums order lines and applies a percentage discount. All amounts are integers
 * in minor currency units; the discount is rounded down.
 */
export function calculateOrderTotal(lines: OrderLine[], discountPercent = 0): OrderTotal {
  // Written as a positive range check so that NaN is rejected too.
  if (!(discountPercent >= 0 && discountPercent <= 100)) {
    throw new ValidationError("discountPercent must be between 0 and 100", { discountPercent });
  }
  for (const [index, line] of lines.entries()) {
    if (typeof line.sku !== "string") {
      throw new ValidationError("sku must be a string", { index });
    }
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      throw new ValidationError("quantity must be a positive integer", { sku: line.sku });
    }
    if (!Number.isInteger(line.unitPrice) || line.unitPrice < 0) {
      throw new ValidationError("unitPrice must be a non-negative integer", { sku: line.sku });
    }
  }

  const subtotal = lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  const discount = Math.floor((subtotal * discountPercent) / 100);
  const result = { subtotal, discount, total: subtotal - discount };
  log.log("debug", "order total calculated", { lines: lines.length, ...result });
  return result;
}
