import type { Analytics, Source } from "@bckstage/core/contracts";
import { ButtonLink, EmptyState, LargeTitle } from "@/components/app";
import { sourceLabel } from "@/lib/format";
import { ConsistencyCard } from "./ConsistencyCard";
import { GoalProgressCard } from "./GoalProgressCard";
import { GrowthCard } from "./GrowthCard";
import { RecommendationCard } from "./RecommendationCard";
import { Section, SectionEmpty } from "./Section";
import { TopSongs } from "./TopSongs";
import { BreakoutsList, TrendsList } from "./TrendLists";
import { WhatWorkedList } from "./WhatWorkedList";

/** The Analytics screen once data has loaded. Every section stays, and says what's missing when empty. */
export function AnalyticsView({ data }: { data: Analytics }) {
  if (isEmpty(data)) {
    return (
      <>
        <LargeTitle title="Analytics" />
        <EmptyState
          title="Your numbers arrive tomorrow"
          body="Analytics update every morning at 06:00. Connect your accounts so there's something to count."
          action={<ButtonLink href="/onboarding/connect" size="md">Connect accounts</ButtonLink>}
          className="flex-1 justify-center"
        />
      </>
    );
  }

  const goalKey = data.goalProgress?.metric ?? null;

  return (
    <>
      <div className="flex flex-col gap-1">
        <LargeTitle title="Analytics" />
        <p className="text-footnote text-dim">{updatedLine(data)}</p>
      </div>

      <Section title="Best songs">
        {data.topSongs?.length ? (
          <TopSongs songs={data.topSongs} />
        ) : (
          <SectionEmpty>We don&apos;t have per-song numbers yet. They show up once Spotify or YouTube reports streams for your tracks.</SectionEmpty>
        )}
      </Section>

      <Section title="Growth">
        {data.growth.length > 0 ? (
          <GrowthCard series={data.growth} preferredKey={goalKey} />
        ) : (
          <SectionEmpty action={<ButtonLink href="/onboarding/connect" variant="secondary" size="sm">Connect accounts</ButtonLink>}>
            We don&apos;t have follower or listener numbers yet. Connect an account and the first line shows up after the next morning update.
          </SectionEmpty>
        )}
      </Section>

      <Section title="Goal">
        {data.goalProgress ? (
          <GoalProgressCard goal={data.goalProgress} />
        ) : (
          <SectionEmpty action={<ButtonLink href="/timeline/new" variant="secondary" size="sm">Plan a campaign</ButtonLink>}>
            No goal set yet. You pick one when you plan your next campaign.
          </SectionEmpty>
        )}
      </Section>

      <Section title="What worked" caption="Compared with your median views">
        {data.whatWorked.length > 0 ? (
          <WhatWorkedList items={data.whatWorked} />
        ) : (
          <SectionEmpty>We don&apos;t have view counts for your posts yet, so we can&apos;t tell what worked.</SectionEmpty>
        )}
      </Section>

      <Section title="Consistency" caption="Planned vs posted">
        {data.consistency.planned > 0 ? (
          <ConsistencyCard consistency={data.consistency} />
        ) : (
          <SectionEmpty action={<ButtonLink href="/timeline/new" variant="secondary" size="sm">Plan posts</ButtonLink>}>
            Nothing is planned yet, so there&apos;s nothing to compare.
          </SectionEmpty>
        )}
      </Section>

      <Section title="Breaking out in your scene">
        {data.breakouts.length > 0 ? (
          <BreakoutsList items={data.breakouts} />
        ) : (
          <SectionEmpty>Nobody in your scene is breaking out in today&apos;s snapshot.</SectionEmpty>
        )}
      </Section>

      <Section title="Trends that fit you" caption="Filtered through your rider">
        {data.trends.length > 0 ? (
          <TrendsList items={data.trends} />
        ) : (
          <SectionEmpty>No trends fit you today. We leave out the ones that don&apos;t match what you already post.</SectionEmpty>
        )}
      </Section>

      <Section title="Recommendations">
        {data.recommendations.length > 0 ? (
          <div className="flex flex-col gap-3">
            {data.recommendations.map((rec) => (
              <RecommendationCard key={rec.title} rec={rec} />
            ))}
          </div>
        ) : (
          <SectionEmpty>No recommendations today. The next ones come with tomorrow&apos;s 06:00 update.</SectionEmpty>
        )}
      </Section>
    </>
  );
}

function isEmpty(d: Analytics) {
  return (
    d.growth.length === 0 &&
    !d.goalProgress &&
    d.whatWorked.length === 0 &&
    d.consistency.planned === 0 &&
    d.breakouts.length === 0 &&
    d.trends.length === 0 &&
    d.recommendations.length === 0 &&
    !d.topSongs?.length
  );
}

/** "Updated today at 06:00. Simulated data." / "Updated 3 Dec. From TikTok, Spotify." */
function updatedLine(d: Analytics) {
  const at = new Date(d.updatedAt);
  const sameDay = at.toDateString() === new Date().toDateString();
  const time = at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const when = sameDay ? `today at ${time}` : at.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

  const sources = new Set<Source>([
    ...d.growth.map((s) => s.source),
    ...d.whatWorked.map((w) => w.post.source),
    ...d.breakouts.map((t) => t.source),
    ...d.trends.map((t) => t.trend.source),
    ...(d.goalProgress?.current ? [d.goalProgress.current.source] : []),
    ...(d.topSongs ?? []).map((s) => s.source),
  ]);
  const real = [...new Set([...sources].filter((s) => s !== "demo").map(sourceLabel))];
  const from = real.length === 0 ? "Simulated data." : `From ${real.join(", ")}${sources.has("demo") ? ", plus simulated data" : ""}.`;
  return `Updated ${when}. ${from}`;
}
