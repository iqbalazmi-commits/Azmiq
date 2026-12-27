"use client";
import { useEffect } from "react";
import { CONSENT_EVENT, readConsentFromDocument } from "@/lib/consent";
import { ATTRIBUTION_KEY, type Attribution } from "@/lib/attribution";
/* Stores first-touch UTM/referrer/landing for 30 days, only once marketing
   consent is given (including consent granted on the landing page itself). */
export function AttributionCapture() {
  useEffect(() => {
    const capture = () => {
      if (!readConsentFromDocument()?.marketing) return;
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
    window.addEventListener(CONSENT_EVENT, capture);
    return () => window.removeEventListener(CONSENT_EVENT, capture);
  }, []);
  return null;
}
