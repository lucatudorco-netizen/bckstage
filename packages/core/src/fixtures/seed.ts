/**
 * Loads the demo fixtures into Postgres. Idempotent: demo rows are deleted and
 * re-inserted with the same ids, with every date relative to `today`.
 * Used by `pnpm db:seed` and (chunk 5) by POST /api/dev/scenario/:id.
 */
import { eq, inArray } from "drizzle-orm";
import type { Db } from "../db/client";
import * as t from "../db/schema";
import { addDays, DEFAULT_TZ, todayIn, zonedInstant } from "../lib/dates";
import { demoId, seededRandom } from "../lib/demo-id";
import { releaseDeadlines } from "../rules/releaseDeadlines";
import { humanDate } from "../rules/humanQuestions";
import { formatName } from "../agents/refs";
import { isTopCity, showMoment } from "../rules/keyMoments";
import { buildContext, median, metricSeries, plannedPostId } from "./build";
import { DEMO_ARTIST_KEYS, demoArtists, demoUserFor } from "./index";
import { demoLabel, demoTrends, shadowArtists, shapeFactor } from "./label";
import type { DemoArtistKey } from "./types";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const at = (day: string, time = "06:00") => zonedInstant(day, time, DEFAULT_TZ);
/** Seeded timestamps never lie in the future (seeding early in the day). */
const clampToNow = (d: Date) => (d.getTime() > Date.now() ? new Date() : d);

/** Label (organization), its admin user and the members' rows. */
async function seedLabel(tx: Tx) {
  await tx
    .insert(t.user)
    .values({ id: demoLabel.admin.id, name: demoLabel.admin.name, email: demoLabel.admin.email, emailVerified: true })
    .onConflictDoNothing();
  await tx
    .insert(t.organization)
    .values({ id: demoLabel.id, name: demoLabel.name, slug: demoLabel.slug, seats: demoLabel.seats, createdAt: new Date() })
    .onConflictDoUpdate({ target: t.organization.id, set: { name: demoLabel.name, seats: demoLabel.seats } });
  await tx
    .insert(t.member)
    .values({ id: `${demoLabel.id}-owner`, organizationId: demoLabel.id, userId: demoLabel.admin.id, role: "owner", createdAt: new Date() })
    .onConflictDoNothing();
}

