"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/* ===========================================================================
   SCROLL EFFECTS

   Three quiet effects, chosen to finish the look rather than decorate it:

   1. Fade-up: section headings, eyebrows and product cards that start below
      the screen rise 18px and fade in as they scroll into view. Anything
      already on screen when the page opens is left alone, so nothing flickers
      and the first view is never delayed.
   2. Gold line draw-in: the short gold rules under headings draw in from
      the left, on load and on scroll.
   3. Slow drift: elements marked data-parallax (the big home-page photos)
      move a little slower than the page.

   Nothing happens for visitors who ask their device for reduced motion, and
   the page is complete without JavaScript: the hidden state is only ever
   added by this script, right before it starts watching an element. It uses
   data-fx attributes, never className or style, which React owns: changing
   those before a part of the page has hydrated is a hydration mismatch.
   =========================================================================== */

const REVEAL = "main section h2, main .eyebrow, main article.group, main [data-reveal]";
const RULES = "main .rule-accent, main .rule-gold";

/** True once React has hydrated this element (it keeps its own reference on
    the node). Touching an element before then is a hydration mismatch, so
    such elements are left for a later scan. */
function hydrated(el: Element) {
  for (const key in el) if (key.startsWith("__reactFiber$")) return true;
  return false;
}

export function ScrollEffects() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const main = document.querySelector("main");
    if (!main) return;

    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.fxIn = "";
          reveal.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 },
    );

    const scan = () => {
      const fold = window.innerHeight * 0.92;

      main.querySelectorAll<HTMLElement>(REVEAL).forEach((el) => {
        if ("fxIn" in el.dataset) return;
        // Hidden by an earlier run of this effect but not shown yet: watch it
        // again (the effect re-runs on navigation, and twice in development).
        if (el.dataset.fx === "reveal") {
          reveal.observe(el);
          return;
        }
        if (el.dataset.fx === "skip") return;
        if (!hydrated(el)) return; // not ready yet: a later scan picks it up
        if (el.closest("[data-no-reveal], [role=dialog]") || el.getBoundingClientRect().top < fold) {
          el.dataset.fx = "skip"; // in view already: leave it alone for good
          return;
        }
        // Cards in the same row arrive one after another, not all at once.
        if (el.matches("article.group") && el.parentElement) {
          const index = Array.prototype.indexOf.call(el.parentElement.children, el);
          el.dataset.fxDelay = String(index % 4);
        }
        el.dataset.fx = "reveal";
        reveal.observe(el);
      });

      // Gold rules draw in wherever they are, including above the fold:
      // they are small enough that starting from nothing never looks broken.
      main.querySelectorAll<HTMLElement>(RULES).forEach((el) => {
        if ("fxIn" in el.dataset || el.dataset.fx === "rule") return;
        if (!hydrated(el)) return;
        el.dataset.fx = "rule";
        reveal.observe(el);
      });
    };

    // Pages arrive in pieces (loading placeholders, then content), so keep
    // scanning as the page changes. Debounced to one scan per frame.
    let queued = 0;
    const mutations = new MutationObserver(() => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        scan();
      });
    });
    // Wait until the browser is idle before touching the page: the page
    // content hydrates after this layout component does (it streams in
    // behind loading.tsx), and marking an element React has not hydrated
    // yet is a hydration mismatch. Elements below the fold are not visible
    // yet anyway, so the short wait is never seen.
    const idle =
      window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 300));
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
    const start = idle(
      () => {
        scan();
        mutations.observe(main, { childList: true, subtree: true });
      },
      { timeout: 1500 },
    );

    /* --- slow drift --- */
    const small = window.matchMedia("(max-width: 767px)").matches;
    let ticking = 0;
    const drift = () => {
      ticking = 0;
      const vh = window.innerHeight;
      document.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
        const rate = Number(el.dataset.parallax) * (small ? 0.5 : 1);
        const box = el.getBoundingClientRect();
        if (box.bottom < -vh || box.top > vh * 2) return; // far off screen
        // "top" elements (the hero) drift with the page from the very top;
        // others drift around the middle of the screen, so they sit
        // naturally when centred.
        const offset =
          el.dataset.parallaxFrom === "top"
            ? window.scrollY * rate
            : (box.top + box.height / 2 - vh / 2) * -rate;
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
    };
    let lastScan = 0;
    const onScroll = () => {
      if (!ticking) ticking = requestAnimationFrame(drift);
      // Pick up anything that finished hydrating since the last scan.
      const now = performance.now();
      if (now - lastScan > 250) {
        lastScan = now;
        scan();
      }
    };
    const later = [1000, 3000].map((ms) => window.setTimeout(scan, ms));
    drift();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      cancelIdle(start);
      later.forEach((t) => window.clearTimeout(t));
      reveal.disconnect();
      mutations.disconnect();
      cancelAnimationFrame(queued);
      cancelAnimationFrame(ticking);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  return null;
}
