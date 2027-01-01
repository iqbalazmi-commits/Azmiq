"use client";

import { useLinkStatus } from "next/link";
import { Loader2 } from "lucide-react";

/* Spinner inside a link while its navigation is in flight. Basket and
   checkout are dynamic routes, so on a phone the tap could look frozen for
   seconds with nothing moving. Fixed size, so the label does not shift. */
export function PendingHint() {
  const { pending } = useLinkStatus();
  return (
    <span aria-hidden="true" className="inline-flex h-4 w-4 shrink-0 items-center justify-center">
      {pending ? <Loader2 size={16} className="animate-spin" /> : null}
    </span>
  );
}
