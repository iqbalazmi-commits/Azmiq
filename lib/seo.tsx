import { SITE, UK_DELIVERY, absoluteUrl } from "./site";
import { minorUnitExponent } from "./money";
import type { CatalogueProduct } from "./data";
import type { Review } from "@/db/schema";

/* ===========================================================================
   STRUCTURED DATA

   Google will only show price, availability and stars in a result if the
   Product markup is complete and matches the visible page. Two rules are
   enforced here: prices are emitted as decimal strings from the same integer
   the page renders, and aggregateRating is omitted entirely when there are no
   published reviews - an empty rating object is a manual-action risk, not a
   neutral one.
   =========================================================================== */

function decimal(minor: number, currency: string): string {
  const exponent = minorUnitExponent(currency);
  return (minor / 10 ** exponent).toFixed(exponent);
}

/** The shipping zones as the product page passes them in: the same rows the
    checkout charges from. */
export type ShippingZoneForSeo = {
  countries: string[];
  rates: {
    currency: string;
    amount: number;
    freeOver: number | null;
    minDeliveryDays: number | null;
    maxDeliveryDays: number | null;
  }[];
};

/* Google wants delivery time split into handling (packing) and transit.
   For GB the published promise is free delivery in 10-14 calendar days
   (UK_DELIVERY), so handling is 0 and transit is the full 10-14, matching
   the Merchant feed and the visible page. Other zones keep the database
   range, with the first one to three days counted as handling. */
const HANDLING_MIN = 1;
const HANDLING_MAX = 3;

function gbShippingDetails(currency: string) {
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: "0.00", currency },
    shippingDestination: [{ "@type": "DefinedRegion", addressCountry: "GB" }],
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 0, unitCode: "DAY" },
      transitTime: {
        "@type": "QuantitativeValue",
        minValue: UK_DELIVERY.minDays,
        maxValue: UK_DELIVERY.maxDays,
        unitCode: "DAY",
      },
    },
  };
}

function shippingDetails(zones: ShippingZoneForSeo[], price: number, currency: string) {
  const details = zones.flatMap((zone) => {
    // The rest-of-world zone has no country list Google could use.
    let countries = zone.countries.filter((c) => /^[A-Z]{2}$/.test(c));
    const rate = zone.rates.find((r) => r.currency === currency);
    if (countries.length === 0 || !rate) return [];
    const gbDetail = countries.includes("GB") ? [gbShippingDetails(currency)] : [];
    countries = countries.filter((c) => c !== "GB");
    if (countries.length === 0) return gbDetail;
    const free = rate.freeOver !== null && price >= rate.freeOver;
    const min = rate.minDeliveryDays ?? 7;
    const max = rate.maxDeliveryDays ?? 11;
    return [
      ...gbDetail,
      {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: free ? "0" : decimal(rate.amount, currency),
          currency,
        },
        shippingDestination: countries.map((addressCountry) => ({
          "@type": "DefinedRegion",
          addressCountry,
        })),
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: { "@type": "QuantitativeValue", minValue: HANDLING_MIN, maxValue: HANDLING_MAX, unitCode: "DAY" },
          transitTime: {
            "@type": "QuantitativeValue",
            minValue: Math.max(0, min - HANDLING_MIN),
            maxValue: Math.max(0, max - HANDLING_MAX),
            unitCode: "DAY",
          },
        },
      },
    ];
  });
  // Always state the GB offer, even if the shipping tables have no GB row,
  // so structured data never contradicts the free-UK-delivery promise.
  const hasGb = details.some((d) =>
    (Array.isArray(d.shippingDestination) ? d.shippingDestination : [d.shippingDestination]).some(
      (dest) => dest.addressCountry === "GB",
    ),
  );
  return hasGb ? details : [gbShippingDetails(currency), ...details];
}