/** One demo artist with everything the screens need. Deletes the old rows first. */
export async function seedDemoArtist(tx: Tx, key: DemoArtistKey, today: string) {
  const fx = demoArtists[key];
  const ctx = buildContext(fx, today);
  const u = demoUserFor(key);

  await tx.delete(t.artists).where(eq(t.artists.demoKey, key));
  await tx.insert(t.user).values({ id: u.id, name: fx.name, email: u.email, emailVerified: true }).onConflictDoNothing();
  await tx
    .insert(t.member)
    .values({ id: `${demoLabel.id}-${key}`, organizationId: demoLabel.id, userId: u.id, role: "member", createdAt: new Date() })
    .onConflictDoNothing();

  await tx.insert(t.artists).values({
    id: ctx.artistId,
    userId: u.id,
    orgId: demoLabel.id,
    name: fx.name,
    genre: fx.genre,
    city: fx.city,
    country: fx.country,
    spotifyArtistId: fx.spotifyArtistId,
    providerProfileId: `demo-profile-${key}`,
    handles: fx.handles,
    onboardingAnswers: fx.answers(ctx),
    isDemo: true,
    demoKey: key,
  });

  const platforms = Object.keys(fx.handles) as (keyof typeof fx.handles)[];
  await tx.insert(t.socialAccounts).values([
    ...platforms.map((platform) => ({
      artistId: ctx.artistId,
      platform,
      handle: fx.handles[platform] ?? null,
      connection: "provider" as const,
      providerAccountId: `demo-${key}-${platform}`,
      status: "connected" as const,
    })),
    { artistId: ctx.artistId, platform: "spotify" as const, handle: fx.name, connection: "manual" as const, providerAccountId: null, status: "connected" as const },
  ]);

  const capturedAt = clampToNow(at(today));
  await tx.insert(t.posts).values(
    ctx.posts.map((p) => ({
      id: p.id,
      artistId: ctx.artistId,
      platform: p.platform,
      externalId: `demo-${p.key}`,
      url: p.url,
      caption: p.caption,
      format: p.format,
      postedAt: clampToNow(p.postedAt),
      views: p.views,
      likes: p.likes,
      comments: p.comments,
      shares: p.shares,
      sound: p.sound,
      source: "demo" as const,
      capturedAt,
    })),
  );

  await tx.insert(t.metricSnapshots).values(
    fx.metrics.flatMap((series) =>
      metricSeries(fx, series, today).map((point) => ({
        artistId: ctx.artistId,
        platform: series.platform,
        metric: series.metric,
        subject: series.subject ?? null,
        value: point.value,
        source: "demo" as const,
        capturedAt: clampToNow(at(point.day)),
      })),
    ),
  );

  await tx.insert(t.releases).values({
    id: ctx.releaseId,
    artistId: ctx.artistId,
    title: fx.release.title,
    type: fx.release.type,
    releaseDate: ctx.releaseDate,
    status: fx.release.offset > 0 ? "planned" : "released",
  });
  await tx.insert(t.goals).values({
    id: ctx.goalId,
    artistId: ctx.artistId,
    title: fx.goal.title,
    metric: fx.goal.metric,
    target: fx.goal.target,
    subject: fx.goal.subject ?? null,
    deadline: addDays(today, fx.goal.deadlineOffset),
  });

  const sheet = fx.persona(ctx);
  await tx.insert(t.personas).values({ id: demoId(`${key}/persona/1`), artistId: ctx.artistId, version: 1, sheet, dataGaps: sheet.dataGaps });
  if (fx.preferences.length) {
    await tx.insert(t.preferences).values(fx.preferences.map((p) => ({ artistId: ctx.artistId, ...p })));
  }

  // The active plan: content posts, release deadlines and key moments live in planned_posts.
  const ideas = fx.planned(ctx);
  const offsets = ideas.map((i) => i.offset);
  const timelineId = demoId(`${key}/timeline/1`);
  await tx.insert(t.timelines).values({
    id: timelineId,
    artistId: ctx.artistId,
    type: key === "trap" ? "release_campaign" : key === "pop" ? "milestone_push" : "tour",
    goal: fx.goal.title,
    goalId: ctx.goalId,
    releaseId: ctx.releaseId,
    periodStart: addDays(today, Math.min(...offsets)),
    periodEnd: addDays(today, Math.max(...offsets)),
    postsCount: ideas.length,
    status: "active",
  });

  const contentRows = ideas.map((idea) => ({
    id: plannedPostId(key, idea.offset),
    timelineId,
    artistId: ctx.artistId,
    date: addDays(today, idea.offset),
    time: idea.time,
    platforms: idea.platforms,
    format: idea.format,
    title: idea.title,
    script: idea.script,
    caption: idea.caption,
    hashtags: idea.hashtags,
    why: idea.why,
    dataRefs: idea.refs,
    servesGoal: fx.goal.title,
    kind: "content" as const,
    criticVerdict: "approve" as const,
    status: idea.status,
    approvedAt: ["approved", "media_ready", "publishing", "posted", "missed"].includes(idea.status) ? at(addDays(today, Math.min(idea.offset, 0) - 3)) : null,
    approvedBy: ["approved", "media_ready", "publishing", "posted", "missed"].includes(idea.status) ? u.id : null,
  }));

  const showDeadlines = fx.release.offset >= -14;
  const deadlineRows = showDeadlines
    ? releaseDeadlines(ctx.releaseDate, fx.release.title).map((d) => ({
        id: demoId(`${key}/deadline/${d.key}`),
        timelineId,
        artistId: ctx.artistId,
        date: d.date,
        title: d.title,
        dataRefs: [ctx.releaseRef(`${fx.release.title}: lansare ${humanDate(ctx.releaseDate)}`)],
        kind: "deadline" as const,
        // Markers, not posts: never "posted" without a publish record (status rules only apply to content).
        status: "approved" as const,
      }))
    : [];

  const momentRows = fx.keyMoments(ctx).map((m, i) => ({
    id: demoId(`${key}/moment/${i}`),
    timelineId,
    artistId: ctx.artistId,
    date: addDays(today, m.offset),
    title: m.title,
    why: m.description,
    kind: "key_moment" as const,
    status: "approved" as const,
  }));

  // Concerts: a shows row plus its key moment (same text and id scheme as services/shows.ts).
  const showRows = (fx.shows ?? []).map((sh, i) => ({
    id: demoId(`${key}/show/${i}`),
    artistId: ctx.artistId,
    date: addDays(today, sh.offset),
    city: sh.city,
    venue: sh.venue ?? null,
    ticketUrl: sh.ticketUrl ?? null,
  }));
  if (showRows.length) await tx.insert(t.shows).values(showRows);
  const showMoments = showRows.map((sh) => {
    const text = showMoment(sh, isTopCity(sh.city, sheet.audience.topCities));
    return { id: demoId(`show/${sh.id}`), timelineId, artistId: ctx.artistId, date: sh.date, title: text.title, why: text.why, kind: "key_moment" as const, status: "approved" as const };
  });

  await tx.insert(t.plannedPosts).values([...contentRows, ...deadlineRows, ...momentRows, ...showMoments]);

  // Published posts have a publish record per platform, pointing at a real (seeded) post:
  // publish_jobs.external_post_id = posts.external_id, so analytics can show its stats.
  const posted = contentRows.filter((r) => r.status === "posted");
  if (posted.length) {
    const seededPosts = ctx.posts.map((p) => ({ ...p, day: todayIn(DEFAULT_TZ, p.postedAt), externalId: `demo-${p.key}` }));
    const used = new Set<string>();
    const records: (typeof t.publishJobs.$inferInsert)[] = [];
    const extraPosts: (typeof t.posts.$inferInsert)[] = [];
    for (const r of posted) {
      for (const platform of r.platforms) {
        const match = seededPosts.find((p) => p.platform === platform && p.day === r.date && !used.has(p.externalId));
        let externalId: string;
        let url: string;
        if (match) {
          used.add(match.externalId);
          externalId = match.externalId;
          url = match.url ?? `https://example.com/demo/${platform}/${match.id}`;
        } else {
          // No organic post that day: create the one this plan item published, with typical numbers for its format.
          externalId = `demo-planned-${r.id}-${platform}`;
          url = `https://example.com/demo/${platform}/${r.id}`;
          const sameFormat = ctx.posts.filter((p) => p.platform === platform && p.format === r.format);
          const pool = sameFormat.length ? sameFormat : ctx.posts.filter((p) => p.platform === platform);
          const views = Math.round(median(pool.map((p) => p.views)) || 1000);
          extraPosts.push({
            artistId: ctx.artistId,
            platform,
            externalId,
            url,
            caption: r.caption,
            format: r.format,
            postedAt: clampToNow(zonedInstant(r.date, r.time ?? "19:00", DEFAULT_TZ)),
            views,
            likes: Math.round(views * 0.08),
            comments: Math.round(views * 0.006),
            shares: Math.round(views * 0.01),
            source: "demo",
            capturedAt,
          });
        }
        records.push({ plannedPostId: r.id, platform, provider: "demo", status: "posted", externalPostId: externalId, url });
      }
    }
    if (extraPosts.length) await tx.insert(t.posts).values(extraPosts);
    await tx.insert(t.publishJobs).values(records);
  }

  // Inbox: derived from the plan so it always matches the calendar.
  const todayPost = contentRows.find((r) => r.date === today);
  const notes = [
    ...(todayPost
      ? [{ type: "post_day" as const, title: "Postarea de azi", body: todayPost.title, deepLink: `/post/${todayPost.id}`, plannedPostId: todayPost.id, dueAt: at(today, "10:00") }]
      : []),
    ...contentRows
      .filter((r) => r.status === "missed")
      .map((r) => ({ type: "missed_post" as const, title: "Ai ratat o postare", body: `„${r.title}” n-a ieșit. O muți?`, deepLink: `/post/${r.id}`, plannedPostId: r.id, dueAt: at(addDays(r.date, 1), "11:00") })),
    ...momentRows
      .filter((m) => m.date <= today)
      .map((m) => ({ type: "milestone" as const, title: m.title, body: m.why, deepLink: "/analytics", plannedPostId: null, dueAt: at(m.date, "09:00") })),
  ];
  if (notes.length) await tx.insert(t.notifications).values(notes.map((n) => ({ artistId: ctx.artistId, ...n })));
  await tx.insert(t.notificationSettings).values({ artistId: ctx.artistId });

  const daily = fx.daily(ctx);
  await tx.insert(t.dailyInsights).values({ artistId: ctx.artistId, day: today, ...daily });

  return { artistId: ctx.artistId, posts: ctx.posts.length, planned: contentRows.length + deadlineRows.length + momentRows.length };
}

