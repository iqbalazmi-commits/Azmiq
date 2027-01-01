import type { Currency } from "./money";

/* ===========================================================================
   DELIVERED PRICING — free standard delivery worldwide

   Approved model (31 Dec 2026): the price a non-UK shopper sees is the
   delivered price. 80% of the old flat shipping charge is included in the
   presentment price; AZMIQ absorbs the other 20%. UK GBP prices are
   unchanged (UK delivery was already free).

     USD / CAD / EUR : old shipping 20 -> 16 included, 4 absorbed
     AUD             : old shipping 30 -> 24 included, 6 absorbed

   The included amount is applied in the data/cart layer on top of the
   stored presentment rows, never written into variant_prices. That keeps
   one source of truth: repricing in admin regenerates base presentment
   rows (lib/presentment.ts) and the delivered amount is added again on
   read, so it can neither be lost nor double-applied. It also makes the
   change reversible by code alone, with no production data migration.

   One delivery option at checkout, named simply Free: tracked delivery
   included in the price, 7-10 calendar days outside the UK.

   Jackets (31 Dec 2026): Azmi reduced non-UK jacket delivered prices by
   a further 12 major units in USD/EUR and 20 in CAD/AUD. Net adjustment
   on the base presentment price is +4 (USD/EUR/AUD) and -4 (CAD).
   UK GBP jacket prices are unchanged. The jacket reduction is per
   jacket; the one-parcel bundle saving still deducts the shipping
   component (16/24) for items after the first.

   Copper rule (31 Dec 2026, later same day): copper price stays as-is,
   only converted by geographic location/currency - NO included shipping
   component and no bundle deduction. Customer pays freight at checkout:
   US$20 once per order, converted daily by auto-FX for CAD/AUD/EUR.
   Mixed carts ship in one parcel and pay one freight charge: copper
   freight if any copper is present (leather free-over-threshold does not
   make copper freight free), otherwise leather freight only when leather
   is below its threshold. Import duty/taxes borne by the customer.

   Leather rule (31 Dec 2026): leather above US$120 ships free worldwide;
   leather below that pays flat US$15 freight once per order. Threshold
   and freight are converted per currency and auto-updated with FX
   (lib/fx-rates.ts) so Canada/Australia/Europe cannot lose money on a
   weaker currency. Leather prices therefore carry NO included shipping
   component (jackets keep their approved totals via the +4/-4 net
   adjustment and are already above the threshold in every currency),
   so freight is never charged twice. Other (non-copper, non-leather)
   products keep the delivered free pricing above. UK GBP is unchanged
   absolutely; the
   leather rule applies to non-GBP baskets shipped outside the UK.
   Import duty/taxes are borne by the customer, stated upfront.
   =========================================================================== */

/** Minor units of shipping included in each currency's delivered price. */
export const INCLUDED_SHIPPING_MINOR: Record<Currency, number> = {
  GBP: 0,
  EUR: 1600,
  USD: 1600,
  CAD: 1600,
  AUD: 2400,
};

/** Jacket-only reduction, minor units, per delivered currency. */
export const JACKET_REDUCTION_MINOR: Record<Currency, number> = {
  GBP: 0,
  EUR: 1200,
  USD: 1200,
  CAD: 2000,
  AUD: 2000,
};

/** Jackets are the leather-jackets category (any jacket category slug). */
export function isJacket(categorySlugs: readonly string[] = []): boolean {
  return categorySlugs.some((slug) => slug === "leather-jackets" || slug.includes("jacket"));
}

export function includedShipping(currency: Currency): number {
  return INCLUDED_SHIPPING_MINOR[currency] ?? 0;
}

/** Copper = copper-* categories (bottles, jugs/pitchers, sets, balls). */
export function isCopper(categorySlugs: readonly string[] = []): boolean {
  return categorySlugs.some((slug) => slug.startsWith("copper"));
}

/** Leather = leather-* categories, plus shoes (Kolhapuri leather sandals). */
export function isLeather(categorySlugs: readonly string[] = []): boolean {
  return categorySlugs.some((slug) => slug.startsWith("leather") || slug === "shoes");
}

export function jacketReduction(
  currency: Currency,
  categorySlugs: readonly string[] = [],
): number {
  return isJacket(categorySlugs) ? (JACKET_REDUCTION_MINOR[currency] ?? 0) : 0;
}

