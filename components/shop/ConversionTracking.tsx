"use client";

import { useEffect } from "react";
import { readConsentFromDocument } from "@/lib/consent";
import { whenReady } from "@/lib/analytics";

/* PURCHASE CONVERSIONS (browser side)

   Rendered ONLY for an order that is actually paid - a bank transfer awaiting
   payment must never report a conversion.

   - Google Ads: the purchase conversion, when an Ads ID and label are set.
   - Meta: a Purchase event through the pixel. Its event id is
     "order-<number>", the same id the server sends through the Conversions API
     (lib/analytics-server.ts), so when both arrive Meta keeps one sale.

   Both are marketing measurement, so both need marketing consent. Guarded
   per order and per platform, so refreshing the confirmation page cannot
   report the same sale again. */

function firstTime(key: string): boolean {
  try {
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
  } catch {
    // Private mode can refuse storage. Reporting once more is better than
    // never reporting at all, so carry on.
  }
  return true;
}

export function ConversionTracking({
  transactionId,
  value,
  currency,
}: {
  transactionId: string;
  value: number;
  currency: string;
}) {
  useEffect(() => {
    if (!readConsentFromDocument()?.marketing) return;

    const adsId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
    const label = process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL;
    if (adsId && label && firstTime("azmiq:conversion:" + transactionId)) {
      whenReady("gtag", (gtag) =>
        gtag("event", "conversion", {
          send_to: adsId + "/" + label,
          transaction_id: transactionId,
          value,
          currency,
        }),
      );
    }

    if (firstTime("azmiq:meta-purchase:" + transactionId)) {
      whenReady("fbq", (fbq) =>
        fbq(
          "track",
          "Purchase",
          { value, currency, content_type: "product", order_id: transactionId },
          { eventID: "order-" + transactionId },
        ),
      );
    }
  }, [transactionId, value, currency]);

  return null;
}
