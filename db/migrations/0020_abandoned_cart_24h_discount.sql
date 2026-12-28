ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "recovery_second_sent_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "recovery_discount_code" text;
--> statement-breakpoint
ALTER TABLE "discounts" ADD COLUMN IF NOT EXISTS "assigned_email" text;
--> statement-breakpoint
ALTER TABLE "discounts" ADD COLUMN IF NOT EXISTS "source_order_id" text REFERENCES "orders"("id") ON DELETE SET NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "discounts_source_order_idx" ON "discounts" ("source_order_id") WHERE "source_order_id" IS NOT NULL;
