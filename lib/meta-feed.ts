import type { CatalogueProduct } from "./catalogue";
import { COPPER_FREIGHT_USD, isCopper } from "./delivered-pricing";
import { SITE, absoluteUrl } from "./site";

/* ===========================================================================
   META CATALOGUE FEED

   Commerce Manager imported the Google Merchant feed (app/feed.xml) but only
   a handful of items became eligible: that feed is GBP-priced with GB-only
   shipping, so a US-facing catalogue has no US price or delivery to sell
   against. This builder emits the same catalogue for Meta instead:

   - retailer ID (g:id) is the variant SKU, exactly what the Meta pixel
     sends as content_id (lib/analytics.ts), so events match catalogue items;
   - prices come from getCatalogue("USD") — the hand-set presentment prices
     the storefront already charges US shoppers, never a converted guess;
   - shipping: copper items carry the US$20 copper freight checkout
     charges once per order; other items carry the site's US rate passed
     in by the route (free delivered pricing / leather rule), in USD;
   - custom_label_0 carries the category slugs so a Commerce Manager product
     set can filter e.g. custom_label_0 contains "copper-water-bottles".

   Pure function, no database access, so it can be verified with sample
   catalogue data without a running store.
   =========================================================================== */

export type MetaFeedShipping = {
  /** ISO country the rate applies to, e.g. "US". */
  country: string;
  service: string;
  /** Minor units, charged as-is in the feed currency (see lib/shipping.ts). */
  amount: number;
  currency: string;
} | null;

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const money = (minor: number, currency: string) =>
  (minor / 100).toFixed(2) + " " + currency;

/* Same other-brand cleanup as the Google feed: imported copy can still name
   the original brand, and the feed brands every item AZMIQ. */
const cleanFeedText = (value: string) =>
  value
    .replace(/<[^>]*>/g, " ")
    .replace(/\bHelloween\b/gi, SITE.name)
    .replace(/\s+/g, " ")
    .trim();

export function buildMetaFeedXml(
  products: CatalogueProduct[],
  shipping: MetaFeedShipping,
): string {
  const entries: string[] = [];
  const seenSkus = new Set<string>();

  for (const product of products) {
    const imageUrls = [...new Set(product.images.map((i) => absoluteUrl(i.url)))];
    const image = imageUrls[0];
    // Meta requires an image per item; an imageless item is rejected anyway
    // and only adds diagnostics noise.
    if (!image) continue;
    const extra = imageUrls.slice(1, 11);
    const description = cleanFeedText(
      product.seoDescription || product.summary || product.description,
    ).slice(0, 4900);
    const productType = product.categorySlugs.join(" > ");

    for (const variant of product.variants) {
      const sku = variant.sku.trim();
      // Duplicate retailer IDs make Meta drop the later item; keep the first.
      if (!sku || seenSkus.has(sku)) continue;
      seenSkus.add(sku);

      const name = cleanFeedText(
        variant.title && variant.title.toLowerCase() !== "standard"
          ? product.title + " - " + variant.title
          : product.title,
      ).slice(0, 200);

      const onSale =
        variant.price.compareAt !== null &&
        variant.price.compareAt > variant.price.amount;
      const priceTags = onSale
        ? [
            "      <g:price>" +
              money(variant.price.compareAt as number, variant.price.currency) +
              "</g:price>",
            "      <g:sale_price>" +
              money(variant.price.amount, variant.price.currency) +
              "</g:sale_price>",
          ]
        : [
            "      <g:price>" +
              money(variant.price.amount, variant.price.currency) +
              "</g:price>",
          ];

      entries.push(
        [
          "    <item>",
          "      <g:id>" + esc(sku) + "</g:id>",
          "      <g:item_group_id>" + esc(product.slug) + "</g:item_group_id>",
          "      <g:title>" + esc(name) + "</g:title>",
          "      <g:description>" + esc(description) + "</g:description>",
          "      <g:link>" + SITE.url + "/products/" + esc(product.slug) + "</g:link>",
          "      <g:image_link>" + esc(image) + "</g:image_link>",
          ...extra.map(
            (url) =>
              "      <g:additional_image_link>" + esc(url) + "</g:additional_image_link>",
          ),
          // Meta's availability enum uses spaces, unlike Google's in_stock.
          "      <g:availability>" +
            (variant.available ? "in stock" : "out of stock") +
            "</g:availability>",
          ...priceTags,
          "      <g:brand>" + esc(SITE.name) + "</g:brand>",
          "      <g:condition>new</g:condition>",
          "      <g:mpn>" + esc(sku) + "</g:mpn>",
          productType
            ? "      <g:product_type>" + esc(productType) + "</g:product_type>"
            : "",
          product.categorySlugs.length
            ? "      <g:custom_label_0>" +
              esc(product.categorySlugs.join(",")) +
              "</g:custom_label_0>"
            : "",
          product.material
            ? "      <g:material>" + esc(product.material) + "</g:material>"
            : "",
          ...(shipping
            ? [
                "      <g:shipping>",
                "        <g:country>" + esc(shipping.country) + "</g:country>",
                "        <g:service>" + esc(shipping.service) + "</g:service>",
                "        <g:price>" +
                  money(
                    isCopper(product.categorySlugs)
                      ? COPPER_FREIGHT_USD * 100
                      : shipping.amount,
                    shipping.currency,
                  ) +
                  "</g:price>",
                "      </g:shipping>",
              ]
            : []),
          "    </item>",
        ]
          .filter(Boolean)
          .join("\n"),
      );
    }
  }

  return (
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">',
      "  <channel>",
      "    <title>" + esc(SITE.name) + " Meta catalogue</title>",
      "    <link>" + SITE.url + "</link>",
      "    <description>" + esc(SITE.description) + "</description>",
      entries.join("\n"),
      "  </channel>",
      "</rss>",
    ].join("\n") + "\n"
  );
}
