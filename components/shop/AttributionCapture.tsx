"use client";

import { useEffect } from "react";
import { CONSENT_EVENT, readConsentFromDocument, type ConsentState } from "@/lib/consent";
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_MAX_AGE,
  attributionFromSearch,
  parseAttributionCookie,
  type Attribution,
} from "@/lib/attribution";

/* ===========================================================================
   AD ATTRIBUTION (browser side)

   The tags on an ad link are only in the address bar of the first page. This
   reads them once, on landing, and keeps them in memory for the visit, so the
   checkout can tell the server where the order came from - for everyone, with
   nothing stored on the device.

   With marketing consent, and only then, two cookies are written:
   - azmiq_attr: the campaign labels, so a sale on a later visit still counts.
   - _fbc: Meta's own click cookie, built from fbclid. The pixel reads fbclid
     from the address bar itself, but only if it is loaded on that very page.
     A visitor who accepts the banner on their second page would otherwise lose
     the ad click entirely, and Meta could not credit the sale to the ad.

   Withdrawing marketing consent deletes both.
   =========================================================================== */

let sessionAttribution: Attribution | null = null;
let sessionFbclid: string | null = null;

/** What the checkout sends with the order: this visit's tags, else the saved
    ones (which only exist with consent). */
export function getAttribution(): Attribution | null {
  if (sessionAttribution) return sessionAttribution;
  if (typeof document === "undefined") return null;
  const match = document.cookie.split("; ").find((c) => c.startsWith(`${ATTRIBUTION_COOKIE}=`));
  return parseAttributionCookie(match?.slice(ATTRIBUTION_COOKIE.length + 1));
}

function readCookie(name: string): string | null {
  const match = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
  return match ? match.slice(name.length + 1) : null;
}

/* Meta's pixel keeps its cookies on the main domain (.azmiq.com) so they are
   shared with www. A browser refuses a domain like .netlify.app on a preview
   site, so fall back to this host only if the first write did not stick. */
function writeCookie(name: string, value: string, maxAge: number) {
  const secure = location.protocol === "https:" ? "; secure" : "";
  const base = `${name}=${value}; path=/; max-age=${maxAge}; samesite=lax${secure}`;
  const parts = location.hostname.split(".");
  const isIp = /^\d+$/.test(parts[parts.length - 1] ?? "");
  if (parts.length >= 2 && !isIp) {
    document.cookie = `${base}; domain=.${parts.slice(-2).join(".")}`;
    if (readCookie(name) === value) return;
  }
  document.cookie = base;
}

function deleteCookie(name: string) {
  const parts = location.hostname.split(".");
  document.cookie = `${name}=; path=/; max-age=0`;
  if (parts.length >= 2) document.cookie = `${name}=; path=/; max-age=0; domain=.${parts.slice(-2).join(".")}`;
}

function persist(consent: ConsentState | null) {
  if (!consent?.marketing) return;
  if (sessionAttribution) {
    writeCookie(ATTRIBUTION_COOKIE, encodeURIComponent(JSON.stringify(sessionAttribution)), ATTRIBUTION_MAX_AGE);
  }
  // Meta's documented format: fb.<subdomain index>.<creation time ms>.<fbclid>.
  // Left alone if it already holds this click, so the original time is kept.
  if (sessionFbclid && !readCookie("_fbc")?.endsWith("." + sessionFbclid)) {
    writeCookie("_fbc", `fb.1.${Date.now()}.${sessionFbclid}`, 60 * 60 * 24 * 90);
  }
}

export function AttributionCapture() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const landed = attributionFromSearch(params);
    if (landed) {
      sessionAttribution = landed;
      sessionFbclid = params.get("fbclid")?.slice(0, 500) || null;
    }
    persist(readConsentFromDocument());

    const onChange = (event: Event) => {
      const consent = (event as CustomEvent<ConsentState>).detail;
      if (consent?.marketing) {
        persist(consent);
      } else {
        deleteCookie(ATTRIBUTION_COOKIE);
        deleteCookie("_fbc");
      }
    };
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);

  return null;
}
