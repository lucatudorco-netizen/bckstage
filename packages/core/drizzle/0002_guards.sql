ALTER TABLE "metric_snapshots" ADD COLUMN "day" date GENERATED ALWAYS AS ((timezone('Europe/Bucharest', captured_at))::date) STORED NOT NULL;--> statement-breakpoint
ALTER TABLE "planned_posts" ADD COLUMN "approved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "planned_posts" ADD COLUMN "approved_by" text;--> statement-breakpoint
CREATE UNIQUE INDEX "publish_jobs_post_platform_uq" ON "publish_jobs" USING btree ("planned_post_id","platform");--> statement-breakpoint
ALTER TABLE "metric_snapshots" ADD CONSTRAINT "metric_snapshots_daily_uq" UNIQUE NULLS NOT DISTINCT("artist_id","platform","metric","subject","day");