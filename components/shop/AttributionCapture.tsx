"use client";
import { useEffect } from "react";
import { CONSENT_EVENT, readConsentFromDocument, type ConsentState } from "@/lib/consent";
import { ATTRIBUTION_KEY, type Attribution } from "@/lib/attribution";
/* Stores first-touch UTM/referrer/landing for 30 days, only once marketing
   consent is given (including consent granted on the landing page itself).

   It also keeps Meta's ad click after a late "Accept": fbclid is only in the
   address bar of the landing page, and the pixel only reads it if it loads on
   that very page. So fbclid is held in memory for the visit (nothing stored),
   and with marketing consent - and only then - Meta's own _fbc cookie is
   written from it, so a buyer who accepts the banner on their second page is
   still linked to the ad. Withdrawing marketing consent deletes _fbc and the
   stored attribution. */

let sessionFbclid: string | null = null;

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

function persistFbc() {
  // Meta's documented format: fb.<subdomain index>.<creation time ms>.<fbclid>.
  // Left alone if it already holds this click, so the original time is kept.
  if (sessionFbclid && !readCookie("_fbc")?.endsWith("." + sessionFbclid)) {
    writeCookie("_fbc", `fb.1.${Date.now()}.${sessionFbclid}`, 60 * 60 * 24 * 90);
  }
}

export function AttributionCapture() {
  useEffect(() => {
    const fbclid = new URLSearchParams(location.search).get("fbclid");
    if (fbclid) sessionFbclid = fbclid.slice(0, 500);

    const capture = () => {
      if (!readConsentFromDocument()?.marketing) return;
      persistFbc();
      try {
        const existing = JSON.parse(localStorage.getItem(ATTRIBUTION_KEY) ?? "null") as Attribution | null;
        if (existing?.capturedAt && Date.now() - Date.parse(existing.capturedAt) < 30 * 864e5) return;
        const q = new URLSearchParams(location.search);
        const referrer = document.referrer && !document.referrer.includes(location.host)
          ? document.referrer : undefined;
        const a: Attribution = {
          utmSource: q.get("utm_source") ?? undefined,
          utmMedium: q.get("utm_medium") ?? undefined,
          utmCampaign: q.get("utm_campaign") ?? undefined,
          utmTerm: q.get("utm_term") ?? undefined,
          utmContent: q.get("utm_content") ?? undefined,
          referrer, landingPage: location.pathname, capturedAt: new Date().toISOString(),
        };
        localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(a));
      } catch { /* private mode: attribution is best-effort */ }
    };
    capture();
    const onChange = (event: Event) => {
      const consent = (event as CustomEvent<ConsentState>).detail;
      if (consent?.marketing) {
        capture();
      } else {
        deleteCookie("_fbc");
        try { localStorage.removeItem(ATTRIBUTION_KEY); } catch { /* best effort */ }
      }
    };
    window.addEventListener(CONSENT_EVENT, onChange);
    return () => window.removeEventListener(CONSENT_EVENT, onChange);
  }, []);
  return null;
}
