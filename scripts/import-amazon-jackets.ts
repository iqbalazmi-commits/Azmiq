import "./load-env";
import { eq } from "drizzle-orm";
import { db, closeDb } from "../db";
import * as t from "../db/schema";
import data from "./data/amazon-leather-jackets.json";

/* Idempotent Amazon UK leather-jacket import. Creates/updates DRAFT products
   only (never publishes), keyed by slug, variants keyed by Amazon SKU.
   ASIN/parent SKU are kept in the description footer for admin traceability.
   Existing Milano/Roma website jackets are untouched (cafe-racer families
   were excluded from the data file). Run: npx tsx scripts/import-amazon-jackets.ts */
async function main() {
  const [cat] = await db.select().from(t.categories).where(eq(t.categories.slug, "leather-jackets"));
  for (const item of data as any[]) {
    const desc = [item.description, ...(item.bullets ?? []), `Amazon parent SKU: ${item.parentSku}${item.parentAsin ? ` · ASIN: ${item.parentAsin}` : ""}`].filter(Boolean).join("\n\n");
    let [product] = await db.select().from(t.products).where(eq(t.products.slug, item.slug));
    const values = { slug: item.slug, title: item.title, summary: item.title, description: desc, material: item.material || "Lambskin leather", status: "draft", featured: false, seoTitle: `${item.title} | AZMIQ`, seoDescription: item.title };
    if (!product) [product] = await db.insert(t.products).values(values).returning();
    else [product] = await db.update(t.products).set({ ...values, status: product.status === "active" ? "active" : "draft", updatedAt: new Date() }).where(eq(t.products.id, product.id)).returning();
    if (cat) await db.insert(t.productCategories).values({ productId: product.id, categoryId: cat.id }).onConflictDoNothing();
    await db.delete(t.productImages).where(eq(t.productImages.productId, product.id));
    if (item.images?.length) await db.insert(t.productImages).values(item.images.map((im: any, i: number) => ({ productId: product.id, url: im.url, alt: item.title, kind: i === 0 ? "hero" : "lifestyle", colour: im.colour || null, position: i })));
    for (const [i, v] of (item.variants ?? []).entries()) {
      const vv = { productId: product.id, sku: v.sku, title: v.title || "One Size", priceGbp: v.priceGbp, inventory: v.inventory ?? 0, position: i };
      const [existing] = await db.select().from(t.variants).where(eq(t.variants.sku, v.sku));
      if (!existing) await db.insert(t.variants).values(vv);
      else await db.update(t.variants).set(vv).where(eq(t.variants.id, existing.id));
    }
    console.log(item.slug, item.variants?.length ?? 0, "variants (draft)");
  }
  await closeDb();
}
main();
