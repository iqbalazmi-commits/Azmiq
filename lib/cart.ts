import { cookies } from "next/headers";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import * as t from "@/db/schema";
import { BASE_CURRENCY, type Currency } from "./money";
import { computeTotals, type PricingResult } from "./pricing";
import { resolveCurrency } from "./currency";
import {
  deliveredAmount,
  deliveredCompareAt,
  includedShippingFor,
  isCopper,
  isLeather,
  leatherDelivery,
  orderFreightCharge,
  type LeatherDelivery,
} from "./delivered-pricing";
import { getDeliveryRates } from "./fx-rates";
import { PRESENTMENT_MULTIPLIERS, presentmentPrice } from "./presentment";
import { shippingRateById } from "./shipping";

import { CART_COOKIE, CART_COUNT_COOKIE, COUNTRY_COOKIE, CURRENCY_COOKIE } from "./cookie-names";
export { CART_COOKIE, CART_COUNT_COOKIE, COUNTRY_COOKIE, CURRENCY_COOKIE };

const CART_MAX_AGE = 60 * 60 * 24 * 30; // 30 days
/** A cap that stops a scripted client inflating a line to 10,000 units and
    turning a cart render into a denial of service. */
export const MAX_LINE_QUANTITY = 20;

export type CartLine = {
  id: string;
  variantId: string;
  quantity: number;
  productSlug: string;
  productTitle: string;
  variantTitle: string;
  sku: string;
  capacityMl: number | null;
  imageUrl: string | null;
  imageAlt: string;
  unitAmount: number;
  compareAtAmount: number | null;
  /** Shipping component included in the delivered unit price (0 for leather). */
  includedShippingAmount: number;
  /** Leather lines follow the US$120 free / US$15 freight rule. */
  isLeather: boolean;
  /** Copper lines: price as-is converted by currency, freight at checkout. */
  isCopper: boolean;
  lineTotal: number;
  available: boolean;
  /** Stock actually on hand, so the cart can say "only 2 left" honestly. */
  inventory: number;
};

export type CartView = {
  id: string | null;
  token: string | null;
  currency: Currency;
  country: string;
  lines: CartLine[];
  totals: PricingResult;
  /** Leather threshold/freight state for this basket and destination. */
  leatherDelivery: LeatherDelivery | null;
  /** Any copper in the basket (freight at checkout, once per order). */
  hasCopper: boolean;
  /** Converted US$20 copper freight for this currency (0 for GBP/UK). */
  copperFreight: number;
  discountCode: string | null;
  discountInvalidReason: string | null;
};

export async function readCartToken(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(CART_COOKIE)?.value ?? null;
}

export async function readCurrency(): Promise<Currency> {
  const jar = await cookies();
  return resolveCurrency(jar.get(CURRENCY_COOKIE)?.value, jar.get(COUNTRY_COOKIE)?.value);
}

export async function readCountry(): Promise<string> {
  const jar = await cookies();
  return (jar.get(COUNTRY_COOKIE)?.value ?? "GB").toUpperCase();
}

/** Called only from Server Actions and Route Handlers - never during render. */
export async function ensureCart(currency: Currency): Promise<{ id: string; token: string }> {
  const jar = await cookies();
  const existing = jar.get(CART_COOKIE)?.value;

  if (existing) {
    const [row] = await db.select().from(t.carts).where(eq(t.carts.token, existing)).limit(1);
    if (row) return { id: row.id, token: row.token };
  }

  const token = crypto.randomUUID();
  const [row] = await db.insert(t.carts).values({ token, currency }).returning();
  jar.set(CART_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_MAX_AGE,
  });
  return { id: row.id, token };
}

async function loadDiscount(code: string | null, subtotal: number) {
  if (!code) return { discount: null, reason: null as string | null };
  const [row] = await db.select().from(t.discounts).where(eq(t.discounts.code, code.toUpperCase())).limit(1);

  if (!row || !row.active) return { discount: null, reason: "That code is not recognised." };
  const now = new Date();
  if (row.startsAt && row.startsAt > now) return { discount: null, reason: "That code is not active yet." };
  if (row.endsAt && row.endsAt < now) return { discount: null, reason: "That code has expired." };
  if (row.usageLimit !== null && row.usedCount >= row.usageLimit) {
    return { discount: null, reason: "That code has been fully redeemed." };
  }
  if (subtotal < row.minSubtotal) {
    return { discount: null, reason: "Your basket does not meet the minimum for that code." };
  }

  if (row.type === "percentage") return { discount: { type: "percentage" as const, value: row.value }, reason: null };
  if (row.type === "fixed") return { discount: { type: "fixed" as const, value: row.value }, reason: null };
  return { discount: { type: "free_shipping" as const }, reason: null };
}

