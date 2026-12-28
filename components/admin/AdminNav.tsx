"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight, BadgePercent, Boxes, ChartColumn, CreditCard, LayoutDashboard, LayoutList,
  MessageSquareQuote, MousePointerClick, Package, RotateCcw, Users, Warehouse,
} from "lucide-react";

/* The admin menu, grouped the way the work is: selling, the catalogue, and
   settings. The page you are on is highlighted. */

const GROUPS = [
  {
    heading: "Sell",
    items: [
      { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
      { href: "/admin/orders", label: "Orders", Icon: Package },
      { href: "/admin/sales", label: "Sales", Icon: ChartColumn },
      { href: "/admin/visits", label: "Visits & carts", Icon: MousePointerClick },
      { href: "/admin/customers", label: "Customers", Icon: Users },
      { href: "/admin/returns", label: "Returns", Icon: RotateCcw },
    ],
  },
  {
    heading: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", Icon: Boxes },
      { href: "/admin/sections", label: "Sections", Icon: LayoutList },
      { href: "/admin/inventory", label: "Stock", Icon: Warehouse },
      { href: "/admin/discounts", label: "Discounts", Icon: BadgePercent },
      { href: "/admin/reviews", label: "Reviews", Icon: MessageSquareQuote },
    ],
  },
  {
    heading: "Settings",
    items: [
      { href: "/admin/redirects", label: "Redirects", Icon: ArrowLeftRight },
      { href: "/admin/payments", label: "Payments & email", Icon: CreditCard },
    ],
  },
];

export function AdminNav() {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <div className="flex flex-col gap-5 px-3 pb-4">
      {GROUPS.map((group) => (
        <div key={group.heading}>
          <p className="px-3 pb-1.5 text-2xs uppercase tracking-widest text-ink-on-inverse-muted">{group.heading}</p>
          <ul className="flex flex-wrap gap-1 lg:flex-col">
            {group.items.map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors " +
                      (active
                        ? "bg-white/15 font-medium text-ink-inverse shadow-[inset_3px_0_0_var(--color-accent-gold)]"
                        : "text-ink-inverse/80 hover:bg-white/10 hover:text-ink-inverse")
                    }
                  >
                    <Icon size={17} aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
