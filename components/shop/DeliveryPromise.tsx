"use client";

import { useCookie } from "@/lib/browser-state";
import { COUNTRY_COOKIE } from "@/lib/cookie-names";
import { countryName } from "@/lib/currency";

/** Country-aware delivery line. Static pages render the UK wording
    first, then this swaps in the visitor's own country after hydration. */
export function DeliveryPromise({ compact = false, leather = false, copper = false }: { compact?: boolean; leather?: boolean; copper?: boolean }) {
  const country = useCookie(COUNTRY_COOKIE)?.toUpperCase() ?? "GB";
  // UK wording is unchanged, byte for byte.
  if (country === "GB") {
    return compact ? <>Free UK delivery</> : <>Free UK delivery · 10–14 calendar days</>;
  }
  if (copper) {
    // Copper price stays as-is, only converted by currency; customer pays
    // freight at checkout, duty borne by the customer - stated upfront.
    return (
      <>
        Delivery calculated at checkout · 7–10 days. Import duty/taxes, if
        charged by your country, are payable by you
      </>
    );
  }
  if (leather && country === "US") {
    // USA only (Azmi, 1 Jan 2027): leather price includes import duty.
    return (
      <>
        Free delivery to USA · 7–10 days on leather over US$120. Import
        duty included — no duty surprise. 14-day returns; check the size
        guide before ordering
      </>
    );
  }
  if (leather) {
    // Small leather: free over the converted US$120 threshold, flat
    // converted US$15 freight below - exact amount in basket/checkout.
    return (
      <>
        Leather delivery to {countryName(country)} · 7–10 days — free over
        US$120 equivalent, flat freight below. Import duty/taxes, if charged
        by your country, are payable by you
      </>
    );
  }
  if (compact) {
    return <>Worldwide tracked delivery</>;
  }
  return (
    <>
      Tracked delivery to {countryName(country)} · 7–10 days
    </>
  );
}

export function useVisitorCountry(): string {
  return useCookie(COUNTRY_COOKIE)?.toUpperCase() ?? "GB";
}
