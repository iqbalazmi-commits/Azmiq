import { NextResponse } from "next/server";
import { sendYesterdaySummary } from "@/lib/daily-summary";
import { refuseUnlessCron } from "@/lib/cron-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/* Triggered each morning by Vercel Cron (vercel.json) or, on Netlify, by
   the scheduled function in netlify/functions/daily-summary.mjs. Sends
   yesterday's visits/orders/abandoned-carts summary to the shop inbox. */

export async function GET(request: Request) {
  const refused = refuseUnlessCron(request);
  if (refused) return refused;
  const result = await sendYesterdaySummary();
  console.log("[daily-summary]", result);
  return NextResponse.json({ ok: true, ...result });
}
