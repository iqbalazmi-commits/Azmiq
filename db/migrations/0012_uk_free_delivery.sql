-- The site promises "£5 UK delivery, free over £50" in its header, policies
-- and checkout. A UK delivery rate with no free-over amount saved charged £5
-- on any basket, so make sure the UK rate has the £50 threshold. A rate that
-- already has a threshold (set deliberately) is left alone.
-- countries is searched as text, because some databases hold the list as a
-- JSON string ('["GB"]') rather than an array; "GB" only appears as GB.
UPDATE "shipping_rates" SET "free_over" = 5000
WHERE "free_over" IS NULL
  AND "amount" > 0
  AND "currency" = 'GBP'
  AND "zone_id" IN (SELECT "id" FROM "shipping_zones" WHERE position('GB' in "countries"::text) > 0);
