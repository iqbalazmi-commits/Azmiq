-- UK delivery is free on every order. The UK rate becomes £0 with no
-- threshold. Matched as text because some databases hold the zone's country
-- list as a JSON string ('["GB"]') rather than an array.
UPDATE "shipping_rates" SET "amount" = 0, "free_over" = NULL
WHERE "currency" = 'GBP'
  AND "zone_id" IN (SELECT "id" FROM "shipping_zones" WHERE position('GB' in "countries"::text) > 0);
--> statement-breakpoint
-- The Google descriptions written on 15 Dec said "Free UK delivery over £50".
-- Only those exact wordings are updated; a description written in the admin
-- is left alone.
UPDATE "products" SET "seo_description" = replace("seo_description", ' Free UK delivery over £50.', ' Free UK delivery.')
WHERE "seo_description" LIKE '% Free UK delivery over £50.';
