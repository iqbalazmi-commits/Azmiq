import Link from "next/link";
import { requireAdminPage } from "@/lib/admin";
import { formatMoney, type Currency } from "@/lib/money";
import {
  abandonedCarts, funnel, parseVisitPeriod, topPages, topProducts,
  VISIT_PERIODS, visitSources,
} from "@/lib/visits-report";

export const metadata = { title: "Visits & abandoned carts" };
export const dynamic = "force-dynamic";

const PERIOD_LABEL: Record<number, string> = { 1: "Today", 7: "7 days", 30: "30 days", 90: "90 days" };
const pct = (n: number, d: number) => (d > 0 ? `${((n / d) * 100).toFixed(1)}%` : "—");
const when = (d: Date) =>
  d.toLocaleString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function VisitsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPage();
  const days = parseVisitPeriod((await searchParams).days);
  const [f, pages, products, sources, carts] = await Promise.all([
    funnel(days), topPages(days), topProducts(days), visitSources(days), abandonedCarts(days),
  ]);

  const steps = [
    { label: "Visits", value: f.visits, note: `${f.pageViews} page views` },
    { label: "Product views", value: f.productViews, note: `${pct(f.productViews, f.visits)} of visits` },
    { label: "Added to basket", value: f.addToCarts, note: `${pct(f.addToCarts, f.productViews)} of product views` },
    { label: "Checkout started", value: f.checkouts, note: `${pct(f.checkouts, f.addToCarts)} of baskets` },
    { label: "Orders paid", value: f.orders, note: `${pct(f.orders, f.visits)} of visits · ${formatMoney(f.revenue, "GBP")}` },
  ];

  return (
    <div className="max-w-6xl">
      <h1 className="font-serif text-3xl text-ink">Visits &amp; abandoned carts</h1>
      <p className="mt-1.5 text-ink-muted">
        Visits are counted only from visitors who accepted analytics cookies, so the true
        number is higher. Orders and abandoned carts are complete. Days run on UK time.
      </p>
      <hr className="rule-accent mt-6" />

      <nav aria-label="Time period" className="mt-6">
        <ul className="flex flex-wrap gap-2">
          {VISIT_PERIODS.map((p) => (
            <li key={p}>
              <Link
                href={`/admin/visits?days=${p}`}
                aria-current={p === days ? "true" : undefined}
                className={
                  "inline-block rounded-pill px-4 py-2 text-sm transition-colors " +
                  (p === days ? "bg-surface-brand text-ink-on-brand" : "bg-surface-raised text-ink hover:bg-surface-sunken")
                }
              >
                {PERIOD_LABEL[p]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map((s) => (
          <div key={s.label} className="rounded-lg border border-border bg-surface-raised p-5">
            <p className="eyebrow">{s.label}</p>
            <p className="mt-2 font-serif text-2xl tabular-nums text-ink">{s.value}</p>
            <p className="mt-1 text-sm text-ink-muted">{s.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Stat label="Abandoned carts" value={String(f.abandoned)} note="checkout left unpaid over 1 hour" />
        <Stat label="Abandoned value" value={formatMoney(f.abandonedValue, "GBP")} note="GBP carts in this period" />
        <Stat
          label="Reminders sent"
          value={String(f.remindersSent + f.secondRemindersSent)}
          note={`${f.remindersSent} at 1 hour · ${f.secondRemindersSent} at 24 hours with 5% code · ${f.discountCodesRedeemed} codes redeemed`}
        />
      </div>

      <section className="mt-8 rounded-lg border border-border bg-surface-raised p-6">
        <h2 className="font-serif text-xl text-ink">Abandoned carts</h2>
        {carts.length === 0 ? (
          <p className="mt-4 text-sm text-ink-muted">No abandoned carts in this period.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-ink-muted">
                <tr>
                  <th className="py-2 pr-4 font-medium">Customer</th>
                  <th className="py-2 pr-4 font-medium">Basket</th>
                  <th className="py-2 pr-4 font-medium">Source</th>
                  <th className="py-2 pr-4 font-medium">Left</th>
                  <th className="py-2 pr-4 font-medium">Reminder</th>
                  <th className="py-2 text-right font-medium">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {carts.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 pr-4">
                      <Link href={`/admin/orders/${c.id}`} className="text-ink underline-offset-4 hover:underline">
                        #{c.number}
                      </Link>
                      <span className="block text-ink-muted">{c.email}</span>
                    </td>
                    <td className="py-3 pr-4 text-ink">{c.items || "—"}</td>
                    <td className="py-3 pr-4 text-ink-muted">{c.source}</td>
                    <td className="py-3 pr-4 whitespace-nowrap text-ink-muted">{when(c.updatedAt)}</td>
                    <td className="py-3 pr-4 text-ink-muted">{c.reminder}</td>
                    <td className="py-3 text-right tabular-nums text-ink">
                      {formatMoney(c.grandTotal, c.currency as Currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <section className="rounded-lg border border-border bg-surface-raised p-6">
          <h2 className="font-serif text-xl text-ink">Top pages</h2>
          {pages.length === 0 ? <Empty /> : (
            <ul className="mt-4 divide-y divide-border text-sm">
              {pages.map((p) => (
                <li key={p.path} className="flex justify-between gap-3 py-2.5">
                  <span className="truncate text-ink">{p.path}</span>
                  <span className="tabular-nums text-ink-muted">{p.views} views</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-lg border border-border bg-surface-raised p-6">
          <h2 className="font-serif text-xl text-ink">Most viewed products</h2>
          {products.length === 0 ? <Empty /> : (
            <ul className="mt-4 divide-y divide-border text-sm">
              {products.map((p) => (
                <li key={p.title} className="flex justify-between gap-3 py-2.5">
                  <span className="text-ink">{p.title}</span>
                  <span className="whitespace-nowrap tabular-nums text-ink-muted">{p.views} views · {p.adds} adds</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-lg border border-border bg-surface-raised p-6">
          <h2 className="font-serif text-xl text-ink">Where visits came from</h2>
          {sources.length === 0 ? <Empty /> : (
            <ul className="mt-4 divide-y divide-border text-sm">
              {sources.map((s) => (
                <li key={s.source} className="flex justify-between gap-3 py-2.5">
                  <span className="truncate text-ink">{s.source}</span>
                  <span className="tabular-nums text-ink-muted">{s.visits} visits</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface-raised p-5">
      <p className="eyebrow">{label}</p>
      <p className="mt-2 font-serif text-2xl tabular-nums text-ink">{value}</p>
      <p className="mt-1 text-sm text-ink-muted">{note}</p>
    </div>
  );
}

function Empty() {
  return <p className="mt-4 text-sm text-ink-muted">Nothing recorded yet in this period.</p>;
}
