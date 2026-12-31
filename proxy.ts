import { NextResponse, type NextRequest } from "next/server";
import { COUNTRY_COOKIE, CURRENCY_COOKIE } from "./lib/cookie-names";
import { visitorCountry } from "./lib/geo-country";

/* ===========================================================================
   AUTO CURRENCY BY VISITOR COUNTRY

   Storefront pages are static and server-rendered in GBP; the browser swaps
   in the visitor's currency from cookies after hydration (lib/browser-state).
   Until now nothing set those cookies for a first-time visitor, so a shopper
   in the USA saw pounds until they found the currency switcher.

   This proxy closes that gap: on a first page view it reads the edge geo
   country (Netlify's x-nf-geo, see lib/geo-country) and stores it in the
   country cookie. Display currency then follows from the existing mapping
   (US -> USD, GB -> GBP, EU -> EUR, ...), and basket/checkout read the same
   cookie, so shown prices, charged currency and shipping destination agree.

   A manual choice always wins: if either cookie already exists - the
   switcher sets azmiq_currency, checkout sets azmiq_country - this does
   nothing and never overwrites it. The HTML itself is untouched, so static
   rendering, SEO and the product feeds are unaffected.
   =========================================================================== */

export function proxy(request: NextRequest) {
  const response = NextResponse.next();

  if (request.method !== "GET") return response;
  if (
    request.cookies.has(CURRENCY_COOKIE) ||
    request.cookies.has(COUNTRY_COOKIE)
  ) {
    return response;
  }

  const country = visitorCountry(request.headers);
  if (!country) return response;

  response.cookies.set(COUNTRY_COOKIE, country, {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
  return response;
}

export const config = {
  // Pages only: skip API routes, Next internals and anything with a file
  // extension (feed.xml, feed-meta.xml, sitemap.xml, images, ...).
  matcher: "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)",
};