export function productJsonLd(
  product: CatalogueProduct,
  reviews: Review[],
  shippingZones: ShippingZoneForSeo[] = [],
) {
  const url = `${SITE.url}/products/${product.slug}`;
  const currency = product.from.currency;

  const offers = product.variants.map((variant) => ({
    "@type": "Offer",
    url: `${url}?variant=${variant.id}`,
    sku: variant.sku,
    price: decimal(variant.price.amount, variant.price.currency),
    priceCurrency: variant.price.currency,
    availability: variant.available
      ? "https://schema.org/InStock"
      : "https://schema.org/OutOfStock",
    itemCondition: "https://schema.org/NewCondition",
    validFrom: product.createdAt.toISOString().slice(0, 10),
    priceValidUntil: new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10),
    seller: { "@type": "Organization", name: SITE.name },
    shippingDetails: shippingDetails(shippingZones, variant.price.amount, variant.price.currency),
    // Must match the returns policy page: 14 days, free return postage in the
    // UK. A mismatch between this and the visible policy is what Merchant
    // Center flags.
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "GB",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 14,
      returnMethod: "https://schema.org/ReturnByMail",
      returnFees: "https://schema.org/FreeReturn",
    },
  }));

  const published = reviews.filter((r) => r.status === "published");
  const average =
    published.length > 0
      ? published.reduce((sum, r) => sum + r.rating, 0) / published.length
      : null;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": url,
    name: product.title,
    description: product.summary || product.description.slice(0, 300),
    sku: product.variants[0]?.sku,
    url,
    image: product.images.map((i) => absoluteUrl(i.url)),
    brand: { "@type": "Brand", name: SITE.name },
    material: product.material,
    ...(product.capacityMl
      ? { additionalProperty: [{ "@type": "PropertyValue", name: "Capacity", value: `${product.capacityMl}ml` }] }
      : {}),
    offers:
      offers.length === 1
        ? offers[0]
        : {
            "@type": "AggregateOffer",
            priceCurrency: currency,
            lowPrice: decimal(Math.min(...product.variants.map((v) => v.price.amount)), currency),
            highPrice: decimal(Math.max(...product.variants.map((v) => v.price.amount)), currency),
            offerCount: offers.length,
            // Aggregate availability so AI shopping/search surfaces can tell
            // at a glance whether any variant can be bought.
            availability: product.variants.some((v) => v.available)
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            offers,
          },
    ...(average !== null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: average.toFixed(1),
            reviewCount: published.length,
            bestRating: 5,
            worstRating: 1,
          },
          review: published.slice(0, 8).map((r) => ({
            "@type": "Review",
            author: { "@type": "Person", name: r.authorName },
            datePublished: (r.publishedAt ?? r.createdAt).toISOString().slice(0, 10),
            reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
            name: r.title ?? undefined,
            reviewBody: r.body,
          })),
        }
      : {}),
  };
}

export function faqJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

export function breadcrumbJsonLd(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: `${SITE.url}${crumb.path}`,
    })),
  };
}

export function organisationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE.url}#organisation`,
    name: SITE.name,
    url: SITE.url,
    description: SITE.description,
    email: SITE.email,
    telephone: SITE.phone,
    slogan: SITE.tagline,
    logo: `${SITE.url}/brand/azmiq-logo.png`,
    sameAs: [SITE.social.instagram, SITE.social.facebook],
    address: { "@type": "PostalAddress", addressCountry: "GB" },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: SITE.email,
      telephone: SITE.phone,
      areaServed: "GB",
      availableLanguage: "English",
    },
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE.url}#website`,
    url: SITE.url,
    name: SITE.name,
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}/search?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export function itemListJsonLd(products: CatalogueProduct[], listName: string) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: listName,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${SITE.url}/products/${product.slug}`,
      name: product.title,
    })),
  };
}

/** JSON-LD is injected as a script tag, so the payload is escaped to prevent a
    product description containing "</script>" from breaking out of it. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
