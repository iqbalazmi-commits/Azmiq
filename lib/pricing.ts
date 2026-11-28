import { clampToZero, type Currency } from "./money";

/* ===========================================================================
   PRICING ENGINE

   The single place totals are calculated. It runs on the server only, and it
   is called twice on every order: once to render the cart, and again
   immediately before the PaymentIntent is created. The browser never supplies
   an amount - only variant ids and quantities - so there is nothing for it to
   tamper with.

   AZMIQ is not VAT-registered, so no VAT is calculated, added, removed or
   shown anywhere. Every customer pays the listed price, plus delivery, less
   any discount, wherever they are.
   =========================================================================== */

export type PricingLine = {
  variantId: string;
  quantity: number;
  /** Per-unit amount charged. */
  unitAmount: number;
  compareAtAmount: number | null;
  lineTotal: number;
};

export type PricingInput = {
  items: { variantId: string; quantity: number; unitAmount: number; compareAtAmount: number | null }[];
  currency: Currency;
  shipping?: { amount: number; freeOver: number | null } | null;
  discount?:
    | { type: "percentage"; value: number }
    | { type: "fixed"; value: number }
    | { type: "free_shipping" }
    | null;
};

export type PricingResult = {
  lines: PricingLine[];
  itemCount: number;
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  grandTotal: number;
  savingsTotal: number;
};

export function computeTotals(input: PricingInput): PricingResult {
  const lines: PricingLine[] = input.items.map((item) => ({
    variantId: item.variantId,
    quantity: item.quantity,
    unitAmount: item.unitAmount,
    compareAtAmount: item.compareAtAmount,
    lineTotal: item.unitAmount * item.quantity,
  }));

  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);

  const savingsTotal = lines.reduce(
    (sum, l) => sum + (l.compareAtAmount && l.compareAtAmount > l.unitAmount
      ? (l.compareAtAmount - l.unitAmount) * l.quantity
      : 0),
    0,
  );

  let discountTotal = 0;
  let freeShipping = false;
  if (input.discount) {
    if (input.discount.type === "percentage") {
      discountTotal = Math.round((subtotal * input.discount.value) / 10000);
    } else if (input.discount.type === "fixed") {
      discountTotal = Math.min(input.discount.value, subtotal);
    } else {
      freeShipping = true;
    }
  }

  const discountedSubtotal = clampToZero(subtotal - discountTotal);

  let shippingTotal = 0;
  if (input.shipping) {
    const qualifiesFree =
      freeShipping ||
      (input.shipping.freeOver !== null && discountedSubtotal >= input.shipping.freeOver);
    shippingTotal = qualifiesFree ? 0 : input.shipping.amount;
  }

  const grandTotal = discountedSubtotal + shippingTotal;

  return {
    lines,
    itemCount,
    subtotal,
    discountTotal,
    shippingTotal,
    grandTotal,
    savingsTotal,
  };
}

/** Stripe wants the amount in the smallest currency unit - the same integer we
    displayed. Passing anything derived from a float here is how stores end up
    charging a penny more than the cart said. */
export function stripeAmount(result: PricingResult): number {
  return result.grandTotal;
}
