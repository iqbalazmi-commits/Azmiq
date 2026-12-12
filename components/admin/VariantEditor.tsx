"use client";

import { useActionState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Check, Loader2, Palette, Plus, Trash2 } from "lucide-react";
import { updateVariant, type AdminResult } from "@/lib/actions/admin";
import { addColour, addVariant, deleteColour, deleteVariant, moveVariant, renameColour } from "@/lib/actions/catalogue-admin";
import { percentSaved } from "@/lib/money";
import { Media } from "@/components/ui/Media";
import { PhotoUploader } from "./PhotoUploader";

/* A product's types (sizes, colours, capacities): one card per type with its
   own Save, so saving the price of "M" never overwrites an edit to "L". The
   arrows, the bin and the two "add" forms sit beside it. */

type Variant = {
  id: string;
  sku: string;
  title: string;
  priceGbp: number;
  compareAtGbp: number | null;
  inventory: number;
};

export function VariantEditor({
  variant,
  first,
  last,
  only,
  name,
}: {
  variant: Variant;
  first?: boolean;
  last?: boolean;
  only?: boolean;
  /** Sized products: the name (colour) this size belongs to. The card then
      edits the size alone, and the name is set once on the group above. */
  name?: string;
}) {
  const sized = name !== undefined;
  const size = sized && variant.title.includes(" / ") ? variant.title.split(" / ").slice(1).join(" / ") : variant.title;
  const [state, formAction, pending] = useActionState<AdminResult, FormData>(updateVariant, null);
  const saved = percentSaved(variant.priceGbp, variant.compareAtGbp);

  return (
    <div className="rounded-2xl border border-border bg-surface-raised p-4 shadow-sm sm:p-5">
      <form
        action={formAction}
        className={
          "grid items-end gap-3 " +
          (sized ? "sm:grid-cols-[10rem_auto_auto_auto_auto] sm:justify-start" : "sm:grid-cols-[minmax(10rem,1fr)_auto_auto_auto_auto]")
        }
      >
        <input type="hidden" name="id" value={variant.id} />

        {sized ? <input type="hidden" name="name" value={name} /> : null}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`title-${variant.id}`} className="text-xs font-medium text-ink-muted">
            {sized ? "Size" : "Type name"}
          </label>
          <input
            id={`title-${variant.id}`}
            name={sized ? "size" : "title"}
            defaultValue={sized ? size : variant.title}
            required
            className="h-11 rounded-lg border border-border-control bg-surface px-3 text-base text-ink"
          />
        </div>

        <NumberField id={`price-${variant.id}`} name="price" label="Price (£)" defaultValue={(variant.priceGbp / 100).toFixed(2)} />
        <NumberField
          id={`compare-${variant.id}`}
          name="compareAt"
          label="Was (£)"
          defaultValue={variant.compareAtGbp ? (variant.compareAtGbp / 100).toFixed(2) : ""}
        />
        <NumberField id={`stock-${variant.id}`} name="inventory" label="Stock" defaultValue={String(variant.inventory)} step="1" />

        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-lg border border-border-control px-4 text-sm text-ink hover:border-ink disabled:opacity-50"
        >
          {pending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : "Save"}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-muted">
          Code {variant.sku}
          {saved !== null ? <span className="text-ink-wellness"> · showing “Save {saved}%”</span> : null}
          {variant.inventory === 0 ? <span className="text-danger"> · sold out</span> : null}
          <span role="status" aria-live="polite" className="ml-2">
            {state?.ok ? (
              <span className="inline-flex items-center gap-1 text-ink-wellness">
                <Check size={13} aria-hidden="true" />
                {state.message}
              </span>
            ) : state && !state.ok ? (
              <span className="text-danger">{state.error}</span>
            ) : null}
          </span>
        </p>

        <div className="flex items-center gap-1.5">
          <SmallForm action={moveVariant} id={variant.id} extra={{ direction: "up", withinName: sized ? "1" : "0" }} label="Move up" disabled={first}>
            <ArrowUp size={15} aria-hidden="true" />
          </SmallForm>
          <SmallForm action={moveVariant} id={variant.id} extra={{ direction: "down", withinName: sized ? "1" : "0" }} label="Move down" disabled={last}>
            <ArrowDown size={15} aria-hidden="true" />
          </SmallForm>
          <form
            action={deleteVariant}
            onSubmit={(e) => {
              if (!window.confirm(`Remove “${variant.title}”?\n\nPast orders are not affected.`)) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={variant.id} />
            <button
              type="submit"
              disabled={only}
              aria-label={`Remove ${variant.title}`}
              title={only ? "A product needs at least one type. Hide the product instead." : `Remove ${variant.title}`}
              className="inline-flex size-9 items-center justify-center rounded-lg border border-border-control text-danger hover:border-danger disabled:opacity-30"
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/** "Add a type": one new size, colour or option. */
export function AddVariantForm({ productId, suggestPrice }: { productId: string; suggestPrice: string }) {
  const [state, action, pending] = useActionState<AdminResult, FormData>(addVariant, null);
  return (
    <form action={action} className="grid items-end gap-3 sm:grid-cols-[minmax(10rem,1fr)_auto_auto_auto_auto]">
      <input type="hidden" name="productId" value={productId} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="new-type" className="text-xs font-medium text-ink-muted">
          New type name
        </label>
        <input
          id="new-type"
          name="title"
          required
          placeholder="e.g. XL, Pink, 1 litre"
          className="h-11 rounded-lg border border-border-control bg-surface px-3 text-base text-ink"
        />
      </div>
      <NumberField id="new-price" name="price" label="Price (£)" defaultValue={suggestPrice} />
      <NumberField id="new-compare" name="compareAt" label="Was (£)" defaultValue="" />
      <NumberField id="new-stock" name="inventory" label="Stock" defaultValue="10" step="1" />
      <SubmitButton pending={pending}>
        <Plus size={16} aria-hidden="true" />
        Add
      </SubmitButton>
      <Status state={state} />
    </form>
  );
}

/** "Add a colour": the new colour in every size the product already has. */
export function AddColourForm({
  productId,
  hasColours,
  sizes,
  suggestPrice,
}: {
  productId: string;
  hasColours: boolean;
  sizes: string[];
  suggestPrice: string;
}) {
  const [state, action, pending] = useActionState<AdminResult, FormData>(addColour, null);
  return (
    <form action={action} className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto_auto]">
      <input type="hidden" name="productId" value={productId} />
      {!hasColours ? (
        <TextField
          id="current-colour"
          name="currentColour"
          label="Colour of the ones you sell now"
          placeholder="e.g. Black"
          required
        />
      ) : null}
      <TextField id="colour" name="colour" label="New colour" placeholder="e.g. Yellow" required />
      <NumberField id="colour-price" name="price" label="Price (£)" defaultValue={suggestPrice} />
      <NumberField id="colour-stock" name="inventory" label="Stock per size" defaultValue="5" step="1" />
      <SubmitButton pending={pending}>
        <Palette size={16} aria-hidden="true" />
        Add colour
      </SubmitButton>
      <p className="text-xs text-ink-muted sm:col-span-2 lg:col-span-5">
        Adds it in {sizes.length === 1 ? "this size" : `all ${sizes.length} sizes`}: {sizes.join(", ")}. The shop then shows a
        colour choice and a size choice. Add a photo of the new colour under Photos.
      </p>
      <Status state={state} />
    </form>
  );
}

/** Sized products (jackets, shoes): one card per name (colour), with its
    sizes listed beneath. The name is typed once for all its sizes. */
export function SizedTypes({
  productId,
  variants,
  photos,
}: {
  productId: string;
  variants: Variant[];
  /** The product's photos, so each colour box shows its own. */
  photos: { id: string; url: string; colour: string | null }[];
}) {
  const nameOf = (v: Variant) => (v.title.includes(" / ") ? v.title.split(" / ")[0] : "");
  const names = [...new Set(variants.map(nameOf))];
  return (
    <div className="flex flex-col gap-5">
      {names.map((name) => {
        const sizes = variants.filter((v) => nameOf(v) === name);
        return (
          // Keyed by its first size, which keeps the card (and its "Saved"
          // message) in place when the name itself is changed.
          <section key={sizes[0].id} className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <NameForm productId={productId} name={name} />
              <form
                action={deleteColour}
                onSubmit={(e) => {
                  if (!window.confirm(`Remove “${name}” and all ${sizes.length} of its sizes?\n\nPast orders are not affected.`)) e.preventDefault();
                }}
              >
                <input type="hidden" name="productId" value={productId} />
                <input type="hidden" name="name" value={name} />
                <button
                  type="submit"
                  disabled={names.length === 1}
                  title={names.length === 1 ? "A product needs at least one option. Hide the product instead." : undefined}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border-control px-4 text-sm text-danger hover:border-danger disabled:opacity-30"
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Remove {name || "these"}
                </button>
              </form>
            </div>

            {name ? <ColourPhotos productId={productId} name={name} photos={photos.filter((p) => p.colour === name)} /> : null}

            <p className="mt-5 text-xs font-medium uppercase tracking-widest text-ink-muted">
              Sizes{name ? ` in ${name}` : ""}
            </p>
            <div className="mt-2 flex flex-col gap-3">
              {sizes.map((variant, index) => (
                <VariantEditor
                  key={variant.id}
                  name={name}
                  variant={variant}
                  first={index === 0}
                  last={index === sizes.length - 1}
                  only={variants.length === 1}
                />
              ))}
            </div>
            <details className="mt-3 rounded-xl border border-dashed border-border-control p-4 open:border-solid open:bg-surface-raised">
              <summary className="cursor-pointer list-none text-sm font-medium text-ink">
                + Add a size{name ? ` to ${name}` : ""}
              </summary>
              <div className="mt-4">
                <AddSizeForm productId={productId} name={name} suggestPrice={((sizes[0]?.priceGbp ?? 0) / 100).toFixed(2)} />
              </div>
            </details>
          </section>
        );
      })}
    </div>
  );
}

/** The photos that show this colour, with a button to add more. They are
    what a customer sees after picking the colour on the shop. */
function ColourPhotos({
  productId,
  name,
  photos,
}: {
  productId: string;
  name: string;
  photos: { id: string; url: string }[];
}) {
  return (
    <div className="mt-5 rounded-xl bg-surface-raised p-4">
      <p className="text-xs font-medium uppercase tracking-widest text-ink-muted">Photos of {name}</p>
      <p className="mt-1 text-sm text-ink-muted">
        {photos.length === 0
          ? `No ${name} photos yet. Add them here, and customers who pick ${name} will see them first.`
          : `Customers who pick ${name} see these first. Remove or reorder them under Photos at the top.`}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {photos.map((photo) => (
          <div key={photo.id} className="w-16 overflow-hidden rounded-md border border-border">
            <Media src={photo.url} alt="" width={128} height={160} sizes="64px" aspect="portrait" />
          </div>
        ))}
        <PhotoUploader productId={productId} colour={name} label={`Add photos of ${name}`} compact />
      </div>
    </div>
  );
}

function NameForm({ productId, name }: { productId: string; name: string }) {
  const [state, action, pending] = useActionState<AdminResult, FormData>(renameColour, null);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="from" value={name} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`name-${name || "unnamed"}`} className="text-xs font-medium text-ink-muted">
          Name (colour)
        </label>
        <input
          id={`name-${name || "unnamed"}`}
          name="to"
          defaultValue={name}
          placeholder="e.g. Black"
          className="h-11 w-56 rounded-lg border border-border-control bg-surface-raised px-3 font-serif text-lg text-ink"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-lg border border-border-control px-4 text-sm text-ink hover:border-ink disabled:opacity-50"
      >
        {pending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : "Save name"}
      </button>
      <Status state={state} />
    </form>
  );
}

