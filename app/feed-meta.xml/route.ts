import { getCatalogue } from "@/lib/data";
import { buildMetaFeedXml } from "@/lib/meta-feed";
import { shippingOptionsFor } from "@/lib/shipping";

/* ===========================================================================
   META (COMMERCE MANAGER) CATALOGUE FEED — /feed-meta.xml

   Separate from the Google Merchant feed (/feed.xml, GBP + GB shipping) so
   neither marketplace's format compromises the other. Prices are the USD
   presentment prices US shoppers are charged; shipping is the store's own
   US rate from the shipping zones (rest-of-world fallback), charged as-is
   in USD at checkout. Retailer IDs are variant SKUs, matching the Meta
   pixel's content_id. See lib/meta-feed.ts.
   =========================================================================== */

export const revalidate = 3600;

export async function GET() {
  const [products, usShipping] = await Promise.all([
    getCatalogue("USD"),
    shippingOptionsFor("US"),
  ]);
  const rate = usShipping[0];
  const xml = buildMetaFeedXml(
    products,
    rate
      ? {
          country: "US",
          service: rate.name,
          amount: rate.amount,
          currency: "USD",
        }
      : null,
  );

  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
