"use client";

import { formatMoney, isOnSale } from "@/lib/money";
import { useLocalPrice } from "@/lib/browser-state";
import type { CataloguePrice } from "@/lib/catalogue";

/* The price line on a product tile, in the visitor's currency. A client
   component so the tile - and the page around it - can stay static.
   When variants are priced differently the tile shows the full range
   (£125–£200), not just "From £125"; when every variant costs the same
   it shows that one price, with no misleading "From". */

export function CardPrice({
  price,
  maxPrice,
}: {
  price: CataloguePrice;
  /** Dearest variant, when it costs more than the cheapest. */
  maxPrice?: CataloguePrice | null;
  /** @deprecated range is worked out from maxPrice now. */
  multiple?: boolean;
}) {
  const p = useLocalPrice(price);
  const max = useLocalPrice(maxPrice ?? price);
  const onSale = isOnSale(p.amount, p.compareAt);
  const ranged = max.amount > p.amount;
  return (
    <p className="mt-3.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 pt-1 text-sm tabular-nums">
      <span className="text-ink">
        {formatMoney(p.amount, p.currency)}
        {ranged ? <>–{formatMoney(max.amount, max.currency)}</> : null}
      </span>
      {onSale && p.compareAt ? (
        <s className="text-ink-muted/80 decoration-1">
          <span className="sr-only">Previous price </span>
          {formatMoney(p.compareAt, p.currency)}
        </s>
      ) : null}
    </p>
  );
}
