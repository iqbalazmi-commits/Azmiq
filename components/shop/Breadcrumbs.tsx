import Link from "next/link";
import { ChevronRight } from "lucide-react";

/* Visible breadcrumbs matching the BreadcrumbList JSON-LD. Google will not
   render a breadcrumb trail from markup that has no on-page counterpart, and
   more importantly it is the fastest way back up for anyone who arrived from
   search rather than the home page. */

export function Breadcrumbs({ trail }: { trail: { name: string; path: string }[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
        {trail.map((crumb, index) => {
          const isLast = index === trail.length - 1;
          return (
            // On a phone the last crumb (the page's own name) is left out: the
            // heading right below says it, and a long product name wrapped
            // over three lines pushed the photos down.
            <li
              // Index too: on the Terms page "Policies" and "Terms" share an address.
              key={`${index}-${crumb.path}`}
              className={"items-center gap-1.5 " + (isLast && index > 1 ? "hidden sm:flex" : "flex")}
            >
              {index > 0 ? (
                <ChevronRight size={14} aria-hidden="true" className="text-ink-muted/70" />
              ) : null}
              {isLast ? (
                <span aria-current="page" className="line-clamp-1 text-ink">
                  {crumb.name}
                </span>
              ) : (
                <Link href={crumb.path} className="underline-offset-4 hover:text-ink hover:underline">
                  {crumb.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
