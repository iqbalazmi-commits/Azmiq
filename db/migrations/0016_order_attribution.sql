ALTER TABLE "orders" ADD COLUMN "ad_attribution" jsonb;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "tracking_consent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "meta_match" jsonb;