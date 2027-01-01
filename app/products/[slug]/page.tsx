import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { Leaf, PackageCheck, RotateCcw, Truck } from "lucide-react";
import { Breadcrumbs } from "@/components/shop/Breadcrumbs";
import { Gallery } from "@/components/shop/Gallery";
import { View3D } from "@/components/shop/View3D";
import { product3dFor } from "@/lib/product-3d";
import { PatinaSlider } from "@/components/shop/PatinaSlider";
import { patinaFor } from "@/lib/patina";
import { isLacqueredOutside } from "@/lib/copper-finish";
import { sizeGuideFor } from "@/lib/size-guides";
import { PurchasePanel } from "@/components/shop/PurchasePanel";
import { ProductCard } from "@/components/shop/ProductCard";
import { ReviewList, ReviewSummary } from "@/components/shop/ReviewList";
import { ReviewForm } from "@/components/shop/ReviewForm";
import { Rating } from "@/components/ui/Rating";
import { JsonLd, breadcrumbJsonLd, productJsonLd } from "@/lib/seo";
import { getCatalogue, getProductBySlug, getPublishedReviews, relatedProducts } from "@/lib/data";
import { resolveRedirect } from "@/lib/redirects";
import { getShippingZones } from "@/lib/shipping";
import { DeliveryPromise } from "@/components/shop/DeliveryPromise";
import { SITE } from "@/lib/site";
import { COPPER_BOTTLE_LINKS, LEATHER_LINKS, PRODUCT_SEO } from "@/lib/seo-content";

export const revalidate = 3600;

type Params = { slug: string };

