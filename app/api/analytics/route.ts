import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import * as t from "@/db/schema";
import { CONSENT_COOKIE, parseConsent } from "@/lib/consent";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* First-party funnel events for the admin Visits dashboard.

   Consent is checked again here from the cookie, so a forged request from
   a browser that declined (or never chose) stores nothing. No IP address
   or user agent is stored; the user agent is only read to drop obvious
   bots. The session id is hashed with the London date, so the same tab
   counts as one visit today and cannot be recognised tomorrow. */

const EVENTS = new Set(["page_view", "view_item", "add_to_cart", "begin_checkout"]);
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime/i;

const clean = (v: unknown, max: number) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;

export async function POST(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  const raw = cookie
    .split("; ")
    .find((c) => c.startsWith(`${CONSENT_COOKIE}=`))
    ?.slice(CONSENT_COOKIE.length + 1);
  if (!parseConsent(raw)?.analytics) {
    return new NextResponse(null, { status: 204 });
  }
  if (BOT.test(request.headers.get("user-agent") ?? "")) {
    return new NextResponse(null, { status: 204 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const event = clean(body.event, 30);
  const session = clean(body.session, 100);
  let path = clean(body.path, 300);
  if (!event || !EVENTS.has(event) || !session || !path) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  path = path.split("?")[0].split("#")[0];
  if (!path.startsWith("/") || path.startsWith("/admin") || path.startsWith("/api")) {
    return new NextResponse(null, { status: 204 });
  }

  const londonDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
  const sessionHash = createHash("sha256").update(`${londonDate}:${session}`).digest("hex");
  const valueMinor =
    typeof body.valueMinor === "number" && Number.isFinite(body.valueMinor)
      ? Math.max(0, Math.min(10_000_000, Math.round(body.valueMinor)))
      : null;

  await db.insert(t.analyticsEvents).values({
    event,
    sessionHash,
    path,
    productTitle: clean(body.productTitle, 200),
    source: clean(body.source, 100),
    valueMinor,
    currency: clean(body.currency, 3)?.toUpperCase() ?? null,
  });

  return new NextResponse(null, { status: 204 });
}
