import { getCategories } from "@/lib/data";
import { FOOTER_LINKS, NAV } from "@/lib/site";

/* ===========================================================================
   SHOP MENU

   The top menu and the footer's "Shop" column are built from the sections
   managed in Admin -> Sections, so adding, renaming, hiding or reordering a
   section there changes the menu without a code change.

   If the database cannot be read, the menu falls back to the fixed list in
   lib/site.ts rather than taking the whole page down with it.
   =========================================================================== */

export type MenuItem = { title: string; href: string };
type ShopMenu = { header: MenuItem[]; footer: MenuItem[] };

const FALLBACK: ShopMenu = { header: [...NAV], footer: [...FOOTER_LINKS.shop] };

/* During `next build` every page is rendered at once, in several workers,
   and each page shows the menu. Asking the database once per page opened
   more connections than the production pooler allows, the same way product
   pages broke the build until 11 Dec. So while building, each worker asks
   once and every page shares the answer; on the live site it is read per
   render as normal, so an edit in admin shows up straight away. */
const BUILDING = process.env.NEXT_PHASE === "phase-production-build";
let buildMenu: Promise<ShopMenu> | null = null;

/** Never let the menu hold a page up: after this long, use the fixed list. */
const TIMEOUT_MS = 8000;

export function getShopMenu(): Promise<ShopMenu> {
  if (BUILDING) return (buildMenu ??= loadMenu());
  return loadMenu();
}

async function loadMenu(): Promise<ShopMenu> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`no answer after ${TIMEOUT_MS / 1000}s`)), TIMEOUT_MS);
    });
    const sections = (await Promise.race([getCategories(), timeout])).filter((c) => c.showInMenu);
    return {
      header: [
        { title: "Home", href: "/" },
        ...sections.map((c) => ({ title: c.menuLabel || c.title, href: `/collections/${c.slug}` })),
      ],
      footer: [
        { title: "All products", href: "/collections/all" },
        ...sections.map((c) => ({ title: c.title, href: `/collections/${c.slug}` })),
      ],
    };
  } catch (error) {
    console.error("[menu] falling back to the built-in menu:", error instanceof Error ? error.message : error);
    return FALLBACK;
  } finally {
    clearTimeout(timer);
  }
}
