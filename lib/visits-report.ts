import { sql } from "drizzle-orm";
import { db } from "@/db";
import { attributionLabel, type Attribution } from "@/lib/attribution";

/* ===========================================================================
   VISITS & ABANDONED CARTS (admin)

   Visits come from first-party analytics_events, recorded only with
   analytics consent, so they undercount everyone who declined - the page
   says so. Orders and abandoned carts come from the orders table and are
   complete. An "abandoned cart" here is a pending card checkout untouched
   for over an hour: the same definition the basket reminder uses, so the
   list and the reminder status always agree. Bank-transfer orders are
   placed orders awaiting payment, not abandonment, and are excluded.
   Reminders run in two stages: 1 hour plain, 24 hours with a unique
   single-use 5% code; the list shows both stages and the code's state.
   =========================================================================== */

export const VISIT_PERIODS = [1, 7, 30, 90] as const;
export type VisitPeriod = (typeof VISIT_PERIODS)[number];

export function parseVisitPeriod(value: unknown): VisitPeriod {
  const n = Number(value);
  return (VISIT_PERIODS as readonly number[]).includes(n) ? (n as VisitPeriod) : 7;
}

type Row = Record<string, unknown>;
const rows = async (query: ReturnType<typeof sql>) => {
  const result = await db.execute(query);
  return (Array.isArray(result) ? result : (result as unknown as { rows: Row[] }).rows) as Row[];
};

/** Start of the period: midnight London time, `days` days ago inclusive.
    The ::int cast matters: without it Postgres reads `date - $1` as
    date-minus-date (an integer day count), and casting that integer to
    timestamp throws, which took the whole admin page down. */
const since = (days: number) =>
  sql`(((now() at time zone 'Europe/London')::date - ${days - 1}::int)::timestamp at time zone 'Europe/London')`;

const SOLD = sql.raw(`('paid', 'fulfilled', 'partially_refunded')`);

export type Funnel = {
  visits: number;
  pageViews: number;
  productViews: number;
  addToCarts: number;
  checkouts: number;
  orders: number;
  revenue: number; // GBP minor units
  abandoned: number;
  abandonedValue: number; // GBP minor units
  remindersSent: number; // first (1-hour) reminders
  secondRemindersSent: number; // 24-hour reminders with the 5% code
  discountCodesRedeemed: number; // of those codes, how many were used
};

export async function funnel(days: VisitPeriod): Promise<Funnel> {
  const [events] = await rows(sql`
    select
      count(distinct session_hash)::int as visits,
      count(*) filter (where event = 'page_view')::int as page_views,
      count(*) filter (where event = 'view_item')::int as product_views,
      count(*) filter (where event = 'add_to_cart')::int as add_to_carts,
      count(*) filter (where event = 'begin_checkout')::int as checkouts
    from analytics_events
    where created_at >= ${since(days)}
  `);
  const [orders] = await rows(sql`
    select
      count(*)::int as orders,
      coalesce(sum(case when currency = 'GBP' then grand_total - refunded_total else 0 end), 0)::int as revenue
    from orders
    where status in ${SOLD} and placed_at >= ${since(days)}
  `);
  const [abandoned] = await rows(sql`
    select
      count(*)::int as abandoned,
      coalesce(sum(case when currency = 'GBP' then grand_total else 0 end), 0)::int as value,
      count(*) filter (where recovery_sent_at is not null)::int as reminders,
      count(*) filter (where recovery_second_sent_at is not null)::int as second_reminders,
      count(*) filter (where recovery_discount_code is not null and exists (
        select 1 from discounts d
        where d.code = orders.recovery_discount_code and d.used_count > 0
      ))::int as codes_redeemed
    from orders
    where status = 'pending' and payment_method = 'card'
      and created_at >= ${since(days)}
      and updated_at < now() - interval '1 hour'
  `);
  return {
    visits: Number(events?.visits ?? 0),
    pageViews: Number(events?.page_views ?? 0),
    productViews: Number(events?.product_views ?? 0),
    addToCarts: Number(events?.add_to_carts ?? 0),
    checkouts: Number(events?.checkouts ?? 0),
    orders: Number(orders?.orders ?? 0),
    revenue: Number(orders?.revenue ?? 0),
    abandoned: Number(abandoned?.abandoned ?? 0),
    abandonedValue: Number(abandoned?.value ?? 0),
    remindersSent: Number(abandoned?.reminders ?? 0),
    secondRemindersSent: Number(abandoned?.second_reminders ?? 0),
    discountCodesRedeemed: Number(abandoned?.codes_redeemed ?? 0),
  };
}

