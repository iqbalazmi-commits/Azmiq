import { eq, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import * as t from "@/db/schema";
import { sendDailySummary } from "@/lib/email";

/* Morning summary email + analytics retention.

   Summarises yesterday (London time) and sends it once: the settings row
   is claimed before sending, so overlapping cron runs cannot double-send,
   and released again if the email fails so the next run retries. Also
   deletes analytics events older than 14 months, as the privacy policy
   promises. */

const SOLD = sql.raw(`('paid', 'fulfilled', 'partially_refunded')`);

type Row = Record<string, unknown>;
const rows = async (query: ReturnType<typeof sql>) => {
  const result = await db.execute(query);
  return (Array.isArray(result) ? result : (result as unknown as { rows: Row[] }).rows) as Row[];
};

export async function sendYesterdaySummary(now = new Date()) {
  const londonToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(now);
  const yesterday = new Date(`${londonToday}T12:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const dateKey = yesterday.toISOString().slice(0, 10);
  const dateLabel = yesterday.toLocaleDateString("en-GB", {
    timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  // Retention first, whatever happens with the email.
  await db.delete(t.analyticsEvents).where(lt(t.analyticsEvents.createdAt, sql`now() - interval '14 months'`));

  const claimKey = `daily_summary_${dateKey}`;
  const claimed = await db
    .insert(t.settings)
    .values({ key: claimKey, value: { claimedAt: now.toISOString() } })
    .onConflictDoNothing()
    .returning({ key: t.settings.key });
  if (claimed.length === 0) return { sent: false, reason: "already-sent", date: dateKey };

  const day = sql`(${dateKey}::date::timestamp at time zone 'Europe/London')`;
  const nextDay = sql`((${dateKey}::date + 1)::timestamp at time zone 'Europe/London')`;
  const [events] = await rows(sql`
    select count(distinct session_hash)::int as visits,
      count(*) filter (where event = 'view_item')::int as product_views,
      count(*) filter (where event = 'add_to_cart')::int as add_to_carts,
      count(*) filter (where event = 'begin_checkout')::int as checkouts
    from analytics_events where created_at >= ${day} and created_at < ${nextDay}
  `);
  const [orders] = await rows(sql`
    select count(*)::int as orders,
      coalesce(sum(case when currency = 'GBP' then grand_total - refunded_total else 0 end), 0)::int as revenue
    from orders where status in ${SOLD} and placed_at >= ${day} and placed_at < ${nextDay}
  `);
  const [abandoned] = await rows(sql`
    select count(*)::int as abandoned,
      coalesce(sum(case when currency = 'GBP' then grand_total else 0 end), 0)::int as value,
      (count(*) filter (where recovery_sent_at >= ${day} and recovery_sent_at < ${nextDay})
        + count(*) filter (where recovery_second_sent_at >= ${day} and recovery_second_sent_at < ${nextDay}))::int as reminders
    from orders
    where status = 'pending' and payment_method = 'card'
      and created_at >= ${day} and created_at < ${nextDay}
      and updated_at < now() - interval '1 hour'
  `);

  const ok = await sendDailySummary({
    dateLabel,
    visits: Number(events?.visits ?? 0),
    productViews: Number(events?.product_views ?? 0),
    addToCarts: Number(events?.add_to_carts ?? 0),
    checkouts: Number(events?.checkouts ?? 0),
    orders: Number(orders?.orders ?? 0),
    revenue: Number(orders?.revenue ?? 0),
    abandoned: Number(abandoned?.abandoned ?? 0),
    abandonedValue: Number(abandoned?.value ?? 0),
    remindersSent: Number(abandoned?.reminders ?? 0),
  });

  if (!ok) {
    await db.delete(t.settings).where(eq(t.settings.key, claimKey));
    return { sent: false, reason: "email-failed", date: dateKey };
  }
  return { sent: true, date: dateKey };
}
