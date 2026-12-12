"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as t from "@/db/schema";
import { getCurrentAdmin } from "@/lib/auth";
import { parseMoneyInput } from "@/lib/money";
import { slugify } from "@/lib/utils";
import { presentmentRows } from "@/lib/presentment";
import type { AdminResult } from "@/lib/actions/admin";

/* ===========================================================================
   SECTIONS AND PRODUCT TYPES

   Admin actions for the shop's sections (the menu: Leather, Copperware,
   Shoes...) and for a product's types (its variants: sizes, colours,
   capacities). Every action checks the admin session itself.
   =========================================================================== */

async function requireAdmin() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/sign-in");
  return admin;
}

/** Everything that shows sections or prices is cached, so refresh it all. */
function refreshShop() {
  revalidatePath("/", "layout");
}

/* ---------------------------------------------------------------- SECTIONS */

const sectionSchema = z.object({
  title: z.string().trim().min(1, "Give the section a name.").max(80),
  menuLabel: z.string().trim().max(30).optional(),
  subtitle: z.string().trim().max(160).optional(),
  description: z.string().trim().max(2000).optional(),
  showInMenu: z.boolean(),
});

function readSection(formData: FormData) {
  return sectionSchema.safeParse({
    title: formData.get("title") ?? "",
    menuLabel: formData.get("menuLabel") ?? "",
    subtitle: formData.get("subtitle") ?? "",
    description: formData.get("description") ?? "",
    showInMenu: formData.get("showInMenu") === "on",
  });
}

async function slugTaken(slug: string, exceptId?: string) {
  const [row] = await db
    .select({ id: t.categories.id })
    .from(t.categories)
    .where(exceptId ? and(eq(t.categories.slug, slug), ne(t.categories.id, exceptId)) : eq(t.categories.slug, slug))
    .limit(1);
  return Boolean(row);
}

export async function createSection(_prev: AdminResult, formData: FormData): Promise<AdminResult> {
  await requireAdmin();
  const parsed = readSection(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };

  const slug = slugify(parsed.data.title);
  if (!slug) return { ok: false, error: "Use letters or numbers in the name." };
  // "all" is the built-in "Shop all" page.
  if (slug === "all" || (await slugTaken(slug))) {
    return { ok: false, error: "There is already a section with that name." };
  }

  const existing = await db.select({ position: t.categories.position }).from(t.categories);
  const position = existing.reduce((max, c) => Math.max(max, c.position), -1) + 1;

  await db.insert(t.categories).values({
    slug,
    title: parsed.data.title,
    menuLabel: parsed.data.menuLabel || null,
    subtitle: parsed.data.subtitle || null,
    description: parsed.data.description || null,
    showInMenu: parsed.data.showInMenu,
    position,
  });
  // A section that was deleted before and is now back must not keep
  // redirecting its address to "Shop all".
  await db.delete(t.redirects).where(eq(t.redirects.fromPath, `/collections/${slug}`));

  refreshShop();
  return { ok: true, message: `“${parsed.data.title}” added. Now tick it on the products that belong in it.` };
}

export async function updateSection(_prev: AdminResult, formData: FormData): Promise<AdminResult> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const parsed = readSection(formData);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };

  const [current] = await db.select().from(t.categories).where(eq(t.categories.id, id)).limit(1);
  if (!current) return { ok: false, error: "That section no longer exists. Reload the page." };

  const slug = slugify(String(formData.get("slug") ?? "")) || current.slug;
  if (slug === "all" || (await slugTaken(slug, id))) {
    return { ok: false, error: "Another section already uses that web address." };
  }

  await db
    .update(t.categories)
    .set({
      slug,
      title: parsed.data.title,
      menuLabel: parsed.data.menuLabel || null,
      subtitle: parsed.data.subtitle || null,
      description: parsed.data.description || null,
      showInMenu: parsed.data.showInMenu,
    })
    .where(eq(t.categories.id, id));

  // Old links to the section keep working, and Google moves the ranking over.
  if (slug !== current.slug) {
    await db
      .insert(t.redirects)
      .values({
        fromPath: `/collections/${current.slug}`,
        toPath: `/collections/${slug}`,
        statusCode: 301,
        source: "auto",
        note: "Created automatically when the section address changed",
      })
      .onConflictDoUpdate({ target: t.redirects.fromPath, set: { toPath: `/collections/${slug}` } });
    await db.delete(t.redirects).where(eq(t.redirects.fromPath, `/collections/${slug}`));
  }

  refreshShop();
  return { ok: true, message: "Saved." };
}

