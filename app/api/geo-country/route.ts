import { NextResponse, type NextRequest } from "next/server";
import { visitorCountry } from "@/lib/geo-country";

/* Visitor country for auto-currency. Storefront pages are static and served
   from Netlify's durable cache, so the proxy in proxy.ts does not run for a
   cached page view and cannot set the country cookie there. This route runs
   as a function on every call, where Netlify's x-nf-geo header is present;
   the browser bootstrap (components/shop/GeoCurrency.tsx) calls it once on a
   first visit and stores the result in the azmiq_country cookie. */

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return NextResponse.json(
    { country: visitorCountry(request.headers) },
    { headers: { "cache-control": "private, no-store" } },
  );
}