function AddSizeForm({ productId, name, suggestPrice }: { productId: string; name: string; suggestPrice: string }) {
  const [state, action, pending] = useActionState<AdminResult, FormData>(addVariant, null);
  const key = name || "unnamed";
  return (
    <form action={action} className="grid items-end gap-3 sm:grid-cols-[minmax(8rem,1fr)_auto_auto_auto_auto]">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="name" value={name} />
      <TextField id={`add-size-${key}`} name="size" label="Size" placeholder="e.g. XL or UK 9" required />
      <NumberField id={`add-price-${key}`} name="price" label="Price (£)" defaultValue={suggestPrice} />
      <NumberField id={`add-compare-${key}`} name="compareAt" label="Was (£)" defaultValue="" />
      <NumberField id={`add-stock-${key}`} name="inventory" label="Stock" defaultValue="5" step="1" />
      <SubmitButton pending={pending}>
        <Plus size={16} aria-hidden="true" />
        Add size
      </SubmitButton>
      <Status state={state} />
    </form>
  );
}

/* ---------------------------------------------------------------- parts */

function SmallForm({
  action, id, extra, label, disabled, children,
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  extra: Record<string, string>;
  label: string;
  disabled?: boolean;
  children: ReactNode;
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
        className="inline-flex size-9 items-center justify-center rounded-lg border border-border-control text-ink hover:border-ink disabled:opacity-30"
      >
        {children}
      </button>
    </form>
  );
}

