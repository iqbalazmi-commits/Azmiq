import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as t from "@/db/schema";
import { getCart } from "@/lib/cart";
import { sanitizeAttribution } from "@/lib/attribution";
export const runtime = "nodejs";
/* Consent-gated basket capture: the checkout only calls this when the shopper
   ticked "email me a reminder if I don't finish". Writes the same pending
   order snapshot /api/checkout writes, so the existing basket-recovery cron
   (one reminder, suppression list, restore link) picks it up unchanged.
   No address, no payment intent, nothing charged. */
const bodySchema = z.object({
  email: z.string().email().max(200),
  basketReminderConsent: z.literal(true),
  attribution: z.unknown().optional(),
});
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const email = parsed.data.email.trim().toLowerCase();
  const [suppressed] = await db.select().from(t.emailSuppressions)
    .where(eq(t.emailSuppressions.email, email)).limit(1);
  if (suppressed) return NextResponse.json({ ok: true, captured: false });
  const cart = await getCart({});
  if (cart.lines.length === 0) return NextResponse.json({ ok: true, captured: false });
  const { totals, currency } = cart;
  const values = {
    email, currency, subtotal: totals.subtotal, discountTotal: totals.discountTotal + totals.bundleSavingTotal,
    shippingTotal: totals.shippingTotal, grandTotal: totals.grandTotal,
    discountCode: cart.discountCode, paymentMethod: "card",
    attribution: sanitizeAttribution(parsed.data.attribution), updatedAt: new Date(),
  };
  const [existing] = await db.select().from(t.orders)
    .where(and(eq(t.orders.email, email), eq(t.orders.status, "pending"))).limit(1);
  let orderId: string;
  if (existing) {
    // Never overwrite an order that already reached the payment step.
    if (existing.stripePaymentIntentId) return NextResponse.json({ ok: true, captured: false });
    orderId = existing.id;
    await db.update(t.orders).set(values).where(eq(t.orders.id, orderId));
    await db.delete(t.orderItems).where(eq(t.orderItems.orderId, orderId));
  } else {
    const [created] = await db.insert(t.orders).values({ ...values, status: "pending" }).returning();
    orderId = created.id;
  }
  await db.insert(t.orderItems).values(cart.lines.map((line) => {
    const priced = totals.lines.find((l) => l.variantId === line.variantId);
    const unitAmount = priced?.unitAmount ?? line.unitAmount;
    return { orderId, variantId: line.variantId, productSlug: line.productSlug,
      productTitle: line.productTitle, variantTitle: line.variantTitle, sku: line.sku,
      imageUrl: line.imageUrl, quantity: line.quantity, unitAmount,
      compareAtAmount: priced?.compareAtAmount ?? null, lineTotal: unitAmount * line.quantity };
  }));
  return NextResponse.json({ ok: true, captured: true });
}
