/* ===========================================================================
   WHERE AN ORDER CAME FROM

   An ad link carries two kinds of tag:
   - utm_source / utm_medium / utm_campaign / utm_content / utm_term, which we
     add to each ad's URL in Ads Manager, and
   - fbclid, which Meta adds to every ad click by itself.

   The order keeps only the campaign labels and a yes/no for "the visit started
   from a Meta ad click". The fbclid value itself is an identifier, so it only
   ever goes into Meta's own _fbc cookie, and only with marketing consent
   (components/shop/AttributionCapture.tsx).

   Shared by the browser and the server, so nothing here touches the database.
   =========================================================================== */

/** Marketing cookie. Keeps the campaign a visitor arrived from for 30 days, so
    a sale on a later visit still counts. Only written with marketing consent. */
export const ATTRIBUTION_COOKIE = "azmiq_attr";
export const ATTRIBUTION_MAX_AGE = 60 * 60 * 24 * 30;

export type Attribution = {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  /** The visit started from a click on a Meta (Facebook/Instagram) ad. */
  metaClick?: boolean;
  /** When the visitor landed, ISO time. */
  landedAt?: string;
};

const UTM_KEYS = {
  utm_source: "utmSource",
  utm_medium: "utmMedium",
  utm_campaign: "utmCampaign",
  utm_content: "utmContent",
  utm_term: "utmTerm",
} as const;

const clean = (value: string | null | undefined) => {
  const trimmed = value?.trim().slice(0, 150);
  return trimmed ? trimmed : undefined;
};

/** Reads the tags off a landing URL. Null when the link carried none. */
export function attributionFromSearch(params: URLSearchParams): Attribution | null {
  const result: Attribution = {};
  for (const [param, key] of Object.entries(UTM_KEYS)) {
    const value = clean(params.get(param));
    if (value) result[key] = value;
  }
  if (params.get("fbclid")) result.metaClick = true;
  if (Object.keys(result).length === 0) return null;
  result.landedAt = new Date().toISOString();
  return result;
}

/** Accepts only the known fields, trimmed, so a hand-edited cookie or request
    body cannot put anything else on an order. */
export function sanitizeAttribution(input: unknown): Attribution | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const result: Attribution = {};
  for (const key of Object.values(UTM_KEYS)) {
    const value = typeof raw[key] === "string" ? clean(raw[key] as string) : undefined;
    if (value) result[key] = value;
  }
  if (raw.metaClick === true) result.metaClick = true;
  if (Object.keys(result).length === 0) return null;
  if (typeof raw.landedAt === "string" && !Number.isNaN(Date.parse(raw.landedAt))) {
    result.landedAt = new Date(raw.landedAt).toISOString();
  }
  return result;
}

export function parseAttributionCookie(raw: string | undefined | null): Attribution | null {
  if (!raw) return null;
  try {
    return sanitizeAttribution(JSON.parse(decodeURIComponent(raw)));
  } catch {
    return null;
  }
}

const META_SOURCES = /^(facebook|fb|instagram|ig|meta|an|messenger)$/i;

/** True when the order came from a Facebook or Instagram ad. */
export function isMetaAd(attribution: Attribution | null | undefined): boolean {
  if (!attribution) return false;
  return Boolean(attribution.metaClick || (attribution.utmSource && META_SOURCES.test(attribution.utmSource)));
}

/** One line for the admin: "Meta ad · AZMIQ UK | Copper Bottles | SALES". */
export function describeAttribution(attribution: Attribution | null | undefined): string {
  if (!attribution) return "Not recorded";
  const where = isMetaAd(attribution)
    ? "Meta ad (Facebook/Instagram)"
    : [attribution.utmSource, attribution.utmMedium].filter(Boolean).join(" / ") || "Tagged link";
  return [where, attribution.utmCampaign].filter(Boolean).join(" · ");
}
