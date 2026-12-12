"use client";

import { useRef, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { setPhotoColour } from "@/lib/actions/catalogue-admin";

/* Under each photo on a product with colours: which colour the photo shows.
   Saves as soon as it is changed. */

export function PhotoColourSelect({
  imageId,
  colour,
  colours,
  index,
}: {
  imageId: string;
  colour: string | null;
  colours: string[];
  index: number;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  return (
    <form ref={formRef} action={(fd) => startTransition(() => setPhotoColour(fd))} className="mt-1.5">
      <input type="hidden" name="imageId" value={imageId} />
      <label className="flex flex-col gap-1">
        <span className="flex items-center gap-1 text-2xs uppercase tracking-widest text-ink-muted">
          Shows
          {pending ? <Loader2 size={11} className="animate-spin" aria-hidden="true" /> : null}
        </span>
        <select
          name="colour"
          defaultValue={colour ?? ""}
          aria-label={`Colour shown in photo ${index + 1}`}
          onChange={() => formRef.current?.requestSubmit()}
          className={
            "h-9 w-full rounded-md border bg-surface px-2 text-xs text-ink " +
            (colour ? "border-surface-brand bg-surface-brand-wash" : "border-border-control")
          }
        >
          <option value="">All colours</option>
          {colours.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
    </form>
  );
}
