ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "tracking_consent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "meta_match" jsonb;
