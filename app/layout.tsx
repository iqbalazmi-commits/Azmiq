import { HideInAdmin } from "@/components/shop/HideInAdmin";
import { ScrollEffects } from "@/components/shop/ScrollEffects";
import type { Metadata, Viewport } from "next";
import { Playfair_Display, Inter } from "next/font/google";
import "./globals.css";
import { SITE } from "@/lib/site";
import { JsonLd, organisationJsonLd, websiteJsonLd } from "@/lib/seo";
import { Header } from "@/components/shop/Header";
import { Footer } from "@/components/shop/Footer";
import { ConsentBanner } from "@/components/shop/ConsentBanner";
import { AnalyticsScripts } from "@/components/shop/AnalyticsScripts";
import { AttributionCapture } from "@/components/shop/AttributionCapture";
import { FirstPartyAnalytics } from "@/components/shop/FirstPartyAnalytics";
import { GeoCurrency } from "@/components/shop/GeoCurrency";

/* Fonts are self-hosted by next/font at build time. Two consequences worth
   naming: no request ever leaves the browser for Google, so the cookie banner
   has nothing to block here; and the fallback metrics below are generated to
   match, which is what holds CLS at zero while the face loads. */

const serif = Playfair_Display({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-playfair",
  weight: ["400", "500", "600", "700"],
  fallback: ["Iowan Old Style", "Palatino Linotype", "Georgia", "serif"],
  adjustFontFallback: true,
});

const sans = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
  fallback: ["ui-sans-serif", "system-ui", "Segoe UI", "Roboto", "sans-serif"],
  adjustFontFallback: true,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — Handcrafted Copper Drinkware`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    locale: SITE.locale,
    url: SITE.url,
    title: `${SITE.name} — drink well, live well`,
    description: SITE.description,
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  // Search Console asks for this tag to prove the domain is yours. Set
  // NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION and it appears; leave it blank and
  // nothing is rendered.
  verification: {
    google:
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
      "wi-1tEgkm-7WEkwayN4EV3oZWhSiit0vSl9r68l9AnY",
  },
  // Meta Business Settings > Brand safety > Domains gives a meta-tag code to
  // prove azmiq.com is yours. Set NEXT_PUBLIC_FACEBOOK_DOMAIN_VERIFICATION to
  // its content= value; blank renders nothing.
  other: process.env.NEXT_PUBLIC_FACEBOOK_DOMAIN_VERIFICATION
    ? { "facebook-domain-verification": process.env.NEXT_PUBLIC_FACEBOOK_DOMAIN_VERIFICATION }
    : undefined,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Pinch-zoom must never be disabled. WCAG 1.4.4.
  maximumScale: 5,
  themeColor: "#FFFFFF",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${serif.variable} ${sans.variable}`}>
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <HideInAdmin>
          <Header />
        </HideInAdmin>
        <main id="main" className="flex-1">
          {children}
        </main>
        <HideInAdmin>
          <Footer />
          <ConsentBanner />
          <ScrollEffects />
        </HideInAdmin>
        <GeoCurrency />
        <AnalyticsScripts />
        <AttributionCapture />
        <FirstPartyAnalytics />
        <JsonLd data={organisationJsonLd()} />
        <JsonLd data={websiteJsonLd()} />
      </body>
    </html>
  );
}
