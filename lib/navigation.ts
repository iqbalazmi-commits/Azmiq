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

export async function getShopMenu(): Promise<{ header: MenuItem[]; footer: MenuItem[] }> {
  try {
    const sections = (await getCategories()).filter((c) => c.showInMenu);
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
    console.error("[menu] falling back to the built-in menu", error);
    return { header: [...NAV], footer: [...FOOTER_LINKS.shop] };
  }
}
