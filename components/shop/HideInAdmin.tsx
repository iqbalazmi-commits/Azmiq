"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/* The shop's header, footer and cookie banner sit in the root layout, so
   without this they would also wrap the admin panel, which has its own
   menu. Admin pages are only ever seen by the shop owner. */

export function HideInAdmin({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return pathname?.startsWith("/admin") ? null : <>{children}</>;
}
