/* Size guides for the leather coats and jackets, shown beside the size choice.
   Measurements are in inches, as supplied; centimetres are worked out from them.
   A product with no entry here has no size guide. */

type Measure = number | [from: number, to: number];

export type SizeGuide = {
  title: string;
  sizes: string[];
  /** The first row is the wearer's own chest; the rest are the chart's measurements. */
  rows: { label: string; inches: Measure[] }[];
};

const SIZES = ["S", "M", "L", "XL", "XXL"];

const GUIDES: Record<string, SizeGuide> = {
  "mens-leather-jacket": {
    title: "Men’s jacket size guide",
    sizes: SIZES,
    rows: [
      { label: "Suitable for chest", inches: [[36, 37], [38, 39], [40, 41], [42, 43], [44, 45]] },
      { label: "Chest", inches: [42, 44, 46, 48, 50] },
      { label: "Waist", inches: [37, 39, 41, 43, 45] },
      { label: "Hip", inches: [39, 41, 43, 45, 47] },
      { label: "Shoulder", inches: [17.5, 18, 18.5, 19, 19.5] },
      { label: "Sleeves", inches: [24.5, 25, 25.5, 26, 26.5] },
      { label: "Length", inches: [24.5, 25, 26, 26.5, 27] },
    ],
  },
  // From the supplied long coat chart, given in cm (2.54cm to the inch).
  "womens-leather-jacket": {
    title: "Women’s long coat size guide",
    sizes: SIZES,
    rows: [
      { label: "Suitable for chest", inches: [[32, 33], [34, 35], [36, 37], [38, 39], [40, 41]] },
      { label: "Chest", inches: [36, 38, 40, 42, 44] },
      { label: "Waist", inches: [30, 32, 34, 36, 38] },
      { label: "Hip", inches: [36, 38, 40, 42, 44] },
      { label: "Shoulder", inches: [15.5, 16, 16.5, 17, 17.5] },
      { label: "Sleeves", inches: [23, 23.5, 24, 24.5, 25] },
      { label: "Length", inches: [53, 54, 54, 54, 55] },
    ],
  },
};

export function sizeGuideFor(slug: string): SizeGuide | null {
  return GUIDES[slug] ?? null;
}

export type SizeUnit = "in" | "cm";

/** Centimetres are rounded to the nearest half. */
export function formatMeasure(value: Measure, unit: SizeUnit): string {
  const show = (n: number) => String(unit === "cm" ? Math.round(n * 2.54 * 2) / 2 : n);
  return Array.isArray(value) ? value.map(show).join("–") : show(value);
}
