-- Hammered bottle: 920ml, lacquered outside, bare copper inside (confirmed by
-- the owner, 22 Dec 2026). Lemon and salt can damage the lacquer, so that
-- advice now covers the inside only. Wording the owner has since rewritten in
-- the admin is left alone: only the old text is replaced.
UPDATE "products" SET "capacity_ml" = 920 WHERE "slug" = 'premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant' AND "capacity_ml" IS NULL;
--> statement-breakpoint
UPDATE "variants" SET "title" = '920ml', "capacity_ml" = 920 WHERE "title" = 'Standard' AND "product_id" IN (SELECT "id" FROM "products" WHERE "slug" = 'premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant');
--> statement-breakpoint
UPDATE "products" SET "description" = replace("description", '; polish weekly with lemon and salt. Avoid dishwasher and abrasives. A natural patina and subtle marks are normal', '. Wipe the lacquered outside with a soft damp cloth. Avoid dishwasher and abrasives. The bare copper inside darkens naturally, and subtle hammer marks are normal') WHERE "slug" = 'premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant';
--> statement-breakpoint
UPDATE "products" SET "care_instructions" = 'Outside: wipe with a soft damp cloth and dry. Do not use lemon, salt, vinegar or abrasives on the outside, as they can damage the lacquer.

Inside: the bare copper will darken naturally. Clean it with lemon and salt, then rinse thoroughly and dry.

Hand wash only, never in a dishwasher. Store with the cap off so air can circulate.' WHERE "slug" = 'premium-handcrafted-hammered-copper-water-bottle-leak-proof-rust-resistant' AND "care_instructions" LIKE '%cut a lemon in half%';
--> statement-breakpoint
-- Roma trench: the colour was misspelled "Burgendy", and the text said black
-- although it is sold in black and burgundy. SKUs and past orders are untouched.
UPDATE "variants" SET "title" = replace("title", 'Burgendy', 'Burgundy') WHERE "title" LIKE 'Burgendy / %' AND "product_id" IN (SELECT "id" FROM "products" WHERE "slug" = 'womens-leather-jacket');
--> statement-breakpoint
UPDATE "product_images" SET "colour" = 'Burgundy' WHERE "colour" = 'Burgendy' AND "product_id" IN (SELECT "id" FROM "products" WHERE "slug" = 'womens-leather-jacket');
--> statement-breakpoint
UPDATE "products" SET "summary" = replace("summary", 'double-breasted black leather trench', 'double-breasted leather trench'), "description" = replace("description", 'Full-grain black leather outer', 'Full-grain leather outer'), "finish" = replace("finish", 'Black full-grain leather', 'Full-grain leather') WHERE "slug" = 'womens-leather-jacket';
