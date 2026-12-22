-- Every copper bottle and jug is lacquered outside and bare copper inside
-- (confirmed by the owner, 22 Dec 2026). The old text called them unlacquered
-- and told customers to rub lemon and salt on the outside. Only the old wording
-- is replaced; anything the owner has rewritten in the admin is left alone.
UPDATE "products" SET "care_instructions" = 'Outside: wipe with a soft damp cloth and dry. Do not use lemon, salt, vinegar or abrasives on the outside, as they can damage the lacquer.

Inside: the bare copper will darken naturally. Clean it with lemon and salt, then rinse thoroughly and dry.

Hand wash only, never in a dishwasher. Dry it fully before storing, with any cap or lid off so air can circulate.' WHERE "care_instructions" LIKE '%cut a lemon in half%' AND "slug" <> 'azmiq-pure-copper-balls-handmade-with-cotton-pouch' AND ("slug" IN ('ayurvedic-copper-water-set', 'hammered-copper-jug-tumbler-set-ayurvedic-drinkware-collection', 'hammered-copper-jug-with-brass-accents-tumblers-luxury-ayurvedic-set', 'pure-copper-water-bottle-set') OR "id" IN (SELECT pc."product_id" FROM "product_categories" pc JOIN "categories" c ON c."id" = pc."category_id" WHERE c."slug" IN ('copper-water-bottles', 'copper-jugs-pitchers')));
--> statement-breakpoint
UPDATE "products" SET "description" = regexp_replace(regexp_replace("description", 'no lining, no coating', 'no lining or coating inside', 'g'), 'No lining, no coating', 'No lining or coating inside', 'g') WHERE "slug" IN ('azmiq-pure-copper-water-bottle-500ml', 'hammered-copper-jug-with-lid-ayurvedic-water-pitcher', 'hammered-copper-jug-with-brass-accents-tumblers-luxury-ayurvedic-set', 'hammered-copper-jug-tumbler-set-ayurvedic-drinkware-collection');
--> statement-breakpoint
UPDATE "products" SET "description" = regexp_replace("description", 'Develops a [^•\n]*patina[^•\n]*', 'Protective lacquer outside; the bare copper inside darkens naturally') WHERE "slug" IN ('hammered-copper-jug-with-lid-ayurvedic-water-pitcher', 'hammered-copper-jug-with-brass-accents-tumblers-luxury-ayurvedic-set', 'hammered-copper-jug-tumbler-set-ayurvedic-drinkware-collection');
--> statement-breakpoint
UPDATE "products" SET "description" = replace("description", 'clean with lemon and salt; natural patina is normal', 'wipe the outside with a soft damp cloth; the copper inside darkens naturally') WHERE "slug" = 'pure-copper-water-bottle';
--> statement-breakpoint
UPDATE "products" SET "description" = replace(regexp_replace("description", 'polish with lemon.salt as needed', 'wipe the lacquered outside with a soft damp cloth'), 'Subtle surface variations and patina are', 'Subtle surface variations, and darkening inside, are') WHERE "slug" = 'ayurvedic-copper-water-bottle';
--> statement-breakpoint
UPDATE "products" SET "description" = replace("description", 'easy to polish as needed', 'wipe clean with a soft damp cloth') WHERE "slug" = 'ayurvedic-copper-water-set';
--> statement-breakpoint
UPDATE "products" SET "description" = replace(replace("description", 'preserve the finish as a rich patina develops', 'preserve the finish'), 'slows tarnish; patina with use', 'slows tarnish; the copper inside darkens with use') WHERE "slug" = 'pure-copper-water-bottle-set';
--> statement-breakpoint
UPDATE "products" SET "description" = replace("description", 'polish weekly with lemon and salt, and let a graceful patina develop over time', 'wipe the lacquered outside with a soft damp cloth, and let the copper inside darken naturally') WHERE "slug" LIKE 'premium-dual-hammered-copper-water-bottle%';
--> statement-breakpoint
UPDATE "categories" SET "description" = replace("description", 'Unlined, unlacquered and leak-proof', 'Bare copper inside, protective lacquer outside and leak-proof') WHERE "slug" = 'copper-water-bottles';
--> statement-breakpoint
-- The Roma is a full-length coat (134-140cm on the supplied chart).
UPDATE "products" SET "description" = replace("description", 'cut to sit between the hip and the knee', 'cut long, to fall below the knee') WHERE "slug" = 'womens-leather-jacket';