/* Product pages are NOT built during the deploy: each is made on its first
   visit and then served from cache for an hour (ISR). Building them all at
   deploy time asks the production database for many pages at once while the
   live site is using it too; that failed the builds of 30 Nov - 11 Dec and
   the deploy of 14 Dec 2026. Do not turn this back on without testing a
   deploy against the production database. */
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};

  const seo = PRODUCT_SEO[slug];
  return {
    title: seo?.title ?? product.seoTitle ?? product.title,
    description: seo?.description ?? product.seoDescription ?? product.summary,
    alternates: { canonical: `/products/${slug}` },
    openGraph: {
      type: "website",
      title: seo?.title ?? product.title,
      description: seo?.description ?? product.summary,
      url: `${SITE.url}/products/${slug}`,
      images: product.images[0] ? [{ url: product.images[0].url }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  // No cookies are read on this page, so it is rendered once and served from
  // cache. Prices are switched to the visitor's currency in the browser.
  const product = await getProductBySlug(slug);

  if (!product) {
    // A renamed product lands here first, so an old link is redirected rather
    // than 404ing on its way to the catch-all.
    const redirect = await resolveRedirect(`/products/${slug}`);
    if (redirect) permanentRedirect(redirect.toPath);
    notFound();
  }

  const [reviews, all, shippingZones] = await Promise.all([
    getPublishedReviews(product.id),
    getCatalogue(),
    getShippingZones(),
  ]);
  const related = relatedProducts(all, product);

  const isShoes = product.categorySlugs.includes("shoes");
  const isToy = product.categorySlugs.includes("toys");
  // Wooden kitchen tools: not copper, so no capacity, leak-proof or copper care.
  const isKitchen = product.categorySlugs.includes("kitchen-utensils");
  const model3d = product3dFor(product.slug);
  const patina = patinaFor(product.slug);
  const lacquered = isLacqueredOutside(product);
  const isApparel = isShoes || product.categorySlugs.some((s) => s.startsWith("leather"));
  const isCopper =
    !isApparel &&
    !isToy &&
    !isKitchen &&
    (product.categorySlugs.some((s) => s.startsWith("copper")) ||
      /copper/i.test(product.material ?? "") ||
      /copper/i.test(product.title));
  // Shoe options read "Natural · UK 8"; the spec table lists each size once.
  const sizeList = [...new Set(product.variants.map((v) => v.title.split(" · ").pop()))].join(", ");
  // A leather piece whose only "size" is Standard (a card holder, a wallet) is
  // an accessory: no fit, lining or size rows, just its colours.
  const sizeOf = (title: string) => (title.split(" / ").pop() ?? title).split(" · ").pop()!.trim();
  const isLeatherAccessory =
    isApparel && !isShoes && product.variants.every((v) => sizeOf(v.title).toLowerCase() === "standard");
  const colourList = [
    ...new Set(
      product.variants
        .filter((v) => v.title.includes(" / "))
        .map((v) => {
          const c = v.title.split(" / ")[0].trim();
          return c.charAt(0).toUpperCase() + c.slice(1);
        }),
    ),
  ].join(", ");

  const sizeGuide = sizeGuideFor(product);
  // The size chart (and how to measure, for women's) close the gallery, so
  // they are there before the size choice as well as in the size-guide dialog.
  const galleryImages = sizeGuide
    ? [
        ...product.images,
        { ...sizeGuide.chartImage, kind: "size-guide", colour: null },
        ...(sizeGuide.measureImage
          ? [{ ...sizeGuide.measureImage, kind: "size-guide", colour: null }]
          : []),
      ]
    : product.images;
  const apparelSizes = [
    ...new Set(product.variants.map((v) => sizeOf(v.title))),
  ].join(", ");

  const primaryCategory = product.categorySlugs[0];
  const categoryTitle = primaryCategory
    ? primaryCategory.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : "Shop";

  const trail = [
    { name: "Home", path: "/" },
    ...(primaryCategory ? [{ name: categoryTitle, path: `/collections/${primaryCategory}` }] : []),
    { name: product.title, path: `/products/${product.slug}` },
  ];

  return (
    <>
      <JsonLd data={productJsonLd(product, reviews, shippingZones)} />
      <JsonLd data={breadcrumbJsonLd(trail)} />

      <div className="container-page pt-6 md:pt-10">
        <Breadcrumbs trail={trail} />
      </div>

      {/* ------------------------------------------------- BUY BOX */}
      <div className="container-page grid grid-cols-1 gap-10 pb-24 pt-6 md:gap-12 md:pt-8 lg:grid-cols-2 lg:gap-20">
        <div>
          <Gallery images={galleryImages} title={product.title} initialColour={openingColour(product)} />
          {model3d ? <View3D model={model3d} title={product.title} /> : null}
        </div>

        <div className="lg:pt-6">
          <p className="eyebrow">{product.finish}</p>
          <h1 className="mt-4 font-serif text-4xl leading-[1.05] tracking-tightest text-ink md:text-[3.25rem]">
            {product.title}
          </h1>
          {product.subtitle ? (
            <p className="mt-3 text-lg text-ink-muted">{product.subtitle}</p>
          ) : null}

          {product.rating ? (
            <Link href="#reviews" className="mt-4 inline-flex underline-offset-4 hover:underline">
              <Rating value={product.rating.average} count={product.rating.count} />
            </Link>
          ) : null}

          <hr className="rule-accent my-7" />

          <p className="mb-6 leading-relaxed text-ink-muted">{product.summary}</p>

          <PurchasePanel product={product} sizeGuide={sizeGuide} />

          {/* Reassurance, stated plainly and only once. */}
          <ul className="mt-8 grid gap-3 border-t border-border pt-7 text-sm sm:grid-cols-2">
            {(isToy
              ? [
                  { Icon: Truck, text: null },
                  { Icon: RotateCcw, text: "14-day returns, free" },
                  { Icon: PackageCheck, text: "In stock, posted from the UK" },
                  { Icon: Leaf, text: "Small enough for a pocket" },
                ]
              : isKitchen
              ? [
                  { Icon: Truck, text: null },
                  { Icon: RotateCcw, text: "14-day returns, free" },
                  { Icon: PackageCheck, text: "Safe on non-stick pans" },
                  { Icon: Leaf, text: "Plastic-free packaging" },
                ]
              : isApparel
              ? [
                  { Icon: Truck, text: null },
                  { Icon: RotateCcw, text: "14-day returns, free" },
                  { Icon: PackageCheck, text: "Genuine leather" },
                  { Icon: Leaf, text: isShoes ? "Stitched by hand" : "Ships in a protective bag" },
                ]
              : [
                  { Icon: Truck, text: null },
                  { Icon: RotateCcw, text: "14-day returns, free" },
                  { Icon: PackageCheck, text: "Leak-proof, bag-tested" },
                  { Icon: Leaf, text: "Plastic-free packaging" },
                ]
).map(({ Icon, text }) => (
              <li key={text ?? "delivery"} className="flex items-center gap-2.5 text-ink-muted">
                <Icon size={17} className="shrink-0 text-ink-wellness" aria-hidden="true" />
                {text ?? (
                  <DeliveryPromise
                    copper={product.categorySlugs.some((slug) => slug.startsWith("copper"))}
                    leather={
                      isShoes || product.categorySlugs.some((slug) => slug.startsWith("leather"))
                    }
                  />
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ------------------------------------------------ DESCRIPTION */}
      <section className="bg-surface-sunken">
        <div className="container-page grid gap-16 py-24 md:py-32 lg:grid-cols-[1.1fr_1fr]">
          <div className="prose-editorial">
            <h2 className="font-serif text-2xl text-ink">About this piece</h2>
            <hr className="rule-accent my-5" />
            {product.description.split("\n\n").map((paragraph) => (
              <p key={paragraph.slice(0, 40)} className="mt-4 leading-relaxed text-ink-muted">
                {paragraph}
              </p>
            ))}
            {isCopper ? (
              <div className="mt-8 border border-border bg-surface p-5">
                <h3 className="font-serif text-xl text-ink">
                  IMPORTANT: COPPER USE &amp; SAFETY INFORMATION
                </h3>
                <p className="mt-4 leading-relaxed text-ink-muted">
                  Copper is an essential trace mineral required by the human body in small
                  amounts. However, excessive copper intake can be harmful.
                </p>
                <p className="mt-4 font-medium text-ink">
                  For responsible use of your AZMIQ Pure Copper Water Bottle:
                </p>
                <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-ink-muted">
                  <li>Intended for plain drinking water only.</li>
                  <li>
                    Avoid storing acidic beverages, fruit juices, lemon water or carbonated
                    drinks.
                  </li>
                  <li>Do not use for hot beverages.</li>
                  <li>
                    Avoid prolonged water storage unless the recommended storage conditions have
                    been validated for this product.
                  </li>
                  <li>
                    Do not use if you have Wilson&apos;s disease or a condition affecting copper
                    metabolism unless your healthcare professional confirms it is suitable.
                  </li>
                </ul>
                <p className="mt-4 leading-relaxed text-ink-muted">
                  Please use responsibly and consult your healthcare professional if you have
                  concerns about copper exposure.
                </p>
                <p className="mt-4 font-medium text-ink">
                  AZMIQ – Quality, Craftsmanship &amp; Responsible Use.
                </p>
              </div>
            ) : null}
          </div>

          <div>
            <h2 className="font-serif text-2xl text-ink">Specification</h2>
            <hr className="rule-accent my-5" />
            <dl className="divide-y divide-border border-y border-border">
              {(isToy
                ? [
                    ["Material", product.material],
                    ["Finish", product.finish],
                    ["Size", product.dimensions],
                    ["Weight", product.weightGrams ? `${product.weightGrams}g` : null],
                    ["Age", "Not suitable for children under 3 years"],
                  ]
                : isKitchen
                ? [
                    ["Material", product.material],
                    ["Finish", product.finish],
                    ["Dimensions", product.dimensions],
                    ["Weight", product.weightGrams ? `${product.weightGrams}g` : null],
                    ["Food safe", product.foodGrade ? "Yes" : null],
                    ["Made", product.handcrafted ? "Hand-finished" : null],
                  ]
                : isShoes
                ? [
                    ["Material", product.material],
                    ["Finish", product.finish],
                    ["Sizes", sizeList],
                    ["Weight", product.weightGrams ? `${product.weightGrams}g` : null],
                    ["Made", "Cut, stitched and braided by hand"],
                  ]
                : isLeatherAccessory
                ? [
                    ["Material", product.material],
                    ["Finish", product.finish],
                    ["Colours", colourList || null],
                    ["Dimensions", product.dimensions],
                    ["Weight", product.weightGrams ? `${product.weightGrams}g` : null],
                  ]
                : isApparel
                ? [
                    ["Material", product.material],
                    ["Finish", product.finish],
                    ["Colours", colourList || null],
                    ["Sizes", apparelSizes],
                    ["Weight", product.weightGrams ? `${product.weightGrams}g` : null],
                    ["Fit", "Tailored modern fit"],
                    ["Lining", "Fully lined"],
                    ["Made", "Cut and finished by hand"],
                  ]
                : [
                    ["Material", product.material],
                    ["Finish", product.finish],
                    ["Capacity", product.variants.map((v) => v.title).join(", ")],
                    ["Dimensions", product.dimensions],
                    ["Weight", product.weightGrams ? `${product.weightGrams}g` : null],
                    ["Leak-proof", product.leakProof ? "Yes, silicone-sealed cap" : "Open vessel"],
                    ["Outside finish", lacquered ? "Protective lacquer" : null],
                    [
                      "Food grade",
                      !product.foodGrade
                        ? null
                        : lacquered
                          ? "Yes, pure copper inside with no lining or coating"
                          : "Yes, unlined and unlacquered",
                    ],
                    ["Made", product.handcrafted ? "Handcrafted in small batches" : null],
                  ]
              )
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label as string} className="grid grid-cols-[9rem_1fr] gap-4 py-3.5 text-sm">
                    <dt className="text-ink-muted">{label}</dt>
                    <dd className="text-ink">{value}</dd>
                  </div>
                ))}
            </dl>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------- AYURVEDA */}
      {product.wellnessStory ? (
        <section className="bg-surface-inverse text-ink-inverse">
          <div className="container-page py-24 md:py-32">
            <div className="prose-editorial">
              <p className="eyebrow text-ink-on-inverse-muted">Ayurvedic wellness</p>
              <h2 className="mt-4 font-serif text-3xl leading-tight">Why copper</h2>
              <hr className="rule-accent my-7" />
              {product.wellnessStory.split("\n\n").map((paragraph) => (
                <p key={paragraph.slice(0, 40)} className="mt-4 leading-relaxed text-ink-inverse/85">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ------------------------------------------------ WATCH IT AGE */}
      {patina ? (
        <section className="container-page border-b border-border py-24 md:py-32">
          <PatinaSlider images={patina} title={product.title} />
        </section>
      ) : null}

      {/* ------------------------------------------------------ CARE */}
      {product.careInstructions ? (
        <section className="container-page py-24 md:py-32">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <p className="eyebrow">Looking after it</p>
              <h2 className="mt-3 font-serif text-3xl text-ink">
                {isToy ? "Toy care" : isKitchen ? "Wood care" : isApparel ? "Leather care" : "Copper care"}
              </h2>
              <hr className="rule-accent mt-6" />
            </div>
            <div className="prose-editorial">
              {product.careInstructions.split("\n\n").map((paragraph) => (
                <p key={paragraph.slice(0, 40)} className="mt-4 leading-relaxed text-ink-muted first:mt-0">
                  {paragraph}
                </p>
              ))}
              {!isApparel && !isToy && !isKitchen ? (
                <Link
                  href="/copper-care"
                  className="mt-6 inline-block text-sm text-ink-brand underline underline-offset-4"
                >
                  Read the full copper care guide
                </Link>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {/* --------------------------------------------------- REVIEWS */}
      <section id="reviews" className="border-t border-border bg-surface">
        <div className="container-page py-24 md:py-32">
          <p className="eyebrow">What customers say</p>
          <h2 className="mt-3 font-serif text-3xl text-ink">Reviews</h2>
          <hr className="rule-accent my-8" />

          <ReviewSummary reviews={reviews} />

          <div className="mt-10">
            <ReviewForm
              productId={product.id}
              productSlug={product.slug}
              defaultName=""
              defaultEmail=""
            />
          </div>

          <div className="mt-12">
            {reviews.length > 0 ? (
              <ReviewList reviews={reviews} />
            ) : (
              <p className="text-sm text-ink-muted">No reviews yet — be the first.</p>
            )}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------- GUIDE LINKS */}
      {product.categorySlugs.includes("copper-water-bottles") ||
      product.categorySlugs.some((s) => s.startsWith("leather")) ? (
        <section className="border-t border-border">
          <div className="container-page py-16 md:py-20">
            <h2 className="font-serif text-2xl text-ink">Before you decide</h2>
            <ul className="mt-6 flex flex-col gap-2.5">
              {(product.categorySlugs.includes("copper-water-bottles")
                ? COPPER_BOTTLE_LINKS
                : LEATHER_LINKS
              ).map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-ink-brand underline underline-offset-4"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* --------------------------------------------------- RELATED */}
      {related.length > 0 ? (
        <section className="container-page py-24 md:py-32">
          <h2 className="font-serif text-2xl text-ink">You might also like</h2>
          <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4 lg:gap-x-8">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

/** The colour of the option the buy box starts on (the first in stock), so
    the gallery opens on that colour's photos. Null when there are no colours. */
function openingColour(product: { variants: { title: string; available: boolean }[] }): string | null {
  const first = product.variants.find((v) => v.available) ?? product.variants[0];
  if (!first || product.variants.length < 2 || !product.variants.every((v) => v.title.includes(" / "))) return null;
  return first.title.split(" / ")[0];
}