export async function moveSection(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const direction = formData.get("direction") === "up" ? -1 : 1;

  const rows = await db
    .select({ id: t.categories.id })
    .from(t.categories)
    .orderBy(asc(t.categories.position), asc(t.categories.title));
  const from = rows.findIndex((r) => r.id === id);
  const to = from + direction;
  if (from === -1 || to < 0 || to >= rows.length) return;

  [rows[from], rows[to]] = [rows[to], rows[from]];
  // Rewrite every position, so gaps and ties from older data are cleaned up.
  await db.transaction(async (tx) => {
    for (const [position, row] of rows.entries()) {
      await tx.update(t.categories).set({ position }).where(eq(t.categories.id, row.id));
    }
  });
  refreshShop();
}

export async function toggleSectionMenu(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const show = formData.get("show") === "true";
  await db.update(t.categories).set({ showInMenu: show }).where(eq(t.categories.id, id));
  refreshShop();
}

export async function deleteSection(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const [section] = await db.select().from(t.categories).where(eq(t.categories.id, id)).limit(1);
  if (!section) return;

  // Products are not deleted: they just leave this section. Anyone following
  // an old link to the section lands on "Shop all" instead of a dead page.
  await db.transaction(async (tx) => {
    await tx.delete(t.categories).where(eq(t.categories.id, id));
    await tx
      .insert(t.redirects)
      .values({
        fromPath: `/collections/${section.slug}`,
        toPath: "/collections/all",
        statusCode: 301,
        source: "auto",
        note: `Section “${section.title}” was deleted`,
      })
      .onConflictDoUpdate({ target: t.redirects.fromPath, set: { toPath: "/collections/all" } });
  });
  refreshShop();
}

/* ------------------------------------------------------------------- TYPES */

const SPLIT = " / ";

