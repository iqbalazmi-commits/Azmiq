import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as t from "@/db/schema";
import { getCart } from "@/lib/cart";
import { getCurrentCustomer } from "@/lib/auth";
import { shippingRateById } from "@/lib/shipping";
import { stripe, stripeConfigured, stripeCurrency } from "@/lib/stripe";
import { sanitizeAttribution } from "@/lib/attribution";
import { CONSENT_COOKIE, parseConsent } from "@/lib/consent";

export const runtime = "nodejs";

/* ===========================================================================
   CREATE OR UPDATE THE PAYMENT INTENT

   This is the moment the price becomes real, so everything is recalculated
   here from the database - the request body supplies an address, a shipping
   choice and an email, and nothing else. Any amount the browser might have
   sent is ignored.

   A pending order row is written alongside the PaymentIntent so that the
   webhook, which is the source of truth for payment status, always has a row
   to find. If the customer abandons, the pending row is simply never paid.
   =========================================================================== */

const addressSchema = z.object({
  name: z.string().min(1).max(120),
  line1: z.string().min(1).max(200),
  line2: z.string().max(200).optional().or(z.literal("")),
  city: z.string().min(1).max(120),
  region: z.string().max(120).optional().or(z.literal("")),
  postcode: z.string().min(1).max(24),
  country: z.string().length(2),
  phone: z.string().max(40).optional().or(z.literal("")),
});

const bodySchema = z.object({
  email: z.string().email().max(200),
  shippingAddress: addressSchema,
  shippingRateId: z.string().min(1).max(80),
  customerNote: z.string().max(500).optional().or(z.literal("")),
  isGift: z.boolean().optional(),
  giftMessage: z.string().max(300).optional().or(z.literal("")),
  marketingConsent: z.boolean().optional(),
  paymentMethod: z.enum(["card", "bank_transfer"]).default("card"),
  attribution: z.unknown().optional(),
});

function readCookies(request: Request): Map<string, string> {
  const jar = new Map<string, string>();
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0) jar.set(part.slice(0, eq).trim(), part.slice(eq + 1).trim());
  }
  return jar;
}

/* Who the buyer is to Meta, for matching the server Purchase to an ad click.
   Collected only when the buyer has accepted marketing cookies - the same
   consent the pixel needs - and kept on the order for the Stripe webhook. */
