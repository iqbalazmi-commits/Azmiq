import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/shop/Breadcrumbs";
import { Suspense } from "react";
import { CollectionView, CollectionViewFromUrl } from "@/components/shop/CollectionView";
import Link from "next/link";
import { JsonLd, breadcrumbJsonLd, faqJsonLd, itemListJsonLd } from "@/lib/seo";
import { COLLECTION_SEO } from "@/lib/seo-content";
import { filterAndSort, getCatalogue, getCategories, getCategoryBySlug } from "@/lib/data";
import { SITE } from "@/lib/site";
import { resolveRedirect } from "@/lib/redirects";

export const revalidate = 3600;

type Params = { slug: string };

/** Every collection is prerendered at build time; there are only a handful. */
export async function generateStaticParams() {
  const categories = await getCategories();
  return [{ slug: "all" }, ...categories.map((c) => ({ slug: c.slug }))];
}

async function resolveCategory(slug: string) {
  if (slug === "all") {
    return {
      slug: "all",
      title: "Everything",
      subtitle: "The complete collection",
      description:
        "Every piece we make, in 100% pure copper and sustainably sourced acacia. Handcrafted, food-grade and fairly priced.",
    };
  }
  return getCategoryBySlug(slug);
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const category = await resolveCategory(slug);
  if (!category) return {};

  const seo = COLLECTION_SEO[slug];
  return {
    title: seo?.title ?? category.title,
    description: seo?.description ?? category.description ?? SITE.description,
    // Canonical points at the unfiltered collection: filtered permutations must
    // not compete with each other, or with the collection, in the index.
    alternates: { canonical: `/collections/${slug}` },
    openGraph: {
      title: `${seo?.title ?? category.title} | ${SITE.name}`,
      description: seo?.description ?? category.description ?? SITE.description,
      url: `${SITE.url}/collections/${slug}`,
    },
  };
}

export default async function CollectionPage({ params }: { params: Promise<Params> }) {
  // No searchParams and no cookies: this page is rendered once per collection
  // and served from cache. Filters and sort are applied in the browser.
  const { slug } = await params;
  const category = await resolveCategory(slug);
  if (!category) {
    // A renamed or retired collection still has to honour its redirect. This
    // route matches /collections/anything, so the catch-all never sees it and
    // an old Shopify collection URL would 404 without this.
    const redirect = await resolveRedirect(`/collections/${slug}`);
    if (redirect) permanentRedirect(redirect.toPath);
    notFound();
  }

  const all = await getCatalogue();
  const inCategory = filterAndSort(all, { category: slug }, "featured");

  const seo = COLLECTION_SEO[slug];
  const basePath = `/collections/${slug}`;
  const trail = [
    { name: "Home", path: "/" },
    { name: seo?.heading ?? category.title, path: basePath },
  ];

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(trail)} />
      <JsonLd data={itemListJsonLd(inCategory, seo?.heading ?? category.title)} />
      {seo && seo.faqs.length > 0 ? <JsonLd data={faqJsonLd(seo.faqs)} /> : null}

      <div className="container-page pb-28 pt-6 md:pt-12">
        <Breadcrumbs trail={trail} />

        <header className="mt-6 max-w-2xl md:mt-10">
          <h1 className="font-serif text-4xl leading-[1.05] tracking-tightest text-ink md:text-5xl">
            {seo?.heading ?? category.title}
          </h1>
          {category.subtitle ? (
            <p className="mt-3 text-lg text-ink-muted">{category.subtitle}</p>
          ) : null}
          {seo ? (
            seo.intro.map((paragraph) => (
              <p key={paragraph.slice(0, 40)} className="mt-6 leading-relaxed text-ink-muted">
                {paragraph}
              </p>
            ))
          ) : category.description ? (
            <p className="mt-6 leading-relaxed text-ink-muted">{category.description}</p>
          ) : null}
          <hr className="rule-accent mt-9" />
        </header>

        {/* The fallback is the unfiltered grid, so the cached HTML - what
            crawlers and no-JS visitors get - is the full collection. */}
        <Suspense
          fallback={
            <CollectionView products={inCategory} slug={slug} query="" />
          }
        >
          <CollectionViewFromUrl products={inCategory} slug={slug} />
        </Suspense>

        {seo && (seo.faqs.length > 0 || seo.links.length > 0) ? (
          <section className="mt-24 max-w-2xl">
            {seo.faqs.length > 0 ? (
              <>
                <h2 className="font-serif text-3xl text-ink">Questions, answered</h2>
                <hr className="rule-accent mt-6" />
                <div className="mt-8 flex flex-col gap-8">
                  {seo.faqs.map((faq) => (
                    <div key={faq.question}>
                      <h3 className="font-serif text-xl text-ink">{faq.question}</h3>
                      <p className="mt-2 leading-relaxed text-ink-muted">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
            {seo.links.length > 0 ? (
              <nav aria-label="Related pages" className="mt-12">
                <h2 className="font-serif text-2xl text-ink">Keep exploring</h2>
                <ul className="mt-4 flex flex-col gap-2.5">
                  {seo.links.map((link) => (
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
              </nav>
            ) : null}
          </section>
        ) : null}
      </div>
    </>
  );
}
