import { HeaderShell } from "./HeaderShell";
import { CurrencySwitcher } from "./CurrencySwitcher";
import { getShopMenu } from "@/lib/navigation";

/* The header is in the root layout, so anything it reads per request makes
   every page on the site render per request. It reads nothing on the server:
   basket count, account state and currency all come from cookies in the
   browser (lib/browser-state.ts). The menu is the one server read: the
   sections from Admin -> Sections, which are the same for every visitor. */

export async function Header() {
  const menu = await getShopMenu();
  return <HeaderShell nav={menu.header} currencySwitcher={<CurrencySwitcher />} />;
}
