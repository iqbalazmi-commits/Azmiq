/* First-touch order attribution: UTM tags, external referrer and landing
   page, captured only after marketing consent and saved on the order so the
   admin can see where a sale came from. No IP, fingerprint or click IDs. */
export type Attribution = {
  utmSource?: string; utmMedium?: string; utmCampaign?: string;
  utmTerm?: string; utmContent?: string;
  referrer?: string; landingPage?: string; capturedAt?: string;
};
const clean = (v: unknown, max = 200) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined;
export function sanitizeAttribution(input: unknown): Attribution | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;
  const a: Attribution = {
    utmSource: clean(o.utmSource, 100), utmMedium: clean(o.utmMedium, 100),
    utmCampaign: clean(o.utmCampaign, 150), utmTerm: clean(o.utmTerm, 150),
    utmContent: clean(o.utmContent, 150), referrer: clean(o.referrer, 300),
    landingPage: clean(o.landingPage, 300), capturedAt: clean(o.capturedAt, 40),
  };
  return Object.values(a).some(Boolean) ? a : null;
}
export function attributionLabel(a: Attribution | null | undefined): string {
  if (!a) return "Direct / unknown";
  const parts = [a.utmSource, a.utmMedium, a.utmCampaign].filter(Boolean);
  if (parts.length) return parts.join(" / ");
  if (a.referrer) { try { return new URL(a.referrer).hostname; } catch { return a.referrer; } }
  return "Direct / unknown";
}
export const ATTRIBUTION_KEY = "azmiq_attribution";
export function readAttribution(): Attribution | null {
  try { return sanitizeAttribution(JSON.parse(localStorage.getItem(ATTRIBUTION_KEY) ?? "null")); }
  catch { return null; }
}
