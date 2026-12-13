import type { Analytics, Source } from "@bckstage/core/contracts";
import { ButtonLink, EmptyState, LargeTitle } from "@/components/app";
import { sourceLabel } from "@/lib/format";
import { GrowthCard } from "./GrowthCard";
import { Section, SectionEmpty } from "./Section";
import { TopSongs } from "./TopSongs";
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

      {data.growth.length > 0 ? (
        <GrowthCard series={data.growth} preferredKey={goalKey} />
      ) : (
        <SectionEmpty action={<ButtonLink href="/onboarding/connect" variant="secondary" size="sm">Conectează conturi</ButtonLink>}>
          Nu avem încă urmăritori sau ascultători. Conectează un cont.
        </SectionEmpty>
      )}

      <div className="flex flex-col gap-7 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <Section title="Ce a mers">
          {data.whatWorked.length > 0 ? (
            <WhatWorkedList items={data.whatWorked} />
          ) : (
            <SectionEmpty>Nu avem încă vizualizările postărilor tale.</SectionEmpty>
          )}
        </Section>
        <Section title="Cele mai ascultate piese">
          {data.topSongs?.length ? (
            <TopSongs songs={data.topSongs} />
          ) : (
            <SectionEmpty>Nu avem încă stream-uri pe piese de la Spotify sau YouTube.</SectionEmpty>
          )}
        </Section>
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
