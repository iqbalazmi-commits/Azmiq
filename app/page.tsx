import Link from "next/link";
import dynamic from "next/dynamic";
import type { Metadata } from "next";
import { Globe, Sparkles, ShieldCheck, ArrowRight, PackageCheck, RotateCcw } from "lucide-react";
import { Media } from "@/components/ui/Media";
import { ButtonLink } from "@/components/ui/Button";
import { ProductCard } from "@/components/shop/ProductCard";
import { HeroCarousel, type HeroSlide } from "@/components/shop/HeroCarousel";
import { EdgeScrollRow } from "@/components/shop/EdgeScrollRow";
import { getCatalogue } from "@/lib/data";
import { SITE } from "@/lib/site";
import type { CatalogueProduct } from "@/lib/data";

// Below the fold: split its JS out of the homepage bundle. SSR stays on, so
// the first slide is still in the HTML and there is no layout shift.
const LeatherJacketCarousel = dynamic(() =>
  import("@/components/shop/LeatherJacketCarousel").then((m) => m.LeatherJacketCarousel),
);

export const metadata: Metadata = {
  // "absolute" skips the "| AZMIQ" template, which would repeat the brand.
  title: { absolute: "Pure Copper Water Bottles & Leather Jackets UK | AZMIQ" },
  description: SITE.description,
  alternates: { canonical: "/" },
};

export const revalidate = 3600;

type Tile = { label: string; slug: string; blurb: string };

/* The rotating hero band — a scene from each side of the range. */
const HERO_PICKS: { slug: string; kind?: string; alt: string }[] = [
  { slug: "pure-copper-water-bottle", alt: "A handcrafted copper water bottle styled with lemon and linen" },
  { slug: "womens-leather-jacket", kind: "gallery", alt: "A black leather trench coat against a concrete wall" },
  { slug: "womens-burgundy-leather-jacket", kind: "lifestyle", alt: "A burgundy leather trench in a wood-panelled boutique" },
  { slug: "mens-leather-jacket", kind: "gallery", alt: "A black leather café-racer jacket, laid flat" },
  { slug: "ayurvedic-copper-water-set", alt: "A copper jug, bottle and two tumblers" },
];

function heroSlides(products: CatalogueProduct[]): HeroSlide[] {
  return HERO_PICKS.flatMap(({ slug, kind, alt }) => {
    const p = products.find((x) => x.slug === slug);
    if (!p) return [];
    const img = (kind && p.images.find((i) => i.kind === kind)) || p.images[0];
    return img ? [{ src: img.url, alt, width: img.width, height: img.height }] : [];
  });
}

const BENTO: Tile[] = [
  { label: "Leather", slug: "leather-jackets", blurb: "Jackets and a leather trench" },
  { label: "Copperware", slug: "copper-water-bottles", blurb: "Pure copper, hand-hammered" },
  { label: "Kitchen", slug: "kitchen-utensils", blurb: "Sustainable acacia wood" },
  { label: "Gifts", slug: "wellness-gift-sets", blurb: "Matched sets, ready to give" },
];

function tileImage(products: CatalogueProduct[], slug: string) {
  // Leather tile: front view of the men's café-racer hero, never a
  // back/lifestyle shot picked from whichever product sorts first.
  if (slug === "leather-jackets") {
    const hero = products.find((x) => x.slug === "mens-leather-jacket");
    if (hero?.images[0]) return hero.images[0];
  }
  const p = products.find((x) => x.categorySlugs.includes(slug));
  const img = p?.images.find((i) => i.kind === "lifestyle") ?? p?.images[0];
  return img ?? null;
}

