import { cache } from "react";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import * as t from "@/db/schema";

export type ShippingOption = {
  id: string;
  name: string;
  description: string | null;
  amount: number;
  freeOver: number | null;
  minDeliveryDays: number | null;
  maxDeliveryDays: number | null;
  zoneName: string;
};

/* `countries` is typed as a string array, but the production database holds
   it as a JSON *string* ('["GB"]') - the postgres.js driver double-encoded the
   array when it was written. `.includes("GB")` happened to work on that string,
   which hid the problem until the product-page SEO called `.filter()` on it and
   every production build since 6 Dec 2026 failed. Normalise on read so every
   caller gets a real array whichever way the row was stored. */
export function toCountryList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((c): c is string => typeof c === "string");
  if (typeof value === "string") {
    try {
      return toCountryList(JSON.parse(value));
    } catch {
      return value.split(",").map((c) => c.trim()).filter(Boolean);
    }
  }
  return [];
}

/* One delivery option in every zone: tracked, 7-10 calendar days outside
   the UK. The amount is decided by the basket rules in
   lib/delivered-pricing.ts (copper freight at checkout, leather
   threshold/freight, other products delivered-price free), not by this
   stored rate; UK keeps its existing rate and 10-14 day promise unchanged.
   The stored zone rate supplies the base id. */
function freeRate<T extends { id: string; minDeliveryDays: number | null; maxDeliveryDays: number | null }>(rate: T, isUk: boolean) {
  // UK is doing perfect and must not change: original stored rate as-is,
  // no renamed wording, same id/days/amount.
  if (isUk) return [{ ...rate }];
  return [
    {
      ...rate,
      id: `${rate.id}:free`,
      name: "Tracked delivery",
      description: "Delivery calculated at checkout",
      amount: 0,
      freeOver: null,
      minDeliveryDays: 7,
      maxDeliveryDays: 10,
    },
  ];
}

export const getShippingZones = cache(async () => {
  const zones = await db.select().from(t.shippingZones).orderBy(asc(t.shippingZones.position));
  const rates = await db.select().from(t.shippingRates).orderBy(asc(t.shippingRates.position));
  return zones.map((z) => ({
    ...z,
    countries: toCountryList(z.countries),
    rates: rates.filter((r) => r.zoneId === z.id).flatMap((r) => freeRate(r, toCountryList(z.countries).includes("GB"))),
  }));
});

/** Most specific zone wins; "*" is the rest-of-world fallback so no country is
    ever left with an empty shipping list at checkout. */
export async function shippingOptionsFor(country: string): Promise<ShippingOption[]> {
  const zones = await getShippingZones();
  const code = country.toUpperCase();
  const zone =
    zones.find((z) => z.countries.includes(code)) ??
    zones.find((z) => z.countries.includes("*"));
  if (!zone) return [];

  return zone.rates.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    amount: r.amount,
    freeOver: r.freeOver,
    minDeliveryDays: r.minDeliveryDays,
    maxDeliveryDays: r.maxDeliveryDays,
    zoneName: zone.name,
  }));
}

export async function shippingRateById(id: string) {
  const baseId = id.replace(/:free$/, "");
  const [row] = await db.select().from(t.shippingRates).where(eq(t.shippingRates.id, baseId)).limit(1);
  if (!row) return null;
  return {
    ...row,
    id,
    name: id.endsWith(":free") ? "Tracked delivery" : row.name,
    description: id.endsWith(":free") ? "Delivery calculated at checkout" : row.description,
    amount: 0,
    freeOver: null,
  };
}

/** Plain-language delivery estimate. "3-5 calendar days" beats a date the
    carrier has not actually promised. */
export function deliveryEstimate(option: ShippingOption): string | null {
  const { minDeliveryDays: min, maxDeliveryDays: max } = option;
  if (!min && !max) return null;
  if (min && max && min !== max) return `${min}-${max} calendar days`;
  const single = max ?? min;
  return `${single} working ${single === 1 ? "day" : "days"}`;
}
