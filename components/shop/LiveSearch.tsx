"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import { Media } from "@/components/ui/Media";
import { searchCatalogue, type CatalogueProduct } from "@/lib/catalogue";
import { CardPrice } from "./CardPrice";

/* ===========================================================================
   LIVE SEARCH

   The header's search icon opens a panel under the header. As you type,
   matching products appear with their photo and price, using the same
   scoring as the /search page (lib/catalogue.ts). Enter, or "See all
   results", opens /search?q=... as before.

   The catalogue is fetched once, the first time the panel opens, and kept
   for the rest of the visit.
   =========================================================================== */

let catalogue: Promise<CatalogueProduct[]> | null = null;
function loadCatalogue() {
  catalogue ??= fetch("/api/search-index")
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => {
      catalogue = null; // try again next time
      return [];
    });
  return catalogue;
}

const SUGGESTIONS = ["leather jacket", "copper bottle", "jug", "acacia", "gift set", "kolhapuri"];
const SHOWN = 6;

export function LiveSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<CatalogueProduct[] | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    loadCatalogue().then(setProducts);
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    // Keep the page behind still while the panel is open.
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  const results = products && query.trim() ? searchCatalogue(products, query) : [];
  const href = `/search?q=${encodeURIComponent(query.trim())}`;

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen(true)}
        // Warm the catalogue as soon as the pointer is on its way.
        onPointerEnter={() => void loadCatalogue()}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex h-10 w-10 items-center justify-center rounded-sm text-ink transition-colors hover:text-accent-hover"
      >
        <Search size={19} aria-hidden="true" />
        <span className="sr-only">Search</span>
      </button>

      {open ? (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Search products">
          {/* Backdrop: a click outside the panel closes it. */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close search"
            onClick={() => setOpen(false)}
            className="absolute inset-0 cursor-default bg-black/30 backdrop-blur-[2px]"
          />

          <div className="relative border-b border-border bg-surface shadow-panel">
            <div className="container-page py-5 sm:py-7">
              <form
                role="search"
                action="/search"
                method="get"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!query.trim()) return;
                  setOpen(false);
                  router.push(href);
                }}
                className="flex items-center gap-3"
              >
                <Search size={20} aria-hidden="true" className="shrink-0 text-ink-muted" />
                <label htmlFor="live-search" className="sr-only">
                  Search products
                </label>
                <input
                  ref={input}
                  id="live-search"
                  name="q"
                  // type="text", not "search": browsers draw their own blue
                  // clear button on search inputs, next to ours. The keyboard
                  // still shows a Search key.
                  type="text"
                  inputMode="search"
                  enterKeyHint="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoComplete="off"
                  placeholder="Search leather, copper, gifts…"
                  className="h-12 min-w-0 flex-1 bg-transparent font-serif text-xl text-ink outline-none placeholder:text-ink-muted/70 sm:text-2xl"
                />
                {products === null ? (
                  <Loader2 size={18} aria-hidden="true" className="animate-spin text-ink-muted" />
                ) : null}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm text-ink hover:text-accent-hover"
                >
                  <X size={20} aria-hidden="true" />
                  <span className="sr-only">Close search</span>
                </button>
              </form>
              <hr className="rule-accent mt-4" />

              <div className="max-h-[65svh] overflow-y-auto pb-2 pt-5" aria-live="polite">
                {!query.trim() ? (
                  <div>
                    <p className="eyebrow">Popular searches</p>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {SUGGESTIONS.map((s) => (
                        <li key={s}>
                          <button
                            type="button"
                            onClick={() => setQuery(s)}
                            className="rounded-pill border border-border px-4 py-2 text-sm text-ink hover:border-ink"
                          >
                            {s}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : products === null ? null : results.length === 0 ? (
                  <p className="text-sm text-ink-muted">
                    Nothing matches “{query.trim()}”. Try a simpler word, like “jacket” or “bottle”.
                  </p>
                ) : (
                  <>
                    <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                      {results.slice(0, SHOWN).map((p) => {
                        const image = p.images[0];
                        return (
                          <li key={p.id}>
                            <Link
                              href={`/products/${p.slug}`}
                              onClick={() => setOpen(false)}
                              className="group flex items-center gap-4 rounded-md p-2 transition-colors hover:bg-surface-raised"
                            >
                              <div className="w-16 shrink-0 overflow-hidden rounded-sm border border-border">
                                {image ? (
                                  <Media src={image.url} alt="" width={128} height={160} sizes="64px" aspect="portrait" />
                                ) : (
                                  <div className="media-portrait bg-surface-sunken" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="line-clamp-2 font-serif text-base leading-snug text-ink group-hover:underline group-hover:decoration-[var(--color-accent-gold)] group-hover:underline-offset-4">
                                  {p.title}
                                </p>
                                <div className="-mt-2">
                                  <CardPrice price={p.from} multiple={p.variants.length > 1} />
                                </div>
                              </div>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                    <Link
                      href={href}
                      onClick={() => setOpen(false)}
                      className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-brand underline underline-offset-4"
                    >
                      See all {results.length} result{results.length === 1 ? "" : "s"} for “{query.trim()}”
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
