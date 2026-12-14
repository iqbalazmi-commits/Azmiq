import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ExternalLink, Star, Trash2 } from "lucide-react";
import { db } from "@/db";
import * as t from "@/db/schema";
import { requireAdminPage } from "@/lib/admin";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { AddColourForm, AddVariantForm, SizedTypes, VariantEditor } from "@/components/admin/VariantEditor";
import { Media } from "@/components/ui/Media";
import { PhotoUploader } from "@/components/admin/PhotoUploader";
import { deleteProductImage, setMainProductImage, setProductStatus } from "@/lib/actions/admin";
import { deleteProduct } from "@/lib/actions/catalogue-admin";
import { ConfirmForm } from "@/components/admin/SectionForms";
import { PhotoColourSelect } from "@/components/admin/PhotoColourSelect";

export const metadata = { title: "Edit product" };
export const dynamic = "force-dynamic";

export default async function AdminProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  await requireAdminPage();
  const { id } = await params;
  const { created } = await searchParams;

  const [product, categories] = await Promise.all([
    db.query.products.findFirst({
      where: eq(t.products.id, id),
      with: {
        variants: { orderBy: [asc(t.variants.position)] },
        images: { orderBy: [asc(t.productImages.position)] },
        categories: true,
      },
    }),
    db
      .select({ id: t.categories.id, title: t.categories.title, slug: t.categories.slug })
      .from(t.categories)
      .orderBy(asc(t.categories.position), asc(t.categories.title)),
  ]);
  if (!product) notFound();

  // For the "add" forms: the usual price, and the sizes a new colour comes in.
  const suggestPrice = ((product.variants[0]?.priceGbp ?? 0) / 100).toFixed(2);
  const hasColours = product.variants.length > 0 && product.variants.every((v) => v.title.includes(" / "));
  // Clothes and shoes come in sizes: they get a name (colour) with its sizes
  // beneath, instead of one box holding "Black / M".
  const sectionSlugs = new Set(
    product.categories.map((pc) => categories.find((c) => c.id === pc.categoryId)?.slug),
  );
  // The names (colours) the product comes in, for tagging photos.
  const colourNames = [
    ...new Set(product.variants.filter((v) => v.title.includes(" / ")).map((v) => v.title.split(" / ")[0])),
  ];
  const isSized =
    sectionSlugs.has("leather-jackets") ||
    sectionSlugs.has("shoes") ||
    product.variants.some((v) => v.title.includes(" / "));
  const sizes = [
    ...new Set(product.variants.map((v) => (hasColours ? v.title.split(" / ").slice(1).join(" / ") : v.title))),
  ];

  return (
    <div className="max-w-5xl">
      <Link href="/admin/products" className="text-sm text-ink-brand underline underline-offset-4">
        ← All products
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-3xl text-ink">{product.title}</h1>
        <Link
          href={`/products/${product.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm text-ink-brand underline underline-offset-4"
        >
          View on the shop
          <ExternalLink size={14} aria-hidden="true" />
        </Link>
      </div>
      <hr className="rule-accent mt-6" />

      {product.status !== "active" ? (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-surface-raised p-5">
          <p className="text-sm text-ink">
            {created ? "Product created. " : null}
            <strong>This product is hidden from the shop.</strong>{" "}
            {product.images.length === 0
              ? "Add at least one photo below, then publish it."
              : "Publish it when you are happy with it."}
          </p>
          <form action={setProductStatus}>
            <input type="hidden" name="id" value={product.id} />
            <input type="hidden" name="status" value="active" />
            <button
              type="submit"
              disabled={product.images.length === 0}
              className="min-h-11 rounded-md bg-surface-brand px-5 text-sm font-medium text-ink-on-brand hover:bg-surface-brand-hover disabled:opacity-40"
            >
              Publish
            </button>
          </form>
        </div>
      ) : null}

      <section className="mt-8">
        <h2 className="font-serif text-xl text-ink">Photos</h2>
        <p className="mt-1 text-sm text-ink-muted">
          The first photo is used on product cards, in search and in Google. Use “Make main” to
          change it. Portrait photos (taller than wide) look best.
          {colourNames.length > 1
            ? " Under each photo, pick the colour it shows: when a customer picks that colour, the shop shows its photos. “All colours” photos show for every colour."
            : ""}
        </p>
        <ul className="mt-4 flex flex-wrap gap-4">
          {product.images.map((image, index) => (
            <li key={image.id} className="w-32">
              <Media
                src={image.url}
                alt={image.alt}
                width={200}
                height={250}
                sizes="128px"
                aspect="portrait"
                className="rounded-md border border-border"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {index === 0 ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-wellness">
                    <Star size={12} aria-hidden="true" />
                    Main
                  </span>
                ) : (
                  <form action={setMainProductImage}>
                    <input type="hidden" name="imageId" value={image.id} />
                    <button type="submit" className="min-h-9 rounded-md border border-border-control px-2 text-xs text-ink hover:border-ink">
                      Make main
                    </button>
                  </form>
                )}
                <form action={deleteProductImage}>
                  <input type="hidden" name="imageId" value={image.id} />
                  <button
                    type="submit"
                    aria-label={`Delete photo ${index + 1}`}
                    className="inline-flex min-h-9 items-center rounded-md border border-border-control px-2 text-xs text-danger hover:border-danger"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </form>
              </div>
              {colourNames.length > 1 ? (
                <PhotoColourSelect imageId={image.id} colour={image.colour} colours={colourNames} index={index} />
              ) : null}
            </li>
          ))}
        </ul>
        <PhotoUploader productId={product.id} />
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-xl text-ink">Types, price and stock</h2>
        <p className="mt-1 text-sm text-ink-muted">
          {isSized
            ? "Each name (like Black or Yellow) has its own sizes beneath it. Type the name once and press Save name; each size has its own price and stock."
            : "Each type is something a customer can choose, like a capacity or an option. Rename one by changing its name and pressing Save."}{" "}
          A “was” price must be higher than the price; the shop works out the saving from the two.
        </p>
        {isSized ? (
          <div className="mt-5">
            <SizedTypes
              productId={product.id}
              photos={product.images.map((i) => ({ id: i.id, url: i.url, colour: i.colour }))}
              variants={product.variants.map((v) => ({
                id: v.id,
                sku: v.sku,
                title: v.title,
                priceGbp: v.priceGbp,
                compareAtGbp: v.compareAtGbp,
                inventory: v.inventory,
              }))}
            />
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-3">
          {product.variants.map((variant, index) => (
            <VariantEditor
              key={variant.id}
              first={index === 0}
              last={index === product.variants.length - 1}
              only={product.variants.length === 1}
              variant={{
                id: variant.id,
                sku: variant.sku,
                title: variant.title,
                priceGbp: variant.priceGbp,
                compareAtGbp: variant.compareAtGbp,
                inventory: variant.inventory,
              }}
            />
          ))}
          </div>
        )}

        <div className="mt-5 grid gap-3 lg:grid-cols-1">
          {isSized ? null : (
          <details className="group rounded-2xl border border-dashed border-border-control bg-surface p-5 open:border-solid open:bg-surface-raised">
            <summary className="cursor-pointer list-none text-sm font-medium text-ink">
              + Add a type <span className="font-normal text-ink-muted">(a new size, colour or option)</span>
            </summary>
            <div className="mt-4">
              <AddVariantForm productId={product.id} suggestPrice={suggestPrice} />
            </div>
          </details>
          )}
          <details className="group rounded-2xl border border-dashed border-border-control bg-surface p-5 open:border-solid open:bg-surface-raised">
            <summary className="cursor-pointer list-none text-sm font-medium text-ink">
              + Add a new name (colour) in every size{" "}
              <span className="font-normal text-ink-muted">(e.g. a yellow version of this jacket)</span>
            </summary>
            <div className="mt-4">
              <AddColourForm productId={product.id} hasColours={hasColours} sizes={sizes} suggestPrice={suggestPrice} />
            </div>
          </details>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-xl text-ink">Details</h2>
        <ProductEditor
          categories={categories}
          product={{
            id: product.id,
            title: product.title,
            slug: product.slug,
            subtitle: product.subtitle ?? "",
            summary: product.summary,
            description: product.description,
            wellnessStory: product.wellnessStory ?? "",
            careInstructions: product.careInstructions ?? "",
            finish: product.finish ?? "",
            material: product.material,
            dimensions: product.dimensions ?? "",
            status: product.status,
            featured: product.featured,
            seoTitle: product.seoTitle ?? "",
            seoDescription: product.seoDescription ?? "",
            categoryIds: product.categories.map((pc) => pc.categoryId),
          }}
        />
      </section>

      <section className="mt-16 rounded-2xl border border-danger/40 p-6">
        <h2 className="font-serif text-xl text-ink">Delete this product</h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-muted">
          Removes it from the shop for good, with its photos and reviews. Past orders are not
          affected. To take it off the shop for a while instead, set its status to Draft above.
        </p>
        <ConfirmForm
          action={deleteProduct}
          message={`Delete “${product.title}” for good? This cannot be undone.`}
          className="mt-4 flex flex-wrap items-end gap-3"
        >
          <input type="hidden" name="id" value={product.id} />
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink-muted">Type DELETE to confirm</span>
            <input
              name="confirm"
              required
              pattern="[Dd][Ee][Ll][Ee][Tt][Ee]"
              autoComplete="off"
              className="h-11 w-48 rounded-lg border border-border-control bg-surface px-3 text-base text-ink"
            />
          </label>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-danger px-5 text-sm font-medium text-danger hover:bg-danger hover:text-white"
          >
            <Trash2 size={16} aria-hidden="true" />
            Delete product
          </button>
        </ConfirmForm>
      </section>
    </div>
  );
}
