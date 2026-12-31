import type { Currency } from "./money";
import {
  LEATHER_FALLBACK_RATES_PER_USD,
  copperFreightAmounts,
  leatherDeliveryAmounts,
  type LeatherDeliveryAmounts,
} from "./delivered-pricing";

/* ===========================================================================
   AUTO-FX FOR DELIVERY THRESHOLDS / FREIGHT ONLY

   Product prices never move with FX (hand-set presentment prices; copper
   prices stay as-is, only converted by currency). Only delivery amounts
   are converted: the leather free-delivery threshold (US$120),
   below-threshold leather freight (US$15) and copper freight (US$20), so
   a weaker CAD/AUD/EUR cannot quietly turn them into a loss.

   Source: ExchangeRate-API open access (https://open.er-api.com/v6/latest/USD)
   - free, no API key, rates update daily at the source.
   Cadence: Next fetch cache revalidates once a day (86400s), so at most one
   upstream call per day per server; compute-on-read, no cron needed.
   Fallback, in order: last good rates seen by this process, then the static
   presentment-ratio rates in lib/delivered-pricing.ts. Any failure, timeout
   or implausible rate falls back - checkout can never break on FX.
   Amounts are rounded to whole major units.
   =========================================================================== */

export type LeatherDeliveryRates = {
  amounts: Record<Currency, LeatherDeliveryAmounts>;
  source: "live" | "last-known" | "fallback";
};

export type DeliveryRates = {
  leatherAmounts: Record<Currency, LeatherDeliveryAmounts>;
  /** Converted US$20 copper freight, minor units, once per order. */
  copperFreight: Record<Currency, number>;
  source: "live" | "last-known" | "fallback";
};

function toDeliveryRates(
  rates: Record<Currency, number>,
  source: DeliveryRates["source"],
): DeliveryRates {
  return {
    leatherAmounts: leatherDeliveryAmounts(rates),
    copperFreight: copperFreightAmounts(rates),
    source,
  };
}

let lastKnown: Record<Currency, number> | null = null;

function sane(rate: unknown): rate is number {
  return typeof rate === "number" && Number.isFinite(rate) && rate > 0.2 && rate < 5;
}

export async function getDeliveryRates(): Promise<DeliveryRates> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error(`FX ${res.status}`);
    const body = (await res.json()) as { result?: string; rates?: Record<string, unknown> };
    const r = body.rates ?? {};
    if (body.result !== "success" || !sane(r.CAD) || !sane(r.AUD) || !sane(r.EUR) || !sane(r.GBP)) {
      throw new Error("FX payload not usable");
    }
    lastKnown = { USD: 1, CAD: r.CAD, AUD: r.AUD, EUR: r.EUR, GBP: r.GBP };
    return toDeliveryRates(lastKnown, "live");
  } catch {
    if (lastKnown) return toDeliveryRates(lastKnown, "last-known");
    return toDeliveryRates(LEATHER_FALLBACK_RATES_PER_USD, "fallback");
  }
}

/** Leather-only view, kept for existing callers. */
export async function getLeatherDeliveryRates(): Promise<LeatherDeliveryRates> {
  const rates = await getDeliveryRates();
  return { amounts: rates.leatherAmounts, source: rates.source };
}
