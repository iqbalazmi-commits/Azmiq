"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { CONSENT_EVENT, readConsentFromDocument } from "@/lib/consent";
import { trackFirstParty } from "@/lib/analytics";

/* Sends one page_view per navigation, only after analytics consent. A
   visitor who accepts on the landing page is counted for that page too;
   one who declines (or has not chosen) sends nothing at all. */
export function FirstPartyAnalytics() {
  const pathname = usePathname();
  const sentFor = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    const send = () => {
      if (!readConsentFromDocument()?.analytics) return;
      if (sentFor.current === pathname) return;
      sentFor.current = pathname;
      trackFirstParty("page_view");
    };
    send();
    window.addEventListener(CONSENT_EVENT, send);
    return () => window.removeEventListener(CONSENT_EVENT, send);
  }, [pathname]);

  return null;
}
