/* Size guides for the leather jackets, shown beside the size choice and as
   the last gallery images. Measurements are in inches, as supplied on the
   AZMIQ men's and women's charts (28 Dec 2026); centimetres are worked out
   from them. Every men's/women's leather jacket gets its chart; a product
   that is not a men's or women's jacket has no size guide. */

type Measure = number | [from: number, to: number];

export type SizeGuide = {
  title: string;
  sizes: string[];
  /** The first row is the wearer's own chest; the rest are the chart's measurements. */
  rows: { label: string; inches: Measure[] }[];
  /** The supplied AZMIQ chart artwork, also appended to the gallery. */
  chartImage: { url: string; alt: string; width: number; height: number };
  /** Optional "how to measure" artwork shown under the chart. */
  measureImage?: { url: string; alt: string; width: number; height: number };
};

const CHART_SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

const MENS: SizeGuide = {
  title: "Men’s jacket size guide",
  sizes: CHART_SIZES,
  rows: [
    { label: "Suitable for chest", inches: [[34, 35], [36, 37], [38, 39], [40, 41], [42, 43], [44, 45], [46, 47]] },
    { label: "Chest", inches: [40, 42, 44, 46, 48, 50, 52] },
    { label: "Waist", inches: [35, 37, 39, 41, 43, 45, 47] },
    { label: "Hip", inches: [37, 39, 41, 43, 45, 47, 49] },
    { label: "Shoulder", inches: [17, 17.5, 18, 18.5, 19, 19.5, 20] },
    { label: "Sleeves", inches: [24, 24.5, 25, 25.5, 26, 26.5, 27] },
    { label: "Length", inches: [24, 24.5, 25, 26, 26.5, 27, 27.5] },
  ],
  chartImage: {
    url: "/images/size-guides/mens-jacket-size-chart.svg",
    alt: "AZMIQ men's jacket size chart in inches, XS to 3XL",
    width: 1400,
    height: 933,
  },
};

const WOMENS: SizeGuide = {
  title: "Women’s jacket size guide",
  sizes: CHART_SIZES,
  rows: [
    { label: "Suitable for chest", inches: [[30, 31], [32, 33], [34, 35], [36, 37], [38, 39], [40, 41], [42, 43]] },
    { label: "Chest", inches: [34, 36, 38, 40, 42, 44, 46] },
    { label: "Waist", inches: [26, 28, 30, 32, 34, 36, 38] },
    { label: "Hip", inches: [34, 36, 38, 40, 42, 44, 46] },
    { label: "Shoulder", inches: [14.5, 15, 15.5, 16, 16.5, 17, 17.5] },
    { label: "Sleeves", inches: [22.5, 23, 23.5, 24, 24.5, 25, 25.5] },
  ],
  chartImage: {
    url: "/images/size-guides/womens-jacket-size-chart.svg",
    alt: "AZMIQ women's jacket size chart in inches, XS to 3XL",
    width: 1400,
    height: 933,
  },
  measureImage: {
    url: "/images/size-guides/how-to-measure-women.svg",
    alt: "How to measure for a women's jacket: length, chest, waist, hips, sleeves and shoulder",
    width: 500,
    height: 492,
  },
};

/* The Roma women's long coat keeps its own chart: the supplied women's
   jacket chart has no length row, and a long coat is bought on length. */
const WOMENS_LONG_COAT: SizeGuide = {
  title: "Women’s long coat size guide",
  sizes: ["S", "M", "L", "XL", "XXL"],
  rows: [
    { label: "Suitable for chest", inches: [[32, 33], [34, 35], [36, 37], [38, 39], [40, 41]] },
    { label: "Chest", inches: [36, 38, 40, 42, 44] },
    { label: "Waist", inches: [30, 32, 34, 36, 38] },
    { label: "Hip", inches: [36, 38, 40, 42, 44] },
    { label: "Shoulder", inches: [15.5, 16, 16.5, 17, 17.5] },
    { label: "Sleeves", inches: [23, 23.5, 24, 24.5, 25] },
    { label: "Length", inches: [53, 54, 54, 54, 55] },
  ],
  chartImage: WOMENS.chartImage,
  measureImage: WOMENS.measureImage,
};

const OVERRIDES: Record<string, SizeGuide> = {
  "mens-leather-jacket": MENS,
  "womens-leather-jacket": WOMENS_LONG_COAT,
};

export type SizeGuideProduct = {
  slug: string;
  title?: string;
  categorySlugs?: string[];
};

/** The chart for a product: every men's leather jacket gets the men's
    chart and every women's leather jacket the women's chart, including the
    jackets imported from Amazon. Anything else gets none. */
export function sizeGuideFor(product: SizeGuideProduct | string): SizeGuide | null {
  const p: SizeGuideProduct = typeof product === "string" ? { slug: product } : product;
  if (OVERRIDES[p.slug]) return OVERRIDES[p.slug];

  const haystack = `${p.slug} ${p.title ?? ""}`.toLowerCase().replace(/-/g, " ");
  const isJacket =
    (p.categorySlugs ?? []).some((s) => s.startsWith("leather")) ||
    /jacket|coat|bomber|biker/.test(haystack);
  if (!isJacket) return null;
  if (/\bwomen'?s?\b|female|ladies/.test(haystack)) return WOMENS;
  if (/\bmen'?s?\b|\bman\b|male/.test(haystack)) return MENS;
  return null;
}

export type SizeUnit = "in" | "cm";

/** Centimetres are rounded to the nearest half. */
export function formatMeasure(value: Measure, unit: SizeUnit): string {
  const show = (n: number) => String(unit === "cm" ? Math.round(n * 2.54 * 2) / 2 : n);
  return Array.isArray(value) ? value.map(show).join("–") : show(value);
}
