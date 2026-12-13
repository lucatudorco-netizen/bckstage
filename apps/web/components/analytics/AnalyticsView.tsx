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

export function AnalyticsView({ data }: { data: Analytics }) {
  if (isEmpty(data)) {
    return (
      <>
        <LargeTitle title="Statistici" />
        <EmptyState
          title="Cifrele vin mâine"
          body="Se actualizează în fiecare dimineață la 06:00. Conectează-ți conturile."
          action={<ButtonLink href="/onboarding/connect" size="md">Conectează conturi</ButtonLink>}
          className="flex-1 justify-center"
        />
      </>
    );
  }

  const goalKey = data.goalProgress?.metric ?? null;

  return (
    <>
      <div className="flex flex-col gap-1">
        <LargeTitle title="Statistici" />
        <p className="text-footnote text-dim">{updatedLine(data)}</p>
      </div>

      <Section title="Creștere">
        {data.growth.length > 0 ? (
          <GrowthCard series={data.growth} preferredKey={goalKey} />
        ) : (
          <SectionEmpty action={<ButtonLink href="/onboarding/connect" variant="secondary" size="sm">Conectează conturi</ButtonLink>}>
            Nu avem încă urmăritori sau ascultători. Conectează un cont.
          </SectionEmpty>
        )}
      </Section>


      <div className="flex flex-col gap-7 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-x-8">
        <div className="flex flex-col gap-7 max-lg:contents">
          <Section title="Ce a mers" className="max-lg:order-1">
            {data.whatWorked.length > 0 ? (
              <WhatWorkedList items={data.whatWorked} />
            ) : (
              <SectionEmpty>Nu avem încă vizualizările postărilor tale.</SectionEmpty>
            )}
          </Section>
          <Section title="Cele mai ascultate piese" className="max-lg:order-2">
            {data.topSongs?.length ? (
              <TopSongs songs={data.topSongs} />
            ) : (
              <SectionEmpty>Nu avem încă stream-uri pe piese de la Spotify sau YouTube.</SectionEmpty>
            )}
          </Section>
          <Section title="Trenduri pentru tine" className="max-lg:order-5">
            {data.trends.length > 0 ? (
              <TrendsList items={data.trends} />
            ) : (
              <SectionEmpty>Azi niciun trend nu se potrivește cu ce postezi deja.</SectionEmpty>
            )}
          </Section>
          <Section title="Recomandări" className="max-lg:order-7">
            {data.recommendations.length > 0 ? (
              <div className="flex flex-col gap-3">
                {data.recommendations.map((rec) => (
                  <RecommendationCard key={rec.title} rec={rec} />
                ))}
              </div>
            ) : (
              <SectionEmpty>Azi nu avem recomandări. Revino mâine după 06:00.</SectionEmpty>
            )}
          </Section>
        </div>
        <div className="flex flex-col gap-7 max-lg:contents">
          <Section title="Obiectiv" className="max-lg:order-3">
            {data.goalProgress ? (
              <GoalProgressCard goal={data.goalProgress} />
            ) : (
              <SectionEmpty action={<ButtonLink href="/timeline/new" variant="secondary" size="sm">Fă un plan</ButtonLink>}>
                Nu ai încă un obiectiv. Îl alegi când faci un plan.
              </SectionEmpty>
            )}
          </Section>
          <Section title="Regularitate" className="max-lg:order-4">
            {data.consistency.planned > 0 ? (
              <ConsistencyCard consistency={data.consistency} />
            ) : (
              <SectionEmpty action={<ButtonLink href="/timeline/new" variant="secondary" size="sm">Fă un plan</ButtonLink>}>
                Nu ai încă postări planificate.
              </SectionEmpty>
            )}
          </Section>
          <Section title="Cine urcă în genul tău" className="max-lg:order-6">
            {data.breakouts.length > 0 ? (
              <BreakoutsList items={data.breakouts} />
            ) : (
              <SectionEmpty>Azi nu urcă nimeni în genul tău.</SectionEmpty>
            )}
          </Section>
        </div>
      </div>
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

function updatedLine(d: Analytics) {
  const at = new Date(d.updatedAt);
  const sameDay = at.toDateString() === new Date().toDateString();
  const time = at.toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" });
  const when = sameDay ? `azi la ${time}` : at.toLocaleDateString("ro-RO", { day: "numeric", month: "short" });

  const sources = new Set<Source>([
    ...d.growth.map((s) => s.source),
    ...d.whatWorked.map((w) => w.post.source),
    ...d.breakouts.map((t) => t.source),
    ...d.trends.map((t) => t.trend.source),
    ...(d.goalProgress?.current ? [d.goalProgress.current.source] : []),
    ...(d.topSongs ?? []).map((s) => s.source),
  ]);
  const real = [...new Set([...sources].filter((s) => s !== "demo").map(sourceLabel))];
  const from = real.length === 0 ? "Date simulate." : `Din ${real.join(", ")}${sources.has("demo") ? ", plus date simulate" : ""}.`;
  return `Actualizat ${when}. ${from}`;
}
