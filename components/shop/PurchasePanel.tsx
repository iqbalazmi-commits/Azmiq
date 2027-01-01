"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Loader2, ShoppingBag } from "lucide-react";
import { Price } from "@/components/ui/Price";
import { Button } from "@/components/ui/Button";
import { addToCart, type ActionResult } from "@/lib/actions/cart";
import { toMajorUnits, track, trackKlaviyo } from "@/lib/analytics";
import { CONSENT_EVENT, readConsentFromDocument } from "@/lib/consent";
import type { CatalogueProduct } from "@/lib/catalogue";
import { notifyCookieChange, useLocalPrice } from "@/lib/browser-state";
import { formatMoney } from "@/lib/money";
import { UK_DELIVERY } from "@/lib/site";
import { COLOUR_EVENT } from "./Gallery";
import { SizeGuide } from "./SizeGuide";
import { PendingHint } from "./PendingHint";
import type { SizeGuide as SizeGuideData } from "@/lib/size-guides";

/* The interactive half of the product page. Variant choice changes the price,
   the stock line and the SKU that gets posted - everything else on the page is
   server-rendered around it.

   The server recomputes the price when the form is submitted. Nothing here is
   trusted: the panel posts a variant id and a quantity, and that is all. */

export function PurchasePanel({
  product,
  sizeGuide = null,
}: {
  product: CatalogueProduct;
  /** With a size guide the shopper must pick a size; none is picked for them. */
  sizeGuide?: SizeGuideData | null;
}) {
  const firstAvailable = product.variants.find((v) => v.available) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable?.id ?? "");
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(addToCart, null);

  const variant = product.variants.find((v) => v.id === variantId) ?? firstAvailable;
  const multiple = product.variants.length > 1;
  const byColour = colourAndSize(product.variants);
  const [sizePicked, setSizePicked] = useState(!sizeGuide);
  const [sizePrompt, setSizePrompt] = useState(false);
  const sizeRef = useRef<HTMLDivElement>(null);
  const chooseSize = (id: string) => {
    setVariantId(id);
    setSizePicked(true);
    setSizePrompt(false);
  };
  const askForSize = () => {
    setSizePrompt(true);
    sizeRef.current?.scrollIntoView({ block: "center" });
    sizeRef.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus({ preventScroll: true });
  };

  // An ad or a link can open on a colour: ?colour=burgundy. Read in the browser
  // because the page itself is static and shared by every visitor.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("colour")?.trim().toLowerCase();
    if (!wanted || !byColour || !firstAvailable) return;
    const colour = byColour.colours.find((c) => c.toLowerCase() === wanted);
    if (colour) setVariantId(byColour.pick(colour, byColour.sizeOf(firstAvailable)).id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);
  // The page is static and rendered in GBP; show the visitor's own currency.
  const price = useLocalPrice(variant?.price ?? { amount: 0, compareAt: null, currency: "GBP" });
  // Full variant price range, shown when sizes/colours are priced
  // differently so the range is clear before a choice is made.
  const variantPrices = product.variants.map((v) => v.price);
  const cheapest = variantPrices.reduce((a, b) => (b.amount < a.amount ? b : a), variantPrices[0]);
  const dearest = variantPrices.reduce((a, b) => (b.amount > a.amount ? b : a), variantPrices[0]);
  const rangeLow = useLocalPrice(cheapest ?? price);
  const rangeHigh = useLocalPrice(dearest ?? price);

  // view_item fires once per product, after consent has been checked inside
  // track(). Firing it per variant change would inflate the funnel.
  //
  // A visitor arriving from an ad has made no cookie choice yet, so at mount
  // track() has nothing it may send and the view was lost - while the pixel's
  // PageView, which loads when they click Accept, still counted the visit.
  // So when there was no choice at mount, send the view once the choice is
  // made. A visitor who already chose is sent at mount and never again.
  const viewSent = useRef(false);
  useEffect(() => {
    if (!variant) return;
    const sendView = () => {
      if (viewSent.current) return;
      viewSent.current = true;
      track("view_item", {
        currency: price.currency,
        value: toMajorUnits(price.amount),
        items: [{
          item_id: variant.sku,
          item_name: product.title,
          item_variant: variant.title,
          item_category: product.categorySlugs[0],
          price: toMajorUnits(price.amount),
          quantity: 1,
        }],
      });
      trackKlaviyo("Viewed Product", {
        ProductName: product.title,
        ProductID: product.id,
        SKU: variant.sku,
        Categories: product.categorySlugs,
        Price: toMajorUnits(price.amount),
        URL: window.location.href,
      });
    };
    if (readConsentFromDocument()) {
      sendView();
      return;
    }
    window.addEventListener(CONSENT_EVENT, sendView);
    return () => window.removeEventListener(CONSENT_EVENT, sendView);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  useEffect(() => {
    // The action set a new basket-count cookie; let the header re-read it.
    if (state?.ok) notifyCookieChange();
    if (state?.ok && variant) {
      track("add_to_cart", {
        currency: price.currency,
        value: toMajorUnits(price.amount),
        items: [{
          item_id: variant.sku,
          item_name: product.title,
          item_variant: variant.title,
          price: toMajorUnits(price.amount),
          quantity: 1,
        }],
      });
      trackKlaviyo("Added to Cart", { ProductName: product.title, SKU: variant.sku });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  /* Phones: once the main "Add to basket" button scrolls off screen, a slim
     bar with the price and the same button stays at the bottom. It hides
     again when the main button or the footer is back in view. */
  const formId = `buy-${product.id}`;
  const mainButton = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const target = mainButton.current;
    const footer = document.getElementById("site-footer");
    if (!target) return;
    let buttonVisible = true;
    let footerVisible = false;
    let buttonAbove = false;
    const update = () => setShowBar(!buttonVisible && !footerVisible && buttonAbove);
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === target) {
          buttonVisible = entry.isIntersecting;
          // Only once the shopper has scrolled past it, not before reaching it.
          buttonAbove = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        } else {
          footerVisible = entry.isIntersecting;
        }
      }
      update();
    });
    observer.observe(target);
    if (footer) observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  // Tell the photo gallery which colour is picked, so it shows that colour.
  const pickedColour = byColour && variant ? byColour.colourOf(variant) : null;
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(COLOUR_EVENT, { detail: pickedColour }));
  }, [pickedColour]);

  if (!variant) return null;

  return (
    <div>
      <Price
        amount={price.amount}
        compareAt={price.compareAt}
        currency={price.currency}
        capacityMl={variant.capacityMl ?? product.capacityMl}
        size="lg"
        showUnitPrice
      />
      {rangeHigh.amount > rangeLow.amount ? (
        <p className="mt-2 text-sm tabular-nums text-ink-muted">
          {formatMoney(rangeLow.amount, rangeLow.currency)}–
          {formatMoney(rangeHigh.amount, rangeHigh.currency)} depending on size
        </p>
      ) : null}
      <p className="mt-2 text-sm font-medium text-ink-wellness">{UK_DELIVERY.label}</p>

      <form id={formId} action={formAction} className="mt-8">
        <input type="hidden" name="variantId" value={variant.id} />
        <input type="hidden" name="quantity" value={1} />

        {multiple && byColour ? (
          <>
            <ChoiceGroup
              legend={`Colour: ${byColour.colourOf(variant)}`}
              name="colourChoice"
              options={byColour.colours.map((colour) => ({
                key: colour,
                label: colour,
                selected: colour === byColour.colourOf(variant),
                available: product.variants.some((v) => byColour.colourOf(v) === colour && v.available),
              }))}
              onChoose={(colour) => {
                const next = byColour.pick(colour, byColour.sizeOf(variant));
                setVariantId(next.id);
                // Never swap the chosen size for another without asking again.
                if (sizeGuide && byColour.sizeOf(next) !== byColour.sizeOf(variant)) setSizePicked(false);
              }}
            />
            <div ref={sizeRef}>
            <ChoiceGroup
              legend="Size"
              aside={sizeGuide ? <SizeGuide guide={sizeGuide} /> : null}
              name="sizeChoice"
              options={byColour.sizes.map((size) => {
                const match = product.variants.find(
                  (v) => byColour.colourOf(v) === byColour.colourOf(variant) && byColour.sizeOf(v) === size,
                );
                return {
                  key: size,
                  label: size,
                  selected: sizePicked && size === byColour.sizeOf(variant),
                  available: Boolean(match?.available),
                  missing: !match,
                };
              })}
              onChoose={(size) => {
                const match = product.variants.find(
                  (v) => byColour.colourOf(v) === byColour.colourOf(variant) && byColour.sizeOf(v) === size,
                );
                if (match) chooseSize(match.id);
              }}
            />
            </div>
          </>
        ) : multiple ? (
          <div ref={sizeRef}>
          <ChoiceGroup
            aside={sizeGuide ? <SizeGuide guide={sizeGuide} /> : null}
            legend={
              product.variants.some((v) => v.capacityMl)
                ? "Capacity"
                : product.categorySlugs.some((s) => s === "leather-jackets" || s === "shoes")
                  ? "Size"
                  : "Option"
            }
            name="variantChoice"
            options={product.variants.map((option) => ({
              key: option.id,
              label: option.title,
              selected: sizePicked && option.id === variant.id,
              available: option.available,
            }))}
            onChoose={chooseSize}
          />
          </div>
        ) : null}

        {/* Stock language is specific and honest. "Only 3 left" when there are
            three; nothing at all when there are plenty. No invented scarcity. */}
        <p className="mb-5 flex items-center gap-2 text-sm">
          {!sizePicked ? (
            <span role="status" className={sizePrompt ? "text-danger" : "text-ink-muted"}>
              {sizePrompt ? "Please choose a size first." : "Choose your size to see if it is in stock."}
            </span>
          ) : variant.available ? (
            <>
              <Check size={16} className="text-ink-wellness" aria-hidden="true" />
              <span className="text-ink-wellness">
                {variant.inventory > 0 && variant.inventory <= 5
                  ? `In stock — only ${variant.inventory} left`
                  : "In stock, ready to ship"}
              </span>
            </>
          ) : (
            <span className="text-ink-muted">
              Out of stock.{" "}
              <Link href="/contact" className="text-ink-brand underline underline-offset-4">
                Ask us when it is back
              </Link>
            </span>
          )}
        </p>

        <div ref={mainButton}>
        <Button
          type={sizePicked ? "submit" : "button"}
          onClick={sizePicked ? undefined : askForSize}
          size="lg"
          className="w-full"
          disabled={pending || (sizePicked && !variant.available)}
        >
          {pending ? (
            <>
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              Adding
            </>
          ) : !sizePicked ? (
            "Select a size"
          ) : (
            <>
              <ShoppingBag size={18} aria-hidden="true" />
              Add to basket
            </>
          )}
        </Button>
        </div>

        <p role="status" aria-live="polite" className="mt-3 min-h-6 text-sm">
          {state?.ok ? (
            <span className="flex items-center gap-2 text-ink-wellness">
              <Check size={16} aria-hidden="true" />
              {state.message}{" "}
              <Link href="/cart" className="inline-flex items-center gap-1.5 underline underline-offset-4">
                View basket
                <PendingHint />
              </Link>
            </span>
          ) : state && !state.ok ? (
            <span className="text-danger">{state.error}</span>
          ) : null}
        </p>
      </form>

      {/* The phone bar. Its button submits the form above (form=), so the
          chosen size, colour and price are always the ones on the page. */}
      <div
        aria-hidden={!showBar}
        className={
          "buy-bar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/92 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_30px_-20px_rgb(24_24_27/0.3)] backdrop-blur-md transition-transform duration-300 ease-out-soft lg:hidden " +
          (showBar ? "translate-y-0" : "pointer-events-none translate-y-full")
        }
      >
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{product.title}</p>
            <p className="truncate text-xs text-ink-muted">
              {multiple ? (sizePicked ? `${variant.title} · ` : byColour ? `${byColour.colourOf(variant)} · ` : "") : ""}
              {formatMoney(price.amount, price.currency)}
            </p>
          </div>
          <button
            type={sizePicked ? "submit" : "button"}
            onClick={sizePicked ? undefined : askForSize}
            form={formId}
            tabIndex={showBar ? 0 : -1}
            disabled={pending || (sizePicked && !variant.available)}
            className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-md bg-surface-brand px-5 text-xs font-semibold uppercase tracking-widest text-ink-on-brand transition-colors hover:bg-surface-brand-hover disabled:opacity-50"
          >
            {pending ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <ShoppingBag size={16} aria-hidden="true" />
            )}
            {!sizePicked ? "Select a size" : variant.available ? (state?.ok ? "Added" : "Add") : "Sold out"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* Types named "Colour / Size" (set up from the admin's "Add a colour")
   are shown as two choices, colour then size, instead of one long list. */
type PanelVariant = CatalogueProduct["variants"][number];

function colourAndSize(variants: PanelVariant[]) {
  if (variants.length < 2 || !variants.every((v) => v.title.includes(" / "))) return null;
  const colourOf = (v: PanelVariant) => v.title.split(" / ")[0];
  const sizeOf = (v: PanelVariant) => v.title.split(" / ").slice(1).join(" / ");
  const colours = [...new Set(variants.map(colourOf))];
  const sizes = [...new Set(variants.map(sizeOf))];
  /** The type for a colour: same size if it exists, else the first in stock. */
  const pick = (colour: string, size: string) =>
    variants.find((v) => colourOf(v) === colour && sizeOf(v) === size && v.available) ??
    variants.find((v) => colourOf(v) === colour && v.available) ??
    variants.find((v) => colourOf(v) === colour && sizeOf(v) === size) ??
    variants.find((v) => colourOf(v) === colour)!;
  return { colourOf, sizeOf, colours, sizes, pick };
}

function ChoiceGroup({
  legend,
  name,
  options,
  onChoose,
  aside = null,
}: {
  legend: string;
  aside?: React.ReactNode;
  name: string;
  options: { key: string; label: string; selected: boolean; available: boolean; missing?: boolean }[];
  onChoose: (key: string) => void;
}) {
  return (
    <fieldset className="mb-7">
      <legend className="eyebrow mb-3">{legend}</legend>
      <div className="flex flex-wrap gap-2.5">
        {options.map((option) => (
          <label
            key={option.key}
            className={
              "rounded-md border px-4 py-3 text-sm transition-colors " +
              (option.missing ? "cursor-not-allowed line-through " : "cursor-pointer ") +
              (option.selected
                ? "border-surface-brand bg-surface-brand-wash text-ink"
                : "border-border-control bg-surface-raised text-ink hover:border-ink") +
              (option.available ? "" : " opacity-50")
            }
          >
            <input
              type="radio"
              name={name}
              value={option.key}
              checked={option.selected}
              disabled={option.missing}
              onChange={() => onChoose(option.key)}
              className="sr-only"
            />
            {option.label}
            {!option.available && !option.missing ? <span className="ml-1.5 text-xs">(sold out)</span> : null}
          </label>
        ))}
      </div>
      {aside ? <div className="mt-2">{aside}</div> : null}
    </fieldset>
  );
}
