ALTER TABLE "categories" ADD COLUMN "menu_label" text;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "show_in_menu" boolean DEFAULT true NOT NULL;--> statement-breakpoint
-- Sections now drive the shop menu, so the existing ones get the labels and the
-- order the menu already had. Nothing on the live site changes.
UPDATE "categories" SET "menu_label" = 'Leather', "position" = 0 WHERE "slug" = 'leather-jackets';
--> statement-breakpoint
UPDATE "categories" SET "menu_label" = 'Copperware', "position" = 1 WHERE "slug" = 'copper-water-bottles';
--> statement-breakpoint
UPDATE "categories" SET "menu_label" = 'Jugs & Pitchers', "position" = 2 WHERE "slug" = 'copper-jugs-pitchers';
--> statement-breakpoint
UPDATE "categories" SET "menu_label" = 'Kitchen', "position" = 3 WHERE "slug" = 'kitchen-utensils';
--> statement-breakpoint
UPDATE "categories" SET "menu_label" = 'Shoes', "position" = 4 WHERE "slug" = 'shoes';
--> statement-breakpoint
UPDATE "categories" SET "menu_label" = 'Toys', "position" = 5 WHERE "slug" = 'toys';
--> statement-breakpoint
UPDATE "categories" SET "menu_label" = 'Gifts', "position" = 6 WHERE "slug" = 'wellness-gift-sets';
--> statement-breakpoint
UPDATE "categories" SET "show_in_menu" = false, "position" = 7 WHERE "slug" = 'copper-accessories';
