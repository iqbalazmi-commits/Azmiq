/* Every AZMIQ copper bottle and jug has a protective lacquer on the OUTSIDE and
   bare copper inside (confirmed by the owner, Dec 2026). Lemon, salt and vinegar
   can damage lacquer, so they are only ever recommended for the inside.
   Goes by category, so a new bottle or jug gets the right wording by itself.
   The copper balls are not lacquered. */

const LACQUERED_CATEGORIES = ["copper-water-bottles", "copper-jugs-pitchers"];

/** Gift sets holding a lacquered bottle or jug, which sit in their own category. */
const LACQUERED_SETS = new Set([
  "ayurvedic-copper-water-set",
  "hammered-copper-jug-tumbler-set-ayurvedic-drinkware-collection",
  "hammered-copper-jug-with-brass-accents-tumblers-luxury-ayurvedic-set",
  "pure-copper-water-bottle-set",
]);

/** Bare copper all over, although it is also listed among the bottles. */
const NOT_LACQUERED = new Set(["azmiq-pure-copper-balls-handmade-with-cotton-pouch"]);

export function isLacqueredOutside(product: { slug: string; categorySlugs: string[] }): boolean {
  if (NOT_LACQUERED.has(product.slug)) return false;
  return (
    LACQUERED_SETS.has(product.slug) ||
    product.categorySlugs.some((slug) => LACQUERED_CATEGORIES.includes(slug))
  );
}
