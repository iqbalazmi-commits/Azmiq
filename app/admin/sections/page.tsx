import Link from "next/link";
import { asc, sql } from "drizzle-orm";
import { ArrowDown, ArrowUp, Eye, EyeOff, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { db } from "@/db";
import * as t from "@/db/schema";
import { requireAdminPage } from "@/lib/admin";
import { ConfirmForm, EditSectionForm, NewSectionForm } from "@/components/admin/SectionForms";
import { deleteSection, moveSection, toggleSectionMenu } from "@/lib/actions/catalogue-admin";

export const metadata = { title: "Sections" };
export const dynamic = "force-dynamic";

/* The shop's sections: what appears in the top menu, in what order, and
   which products sit in each. A product is put in a section from its own
   page (the "Sections" ticks under Details). */

export default async function AdminSectionsPage() {
  await requireAdminPage();

  const sections = await db
    .select({
      id: t.categories.id,
      slug: t.categories.slug,
      title: t.categories.title,
      menuLabel: t.categories.menuLabel,
      subtitle: t.categories.subtitle,
      description: t.categories.description,
      showInMenu: t.categories.showInMenu,
      // Written out in full: inside a select, drizzle prints a column without
      // its table name, and "id" would then mean the product's id.
      products: sql<number>`(select count(*)::int from product_categories pc where pc.category_id = "categories"."id")`,
      live: sql<number>`(select count(*)::int from product_categories pc join products p on p.id = pc.product_id where pc.category_id = "categories"."id" and p.status = 'active')`,
    })
    .from(t.categories)
    .orderBy(asc(t.categories.position), asc(t.categories.title));

  return (
    <div className="max-w-4xl">
      <h1 className="font-serif text-3xl text-ink">Sections</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">
        The sections of your shop, in the order they appear in the menu. Add a new one, rename
        it, move it up or down, hide it from the menu or remove it. To put a product in a section,
        open the product and tick the section under <strong>Details</strong>.
      </p>

      <details className="group mt-8 rounded-2xl border border-border bg-surface-raised shadow-sm open:shadow-md">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-6 text-base font-medium text-ink">
          <span>+ Add a new section</span>
          <span className="text-xs text-ink-muted group-open:hidden">Open</span>
        </summary>
        <div className="border-t border-border p-6">
          <NewSectionForm />
        </div>
      </details>

      <ol className="mt-8 flex flex-col gap-3">
        {sections.map((section, index) => (
          <li key={section.id} className="rounded-2xl border border-border bg-surface-raised shadow-sm">
            <div className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-sm tabular-nums text-ink-muted">
                {index + 1}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-ink">{section.title}</p>
                  {section.showInMenu ? (
                    <span className="rounded-full bg-surface-brand-wash px-2.5 py-0.5 text-xs text-ink">
                      In menu{section.menuLabel && section.menuLabel !== section.title ? ` as “${section.menuLabel}”` : ""}
                    </span>
                  ) : (
                    <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs text-ink-muted">Hidden from menu</span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {section.live} live product{section.live === 1 ? "" : "s"}
                  {section.products > section.live ? ` · ${section.products - section.live} hidden` : ""}
                  {" · "}/collections/{section.slug}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <IconForm action={moveSection} id={section.id} extra={{ direction: "up" }} label={`Move ${section.title} up`} disabled={index === 0}>
                  <ArrowUp size={16} aria-hidden="true" />
                </IconForm>
                <IconForm
                  action={moveSection}
                  id={section.id}
                  extra={{ direction: "down" }}
                  label={`Move ${section.title} down`}
                  disabled={index === sections.length - 1}
                >
                  <ArrowDown size={16} aria-hidden="true" />
                </IconForm>
                <IconForm
                  action={toggleSectionMenu}
                  id={section.id}
                  extra={{ show: String(!section.showInMenu) }}
                  label={section.showInMenu ? `Hide ${section.title} from the menu` : `Show ${section.title} in the menu`}
                >
                  {section.showInMenu ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </IconForm>
                <Link
                  href={`/collections/${section.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View ${section.title} on the shop`}
                  className="inline-flex size-10 items-center justify-center rounded-lg border border-border-control text-ink hover:border-ink"
                >
                  <ExternalLink size={16} aria-hidden="true" />
                </Link>
                <ConfirmForm
                  action={deleteSection}
                  message={`Remove the section “${section.title}”?\n\nIts ${section.products} product(s) are NOT deleted. They just leave this section. Old links to it will go to “Shop all”.`}
                >
                  <input type="hidden" name="id" value={section.id} />
                  <button
                    type="submit"
                    aria-label={`Remove ${section.title}`}
                    className="inline-flex size-10 items-center justify-center rounded-lg border border-border-control text-danger hover:border-danger"
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </ConfirmForm>
              </div>
            </div>

            <details className="group border-t border-border">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-5 text-sm text-ink-brand">
                <Pencil size={14} aria-hidden="true" />
                Edit name, menu label and description
              </summary>
              <div className="px-5 pb-5">
                <EditSectionForm section={section} />
              </div>
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}

function IconForm({
  action,
  id,
  extra,
  label,
  disabled,
  children,
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  extra: Record<string, string>;
  label: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      {Object.entries(extra).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button
        type="submit"
        aria-label={label}
        title={label}
        disabled={disabled}
        className="inline-flex size-10 items-center justify-center rounded-lg border border-border-control text-ink hover:border-ink disabled:opacity-30"
      >
        {children}
      </button>
    </form>
  );
}