export async function topPages(days: VisitPeriod, limit = 10) {
  const data = await rows(sql`
    select path, count(*)::int as views, count(distinct session_hash)::int as visits
    from analytics_events
    where event = 'page_view' and created_at >= ${since(days)}
    group by path order by views desc limit ${limit}
  `);
  return data.map((r) => ({ path: String(r.path), views: Number(r.views), visits: Number(r.visits) }));
}

export async function topProducts(days: VisitPeriod, limit = 10) {
  const data = await rows(sql`
    select product_title as title,
      count(*) filter (where event = 'view_item')::int as views,
      count(*) filter (where event = 'add_to_cart')::int as adds
    from analytics_events
    where product_title is not null and created_at >= ${since(days)}
    group by product_title order by views desc, adds desc limit ${limit}
  `);
  return data.map((r) => ({ title: String(r.title), views: Number(r.views), adds: Number(r.adds) }));
}

export async function visitSources(days: VisitPeriod, limit = 10) {
  const data = await rows(sql`
    select coalesce(source, 'Direct / unknown') as source,
      count(distinct session_hash)::int as visits
    from analytics_events
    where event = 'page_view' and created_at >= ${since(days)}
    group by 1 order by visits desc limit ${limit}
  `);
  return data.map((r) => ({ source: String(r.source), visits: Number(r.visits) }));
}

export type AbandonedCart = {
  id: string;
  number: number;
  email: string;
  items: string;
  grandTotal: number;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
  reminder: string;
  source: string;
};

export async function abandonedCarts(days: VisitPeriod, limit = 50): Promise<AbandonedCart[]> {
  const data = await rows(sql`
    select o.id, o.number, o.email, o.grand_total, o.currency,
      o.created_at, o.updated_at, o.recovery_sent_at, o.attribution,
      o.recovery_second_sent_at, o.recovery_discount_code,
      d.ends_at as code_expires_at, coalesce(d.used_count, 0) as code_used_count,
      coalesce(string_agg(oi.product_title || ' x' || oi.quantity, ', ' order by oi.product_title), '') as items,
      exists (
        select 1 from email_suppressions s where s.email = lower(o.email)
      ) as suppressed,
      exists (
        select 1 from orders b
        where lower(b.email) = lower(o.email)
          and b.status in ('paid','fulfilled','partially_refunded','refunded')
          and b.created_at >= o.created_at
      ) as bought_since
    from orders o
    left join order_items oi on oi.order_id = o.id
    left join discounts d on d.code = o.recovery_discount_code
    where o.status = 'pending' and o.payment_method = 'card'
      and o.created_at >= ${since(days)}
      and o.updated_at < now() - interval '1 hour'
    group by o.id, d.ends_at, d.used_count
    order by o.updated_at desc
    limit ${limit}
  `);
  const stamp = (d: Date) =>
    d.toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return data.map((r) => {
    const sentAt = r.recovery_sent_at ? new Date(String(r.recovery_sent_at)) : null;
    const secondSentAt = r.recovery_second_sent_at ? new Date(String(r.recovery_second_sent_at)) : null;
    const updatedAt = new Date(String(r.updated_at));
    const blocked = r.bought_since
      ? "Bought since — no reminder"
      : r.suppressed
        ? "Opted out — no reminder"
        : Date.now() - updatedAt.getTime() > 7 * 864e5
          ? "Too old — no reminder"
          : null;
    let reminder: string;
    if (secondSentAt) {
      const code = r.recovery_discount_code ? String(r.recovery_discount_code) : null;
      const expires = r.code_expires_at ? new Date(String(r.code_expires_at)) : null;
      const codeState = !code
        ? ""
        : Number(r.code_used_count ?? 0) > 0
          ? ` · ${code} redeemed`
          : expires && expires.getTime() < Date.now()
            ? ` · ${code} expired`
            : ` · ${code}${expires ? ` until ${stamp(expires)}` : ""}`;
      reminder = `1h sent ${sentAt ? stamp(sentAt) : "—"} · 24h +5% sent ${stamp(secondSentAt)}${codeState}`;
    } else if (sentAt) {
      reminder = blocked
        ? `1h sent ${stamp(sentAt)} · ${blocked.replace("no reminder", "no 24h reminder")}`
        : `1h sent ${stamp(sentAt)} · 24h +5% due after ${stamp(new Date(Math.max(updatedAt.getTime() + 24 * 36e5, sentAt.getTime() + 12 * 36e5)))}`;
    } else if (blocked) reminder = blocked;
    else reminder = "1h due (hourly run)";
    return {
      id: String(r.id),
      number: Number(r.number),
      email: String(r.email),
      items: String(r.items ?? ""),
      grandTotal: Number(r.grand_total),
      currency: String(r.currency),
      createdAt: new Date(String(r.created_at)),
      updatedAt,
      reminder,
      source: attributionLabel(r.attribution as Attribution | null),
    };
  });
}