export default async function HomePage() {
  // Rendered once in GBP and cached; prices switch to the visitor's currency
  // in the browser. Reading cookies here would make this page run per visit.
  const products = await getCatalogue();
  // Homepage rows are teasers, not the catalogue: cap each one so the HTML
  // and image count stay bounded as the catalogue grows (88 <img> tags and a
  // 367 KB document before this cap). Full ranges live on collection pages,
  // linked from each row.
  const ROW_LIMIT = 8;
  const featured = products.filter((p) => p.featured);
  const carousel = (featured.length >= 4 ? featured : products).slice(0, ROW_LIMIT);
  const copper = products
    .filter((p) => p.categorySlugs.some((s) => s.includes("copper")))
    .slice(0, ROW_LIMIT);
  // Leather carousel: jackets/coats for men and women only — never bags,
  // wallets or other leather goods that may join the catalogue later.
  const leather = products
    .filter((p) => {
      const text = `${p.slug} ${p.title}`.toLowerCase();
      const inLeatherJackets = p.categorySlugs.includes("leather-jackets");
      const isJacket = /(jacket|trench|coat)/.test(text);
      const isMensOrWomens = /(^|[-\s])(mens|men|womens|women)([-\s]|$)/.test(text);
      return inLeatherJackets && isJacket && isMensOrWomens;
    })
    .sort((a, b) => {
      const rank = (p: CatalogueProduct) => (/womens|women/.test(`${p.slug} ${p.title}`.toLowerCase()) ? 1 : 0);
      return rank(a) - rank(b);
    });
  // Hero leather slides: men's and women's leather jackets only, cycling
  // in the hero image area itself; copper hero slides stay first.
  // Hero rotation only: two men's and two women's jackets. Every jacket in
  // the catalogue used to be a hero slide, and stacked hero images all sit
  // in the viewport, so the browser downloaded all of them up front.
  const isWomens = (p: CatalogueProduct) => /womens|women/.test(`${p.slug} ${p.title}`.toLowerCase());
  const heroLeather = [
    ...leather.filter((p) => !isWomens(p)).slice(0, 2),
    ...leather.filter(isWomens).slice(0, 2),
  ];
  const leatherHeroSlides = heroLeather.flatMap((p) => {
    const img = p.images[0];
    return img ? [{ src: img.url, alt: p.title, width: img.width, height: img.height }] : [];
  });
  const copperHeroSlides = heroSlides(products).filter((s) => /copper/i.test(s.alt));
  const slides = [...copperHeroSlides, ...leatherHeroSlides].filter(
    (slide, i, all) => all.findIndex((x) => x.src === slide.src) === i,
  );

  return (
    <>
      {/* ============================================================= HERO */}
      <section className="isolate grid overflow-hidden bg-black md:min-h-[78svh] md:grid-cols-[minmax(20rem,44%)_56%] xl:min-h-[84svh] xl:grid-cols-[42%_58%]">
        {/* Text lives entirely on the black panel — never over the product
            photo — so white wording stays readable on every slide. */}
        <div className="relative z-10 flex items-center bg-black px-5 py-10 sm:px-8 md:py-16 md:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] md:pr-8 lg:py-20">
          <div className="max-w-xl">
            <p className="eyebrow text-ink-inverse">Hot selling &middot; Modern luxury &middot; Artisanal craft</p>
            <hr className="rule-accent mt-4 sm:mt-5" />
            <h1 className="mt-5 font-serif text-[2.15rem] leading-[1.08] tracking-tightest text-ink-inverse sm:mt-6 sm:text-[2.7rem] md:text-[2.85rem] lg:text-[3.4rem] xl:text-[3.7rem]">
              Hand-hammered copper.
              <br />
              Lightweight lambskin.
            </h1>
            <p className="mt-5 max-w-md leading-relaxed text-ink-inverse/90 sm:mt-6">
              Pure copper drinkware and soft lambskin leather, made by artisans. Free UK delivery in 10–14 calendar days.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4 sm:mt-9">
              <ButtonLink
                href="/collections/copper-water-bottles"
                size="lg"
                variant="secondary-inverse"
                className="bg-white text-black hover:bg-white/85"
              >
                Shop copper
              </ButtonLink>
              <Link
                href="/collections/leather-jackets"
                className="group inline-flex items-center gap-1.5 text-sm font-medium text-ink-inverse underline decoration-[color-mix(in_srgb,var(--color-accent-gold)_70%,transparent)] decoration-1 underline-offset-[6px] transition hover:decoration-2"
              >
                Shop leather
                <ArrowRight
                  size={15}
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:translate-x-0.5"
                />
              </Link>
            </div>
          </div>
        </div>

        {/* Carousel occupies its own column: full product visible
            (object-contain in HeroCarousel), dark gradient only at the
            seam with the black panel. Stacked below the text on mobile. */}
        <div className="relative min-h-[46svh] bg-[radial-gradient(circle_at_50%_42%,#3a2a1e_0%,#171310_58%,#0b0b0b_100%)] md:min-h-full">
          <HeroCarousel slides={slides} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-[5] hidden w-20 bg-gradient-to-r from-black via-black/35 to-transparent md:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-12 bg-gradient-to-b from-black to-transparent md:hidden"
          />
        </div>
      </section>

      {/* A short, early reassurance line makes the delivery promise visible
          before a shopper starts comparing the catalogue. */}
      <section aria-label="Shopping reassurance" className="border-b border-border bg-surface">
        <div className="container-page grid gap-3 py-4 text-sm text-ink-muted sm:grid-cols-3 sm:gap-6">
          {[
            { Icon: PackageCheck, text: "Tracked worldwide shipping" },
            { Icon: RotateCcw, text: "14-day returns" },
            { Icon: ShieldCheck, text: "Free UK delivery" },
          ].map(({ Icon, text }) => (
            <p key={text} className="flex items-center justify-center gap-2 sm:justify-start">
              <Icon size={16} className="text-ink-wellness" aria-hidden="true" />
              {text}
            </p>
          ))}
        </div>
      </section>

      {/* ==================================================== CATEGORY BENTO */}
      <section className="container-page py-24 md:py-32">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow text-ink-muted">Browse</p>
            <hr className="rule-accent mt-4" />
            <h2 className="mt-5 font-serif text-3xl tracking-tightest text-ink md:text-4xl">
              Shop by category
            </h2>
          </div>
          <Link
            href="/collections/all"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-brand underline decoration-1 underline-offset-[6px] hover:decoration-2"
          >
            View all
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-12 grid gap-5 md:auto-rows-[minmax(190px,1fr)] md:grid-cols-3 lg:auto-rows-[minmax(228px,1fr)]">
          {BENTO.map((tile, i) => {
            const img = tileImage(products, tile.slug);
            return (
              <Link
                key={tile.slug}
                href={`/collections/${tile.slug}`}
                className={
                  "group relative isolate flex items-end overflow-hidden rounded-lg bg-surface-raised " +
                  (i === 0
                    ? "min-h-[280px] md:col-span-2 md:row-span-2"
                    : i === 3
                      ? // The fourth tile runs the full width under the others,
                        // so the grid closes neatly instead of leaving one
                        // tile alone on its own row.
                        "min-h-[220px] md:col-span-3 md:min-h-[240px]"
                      : "min-h-[220px]")
                }
              >
                {img ? (
                  <Media
                    src={img.url}
                    alt=""
                    width={img.width}
                    height={img.height}
                    sizes={
                      i === 0
                        ? "(min-width: 1280px) 52rem, (min-width: 768px) 64vw, 100vw"
                        : i === 3
                          ? "(min-width: 1280px) 80rem, (min-width: 768px) 96vw, 100vw"
                          : "(min-width: 1280px) 26rem, (min-width: 768px) 32vw, 100vw"
                    }
                    aspect="none"
                    className="absolute inset-0 -z-10 h-full"
                    imgClassName={
                      tile.slug === "leather-jackets"
                        ? "object-contain object-center bg-[#171310] transition-transform duration-[900ms] ease-out-soft group-hover:scale-[1.02]"
                        : "object-cover transition-transform duration-[900ms] ease-out-soft group-hover:scale-[1.04]"
                    }
                  />
                ) : null}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 bg-gradient-to-t from-[rgb(24_24_27/0.68)] via-[rgb(24_24_27/0.12)] to-transparent"
                />
                <div className="p-7 text-ink-inverse">
                  <span aria-hidden="true" className="block h-px w-8 bg-accent-gold" />
                  <p className="mt-3 text-2xs uppercase tracking-widest text-ink-inverse/80">
                    {tile.blurb}
                  </p>
                  <h3 className="mt-1.5 flex items-center gap-2 font-serif text-2xl tracking-tight">
                    {tile.label}
                    <ArrowRight
                      size={18}
                      aria-hidden="true"
                      className="-translate-x-1 text-ink-gold opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-100"
                    />
                  </h3>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ================================================= FEATURED CAROUSEL */}
      <section className="bg-surface-sunken py-24 md:py-32">
        <div className="container-page flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow text-ink-muted">The edit</p>
            <hr className="rule-accent mt-4" />
            <h2 className="mt-5 font-serif text-3xl tracking-tightest text-ink md:text-4xl">
              Best sellers & featured
            </h2>
          </div>
          <p className="text-sm text-ink-muted">Swipe to explore &rarr;</p>
        </div>

        <EdgeScrollRow className="scroll-x mt-12 gap-7 px-5 pb-3 md:px-8 [scroll-padding-left:2rem]" label="Featured products">
          {carousel.map((product) => (
            <div key={product.id} className="w-[16rem] sm:w-[18.5rem]">
              <ProductCard product={product} hoverImage={false} sizes="(min-width: 640px) 18.5rem, 16rem" />
            </div>
          ))}
          <Link
            href="/collections/all"
            className="group flex w-[16rem] shrink-0 flex-col items-center justify-center gap-4 rounded-lg border border-border bg-surface text-center transition-colors hover:border-border-strong sm:w-[18.5rem]"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-pill bg-accent text-ink-on-brand transition-transform duration-300 group-hover:scale-105">
              <ArrowRight size={20} aria-hidden="true" />
            </span>
            <span className="text-sm font-medium text-ink">Shop everything</span>
          </Link>
        </EdgeScrollRow>
      </section>

      {/* ========================================================= EDITORIAL */}
      <section className="bg-surface-inverse text-ink-inverse">
        <div className="container-page grid items-center gap-16 py-28 md:py-36 lg:grid-cols-[1fr_1.05fr]">
          <div className="max-w-lg">
            <p className="eyebrow eyebrow-gold">New &mdash; the leather line</p>
            <hr className="rule-gold mt-5" />
            <h2 className="mt-7 font-serif text-3xl leading-[1.1] tracking-tightest md:text-5xl">
              Genuine leather,
              <br />
              the same standard
            </h2>
            <p className="mt-7 max-w-md leading-relaxed text-ink-inverse/85">
              Genuine leather outerwear in clean, modern cuts &mdash; a café-racer jacket for men,
              and belted double-breasted trenches for women in black and deep burgundy. Soft lambskin leather — very lightweight, with a soft full lining and tailored fit. Five sizes, S to XXL.
            </p>
            <ButtonLink href="/collections/leather-jackets" variant="secondary-inverse" className="mt-10">
              Shop leather jackets
            </ButtonLink>
          </div>
          {/* Drifts gently as the page scrolls (ScrollEffects). */}
          <div data-parallax="0.06">
            <LeatherJacketCarousel
              slides={leather.slice(0, 6).flatMap((p) => {
                const img = p.images[0];
                return img ? [{ src: img.url, alt: p.title, label: p.title, href: `/products/${p.slug}` }] : [];
              })}
            />
          </div>
        </div>
      </section>


      {/* COPPER COLLECTION */}
      {copper.length ? (<section className="bg-surface-sunken py-24"><div className="container-page"><p className="eyebrow text-ink-muted">Copper collection</p><h2 className="mt-5 font-serif text-3xl text-ink md:text-4xl">Hand-hammered, pure copper</h2></div><EdgeScrollRow className="scroll-x mt-12 gap-7 px-5 pb-3 md:px-8" label="Copper collection">{copper.map((product)=>(<div key={product.id} className="w-[16rem] sm:w-[18.5rem]"><ProductCard product={product} hoverImage={false} sizes="(min-width: 640px) 18.5rem, 16rem" /></div>))}<Link href="/collections/copper-water-bottles" className="group flex w-[16rem] shrink-0 flex-col items-center justify-center gap-4 rounded-lg border border-border bg-surface text-center transition-colors hover:border-border-strong sm:w-[18.5rem]"><span className="flex h-12 w-12 items-center justify-center rounded-pill bg-accent text-ink-on-brand transition-transform duration-300 group-hover:scale-105"><ArrowRight size={20} aria-hidden="true" /></span><span className="text-sm font-medium text-ink">Shop all copper</span></Link></EdgeScrollRow></section>) : null}

      {/* LEATHER COLLECTION */}
      {leather.length ? (<section className="py-24"><div className="container-page"><p className="eyebrow text-ink-muted">Men&rsquo;s &amp; women&rsquo;s leather jackets</p><h2 className="mt-5 font-serif text-3xl text-ink md:text-4xl">Lambskin jackets, very lightweight</h2></div><EdgeScrollRow className="scroll-x mt-12 gap-7 px-5 pb-3 md:px-8" label="Men's and women's leather jackets">{leather.slice(0, ROW_LIMIT).map((product)=>(<div key={product.id} className="w-[16rem] sm:w-[18.5rem]"><ProductCard product={product} hoverImage={false} sizes="(min-width: 640px) 18.5rem, 16rem" /></div>))}<Link href="/collections/leather-jackets" className="group flex w-[16rem] shrink-0 flex-col items-center justify-center gap-4 rounded-lg border border-border bg-surface text-center transition-colors hover:border-border-strong sm:w-[18.5rem]"><span className="flex h-12 w-12 items-center justify-center rounded-pill bg-accent text-ink-on-brand transition-transform duration-300 group-hover:scale-105"><ArrowRight size={20} aria-hidden="true" /></span><span className="text-sm font-medium text-ink">Shop all leather jackets</span></Link></EdgeScrollRow></section>) : null}

      {/* REVIEWS / FAQ */}
      <section className="container-page py-24">
        <p className="eyebrow text-ink-muted">Why AZMIQ</p>
        <h2 className="mt-5 font-serif text-3xl text-ink md:text-4xl">Made properly, delivered free in the UK</h2>
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          <div className="rounded-lg bg-surface-sunken p-7"><p aria-label="5 star rating">★★★★★</p><p className="mt-3 leading-relaxed text-ink-muted">Beautiful quality, carefully made and packaged — the kind of piece you keep, not replace.</p></div>
          <div className="space-y-5 text-ink-muted">
            <p><strong className="text-ink">How long is UK delivery?</strong><br/>Free UK delivery in 10–14 calendar days, tracked.</p>
            <p><strong className="text-ink">Is the jacket heavy?</strong><br/>No — it is lambskin leather, chosen to feel soft and very lightweight.</p>
            <p><strong className="text-ink">Can I return it?</strong><br/>Yes, 14-day returns.</p>
          </div>
        </div>
      </section>

      {/* STICKY MOBILE CTA */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 p-3 backdrop-blur md:hidden">
        <ButtonLink href="/collections/all" size="lg" className="w-full">Shop now — free UK delivery</ButtonLink>
      </div>

      {/* ======================================================= VALUE PROPS */}
      <section className="border-t border-border bg-surface">
        <div className="container-page grid gap-x-10 gap-y-12 py-20 sm:grid-cols-3 md:py-24">
          {[
            {
              Icon: Globe,
              title: "Shipped worldwide",
              body: "Free across the UK, with tracked delivery worldwide. Duties shown before you pay.",
            },
            {
              Icon: Sparkles,
              title: "Made properly",
              body: "100% pure copper, lightweight lambskin leather, sustainable acacia. No shortcuts.",
            },
            {
              Icon: ShieldCheck,
              title: "Secure checkout",
              body: "Card, Apple Pay and Google Pay. Card details never touch our servers.",
            },
          ].map(({ Icon, title, body }) => (
            <div key={title} className="flex flex-col items-start">
              <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-surface-sunken text-[var(--color-accent-gold-deep)] ring-1 ring-[color-mix(in_srgb,var(--color-accent-gold)_35%,transparent)]">
                <Icon size={20} aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-serif text-lg tracking-tight text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
