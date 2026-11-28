ALTER TABLE "orders" DROP COLUMN "tax_total";
--> statement-breakpoint
-- The Europe delivery zone told customers import VAT was collected at checkout
-- (IOSS). It is not: AZMIQ is not VAT-registered. Only the seeded wording is
-- replaced, so a notice the owner has rewritten in the admin is left alone.
UPDATE "shipping_zones" SET "duties_notice" = 'Import duties and local taxes may be payable to the carrier on delivery.' WHERE "duties_notice" = 'Import VAT is collected at checkout for orders under EUR 150.';