function SubmitButton({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-surface-brand px-5 text-sm font-medium text-ink-on-brand hover:bg-surface-brand-hover disabled:opacity-50"
    >
      {pending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : children}
    </button>
  );
}

function Status({ state }: { state: AdminResult }) {
  return (
    <p role="status" aria-live="polite" className="text-sm sm:col-span-full">
      {state?.ok ? (
        <span className="flex items-center gap-2 text-ink-wellness">
          <Check size={15} aria-hidden="true" />
          {state.message}
        </span>
      ) : state && !state.ok ? (
        <span className="text-danger">{state.error}</span>
      ) : null}
    </p>
  );
}

function TextField({
  id, name, label, placeholder, required,
}: {
  id: string;
  name: string;
  label: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-ink-muted">
        {label}
      </label>
      <input
        id={id}
        name={name}
        placeholder={placeholder}
        required={required}
        className="h-11 rounded-lg border border-border-control bg-surface px-3 text-base text-ink"
      />
    </div>
  );
}

function NumberField({
  id, name, label, defaultValue, step = "0.01",
}: {
  id: string;
  name: string;
  label: string;
  defaultValue: string;
  step?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-ink-muted">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type="number"
        inputMode="decimal"
        step={step}
        min="0"
        defaultValue={defaultValue}
        className="h-11 w-full rounded-lg border border-border-control bg-surface px-3 text-base tabular-nums text-ink sm:w-28"
      />
    </div>
  );
}
