import { formatMoney } from "@/lib/money";
import { UK_DELIVERY } from "@/lib/site";
import { dutyNotice } from "@/lib/delivered-pricing";
import type { CartView } from "@/lib/cart";

/* The totals block: subtotal, savings, discount, delivery and the total the
   customer pays. Nothing is hidden until the last step, which is how carts
   get abandoned. */

export function OrderSummary({
  cart,
  shippingLabel,
  ukDeliveryFree = false,
}: {
  cart: CartView;
  shippingLabel?: string | null;
  /** The basket, in pounds, when UK delivery costs nothing for this order. */
  ukDeliveryFree?: boolean;
}) {
  const { totals, currency } = cart;

  return (
    <div className="rounded-lg border border-border bg-surface-raised p-6">
      <h2 className="font-serif text-xl text-ink">Summary</h2>

      <dl className="mt-6 flex flex-col gap-3 text-sm">
        <Row label={`Subtotal (${totals.itemCount} ${totals.itemCount === 1 ? "item" : "items"})`}>
          {formatMoney(totals.subtotal, currency)}
        </Row>

        {totals.savingsTotal > 0 ? (
          <Row label="You save" tone="wellness">
            &minus;{formatMoney(totals.savingsTotal, currency)}
          </Row>
        ) : null}

        {totals.bundleSavingTotal > 0 ? (
          <Row label="Together in one parcel" tone="wellness">
            &minus;{formatMoney(totals.bundleSavingTotal, currency)}
          </Row>
        ) : null}

        {totals.discountTotal > 0 ? (
          <Row label={`Discount${cart.discountCode ? ` (${cart.discountCode})` : ""}`} tone="wellness">
            &minus;{formatMoney(totals.discountTotal, currency)}
          </Row>
        ) : null}

        <Row label={ukDeliveryFree ? "UK delivery" : "Delivery"}>
          {ukDeliveryFree ? (
            <span className="text-ink-wellness">Free</span>
          ) : totals.shippingTotal === 0 ? (
            <span className="text-ink-wellness">Free</span>
          ) : (
            formatMoney(totals.shippingTotal, currency)
          )}
        </Row>

        {ukDeliveryFree ? (
          <p className="text-xs text-ink-wellness">{UK_DELIVERY.label}</p>
        ) : (
          <>
            <p className="text-xs text-ink-wellness">
              {cart.hasCopper && totals.shippingTotal > 0
                ? "Delivery calculated at checkout · 7–10 days — one freight charge per order."
                : cart.leatherDelivery && cart.leatherDelivery.charge > 0
                  ? `Leather delivery is free over ${formatMoney(cart.leatherDelivery.threshold, currency)} — add ${formatMoney(cart.leatherDelivery.amountToFree, currency)} more leather for free delivery.`
                  : "Free tracked delivery · 7–10 days."}
            </p>
            <p className="text-xs text-ink-muted">
              {dutyNotice(cart.country, cart.lines.some((l) => l.isLeather), cart.lines.some((l) => !l.isLeather))}
            </p>
          </>
        )}

        <div className="mt-2 flex items-baseline justify-between border-t border-border pt-4">
          <dt className="font-serif text-lg text-ink">Total</dt>
          <dd className="font-serif text-xl tabular-nums text-ink">
            {formatMoney(totals.grandTotal, currency)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

function Row({
  label, children, tone,
}: {
  label: string;
  children: React.ReactNode;
  tone?: "wellness";
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-ink-muted">{label}</dt>
      <dd className={"tabular-nums " + (tone === "wellness" ? "text-ink-wellness" : "text-ink")}>
        {children}
      </dd>
    </div>
  );
}