/**
 * Build the full cart view. Prices come from the database on every call, so a
 * price change between adding to the basket and paying is reflected honestly
 * rather than being honoured from a stale snapshot the client held.
 */
export async function getCart(options?: { shippingRateId?: string | null; destinationCountry?: string | null }): Promise<CartView> {
  const token = await readCartToken();
  const currency = await readCurrency();
  const country = await readCountry();

  const empty: CartView = {
    id: null,
    token: null,
    currency,
    country,
    lines: [],
    totals: computeTotals({ items: [], currency }),
    leatherDelivery: null,
    hasCopper: false,
    copperFreight: 0,
    discountCode: null,
    discountInvalidReason: null,
  };
  if (!token) return empty;

  const [cart] = await db.select().from(t.carts).where(eq(t.carts.token, token)).limit(1);
  if (!cart) return empty;

  const rows = await db
    .select({
      itemId: t.cartItems.id,
      quantity: t.cartItems.quantity,
      variantId: t.variants.id,
      sku: t.variants.sku,
      variantTitle: t.variants.title,
      capacityMl: t.variants.capacityMl,
      priceGbp: t.variants.priceGbp,
      compareAtGbp: t.variants.compareAtGbp,
      inventory: t.variants.inventory,
      allowBackorder: t.variants.allowBackorder,
      productId: t.products.id,
      productSlug: t.products.slug,
      productTitle: t.products.title,
      productStatus: t.products.status,
    })
    .from(t.cartItems)
    .innerJoin(t.variants, eq(t.cartItems.variantId, t.variants.id))
    .innerJoin(t.products, eq(t.variants.productId, t.products.id))
    .where(eq(t.cartItems.cartId, cart.id));

  const variantIds = rows.map((r) => r.variantId);
  const prices = variantIds.length
    ? await db.select().from(t.variantPrices).where(
        and(
          eq(t.variantPrices.currency, currency),
          sql`${t.variantPrices.variantId} in ${variantIds}`,
        ),
      )
    : [];

  const productIds = [...new Set(rows.map((r) => r.productId))];
  const categoryRows = productIds.length
    ? await db
        .select({ productId: t.productCategories.productId, slug: t.categories.slug })
        .from(t.productCategories)
        .innerJoin(t.categories, eq(t.productCategories.categoryId, t.categories.id))
        .where(inArray(t.productCategories.productId, productIds))
    : [];
  const slugsByProduct = new Map<string, string[]>();
  for (const row of categoryRows) {
    slugsByProduct.set(row.productId, [...(slugsByProduct.get(row.productId) ?? []), row.slug]);
  }

  // Not "position 0": choosing a main photo or deleting one in the admin leaves
  // products with no photo at 0, and those lines had an empty picture.
  const slugs = rows.map((r) => r.productSlug);
  const images = slugs.length
    ? await db
        .select({
          productId: t.products.id,
      productSlug: t.products.slug,
          url: t.productImages.url,
          alt: t.productImages.alt,
          colour: t.productImages.colour,
        })
        .from(t.productImages)
        .innerJoin(t.products, eq(t.productImages.productId, t.products.id))
        .where(inArray(t.products.slug, slugs))
        .orderBy(asc(t.productImages.position))
    : [];

  const lines: CartLine[] = rows
    // An archived product must not remain purchasable through an old basket.
    .filter((r) => r.productStatus === "active")
    .map((r) => {
      const priceRow = prices.find((p) => p.variantId === r.variantId);
      // Shopper price, matching the product page exactly: stored base
      // presentment (or the same derivation admin would write); copper
      // as-is converted by currency, other products plus their delivered
      // amount (lib/delivered-pricing.ts). GBP is unchanged.
      const baseAmount =
        currency === BASE_CURRENCY
          ? r.priceGbp
          : (priceRow?.amount ?? presentmentPrice(r.priceGbp, PRESENTMENT_MULTIPLIERS[currency]));
      const baseCompareAt =
        currency === BASE_CURRENCY
          ? r.compareAtGbp
          : (priceRow?.compareAt ??
            (r.compareAtGbp ? presentmentPrice(r.compareAtGbp, PRESENTMENT_MULTIPLIERS[currency]) : null));
      const categorySlugs = slugsByProduct.get(r.productId) ?? [];
      const unitAmount = deliveredAmount(baseAmount, currency, categorySlugs);
      const compareAtAmount = deliveredCompareAt(baseCompareAt, currency, categorySlugs);
      // The chosen colour's own photo, else one for every colour, else the first.
      const own = images.filter((i) => i.productSlug === r.productSlug);
      const colour = r.variantTitle.includes(" / ") ? r.variantTitle.split(" / ")[0].toLowerCase() : null;
      const image =
        (colour ? own.find((i) => i.colour?.toLowerCase() === colour) : undefined) ??
        own.find((i) => !i.colour) ??
        own[0];
      return {
        id: r.itemId,
        variantId: r.variantId,
        quantity: r.quantity,
        productSlug: r.productSlug,
        productTitle: r.productTitle,
        variantTitle: r.variantTitle,
        sku: r.sku,
        capacityMl: r.capacityMl,
        imageUrl: image?.url ?? null,
        imageAlt: image?.alt ?? r.productTitle,
        unitAmount,
        compareAtAmount: compareAtAmount ?? null,
        includedShippingAmount: includedShippingFor(currency, categorySlugs),
        isLeather: isLeather(categorySlugs),
        isCopper: isCopper(categorySlugs),
        lineTotal: unitAmount * r.quantity,
        available: r.inventory > 0 || r.allowBackorder,
        inventory: r.inventory,
      };
    });

  const rawSubtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const { discount, reason } = await loadDiscount(cart.discountCode, rawSubtotal);

  // Delivery charge, decided server-side for the destination, one parcel
  // one freight charge (orderFreightCharge): copper present abroad pays
  // converted US$20 freight once per order (leather free-over-threshold
  // does not waive it, leather freight never added on top); no copper,
  // leather below the converted US$120 threshold pays flat converted
  // US$15; other products are delivered-price free; a GBP basket shipped
  // outside the UK pays the existing included portion. Shown in the
  // basket too, never a checkout surprise. UK delivery stays 0.
  const destination = options?.destinationCountry ?? country;
  const leatherSubtotal = lines
    .filter((l) => l.isLeather)
    .reduce((sum, l) => sum + l.lineTotal, 0);
  const hasCopper = lines.some((l) => l.isCopper);
  const deliveryRates =
    (leatherSubtotal > 0 || hasCopper) && currency !== "GBP"
      ? await getDeliveryRates()
      : null;
  const leather =
    leatherSubtotal > 0 && currency !== "GBP" && deliveryRates
      ? leatherDelivery(leatherSubtotal, currency, destination, deliveryRates.leatherAmounts)
      : null;
  const copperFreight =
    hasCopper && currency !== "GBP" && deliveryRates
      ? deliveryRates.copperFreight[currency]
      : 0;
  let shipping: { amount: number; freeOver: number | null } | null = {
    amount: orderFreightCharge({
      hasCopper,
      currency,
      country: destination,
      copperFreight: deliveryRates?.copperFreight ?? {
        GBP: 0, EUR: 0, USD: 0, CAD: 0, AUD: 0,
      },
      leatherCharge: leather?.charge ?? 0,
    }),
    freeOver: null,
  };
  if (options?.shippingRateId) {
    const rate = await shippingRateById(options.shippingRateId);
    if (!rate) shipping = null;
  }

  const totals = computeTotals({
    items: lines.map((l) => ({
      variantId: l.variantId,
      quantity: l.quantity,
      unitAmount: l.unitAmount,
      compareAtAmount: l.compareAtAmount,
      includedShippingAmount: l.includedShippingAmount,
    })),
    currency,
    shipping,
    discount,
  });

  return {
    id: cart.id,
    token: cart.token,
    currency,
    country,
    lines,
    totals,
    leatherDelivery: leather,
    hasCopper,
    copperFreight,
    discountCode: discount ? cart.discountCode : null,
    discountInvalidReason: reason,
  };
}

/** Cheap count for the header badge - avoids building the whole cart view. */
/** Write the browser-readable basket count. Call after any change to a cart,
    from a Server Action or Route Handler (cookies cannot be set during render). */
export async function syncCartCountCookie(cartId: string): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`coalesce(sum(${t.cartItems.quantity}), 0)` })
    .from(t.cartItems)
    .where(eq(t.cartItems.cartId, cartId));
  const count = Number(row?.total ?? 0);
  const jar = await cookies();
  jar.set(CART_COUNT_COOKIE, String(count), {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_MAX_AGE,
  });
  return count;
}

export async function getCartCount(): Promise<number> {
  const token = await readCartToken();
  if (!token) return 0;
  const [row] = await db
    .select({ total: sql<number>`coalesce(sum(${t.cartItems.quantity}), 0)` })
    .from(t.cartItems)
    .innerJoin(t.carts, eq(t.cartItems.cartId, t.carts.id))
    .where(eq(t.carts.token, token));
  return Number(row?.total ?? 0);
}
