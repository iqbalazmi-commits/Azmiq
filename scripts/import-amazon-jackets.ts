import "./load-env";
import { eq } from "drizzle-orm";
import { db, closeDb } from "../db";
import * as t from "../db/schema";
import data from "./data/amazon-leather-jackets.json";

/* Idempotent Amazon UK leather-jacket import + publish, run at deploy time
   (build:deploy) because live DB credentials are only in Netlify.
   User approved publishing 27 Dec 2026. Keyed by slug / Amazon SKU.
   Existing products are only set active + categorised, never overwritten,
   so later admin edits to price/inventory/images survive redeploys.
   Cafe-racer families excluded to dedupe Milano; Roma untouched. */
async function main() {
  const [cat] = await db.select().from(t.categories).where(eq(t.categories.slug, "leather-jackets"));
  let created = 0, published = 0;
  for (const item of data as any[]) {
    let [product] = await db.select().from(t.products).where(eq(t.products.slug, item.slug));
    if (product) {
      if (product.status !== "active") {
        await db.update(t.products).set({ status: "active", updatedAt: new Date() }).where(eq(t.products.id, product.id));
        published++;
      }
      if (cat) await db.insert(t.productCategories).values({ productId: product.id, categoryId: cat.id }).onConflictDoNothing();
      console.log(item.slug, "already exists, active");
      continue;
    }
    const desc = [item.description, ...(item.bullets ?? []), `Amazon parent SKU: ${item.parentSku}${item.parentAsin ? ` · ASIN: ${item.parentAsin}` : ""}`].filter(Boolean).join("\n\n");
    [product] = await db.insert(t.products).values({ slug: item.slug, title: item.title, summary: item.title, description: desc, material: item.material || "Lambskin leather", status: "active", featured: false, seoTitle: `${item.title} | AZMIQ`, seoDescription: item.title }).returning();
    created++;
    if (cat) await db.insert(t.productCategories).values({ productId: product.id, categoryId: cat.id }).onConflictDoNothing();
    if (item.images?.length) await db.insert(t.productImages).values(item.images.map((im: any, i: number) => ({ productId: product.id, url: im.url, alt: item.title, kind: i === 0 ? "hero" : "lifestyle", colour: im.colour || null, position: i })));
    for (const [i, v] of (item.variants ?? []).entries()) {
      const [existing] = await db.select().from(t.variants).where(eq(t.variants.sku, v.sku));
      if (!existing) await db.insert(t.variants).values({ productId: product.id, sku: v.sku, title: v.title || "One Size", priceGbp: v.priceGbp, inventory: v.inventory ?? 0, position: i });
    }
    console.log(item.slug, item.variants?.length ?? 0, "variants (active)");
  }
  console.log(`amazon jackets: ${created} created, ${published} published, ${(data as any[]).length} total`);
  await closeDb();
}
main();
