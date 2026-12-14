import { NextResponse } from "next/server";
import { getCatalogue } from "@/lib/data";

/* The catalogue for the header's live search, fetched by the browser the
   first time someone opens search. It is the same public data the /search
   page already ships.

   Rendered on request, not at build: builds share the production database
   with the live site and every build-time query is a risk (see db/index.ts).
   The CDN keeps a copy for 10 minutes, so the database is asked rarely. */
export const dynamic = "force-dynamic";

export async function GET() {
  const products = await getCatalogue("GBP");
  return NextResponse.json(products, {
    headers: {
      "cache-control": "public, max-age=60, s-maxage=600, stale-while-revalidate=3600",
    },
  });
}