/** Net amount added to a base presentment price to get the delivered price. */
export function deliveredAdjustment(
  currency: Currency,
  categorySlugs: readonly string[] = [],
): number {
  if (currency === "GBP") return 0;
  // Copper price stays as-is, only converted by currency; freight is
  // charged at checkout (copperFreightAmounts below), never included.
  if (isCopper(categorySlugs)) return 0;
  // Leather carries no included shipping: the threshold/freight rule below
  // decides delivery. Jackets keep the approved +4/-4 net adjustment.
  if (isLeather(categorySlugs)) {
    return isJacket(categorySlugs)
      ? includedShipping(currency) - jacketReduction(currency, categorySlugs)
      : 0;
  }
  return includedShipping(currency);
}

/** Shipping component inside one unit's price (0 for copper, leather, GBP). */
export function includedShippingFor(
  currency: Currency,
  categorySlugs: readonly string[] = [],
): number {
  return isCopper(categorySlugs) || isLeather(categorySlugs)
    ? 0
    : includedShipping(currency);
}

/** Delivered price for one item: base presentment + shipping - jacket reduction. */
export function deliveredAmount(
  amount: number,
  currency: Currency,
  categorySlugs: readonly string[] = [],
): number {
  return amount + deliveredAdjustment(currency, categorySlugs);
}

export function deliveredCompareAt(
  compareAt: number | null,
  currency: Currency,
  categorySlugs: readonly string[] = [],
): number | null {
  return compareAt === null
    ? null
    : compareAt + deliveredAdjustment(currency, categorySlugs);
}

/**
 * One parcel, one shipping charge. Every item's delivered price includes
 * shipping, so items after the first get the included amount deducted
 * again — shown in the basket as "Together in one parcel".
 */
export function bundleSaving(itemCount: number, currency: Currency): number {
  if (itemCount <= 1) return 0;
  return (itemCount - 1) * includedShipping(currency);
}

/**
 * One-parcel saving for a mixed basket: every unit's price includes the
 * shipping component, so keep the largest single component once and
 * deduct the rest. (Jacket reductions are per jacket and stay.)
 */
export function bundleSavingForUnits(includedAmounts: readonly number[]): number {
  if (includedAmounts.length <= 1) return 0;
  const total = includedAmounts.reduce((sum, n) => sum + n, 0);
  return total - Math.max(...includedAmounts);
}

/**
 * What standard delivery costs at checkout for a currency/destination pair.
 * Delivered-price currencies pay nothing more. A GBP basket shipped outside
 * the UK never paid the included amount (GBP prices are unchanged), so it
 * pays that same included portion as a delivery charge instead — the
 * free-delivery promise is tied to the delivered price, not leaked.
 */
export function standardDeliveryCharge(currency: Currency, country: string): number {
  const code = country.toUpperCase();
  if (currency !== "GBP") return 0;
  if (code === "GB" || code === "IM" || code === "JE" || code === "GG") return 0;
  return code === "AU" || code === "NZ" ? 2400 : 1600;
}

/* ------------------------------------------------------- LEATHER RULE --- */

/** Free leather delivery at/above this leather subtotal, in US dollars. */
export const LEATHER_FREE_OVER_USD = 120;
/** Flat leather freight below the threshold, in US dollars, once per order. */
export const LEATHER_FREIGHT_USD = 15;

export const DUTY_NOTICE =
  "Import duty/taxes, if charged by your country, are payable by you.";

/** Azmi, 1 Jan 2027: leather price includes import duty for USA only.
    Every other country (and copper everywhere) is unchanged. */
export const USA_LEATHER_DUTY_INCLUDED =
  "Import duty included for USA leather — no duty surprise.";

/** Duty wording for a basket: USA leather duty is included; anything
    else in the basket keeps the payable-by-you notice. */
export function dutyNotice(country: string, hasLeather: boolean, hasOther: boolean): string {
  if (country.toUpperCase() === "US" && hasLeather) {
    return hasOther
      ? `${USA_LEATHER_DUTY_INCLUDED} Duty/taxes on non-leather items, if charged, are payable by you.`
      : USA_LEATHER_DUTY_INCLUDED;
  }
  return DUTY_NOTICE;
}

/* --------------------------------------------------------- COPPER RULE --- */

/** Flat copper freight per order, in US dollars, paid at checkout. */
export const COPPER_FREIGHT_USD = 20;

