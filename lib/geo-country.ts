import { COUNTRIES } from "./currency";

/* ===========================================================================
   VISITOR COUNTRY FROM EDGE GEO HEADERS

   Netlify sends the visitor's approximate location on every request as the
   `x-nf-geo` header: base64-encoded JSON shaped like
   {"city":"...","country":{"code":"US","name":"United States"},...}.
   Vercel (`x-vercel-ip-country`) and Cloudflare (`cf-ipcountry`) send the
   bare ISO country code instead, so those are read as fallbacks - that also
   makes the behaviour testable locally with a plain header.

   Only countries the shop actually ships to (COUNTRIES) are accepted. That
   list drives the checkout destination select, so an unlisted code must
   never land in the country cookie; unlisted visitors keep today's
   behaviour (GBP display, GB checkout default) until they choose otherwise.
   =========================================================================== */

const SHIPPING_COUNTRIES = new Set(COUNTRIES.map((c) => c.code));

function acceptedCountry(value: string | null | undefined): string | null {
  if (!value) return null;
  const code = value.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) && SHIPPING_COUNTRIES.has(code) ? code : null;
}

function countryFromNetlifyGeo(header: string | null): string | null {
  if (!header) return null;
  for (const candidate of [header, safeBase64Decode(header)]) {
    if (!candidate) continue;
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (parsed && typeof parsed === "object" && "country" in parsed) {
        const country = (parsed as { country?: unknown }).country;
        if (country && typeof country === "object" && "code" in country) {
          const code = (country as { code?: unknown }).code;
          if (typeof code === "string") return acceptedCountry(code);
        }
      }
    } catch {
      // Not JSON in this form; try the next decoding.
    }
  }
  return null;
}

function safeBase64Decode(value: string): string | null {
  try {
    return atob(value);
  } catch {
    return null;
  }
}

/** ISO country code for this request, or null when geo is absent/unlisted. */
export function visitorCountry(headers: Headers): string | null {
  return (
    countryFromNetlifyGeo(headers.get("x-nf-geo")) ??
    acceptedCountry(headers.get("x-vercel-ip-country")) ??
    acceptedCountry(headers.get("cf-ipcountry"))
  );
}
