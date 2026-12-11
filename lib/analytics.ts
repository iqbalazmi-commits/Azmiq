/* ===========================================================================
   FUNNEL ANALYTICS (client)

   GA4 ecommerce event names, so the standard reports work without remapping:
   view_item -> add_to_cart -> begin_checkout -> purchase.

   `purchase` is deliberately NOT sent from here. It is sent server-side from
   the Stripe webhook, because a browser event can be lost to an ad blocker, a
   closed tab, or a declined cookie banner - and revenue you cannot see is
   worse than revenue attributed slightly late.
   =========================================================================== */

import { readConsentFromDocument } from "./consent";

type Item = {
  item_id: string;
  item_name: string;
  item_variant?: string;
  item_category?: string;
  price: number;      // major units, as GA4 expects
  quantity?: number;
};

type Payload = {
  currency: string;
  value: number;      // major units
  items: Item[];
  [key: string]: unknown;
};

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    _learnq?: unknown[];
  }
}

/* Meta names for the same moments. Purchase is not sent from here: the browser
   Purchase fires once from the order confirmation page (ConversionTracking),
   and the server sends the same sale through the Conversions API when a
   META_CAPI_TOKEN is set. Both use event id "order-<number>", so Meta merges
   them into one sale instead of counting it twice. */
const META_EVENT: Record<string, string | undefined> = {
  view_item: "ViewContent",
  add_to_cart: "AddToCart",
  begin_checkout: "InitiateCheckout",
};

function canTrack(): boolean {
  return typeof window !== "undefined" && !!readConsentFromDocument()?.analytics;
}

/* Advertising measurement follows MARKETING consent, not analytics. A visitor
   can accept one and refuse the other, and the pixel must respect that. */
function canMarket(): boolean {
  return typeof window !== "undefined" && !!readConsentFromDocument()?.marketing;
}

/* The tags are injected by AnalyticsScripts only after consent is read, and on
   a first page load that happens AFTER the page's own effects have run. Without
   waiting, the product view on the very page an ad lands on fires before fbq or
   gtag exists and is silently lost. Poll briefly (up to ~10s), then give up. */
export function whenReady<K extends "gtag" | "fbq">(
  name: K,
  send: (fn: (...args: unknown[]) => void) => void,
  tries = 40,
): void {
  if (typeof window === "undefined") return;
  const fn = window[name];
  if (fn) {
    send(fn);
    return;
  }
  if (tries <= 0) return;
  setTimeout(() => whenReady(name, send, tries - 1), 250);
}

export function toMajorUnits(minor: number, exponent = 2): number {
  return Number((minor / 10 ** exponent).toFixed(exponent));
}

export function track(event: "view_item" | "add_to_cart" | "begin_checkout" | "view_cart" | "select_item", payload: Payload) {
  if (canTrack()) whenReady("gtag", (gtag) => gtag("event", event, payload));

  const metaEvent = META_EVENT[event];
  if (metaEvent && canMarket()) {
    const data = {
      currency: payload.currency,
      value: payload.value,
      content_type: "product",
      content_ids: payload.items.map((i) => i.item_id),
      contents: payload.items.map((i) => ({
        id: i.item_id,
        quantity: i.quantity ?? 1,
        item_price: i.price,
      })),
    };
    whenReady("fbq", (fbq) => fbq("track", metaEvent, data));
  }
}

/** Klaviyo's equivalents, for flows like abandoned browse and abandoned cart.
    Gated on marketing consent separately from analytics. */
export function trackKlaviyo(event: string, properties: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  if (!readConsentFromDocument()?.marketing) return;
  window._learnq = window._learnq || [];
  window._learnq.push(["track", event, properties]);
}
