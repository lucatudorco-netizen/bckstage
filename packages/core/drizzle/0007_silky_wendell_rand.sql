DROP INDEX "posts_platform_external_uq";--> statement-breakpoint
CREATE UNIQUE INDEX "posts_artist_platform_external_uq" ON "posts" USING btree ("artist_id","platform","external_id");