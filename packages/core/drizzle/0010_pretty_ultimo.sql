ALTER TABLE "media" ADD COLUMN "title" text;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "label" text;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "source_platform" text;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "post_id" uuid;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "video_card" jsonb;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "transcript" jsonb;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "thumb_path" text;