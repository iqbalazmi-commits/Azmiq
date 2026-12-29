/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The Docker image (Dockerfile) sets NEXT_OUTPUT=standalone to get a small
  // self-contained server. Netlify's adapter does its own packaging, so the
  // normal output is kept everywhere else.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" } : {}),
  poweredByHeader: false,
  // Pin the workspace root. Without this, an unrelated package-lock.json in a
  // parent directory (e.g. the user's home folder) makes Turbopack infer the
  // wrong root and resolve node_modules — including Tailwind's native oxide
  // binding — from the wrong place.
  turbopack: { root: import.meta.dirname },
  // Native/WASM packages must not be bundled by webpack.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  images: {
    formats: ["image/avif", "image/webp"],
    // Product photography is the LCP element on almost every page, so the
    // breakpoint list is tuned to the actual layout rather than left default.
    deviceSizes: [420, 640, 828, 1080, 1200, 1600, 2048],
    imageSizes: [96, 160, 256, 384],
    // Imported Amazon jacket photography is hosted on Amazon's CDN.
    // Without this, next/image rejects those external URLs and cards render blank.
    remotePatterns: [{ protocol: "https", hostname: "m.media-amazon.com" }],
    // Optimised images were revalidated after Next's 60-second default.
    // A week keeps repeat visits fast; a replaced photo at the same URL can
    // take up to that long to refresh in the optimiser cache.
    minimumCacheTTL: 604800,
  },
  // A page waiting on a busy production database gets 3 minutes rather than
  // Next's default 60 seconds before the build gives up on it (the 14 Dec
  // deploy failed on that limit).
  staticPageGenerationTimeout: 180,
  experimental: {
    // Each build worker renders at most 3 pages at once, matching its 3
    // database connections (db/index.ts), so pages never queue behind one
    // another for a connection. Next's default is 8.
    staticGenerationMaxConcurrency: 3,
    optimizePackageImports: ["lucide-react"],
    // Admin photo uploads. The browser shrinks photos to well under 1 MB
    // first; 5mb leaves room for the odd large PNG and stays under the 6 MB
    // request limit of Netlify functions.
    serverActions: { bodySizeLimit: "5mb" },
  },
  // Old Shopify addresses. The shop ran on Shopify before this site, and
  // Google still has those links indexed (Search Console reports them as
  // 404s). Each pattern is sent permanently to the page that replaced it, so
  // the ranking those links earned carries over. Individual renamed products
  // are handled by the redirects table in the admin instead.
  async redirects() {
    return [
      // Shopify's product-inside-a-collection links.
      { source: "/collections/:collection/products/:product", destination: "/products/:product", permanent: true },
      { source: "/collections/frontpage", destination: "/collections/all", permanent: true },
      { source: "/collections/all-products", destination: "/collections/all", permanent: true },
      { source: "/products", destination: "/collections/all", permanent: true },
      { source: "/collections", destination: "/collections/all", permanent: true },
      // Shopify's built-in policy pages.
      { source: "/policies/refund-policy", destination: "/policies/refunds", permanent: true },
      { source: "/policies/privacy-policy", destination: "/policies/privacy", permanent: true },
      { source: "/policies/terms-of-service", destination: "/policies/terms", permanent: true },
      { source: "/policies/shipping-policy", destination: "/policies/shipping", permanent: true },
      // Shopify's standard pages.
      { source: "/pages/about", destination: "/about", permanent: true },
      { source: "/pages/about-us", destination: "/about", permanent: true },
      { source: "/pages/our-story", destination: "/about", permanent: true },
      { source: "/pages/contact", destination: "/contact", permanent: true },
      { source: "/pages/contact-us", destination: "/contact", permanent: true },
      { source: "/pages/faq", destination: "/contact", permanent: true },
      { source: "/pages/faqs", destination: "/contact", permanent: true },
      { source: "/pages/returns", destination: "/returns", permanent: true },
      { source: "/pages/shipping", destination: "/policies/shipping", permanent: true },
      { source: "/account/login", destination: "/account/sign-in", permanent: true },
      { source: "/account/register", destination: "/account/sign-in", permanent: true },
      // Short aliases searchers and old links use for the main collections
      // and guides. Each lands on the one canonical page for that search.
      { source: "/collections/copper-bottles", destination: "/collections/copper-water-bottles", permanent: true },
      { source: "/collections/copper-bottle", destination: "/collections/copper-water-bottles", permanent: true },
      { source: "/collections/leather", destination: "/collections/leather-jackets", permanent: true },
      { source: "/collections/acacia-wood", destination: "/collections/kitchen-utensils", permanent: true },
      { source: "/pages/tamra-jal", destination: "/ayurveda", permanent: true },
      { source: "/tamra-jal", destination: "/ayurveda", permanent: true },
      { source: "/pages/copper-care", destination: "/copper-care", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://js.stripe.com\")" },
        ],
      },
      {
        // Generated artwork and fonts are immutable and content-addressed.
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // Hashed build assets (JS/CSS/fonts) never change at the same URL.
        source: "/_next/static/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // 3D models: cached for a day, not forever, because a rebuilt model
        // keeps its file name.
        source: "/models/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400" }],
      },
    ];
  },
};
export default nextConfig;
