"use client";

import { useRef, type ReactNode, type PointerEvent } from "react";

/**
 * Horizontal product row that gently auto-scrolls to the next product when
 * the cursor rests near its left/right edge. Pauses while the user is
 * interacting (drag, wheel, touch) and on touch devices swipe is untouched.
 */
export function EdgeScrollRow({
  children,
  className,
  label,
}: {
  children: ReactNode;
  className?: string;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const lastStep = useRef(0);
  const pausedUntil = useRef(0);

  function pause(ms = 2500) {
    pausedUntil.current = Date.now() + ms;
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el || Date.now() < pausedUntil.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const edge = Math.min(120, rect.width * 0.14);
    const now = Date.now();
    if (now - lastStep.current < 650) return;
    const card = el.querySelector<HTMLElement>(":scope > *");
    const step = card ? card.offsetWidth + 28 : 320;
    if (x > rect.width - edge && el.scrollLeft + el.clientWidth < el.scrollWidth - 8) {
      lastStep.current = now;
      el.scrollBy({ left: step, behavior: "smooth" });
    } else if (x < edge && el.scrollLeft > 8) {
      lastStep.current = now;
      el.scrollBy({ left: -step, behavior: "smooth" });
    }
  }

  return (
    <div
      ref={ref}
      role="region"
      aria-label={label}
      className={className}
      onPointerMove={onPointerMove}
      onPointerDown={() => pause(4000)}
      onWheel={() => pause()}
      onTouchStart={() => pause(4000)}
    >
      {children}
    </div>
  );
}
