import { randomBytes } from "node:crypto";
import { and, eq, gt, gte, inArray, isNull, lt, notExists, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import * as t from "@/db/schema";
import { ensureCart, MAX_LINE_QUANTITY } from "@/lib/cart";
import { sendBasketReminder } from "@/lib/email";
import { SITE } from "@/lib/site";
import type { Currency } from "@/lib/money";

/* ===========================================================================
   ABANDONED BASKET RECOVERY

   Someone reaches checkout, types their email, and leaves without paying. The
   checkout has already written a pending order for them, so everything needed
   to bring them back exists: who they are, and exactly what they chose.

   An hourly cron finds those orders and sends up to TWO reminders, each with
   a link that rebuilds the basket on any device. That matters more than it
   sounds: the reminder is usually opened on a phone, while the basket cookie
   lives on the laptop they walked away from.

     1. After 1 hour: a plain "your basket is saved" nudge.
     2. After 24 hours: a final reminder carrying that customer's own
        single-use 5% discount code, valid for 7 days and tied to their
        email address. The restore link applies the code automatically.

   There is deliberately no third reminder.

   Deliberately excluded:
     - bank-transfer orders. Those customers placed their order; they are not
       abandoning anything, they have simply not paid yet.
     - anyone who has bought since. Reminding someone about a basket they went
       on to purchase is the quickest way to look careless.
     - anyone who opted out. Suppression is by address, so it covers every
       future basket, not only the one they clicked from.
     - baskets older than a week. A fortnight-old nudge reads as spam.
   =========================================================================== */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Give people a real chance to come back on their own first. */
export const REMIND_AFTER = HOUR;
/** The 5%-off reminder: a day after the basket was left. */
export const SECOND_REMIND_AFTER = 24 * HOUR;
/** ...but never hard on the heels of the first reminder. If the first went
    late (cron down, basket captured late), the second waits at least this
    long after it, so the two never land in the same hour. */
export const SECOND_MIN_GAP_AFTER_FIRST = 12 * HOUR;
/** How long the 5% code stays usable once issued. */
export const RECOVERY_CODE_TTL = 7 * DAY;
/** Discounts store percentage as percent x 100, so 5% is 500. */
export const RECOVERY_CODE_PERCENT_X100 = 500;
/** Past this a reminder irritates more than it helps. */
export const STOP_REMINDING_AFTER = 7 * DAY;
/** Matches the 30-day basket retention stated in the privacy policy. */
export const RESTORE_LINK_TTL = 30 * DAY;
/** Bounded so one run can never last long enough to overlap the next. */
const BATCH_SIZE = 50;
/** Statuses that mean the customer went on to actually buy. */
const PURCHASED = ["paid", "fulfilled", "partially_refunded", "refunded"];

const TOKEN_SHAPE = /^[A-Za-z0-9_-]{16,64}$/;

export const restoreUrl = (token: string) =>
  `${SITE.url}/basket/restore?token=${encodeURIComponent(token)}`;
export const unsubscribeUrl = (token: string) =>
  `${SITE.url}/basket/unsubscribe?token=${encodeURIComponent(token)}`;
/** RFC 8058 one-click target. Mail providers POST to it; humans never see it. */
export const oneClickUnsubscribeUrl = (token: string) =>
  `${SITE.url}/api/basket/unsubscribe?token=${encodeURIComponent(token)}`;

/* ------------------------------------------------------------------ SEND */

/** Orders that may be reminded at all, whichever stage they are at:
    pending card checkouts, not bought since, not opted out, not stale.
    Excluded in SQL rather than skipped in the loop, so ineligible orders
    never occupy a batch slot and starve the eligible ones behind them.
    Built with notExists() rather than raw SQL: an aliased table dropped
    into a raw sql template renders as the bare alias, which Postgres
    then reads as a table that does not exist. */
function remindable(now: Date) {
  const bought = alias(t.orders, "bought");
  return and(
    eq(t.orders.status, "pending"),
    eq(t.orders.paymentMethod, "card"),
    gt(t.orders.updatedAt, new Date(now.getTime() - STOP_REMINDING_AFTER)),
    notExists(
      db
        .select({ one: sql`1` })
        .from(t.emailSuppressions)
        .where(sql`${t.emailSuppressions.email} = lower(${t.orders.email})`),
    ),
    notExists(
      db
        .select({ one: sql`1` })
        .from(bought)
        .where(
          and(
            sql`lower(${bought.email}) = lower(${t.orders.email})`,
            inArray(bought.status, PURCHASED),
            gte(bought.createdAt, t.orders.createdAt),
          ),
        ),
    ),
  );
}

const linksFor = (token: string) => ({
  restore: restoreUrl(token),
  unsubscribe: unsubscribeUrl(token),
  oneClickUnsubscribe: oneClickUnsubscribeUrl(token),
});

/** A code a person can read off a phone screen and type: no 0/O, 1/I/L. */
function recoveryCode(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  const suffix = [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
  return `COMEBACK5-${suffix}`;
}

export async function sendDueReminders(now = new Date()) {
  /* ---------------------------------------------------------- FIRST (1h) */
  const due = await db
    .select({ id: t.orders.id })
    .from(t.orders)
    .where(
      and(
        remindable(now),
        isNull(t.orders.recoverySentAt),
        lt(t.orders.updatedAt, new Date(now.getTime() - REMIND_AFTER)),
      ),
    )
    .orderBy(t.orders.updatedAt)
    .limit(BATCH_SIZE);

  let sent = 0;
  let failed = 0;

  for (const { id } of due) {
    const token = randomBytes(24).toString("base64url");

    // Claim before sending, and only if still unclaimed, so two overlapping
    // runs cannot both email the same person.
    const [order] = await db
      .update(t.orders)
      .set({ recoverySentAt: now, recoveryToken: token })
      .where(and(eq(t.orders.id, id), isNull(t.orders.recoverySentAt)))
      .returning();
    if (!order) continue;

    const items = await db.select().from(t.orderItems).where(eq(t.orderItems.orderId, id));
    // Nothing to bring back. The claim stays, so this order is never retried.
    if (items.length === 0) continue;

    const ok = await sendBasketReminder(order, items, linksFor(token));
    if (ok) {
      sent++;
      continue;
    }

    // The mail did not go. Release the claim so the next run tries again.
    failed++;
    await db
      .update(t.orders)
      .set({ recoverySentAt: null, recoveryToken: null })
      .where(eq(t.orders.id, id));
  }

  /* ------------------------------------------------- SECOND (24h, 5% off) */
  const secondDue = await db
    .select({ id: t.orders.id })
    .from(t.orders)
    .where(
      and(
        remindable(now),
        // First reminder already sent, second not yet.
        sql`${t.orders.recoverySentAt} is not null`,
        isNull(t.orders.recoverySecondSentAt),
        lt(t.orders.updatedAt, new Date(now.getTime() - SECOND_REMIND_AFTER)),
        lt(t.orders.recoverySentAt, new Date(now.getTime() - SECOND_MIN_GAP_AFTER_FIRST)),
      ),
    )
    .orderBy(t.orders.updatedAt)
    .limit(BATCH_SIZE);

  let secondSent = 0;
  let secondFailed = 0;

  for (const { id } of secondDue) {
    const items = await db.select().from(t.orderItems).where(eq(t.orderItems.orderId, id));
    if (items.length === 0) {
      // Nothing to bring back: claim the stage so it is never retried.
      await db
        .update(t.orders)
        .set({ recoverySecondSentAt: now })
        .where(and(eq(t.orders.id, id), isNull(t.orders.recoverySecondSentAt)));
      continue;
    }

    const expiresAt = new Date(now.getTime() + RECOVERY_CODE_TTL);

    // Claim the stage and issue the code in one transaction, so a code can
    // never exist without its basket (or the other way round), and two
    // overlapping runs cannot issue two codes for one basket. The partial
    // unique index on discounts.source_order_id is the belt to this brace.
    let claimed: { order: typeof t.orders.$inferSelect; code: string } | null = null;
    for (let attempt = 0; attempt < 5 && !claimed; attempt++) {
      const code = recoveryCode();
      try {
        claimed = await db.transaction(async (tx) => {
          const [order] = await tx
            .update(t.orders)
            .set({ recoverySecondSentAt: now, recoveryDiscountCode: code })
            .where(and(eq(t.orders.id, id), isNull(t.orders.recoverySecondSentAt)))
            .returning();
          if (!order) return null;
          await tx.insert(t.discounts).values({
            code,
            type: "percentage",
            value: RECOVERY_CODE_PERCENT_X100,
            currency: order.currency,
            startsAt: now,
            endsAt: expiresAt,
            // Single-use, enforced by the cart check on usedCount and the
            // Stripe webhook counting the redemption exactly once.
            usageLimit: 1,
            oncePerCustomer: true,
            assignedEmail: order.email.toLowerCase(),
            sourceOrderId: order.id,
          });
          return { order, code };
        });
      } catch {
        // Code collision (unique index on discounts.code): roll back and
        // try a fresh code. Anything else also lands here and is retried a
        // bounded number of times before the next hourly run takes over.
        claimed = null;
      }
    }
    if (!claimed) continue;

    const { order, code } = claimed;
    // Same restore token as the first reminder, so the earlier email's link
    // keeps working and now applies the code too. A token is always set by
    // the first stage; mint one defensively if it is somehow missing.
    let token = order.recoveryToken;
    if (!token) {
      token = randomBytes(24).toString("base64url");
      await db.update(t.orders).set({ recoveryToken: token }).where(eq(t.orders.id, id));
    }

    const ok = await sendBasketReminder(order, items, linksFor(token), { code, expiresAt });
    if (ok) {
      secondSent++;
      continue;
    }

    // The mail did not go. Release the claim and withdraw the code, so the
    // next run issues a fresh one rather than emailing a code whose expiry
    // has been quietly ticking since a send that never happened.
    secondFailed++;
    await db.transaction(async (tx) => {
      await tx.delete(t.discounts).where(eq(t.discounts.code, code));
      await tx
        .update(t.orders)
        .set({ recoverySecondSentAt: null, recoveryDiscountCode: null })
        .where(eq(t.orders.id, id));
    });
  }

  return {
    due: due.length,
    sent,
    failed,
    secondDue: secondDue.length,
    secondSent,
    secondFailed,
  };
}

/* --------------------------------------------------------------- RESTORE */

export type RestoreResult =
  | { ok: true; added: number; unavailable: string[] }
  | { ok: false; reason: "invalid" | "expired" | "completed" };

/* Called from the link in the email. Not single-use: mail security scanners
   routinely fetch links before a human does, and a link that died on first
   touch would already be dead when the customer tapped it. That is safe here
   because restoring is idempotent - each line is raised to AT LEAST what was
   in the basket, never added on top - so a second click changes nothing. */
export async function restoreBasketFromToken(token: string): Promise<RestoreResult> {
  if (!TOKEN_SHAPE.test(token)) return { ok: false, reason: "invalid" };

  const [order] = await db.select().from(t.orders).where(eq(t.orders.recoveryToken, token)).limit(1);
  if (!order?.recoverySentAt) return { ok: false, reason: "invalid" };
  if (Date.now() - order.recoverySentAt.getTime() > RESTORE_LINK_TTL) {
    return { ok: false, reason: "expired" };
  }
  // Already bought. Refilling the basket now would invite a double purchase.
  if (order.status !== "pending") return { ok: false, reason: "completed" };

  const lines = await db
    .select({
      variantId: t.orderItems.variantId,
      quantity: t.orderItems.quantity,
      productTitle: t.orderItems.productTitle,
      inventory: t.variants.inventory,
      allowBackorder: t.variants.allowBackorder,
      productStatus: t.products.status,
    })
    .from(t.orderItems)
    .leftJoin(t.variants, eq(t.orderItems.variantId, t.variants.id))
    .leftJoin(t.products, eq(t.variants.productId, t.products.id))
    .where(eq(t.orderItems.orderId, order.id));

  const cart = await ensureCart(order.currency as Currency);
  let added = 0;
  const unavailable: string[] = [];

  for (const line of lines) {
    if (!line.variantId || line.productStatus !== "active") {
      unavailable.push(line.productTitle);
      continue;
    }
    const cap = line.allowBackorder
      ? MAX_LINE_QUANTITY
      : Math.min(line.inventory ?? 0, MAX_LINE_QUANTITY);
    if (cap <= 0) {
      unavailable.push(line.productTitle);
      continue;
    }
    const wanted = Math.min(line.quantity, cap);

    const [existing] = await db
      .select()
      .from(t.cartItems)
      .where(and(eq(t.cartItems.cartId, cart.id), eq(t.cartItems.variantId, line.variantId)))
      .limit(1);

    if (!existing) {
      await db.insert(t.cartItems).values({ cartId: cart.id, variantId: line.variantId, quantity: wanted });
    } else if (existing.quantity < wanted) {
      await db.update(t.cartItems).set({ quantity: wanted }).where(eq(t.cartItems.id, existing.id));
    }
    added++;
  }

  // Bring their code back too. The 24-hour 5% code wins over anything
  // already on the basket: the email promised the link applies it. Any
  // other code from the original checkout is restored only into an empty
  // slot, never over one the customer has since chosen. Either way the
  // code is revalidated on every basket read, so an expired or already
  // redeemed code simply drops.
  if (order.recoveryDiscountCode) {
    await db
      .update(t.carts)
      .set({ discountCode: order.recoveryDiscountCode })
      .where(eq(t.carts.id, cart.id));
  } else if (order.discountCode) {
    await db
      .update(t.carts)
      .set({ discountCode: order.discountCode })
      .where(and(eq(t.carts.id, cart.id), isNull(t.carts.discountCode)));
  }
  await db.update(t.carts).set({ updatedAt: new Date() }).where(eq(t.carts.id, cart.id));

  return { ok: true, added, unavailable };
}

/* ------------------------------------------------------------ OPTING OUT */

export async function emailForToken(token: string): Promise<string | null> {
  if (!TOKEN_SHAPE.test(token)) return null;
  const [row] = await db
    .select({ email: t.orders.email })
    .from(t.orders)
    .where(eq(t.orders.recoveryToken, token))
    .limit(1);
  return row?.email ?? null;
}

/** Deliberately ignores the link expiry: an opt-out must always work. */
export async function suppressByToken(token: string): Promise<boolean> {
  const email = await emailForToken(token);
  if (!email) return false;
  await db
    .insert(t.emailSuppressions)
    .values({ email: email.toLowerCase() })
    .onConflictDoNothing();
  return true;
}
