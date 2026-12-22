/* Copper products with "watch it age" images in public/images/patina/
   (built by scripts/build-patina-images.ts from a real product photo). */

// Empty since Dec 2026: every bottle and jug is lacquered outside, so the outside
// is not meant to darken. Only add a piece whose outside is bare copper.
const PATINA = new Set<string>([]);

export type PatinaImages = { new: string; months: string; year: string };

export function patinaFor(slug: string): PatinaImages | null {
  if (!PATINA.has(slug)) return null;
  const base = `/images/patina/${slug}`;
  return { new: `${base}-new.jpg`, months: `${base}-months.jpg`, year: `${base}-year.jpg` };
}
