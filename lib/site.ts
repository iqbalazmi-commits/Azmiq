export const SITE = {
  name: "AZMIQ",
  tagline: "drink well, live well",
  description:
    "Handcrafted 100% pure copper water bottles, jugs and Ayurvedic sets, and genuine leather jackets. Free UK delivery and 14-day returns.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "en_GB",
  email: "shop@azmiq.com",
  /** E.164 for tel: links and structured data. */
  phone: "+447741856782",
  phoneDisplay: "+44 7741 856782",
  country: "GB",
  /** Meta (Facebook/Instagram) pixel, dataset "AzmiqUK Master Pixel 01".
      A pixel ID is public - it is printed in every page that loads it - so it
      lives here rather than only in the host's settings, where it was never
      set and the pixel silently stayed off. The env var still overrides it. */
  metaPixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID || "1940011779975138",
  social: {
    instagram: "https://www.instagram.com/azmiquk",
    facebook: "https://www.facebook.com/azmiquk",
  },
} as const;

/** Azmi-confirmed UK delivery promise, used in the Merchant feed,
    structured data and visible product/basket/checkout wording so they
    cannot drift apart. */
export const UK_DELIVERY = {
  label: "Free UK delivery · 10–14 calendar days",
  minDays: 10,
  maxDays: 14,
} as const;

/** Absolute URL for a site path, leaving already-absolute external URLs untouched. */
export function absoluteUrl(pathOrUrl: string): string {
  return /^https?:\/\//i.test(pathOrUrl) ? pathOrUrl : `${SITE.url}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

export const SOCIAL_LINKS = [
  { label: "Instagram", href: SITE.social.instagram },
  { label: "Facebook", href: SITE.social.facebook },
] as const;

export const NAV = [
  { title: "Home", href: "/" },
  { title: "Leather", href: "/collections/leather-jackets" },
  { title: "Copperware", href: "/collections/copper-water-bottles" },
  { title: "Jugs & Pitchers", href: "/collections/copper-jugs-pitchers" },
  { title: "Kitchen", href: "/collections/kitchen-utensils" },
  { title: "Shoes", href: "/collections/shoes" },
  { title: "Toys", href: "/collections/toys" },
  { title: "Gifts", href: "/collections/wellness-gift-sets" },
] as const;

export const FOOTER_LINKS = {
  shop: [
    { title: "All products", href: "/collections/all" },
    { title: "Water bottles", href: "/collections/copper-water-bottles" },
    { title: "Jugs & pitchers", href: "/collections/copper-jugs-pitchers" },
    { title: "Wellness gift sets", href: "/collections/wellness-gift-sets" },
    { title: "Leather jackets", href: "/collections/leather-jackets" },
    { title: "Kitchen utensils", href: "/collections/kitchen-utensils" },
    { title: "Kolhapuri shoes", href: "/collections/shoes" },
    { title: "Toys", href: "/collections/toys" },
  ],
  help: [
    { title: "Shipping", href: "/policies/shipping" },
    { title: "Returns & refunds", href: "/policies/refunds" },
    { title: "Start a return", href: "/returns" },
    { title: "Copper care guide", href: "/copper-care" },
    { title: "Track your order", href: "/account/orders" },
  ],
  about: [
    { title: "Our story", href: "/about" },
    { title: "Tamra jal guide", href: "/ayurveda" },
    { title: "Copper care guide", href: "/copper-care" },
    { title: "Fair pricing", href: "/fair-pricing" },
    { title: "Contact", href: "/contact" },
  ],
  legal: [
    { title: "Privacy", href: "/policies/privacy" },
    { title: "Terms", href: "/policies/terms" },
    { title: "Cookies", href: "/policies/cookies" },
    { title: "Accessibility", href: "/accessibility" },
  ],
} as const;
