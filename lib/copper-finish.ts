/* Copper products with a protective lacquer on the OUTSIDE (confirmed by the
   owner, Dec 2026). The inside is always bare copper. Lemon, salt and vinegar
   can damage lacquer, so these pages do not link to the general copper guide. */

const LACQUERED_OUTSIDE = new Set([
  "premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant",
]);

export function isLacqueredOutside(slug: string): boolean {
  return LACQUERED_OUTSIDE.has(slug);
}
