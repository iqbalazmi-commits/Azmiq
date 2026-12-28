CREATE TABLE IF NOT EXISTS "analytics_events" (
  "id" text PRIMARY KEY NOT NULL,
  "event" text NOT NULL,
  "session_hash" text NOT NULL,
  "path" text NOT NULL,
  "product_title" text,
  "source" text,
  "value_minor" integer,
  "currency" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "analytics_events_created_idx" ON "analytics_events" ("created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "analytics_events_event_created_idx" ON "analytics_events" ("event", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "analytics_events_session_idx" ON "analytics_events" ("session_hash");