/** The 5 shadow artists on the label roster: lighter data, shaped growth curves. */
async function seedShadowArtists(tx: Tx, today: string) {
  await tx.delete(t.artists).where(inArray(t.artists.demoKey, shadowArtists.map((s) => s.key)));
  for (const s of shadowArtists) {
    const artistId = demoId(`${s.key}/artist`);
    const rand = seededRandom(`${s.key}/shadow`);
    await tx.insert(t.artists).values({
      id: artistId,
      orgId: demoLabel.id,
      name: s.name,
      genre: s.genre,
      city: s.city,
      country: "RO",
      handles: { [s.mainPlatform]: s.name.toLowerCase().replace(/[^a-z]/g, "") },
      isDemo: true,
      demoKey: s.key,
    });

    const metrics: { metric: string; platform: typeof s.mainPlatform | "spotify"; today: number }[] = [
      { metric: "followers", platform: s.mainPlatform, today: s.followers },
      { metric: "monthly_listeners", platform: "spotify", today: s.listeners },
    ];
    await tx.insert(t.metricSnapshots).values(
      metrics.flatMap((m) =>
        Array.from({ length: 30 }, (_, d) => ({
          artistId,
          platform: m.platform,
          metric: m.metric,
          value: Math.round(m.today * shapeFactor(s.shape, d) * (d === 0 ? 1 : 1 + (rand() - 0.5) * 0.006)),
          source: "demo" as const,
          capturedAt: clampToNow(at(addDays(today, -d))),
        })),
      ),
    );

    // Posting history over 30 days at the artist's rhythm, plus matching planned posts for consistency.
    const gap = Math.max(1, Math.round(7 / s.postsPerWeek));
    const posts = [];
    for (let d = s.lastPostDaysAgo, i = 0; d < 30; d += gap, i++) {
      const format = s.formats[i % s.formats.length]!;
      const views = Math.round(s.followers * (0.25 + rand() * 0.5) * (s.shape === "breakout" && d <= 7 ? 2.2 : 1));
      posts.push({
        id: demoId(`${s.key}/post/${i}`),
        artistId,
        platform: s.mainPlatform,
        externalId: `demo-${s.key}-${i}`,
        caption: format.replace(/_/g, " "),
        format,
        postedAt: clampToNow(at(addDays(today, -d), "19:00")),
        day: addDays(today, -d),
        views,
        likes: Math.round(views * 0.08),
        comments: Math.round(views * 0.006),
        shares: Math.round(views * 0.01),
        source: "demo" as const,
        capturedAt: clampToNow(at(today)),
      });
    }
    if (posts.length) await tx.insert(t.posts).values(posts.map(({ day: _day, ...p }) => p));

    const recent = posts.filter((p) => p.postedAt >= at(addDays(today, -14)));
    const missedCount = s.shape === "cooling" ? 3 : s.shape === "flat" ? 1 : 0;
    const planned = [
      ...recent.map((p, i) => ({
        id: demoId(`${s.key}/planned/${i}`),
        artistId,
        date: p.day,
        title: formatName(p.format),
        format: p.format,
        kind: "content" as const,
        status: "posted" as const,
        approvedAt: at(addDays(today, -20)),
      })),
      ...Array.from({ length: missedCount }, (_, i) => ({
        id: demoId(`${s.key}/missed/${i}`),
        artistId,
        date: addDays(today, -(3 + i * 3)),
        title: `${formatName(s.formats[0]!)} (planificat)`,
        format: s.formats[0]!,
        kind: "content" as const,
        status: "missed" as const,
        approvedAt: at(addDays(today, -20)),
      })),
    ];
    if (planned.length) await tx.insert(t.plannedPosts).values(planned);
  }
}

async function seedTrends(tx: Tx, today: string) {
  await tx.delete(t.trends).where(eq(t.trends.source, "demo"));
  await tx.insert(t.trends).values(demoTrends.map((tr) => ({ ...tr, source: "demo" as const, capturedAt: clampToNow(at(today)) })));
}

/** Everything: label, 3 demo artists, 5 shadow artists, trends. */
export async function seedDemo(db: Db, today: string = todayIn()) {
  return db.transaction(async (tx) => {
    await seedLabel(tx);
    const artists: Record<string, Awaited<ReturnType<typeof seedDemoArtist>>> = {};
    for (const key of DEMO_ARTIST_KEYS) artists[key] = await seedDemoArtist(tx, key, today);
    await seedShadowArtists(tx, today);
    await seedTrends(tx, today);
    return { today, artists, shadowArtists: shadowArtists.length, trends: demoTrends.length };
  });
}