function metaMatchFrom(request: Request, cookies: Map<string, string>) {
  const clip = (value: string | null | undefined, max: number) => value?.trim().slice(0, max) || undefined;
  const ip =
    request.headers.get("x-nf-client-connection-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0] ??
    request.headers.get("x-real-ip");
  const match = {
    fbc: clip(cookies.get("_fbc"), 600),
    fbp: clip(cookies.get("_fbp"), 200),
    ip: clip(ip, 64),
    userAgent: clip(request.headers.get("user-agent"), 400),
  };
  return Object.values(match).some(Boolean) ? match : null;
}

export async function POST(request: Request) {
  try {
    return await checkout(request);
  } catch (error) {
    // Never let a database/Stripe throw become an HTML 500: the checkout
    // form parses JSON, and a non-JSON reply showed shoppers the misleading
    // "could not reach the payment service" even when the server was reached.
    console.error("[checkout] failed", error);
    return NextResponse.json(
      { error: "Payment could not be started. Please try again in a moment." },
      { status: 502 },
    );
  }
}

async function checkout(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Malformed request." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the highlighted fields.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { email, shippingAddress, shippingRateId, customerNote, isGift, giftMessage, marketingConsent, paymentMethod, attribution } =
    parsed.data;

  // The cookie banner's marketing choice, not the email opt-in above: it is
  // what decides whether Meta may hear about this sale.
  const cookies = readCookies(request);
  const trackingConsent = Boolean(parseConsent(cookies.get(CONSENT_COOKIE))?.marketing);

  // Each method has its own prerequisite, so the guard depends on the choice -
  // a shop with only bank details set must still be able to sell.
  if (paymentMethod === "card" && !stripeConfigured()) {
    return NextResponse.json(
      { error: "Card payments are not configured yet." },
      { status: 503 },
    );
  }
  // Card payments through Stripe only: bank transfer is no longer offered
  // for new orders (19 Dec 2026).
  if (paymentMethod === "bank_transfer") {
    return NextResponse.json(
      { error: "Please pay by card. Bank transfer is no longer offered." },
      { status: 400 },
    );
  }

  const rate = await shippingRateById(shippingRateId);
  if (!rate) return NextResponse.json({ error: "Choose a delivery method." }, { status: 400 });

  // Totals recomputed on the server with the chosen delivery rate, so the
  // amount Stripe charges is exactly what the customer was shown.
  const cart = await getCart({ shippingRateId, destinationCountry: shippingAddress.country });
  if (cart.lines.length === 0) {
    return NextResponse.json({ error: "Your basket is empty." }, { status: 400 });
  }

  const unavailable = cart.lines.filter((line) => !line.available);
  if (unavailable.length > 0) {
    return NextResponse.json(
      { error: `${unavailable[0].productTitle} is out of stock. Please remove it to continue.` },
      { status: 409 },
    );
  }

  // A code issued to one named customer (the abandoned-basket 5% code) only
  // works under that email address. The basket happily previews it for
  // anyone holding the code, so this is the point that ties it to its owner.
  if (cart.discountCode) {
    const [discount] = await db
      .select({ assignedEmail: t.discounts.assignedEmail })
      .from(t.discounts)
      .where(eq(t.discounts.code, cart.discountCode))
      .limit(1);
    if (discount?.assignedEmail && discount.assignedEmail !== email.trim().toLowerCase()) {
      return NextResponse.json(
        {
          error:
            "That discount code was issued for a different email address. Use the email it was sent to, or remove the code to continue.",
        },
        { status: 400 },
      );
    }
  }

  const { totals, currency } = cart;
  const customer = await getCurrentCustomer();

  // One pending order per cart, reused if the customer edits and resubmits -
  // otherwise every keystroke-triggered retry would litter the orders table.
  const [existing] = await db
    .select()
    .from(t.orders)
    .where(and(eq(t.orders.email, email), eq(t.orders.status, "pending")))
    .limit(1);

  let orderId = existing?.id ?? null;
  let paymentIntentId = existing?.stripePaymentIntentId ?? null;

  const orderValues = {
    email,
    customerId: customer?.id ?? null,
    currency,
    subtotal: totals.subtotal,
    discountTotal: totals.discountTotal + totals.bundleSavingTotal,
    shippingTotal: totals.shippingTotal,
    grandTotal: totals.grandTotal,
    discountCode: cart.discountCode,
    shippingAddress,
    billingAddress: shippingAddress,
    shippingMethod: `${rate.name}${rate.description ? ` - ${rate.description}` : ""}`,
    customerNote: customerNote || null,
    isGift: Boolean(isGift),
    // A message only counts on a gift order (the box can be unticked after typing).
    giftMessage: isGift ? giftMessage?.trim() || null : null,
    paymentMethod,
    attribution: sanitizeAttribution(attribution),
    trackingConsent,
    metaMatch: trackingConsent ? metaMatchFrom(request, cookies) : null,
    updatedAt: new Date(),
  };

  if (orderId) {
    await db.update(t.orders).set(orderValues).where(eq(t.orders.id, orderId));
    await db.delete(t.orderItems).where(eq(t.orderItems.orderId, orderId));
  } else {
    const [created] = await db.insert(t.orders).values({ ...orderValues, status: "pending" }).returning();
    orderId = created.id;
  }

  await db.insert(t.orderItems).values(
    cart.lines.map((line) => {
      const priced = totals.lines.find((l) => l.variantId === line.variantId);
      const unitAmount = priced?.unitAmount ?? line.unitAmount;
      return {
        orderId: orderId!,
        variantId: line.variantId,
        productSlug: line.productSlug,
        productTitle: line.productTitle,
        variantTitle: line.variantTitle,
        sku: line.sku,
        imageUrl: line.imageUrl,
        quantity: line.quantity,
        unitAmount,
        compareAtAmount: priced?.compareAtAmount ?? null,
        lineTotal: unitAmount * line.quantity,
      };
    }),
  );

  const client = stripe();
  const metadata = {
    orderId: orderId!,
    cartToken: cart.token ?? "",
    email,
    discountCode: cart.discountCode ?? "",
    shippingRateId,
  };

  let intent;
  if (paymentIntentId) {
    // A reused pending order can point at an intent that is no longer
    // updatable (cancelled, or already paid while the order stayed pending).
    // Updating it throws, which used to fail every retry for that email.
    const existingIntent = await client.paymentIntents.retrieve(paymentIntentId).catch(() => null);
    if (existingIntent && (existingIntent.status === "succeeded" || existingIntent.status === "processing")) {
      return NextResponse.json(
        { error: "A payment for this order is already being processed. Please check your email before paying again." },
        { status: 409 },
      );
    }
    if (!existingIntent || existingIntent.status === "canceled") paymentIntentId = null;
  }
  if (paymentIntentId) {
    // Updating rather than creating keeps a single intent per checkout, so a
    // customer who changes their address does not leave orphaned intents.
    intent = await client.paymentIntents.update(paymentIntentId, {
      payment_method_types: ["card"],
      amount: totals.grandTotal,
      currency: stripeCurrency(currency),
      metadata,
      receipt_email: email,
    });
  } else {
    intent = await client.paymentIntents.create(
      {
        amount: totals.grandTotal,
        currency: stripeCurrency(currency),
        // Cards only, which includes Apple Pay and Google Pay (cards held in a
        // phone). Without this Stripe would also offer whatever else is
        // switched on in the dashboard (Klarna, PayPal, Link...).
        payment_method_types: ["card"],
        metadata,
        receipt_email: email,
        shipping: {
          name: shippingAddress.name,
          phone: shippingAddress.phone || undefined,
          address: {
            line1: shippingAddress.line1,
            line2: shippingAddress.line2 || undefined,
            city: shippingAddress.city,
            state: shippingAddress.region || undefined,
            postal_code: shippingAddress.postcode,
            country: shippingAddress.country,
          },
        },
      },
      // Unique per attempt: a deterministic key with changed address
      // details makes Stripe reject every retry (idempotency conflict).
      // Only the latest intent's secret is ever shown, so an orphaned
      // unpaid intent cannot be charged.
      { idempotencyKey: `order-${orderId}-${totals.grandTotal}-${currency}-${crypto.randomUUID()}` },
    );
    paymentIntentId = intent.id;
    await db.update(t.orders).set({ stripePaymentIntentId: intent.id }).where(eq(t.orders.id, orderId!));
  }

  if (marketingConsent && customer) {
    await db
      .update(t.customers)
      .set({ marketingConsent: true, acceptsMarketingAt: new Date() })
      .where(eq(t.customers.id, customer.id));
  }

  return NextResponse.json({
    clientSecret: intent.client_secret,
    orderId,
    amount: totals.grandTotal,
    currency,
  });
}
