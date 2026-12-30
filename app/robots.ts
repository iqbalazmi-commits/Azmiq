import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// Personal, transactional or infinite surfaces. Blocking them keeps crawl
// budget on the catalogue, where it earns something. The same disallows apply
// to every crawler below, including AI search and Bing.
const DISALLOW = [
  "/cart",
  "/checkout",
  "/account",
  "/admin",
  "/api/",
  "/search",
  "/*?*sort=",
  "/*?*finish=",
  "/*?*capacity=",
  "/*?*price=",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: DISALLOW,
      },
      // ChatGPT / OpenAI search indexing and user-triggered browsing, plus
      // Bing (which also powers several AI search surfaces). Explicitly
      // allowed so AZMIQ products can be found and cited there.
      {
        userAgent: ["OAI-SearchBot", "ChatGPT-User", "Bingbot"],
        allow: "/",
        disallow: DISALLOW,
      },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
