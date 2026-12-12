CREATE TABLE "archive_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"artist_id" uuid NOT NULL,
	"source" text NOT NULL,
	"external_id" text,
	"title" text NOT NULL,
	"url" text,
	"thumb_url" text,
	"duration_sec" double precision,
	"views" integer,
	"views_source" text,
	"published_at" timestamp with time zone,
	"status" text DEFAULT 'listed' NOT NULL,
	"media_id" uuid,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "source_items" jsonb;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "ai_generated" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "planned_posts" ADD COLUMN "rescheduled_from" date;--> statement-breakpoint
ALTER TABLE "planned_posts" ADD COLUMN "suggested_refresh_media_id" uuid;--> statement-breakpoint
ALTER TABLE "archive_items" ADD CONSTRAINT "archive_items_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "public"."artists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "archive_items" ADD CONSTRAINT "archive_items_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "archive_items_artist_idx" ON "archive_items" USING btree ("artist_id");--> statement-breakpoint
CREATE UNIQUE INDEX "archive_items_external_idx" ON "archive_items" USING btree ("artist_id","source","external_id");