/** Convert the US$20 copper freight into every currency, whole units. */
export function copperFreightAmounts(
  ratesPerUsd: Record<Currency, number>,
): Record<Currency, number> {
  const out = {} as Record<Currency, number>;
  for (const currency of Object.keys(ratesPerUsd) as Currency[]) {
    out[currency] = Math.round(COPPER_FREIGHT_USD * ratesPerUsd[currency]) * 100;
  }
  return out;
}

/**
 * One parcel, one freight charge, decided server-side:
 * - UK destination: 0 (UK free delivery unchanged, any currency).
 * - GBP basket abroad: the existing included-portion charge
 *   (standardDeliveryCharge), unchanged.
 * - Copper present (non-GBP, abroad): converted US$20 copper freight once
 *   per order. Leather at/above its free threshold does not waive it, and
 *   leather freight is not added on top - never double-charged.
 * - No copper: leather freight only (0 at/above threshold / no leather).
 * Other products keep delivered free pricing, so they add no freight.
 */
export function orderFreightCharge(input: {
  hasCopper: boolean;
  currency: Currency;
  country: string;
  copperFreight: Record<Currency, number>;
  leatherCharge: number;
}): number {
  const code = input.country.toUpperCase();
  if (code === "GB" || code === "IM" || code === "JE" || code === "GG") return 0;
  if (input.currency === "GBP") return standardDeliveryCharge(input.currency, code);
  if (input.hasCopper) return input.copperFreight[input.currency];
  return input.leatherCharge;
}

/**
 * Static fallback rates per US$1, from the presentment ratios
 * (CAD 1.74 / USD 1.28 etc). Gives CAD 163 / AUD 182 / EUR 111 thresholds
 * and CAD 20 / AUD 23 / EUR 14 freight until live FX replaces them.
 */
export const LEATHER_FALLBACK_RATES_PER_USD: Record<Currency, number> = {
  USD: 1,
  CAD: 1.74 / 1.28,
  AUD: 1.94 / 1.28,
  EUR: 1.18 / 1.28,
  GBP: 1 / 1.28,
};

export type LeatherDeliveryAmounts = {
  /** Leather subtotal (minor units) at/above which delivery is free. */
  threshold: number;
  /** Flat freight (minor units) below the threshold, once per order. */
  freight: number;
};

/** Convert the US$120 / US$15 rule into every currency, whole units. */
export function leatherDeliveryAmounts(
  ratesPerUsd: Record<Currency, number>,
): Record<Currency, LeatherDeliveryAmounts> {
  const out = {} as Record<Currency, LeatherDeliveryAmounts>;
  for (const currency of Object.keys(ratesPerUsd) as Currency[]) {
    const rate = ratesPerUsd[currency];
    out[currency] = {
      threshold: Math.round(LEATHER_FREE_OVER_USD * rate) * 100,
      freight: Math.round(LEATHER_FREIGHT_USD * rate) * 100,
    };
  }
  return out;
}

export type LeatherDelivery = LeatherDeliveryAmounts & {
  leatherSubtotal: number;
  /** Freight charged for this basket/destination (0 when free). */
  charge: number;
  /** Extra leather spend that would make delivery free (0 when free). */
  amountToFree: number;
};

/**
 * Leather freight for a basket. Free when the leather subtotal reaches the
 * threshold, when there is no leather, for GBP baskets (UK unchanged; a GBP
 * basket abroad keeps the existing included-portion charge), and for
 * delivery to the UK. Otherwise the flat freight, once per order - a mixed
 * copper+leather parcel pays the copper freight instead (orderFreightCharge),
 * never both.
 */
export function leatherDelivery(
  leatherSubtotal: number,
  currency: Currency,
  country: string,
  amounts: Record<Currency, LeatherDeliveryAmounts>,
): LeatherDelivery {
  const { threshold, freight } = amounts[currency];
  const code = country.toUpperCase();
  const ukDestination = code === "GB" || code === "IM" || code === "JE" || code === "GG";
  const free =
    leatherSubtotal <= 0 || leatherSubtotal >= threshold || currency === "GBP" || ukDestination;
  return {
    threshold,
    freight,
    leatherSubtotal,
    charge: free ? 0 : freight,
    amountToFree: free ? 0 : threshold - leatherSubtotal,
  };
}