/** One half of a "Name / Size" type. A slash would split it in two. */
function cleanPart(value: FormDataEntryValue | null) {
  return String(value ?? "").trim().replace(/\//g, "-").slice(0, 30);
}

/** The name (colour) and size of a type: "Black / M" -> ["Black", "M"],
    "M" -> ["", "M"]. */
function splitTitle(title: string): [string, string] {
  return title.includes(SPLIT)
    ? [title.split(SPLIT)[0], title.split(SPLIT).slice(1).join(SPLIT)]
    : ["", title];
}

/** A readable, unique stock code for a new type: the product's existing code
    plus the type name, e.g. AZMIQ-MLJ-YELLOW-M. */
async function newSku(productId: string, title: string) {
  const [first] = await db
    .select({ sku: t.variants.sku })
    .from(t.variants)
    .where(eq(t.variants.productId, productId))
    .orderBy(asc(t.variants.position))
    .limit(1);
  // AZMIQ-MLJ-S -> AZMIQ-MLJ. A code without a dash is used whole.
  const base = first ? (first.sku.includes("-") ? first.sku.replace(/-[^-]*$/, "") : first.sku) : "AZMIQ";
  const suffix = slugify(title).toUpperCase() || "TYPE";
  let sku = `${base}-${suffix}`.slice(0, 60);
  for (let n = 2; ; n++) {
    const [taken] = await db.select({ id: t.variants.id }).from(t.variants).where(eq(t.variants.sku, sku)).limit(1);
    if (!taken) return sku;
    sku = `${base}-${suffix}-${n}`.slice(0, 64);
  }
}

function readMoney(formData: FormData) {
  const price = parseMoneyInput(String(formData.get("price") ?? ""));
  const compareRaw = String(formData.get("compareAt") ?? "").trim();
  const compareAt = compareRaw ? parseMoneyInput(compareRaw) : null;
  const inventory = Number(String(formData.get("inventory") ?? "0").trim() || 0);
  if (price === null || price <= 0) return { error: "Enter a price." } as const;
  if (compareAt !== null && compareAt <= price) {
    return { error: "The “was” price must be higher than the price, or left empty." } as const;
  }
  if (!Number.isInteger(inventory) || inventory < 0) return { error: "Stock must be a whole number, zero or more." } as const;
  return { price, compareAt, inventory } as const;
}

async function insertVariant(
  productId: string,
  title: string,
  money: { price: number; compareAt: number | null; inventory: number },
  position: number,
) {
  const sku = await newSku(productId, title);
  const [row] = await db
    .insert(t.variants)
    .values({
      productId,
      sku,
      title,
      priceGbp: money.price,
      compareAtGbp: money.compareAt,
      inventory: money.inventory,
      position,
    })
    .returning({ id: t.variants.id });
  // Prices for shoppers using euros, dollars and so on.
  await db.insert(t.variantPrices).values(presentmentRows(row.id, money.price, money.compareAt));
}

async function touchProduct(productId: string) {
  await db.update(t.products).set({ updatedAt: new Date() }).where(eq(t.products.id, productId));
}

export async function addVariant(_prev: AdminResult, formData: FormData): Promise<AdminResult> {
  await requireAdmin();
  const productId = String(formData.get("productId") ?? "");
  // Sized products send a name (colour) and a size; others send one name.
  const sized = formData.get("size") !== null;
  const name = cleanPart(formData.get("name"));
  const size = cleanPart(formData.get("size"));
  if (sized && !size) return { ok: false, error: "Enter a size, for example “M” or “UK 9”." };
  const title = sized
    ? name ? `${name}${SPLIT}${size}` : size
    : String(formData.get("title") ?? "").trim().replace(/\s*\/\s*/g, SPLIT);
  if (!title) return { ok: false, error: "Give the type a name, for example “Yellow” or “XL”." };
  if (title.length > 60) return { ok: false, error: "Keep the name under 60 characters." };

  const money = readMoney(formData);
  if ("error" in money) return { ok: false, error: money.error! };

  const existing = await db.select().from(t.variants).where(eq(t.variants.productId, productId));
  if (existing.length === 0) {
    const [product] = await db.select({ id: t.products.id }).from(t.products).where(eq(t.products.id, productId)).limit(1);
    if (!product) return { ok: false, error: "That product no longer exists." };
  }
  if (existing.some((v) => v.title.toLowerCase() === title.toLowerCase())) {
    return { ok: false, error: `This product already has a type called “${title}”.` };
  }

  const position = existing.reduce((max, v) => Math.max(max, v.position), -1) + 1;
  await insertVariant(productId, title, money, position);
  await touchProduct(productId);
  refreshShop();
  return { ok: true, message: `“${title}” added.` };
}

/** Adds a colour in every size the product already comes in, e.g. "Yellow"
    on a jacket sold in S to XXL creates Yellow / S ... Yellow / XXL. The
    first time, the existing types are named after their own colour too
    (S becomes Black / S), so the shop can show a colour choice and a size
    choice side by side. */
export async function addColour(_prev: AdminResult, formData: FormData): Promise<AdminResult> {
  await requireAdmin();
  const productId = String(formData.get("productId") ?? "");
  const colour = String(formData.get("colour") ?? "").trim().replace(/\//g, "-");
  const currentColour = String(formData.get("currentColour") ?? "").trim().replace(/\//g, "-");
  if (!colour) return { ok: false, error: "Type the new colour, for example “Yellow”." };
  if (colour.length > 30) return { ok: false, error: "Keep the colour name short." };

  const money = readMoney(formData);
  if ("error" in money) return { ok: false, error: money.error! };

  const existing = await db
    .select()
    .from(t.variants)
    .where(eq(t.variants.productId, productId))
    .orderBy(asc(t.variants.position));
  if (existing.length === 0) return { ok: false, error: "Add a type first." };

  // Types without a name yet ("S" rather than "Black / S") are given the
  // current colour first, so every size has a name.
  const unnamed = existing.filter((v) => !splitTitle(v.title)[0]);
  if (unnamed.length > 0 && !currentColour) {
    return { ok: false, error: "Tell us the colour of the ones you sell now, for example “Black”." };
  }

  // The sizes, in the order they already appear (S, M, L... not A to Z).
  const sizes = [...new Set(existing.map((v) => splitTitle(v.title)[1]))];
  const colours = [
    ...new Set(existing.map((v) => (splitTitle(v.title)[0] || currentColour).toLowerCase())),
  ];
  if (colours.includes(colour.toLowerCase())) {
    return { ok: false, error: `“${colour}” is already one of the colours.` };
  }

  if (unnamed.length > 0) {
    await db.transaction(async (tx) => {
      for (const v of unnamed) {
        await tx.update(t.variants).set({ title: `${currentColour}${SPLIT}${v.title}` }).where(eq(t.variants.id, v.id));
      }
    });
  }

  let position = existing.reduce((max, v) => Math.max(max, v.position), -1) + 1;
  for (const size of sizes) {
    await insertVariant(productId, `${colour}${SPLIT}${size}`, money, position++);
  }
  await touchProduct(productId);
  refreshShop();
  return {
    ok: true,
    message: `${colour} added in ${sizes.length === 1 ? "1 size" : `${sizes.length} sizes`}. Now press “Add photos of ${colour}” in the new ${colour} box above.`,
  };
}

export async function moveVariant(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const direction = formData.get("direction") === "up" ? -1 : 1;
  const [variant] = await db.select().from(t.variants).where(eq(t.variants.id, id)).limit(1);
  if (!variant) return;

  const rows = await db
    .select({ id: t.variants.id, title: t.variants.title })
    .from(t.variants)
    .where(eq(t.variants.productId, variant.productId))
    .orderBy(asc(t.variants.position), asc(t.variants.createdAt));
  // On a sized product, a size moves among the sizes of its own name, so
  // "M" swaps with "L" of the same colour rather than with another colour.
  const sameName = formData.get("withinName") === "1";
  const peers = sameName
    ? rows.filter((r) => splitTitle(r.title)[0] === splitTitle(variant.title)[0])
    : rows;
  const at = peers.findIndex((r) => r.id === id);
  const other = peers[at + direction];
  if (at === -1 || !other) return;
  const from = rows.findIndex((r) => r.id === id);
  const to = rows.findIndex((r) => r.id === other.id);
  [rows[from], rows[to]] = [rows[to], rows[from]];
  await db.transaction(async (tx) => {
    for (const [position, row] of rows.entries()) {
      await tx.update(t.variants).set({ position }).where(eq(t.variants.id, row.id));
    }
  });
  refreshShop();
}

export async function deleteVariant(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const [variant] = await db.select().from(t.variants).where(eq(t.variants.id, id)).limit(1);
  if (!variant) return;

  // A product must always have something to buy. Hide the product instead.
  const siblings = await db
    .select({ id: t.variants.id })
    .from(t.variants)
    .where(eq(t.variants.productId, variant.productId));
  if (siblings.length <= 1) return;

  // Past orders keep their own copy of the name, price and code, so deleting
  // a type never changes an order. It is also taken out of any basket.
  await db.delete(t.variants).where(eq(t.variants.id, id));

  await touchProduct(variant.productId);
  refreshShop();
}

/** Renames a name (colour) on every size at once: "Black" -> "Jet black"
    changes Black / S ... Black / XXL. Sizes without a name get one. */
export async function renameColour(_prev: AdminResult, formData: FormData): Promise<AdminResult> {
  await requireAdmin();
  const productId = String(formData.get("productId") ?? "");
  const from = String(formData.get("from") ?? "");
  const to = cleanPart(formData.get("to"));

  const variants = await db.select().from(t.variants).where(eq(t.variants.productId, productId));
  const group = variants.filter((v) => splitTitle(v.title)[0] === from);
  if (group.length === 0) return { ok: false, error: "Those sizes no longer exist. Reload the page." };
  if (to === from) return { ok: true, message: "Saved." };
  if (to && variants.some((v) => splitTitle(v.title)[0].toLowerCase() === to.toLowerCase() && !group.includes(v))) {
    return { ok: false, error: `There is already a “${to}”. Use a different name.` };
  }
  if (!to && variants.length !== group.length) {
    return { ok: false, error: "Give it a name, so customers can tell the options apart." };
  }

  await db.transaction(async (tx) => {
    for (const v of group) {
      const size = splitTitle(v.title)[1];
      await tx.update(t.variants).set({ title: to ? `${to}${SPLIT}${size}` : size }).where(eq(t.variants.id, v.id));
    }
    // Photos of this colour follow the new name.
    if (from) {
      await tx
        .update(t.productImages)
        .set({ colour: to || null })
        .where(and(eq(t.productImages.productId, productId), eq(t.productImages.colour, from)));
    }
  });
  await touchProduct(productId);
  refreshShop();
  return { ok: true, message: "Name saved on every size." };
}

/** Removes a name (colour) with all its sizes. The product keeps at least
    one; to stop selling it altogether, hide the product. */
export async function deleteColour(formData: FormData): Promise<void> {
  await requireAdmin();
  const productId = String(formData.get("productId") ?? "");
  const name = String(formData.get("name") ?? "");
  const variants = await db.select().from(t.variants).where(eq(t.variants.productId, productId));
  const ids = variants.filter((v) => splitTitle(v.title)[0] === name).map((v) => v.id);
  if (ids.length === 0 || ids.length === variants.length) return;
  await db.delete(t.variants).where(inArray(t.variants.id, ids));
  // Its photos stay on the product, shown for every colour, so nothing is
  // lost; delete them under Photos if they are no longer wanted.
  if (name) {
    await db
      .update(t.productImages)
      .set({ colour: null })
      .where(and(eq(t.productImages.productId, productId), eq(t.productImages.colour, name)));
  }
  await touchProduct(productId);
  refreshShop();
}

/** Which colour a photo shows ("" for every colour). The shop shows a
    colour's own photos first when a customer picks that colour. */
export async function setPhotoColour(formData: FormData): Promise<void> {
  await requireAdmin();
  const imageId = String(formData.get("imageId") ?? "");
  const colour = String(formData.get("colour") ?? "").trim();
  const [image] = await db.select().from(t.productImages).where(eq(t.productImages.id, imageId)).limit(1);
  if (!image) return;
  if (colour) {
    // Only a colour the product actually has.
    const variants = await db.select({ title: t.variants.title }).from(t.variants).where(eq(t.variants.productId, image.productId));
    if (!variants.some((v) => splitTitle(v.title)[0] === colour)) return;
  }
  await db.update(t.productImages).set({ colour: colour || null }).where(eq(t.productImages.id, imageId));
  await touchProduct(image.productId);
  refreshShop();
}

/* ---------------------------------------------------------------- PRODUCTS */

/** Removes a product for good. Past orders are untouched: they keep their own
    copy of what was bought. Its web address is sent to its first section, or
    to "Shop all", so old links and Google results still lead somewhere. */
export async function deleteProduct(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const confirmText = String(formData.get("confirm") ?? "").trim().toLowerCase();
  const product = await db.query.products.findFirst({
    where: eq(t.products.id, id),
    with: { categories: { with: { category: true } } },
  });
  if (!product || confirmText !== "delete") return;

  const section = product.categories[0]?.category.slug;
  const target = section ? `/collections/${section}` : "/collections/all";
  await db.transaction(async (tx) => {
    // Uploaded photos for this product, so they stop taking up space.
    const images = await tx
      .select({ url: t.productImages.url })
      .from(t.productImages)
      .where(eq(t.productImages.productId, id));
    const uploadIds = images
      .map((i) => /^\/media\/([^/?#]+)/.exec(i.url)?.[1])
      .filter((x): x is string => Boolean(x));
    await tx.delete(t.products).where(eq(t.products.id, id));
    if (uploadIds.length > 0) await tx.delete(t.productMedia).where(inArray(t.productMedia.id, uploadIds));
    await tx
      .insert(t.redirects)
      .values({
        fromPath: `/products/${product.slug}`,
        toPath: target,
        statusCode: 301,
        source: "auto",
        note: `Product “${product.title}” was deleted`,
      })
      .onConflictDoUpdate({ target: t.redirects.fromPath, set: { toPath: target } });
  });
  refreshShop();
  redirect("/admin/products?deleted=1");
}
