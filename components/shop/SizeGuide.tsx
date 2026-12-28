"use client";

import { useRef, useState } from "react";
import { Ruler, X } from "lucide-react";
import { formatMeasure, type SizeGuide as Guide, type SizeUnit } from "@/lib/size-guides";

/* The size chart, in the browser's own <dialog>: showModal() traps focus,
   closes on Escape and hands focus back to the button that opened it. */
export function SizeGuide({ guide }: { guide: Guide }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [unit, setUnit] = useState<SizeUnit>("in");

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-ink-brand underline underline-offset-4"
      >
        <Ruler size={15} aria-hidden="true" />
        Size guide
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="size-guide-title"
        // A click on the backdrop lands on the dialog itself, not its contents.
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-lg border border-border bg-surface-raised p-0 text-ink backdrop:bg-black/60"
      >
        <div className="p-4 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <h2 id="size-guide-title" className="pt-1.5 font-serif text-2xl text-ink">{guide.title}</h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close size guide"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill hover:bg-surface-sunken"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <div role="group" aria-label="Units" className="mt-4 inline-flex overflow-hidden rounded-md border border-border-control">
            {(["in", "cm"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={unit === option}
                onClick={() => setUnit(option)}
                className={
                  "min-h-11 px-5 text-sm " +
                  (unit === option ? "bg-surface-brand text-ink-on-brand" : "bg-surface-raised text-ink")
                }
              >
                {option === "in" ? "Inches" : "cm"}
              </button>
            ))}
          </div>

          <div className="mt-5 overflow-x-auto" tabIndex={0} role="region" aria-label="Size chart">
            <table className="w-full border-collapse text-center text-[0.8125rem] tabular-nums sm:text-sm">
              <thead>
                <tr className="border-b border-border-control">
                  <th scope="col" className="sticky left-0 bg-surface-raised py-3 pl-2 pr-1 text-left font-medium">Size</th>
                  {guide.sizes.map((size) => (
                    <th key={size} scope="col" className="px-1 py-3 sm:px-3 font-medium">{size}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {guide.rows.map((row, i) => (
                  <tr key={row.label} className={i === 0 ? "bg-surface-sunken font-medium" : ""}>
                    <th
                      scope="row"
                      className={
                        "sticky left-0 min-w-20 py-3 pl-2 pr-1 text-left font-medium " +
                        (i === 0 ? "bg-surface-sunken" : "bg-surface-raised")
                      }
                    >
                      {row.label}
                    </th>
                    {row.inches.map((value, j) => (
                      <td key={guide.sizes[j]} className="whitespace-nowrap px-1 py-3 sm:px-3">{formatMeasure(value, unit)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-ink-muted">
            Measure around the fullest part of your chest, then match the “Suitable for chest” row.
          </p>

          {/* The supplied AZMIQ chart artwork, and how to measure. Plain
              img: these are SVG-wrapped artwork, already sized. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={guide.chartImage.url}
            alt={guide.chartImage.alt}
            width={guide.chartImage.width}
            height={guide.chartImage.height}
            loading="lazy"
            className="mt-6 w-full rounded-md border border-border"
          />
          {guide.measureImage ? (
            <>
              <h3 className="mt-7 font-serif text-xl text-ink">How to measure</h3>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={guide.measureImage.url}
                alt={guide.measureImage.alt}
                width={guide.measureImage.width}
                height={guide.measureImage.height}
                loading="lazy"
                className="mt-3 w-full max-w-md rounded-md border border-border bg-white"
              />
              <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-muted">
                <li>Chest: relax your arms at your sides and pull the tape around the fullest part of the bust.</li>
                <li>Waist: measure the natural waist, usually about 1 inch above the belly button, keeping the tape slightly loose.</li>
                <li>Hips: measure around the end of the jacket area, keeping the tape slightly loose.</li>
                <li>Sleeves: from the top of the shoulder to the wrist.</li>
                <li>Shoulder: from shoulder tip to shoulder tip.</li>
              </ul>
            </>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
