"use client";
import { useEffect } from "react";
import { readCookie, writeCookie } from "@/lib/browser-state";
import { COUNTRY_COOKIE, CURRENCY_COOKIE } from "@/lib/cookie-names";

/* First-visit auto-currency: if the visitor has no currency/country cookie
   yet, ask /api/geo-country where they are browsing from and store it in the
   country cookie. Display currency, basket and checkout already resolve
   from that cookie (US -> USD, GB -> GBP, EU -> EUR, ...), and writeCookie
   notifies subscribers so prices flip without a reload. A manual currency
   choice sets a cookie, so this never overwrites it. */

export function GeoCurrency() {
  useEffect(() => {
    if (readCookie(CURRENCY_COOKIE) || readCookie(COUNTRY_COOKIE)) return;
    let cancelled = false;
    fetch("/api/geo-country", { headers: { accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { country?: unknown } | null) => {
        if (cancelled || !data) return;
        // Re-check: the visitor may have picked a currency meanwhile.
        if (readCookie(CURRENCY_COOKIE) || readCookie(COUNTRY_COOKIE)) return;
        if (typeof data.country === "string" && /^[A-Z]{2}$/.test(data.country)) {
          writeCookie(COUNTRY_COOKIE, data.country);
        }
      })
      .catch(() => {
        // Geo is best-effort; GBP default stands.
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
