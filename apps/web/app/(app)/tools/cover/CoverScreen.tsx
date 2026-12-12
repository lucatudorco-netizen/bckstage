"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { Button, ButtonLink, Chip, EmptyState, ErrorState, LargeTitle, ListGroup, ListRow, NavBar, Screen, Skeleton, buttonClass } from "@/components/app";
import { JobPanel } from "@/components/tools/JobPanel";
import { useReleases } from "@/components/tools/useReleases";
import { resultMediaIds, withParams } from "@/components/tools/lib";
import { api } from "@/lib/api-client";
import { useCover, useJob } from "@/lib/queries";
import { cn } from "@/lib/utils";

const MOODS = ["Dark", "Raw", "Warm", "Minimal", "Nostalgic", "Neon", "Grainy", "Clean"];
const AI_NOTE = "Covers are generated with AI and marked as AI-generated.";

/** Release + mood → 4 AI covers. Release, mood and job live in the URL so "Make 4 more" and refresh keep them. */
export function CoverScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const jobId = params.get("job");
  const { releases, isPending, error, refetch } = useReleases();

  const [releaseId, setReleaseId] = useState<string | null>(params.get("release"));
  const [moods, setMoods] = useState<string[]>(() => params.get("mood")?.split(",").filter((m) => MOODS.includes(m)) ?? []);
  const [picked, setPicked] = useState<string | null>(null);

  const selectedRelease = releaseId ?? (releases.length === 1 ? releases[0]!.id : null);
  const cover = useCover();
  const job = useJob(jobId);
  const status = job.data?.status;

  const make = () => {
    if (!selectedRelease || !moods.length) return;
    setPicked(null);
    cover.mutate(
      { releaseId: selectedRelease, mood: moods },
      { onSuccess: ({ jobId: id }) => router.replace(withParams(params, { release: selectedRelease, mood: moods.join(","), job: id }), { scroll: false }) },
    );
  };
  const toggleMood = (m: string) => setMoods((xs) => (xs.includes(m) ? xs.filter((x) => x !== m) : [...xs, m]));

  if (jobId) {
    const bottom =
      status === "done" ? (
        <>
          {picked ? (
            <a href={api.mediaUrl(picked)} download className={buttonClass("primary")}>Download this cover</a>
          ) : null}
          <Button variant={picked ? "secondary" : "primary"} onClick={make} disabled={cover.isPending || !selectedRelease || !moods.length}>
            {cover.isPending ? "Starting…" : "Make 4 more"}
          </Button>
        </>
      ) : status === "failed" || status === "needs_input" ? (
        <Button onClick={() => router.replace(withParams(params, { job: null }), { scroll: false })}>Change and try again</Button>
      ) : (
        <ButtonLink href="/tools" variant="secondary">Back to Tools</ButtonLink>
      );
    return (
      <Screen bottom={bottom}>
        <NavBar back="/tools" />
        <LargeTitle title="Album cover" className="pt-0" />
        <JobPanel jobId={jobId} what="4 covers" leaveNote="You can leave, the covers land in your library.">
          {(done) => <CoverResults ids={resultMediaIds(done)} picked={picked} onPick={setPicked} onEdit={() => router.replace(withParams(params, { job: null }), { scroll: false })} />}
        </JobPanel>
      </Screen>
    );
  }

  const missing = !selectedRelease ? "Pick a release first" : !moods.length ? "Pick at least one mood" : null;

  return (
    <Screen
      bottom={
        <>
          <Button onClick={make} disabled={Boolean(missing) || cover.isPending}>{cover.isPending ? "Starting…" : "Make 4 covers"}</Button>
          <p role={cover.error ? "alert" : undefined} className={cn("pt-1 text-center text-footnote text-balance", cover.error ? "text-bad" : "text-dim")}>
            {cover.error?.message ?? missing ?? AI_NOTE}
          </p>
        </>
      }
    >
      <NavBar back="/tools" />
      <LargeTitle title="Album cover" subtitle="4 cover ideas from your style and the mood you pick." className="pt-0" />

      <section aria-labelledby="release" className="flex flex-col gap-2">
        <h2 id="release" className="px-1 text-footnote text-dim">Release</h2>
        {isPending ? (
          <Skeleton className="h-[104px]" />
        ) : error ? (
          <ErrorState message={error.message} onRetry={() => void refetch()} />
        ) : releases.length === 0 ? (
          <div className="rounded-card bg-card">
            <EmptyState
              className="py-6"
              title="Covers start from a release"
              body="We don't see a release yet. Plan a release campaign with its title and date, and it shows up here."
              action={<ButtonLink href="/timeline/new" variant="secondary" size="md">Plan a release</ButtonLink>}
            />
          </div>
        ) : (
          <ListGroup>
            {releases.map((r) => (
              <ListRow
                key={r.id}
                onClick={() => setReleaseId(r.id)}
                title={r.title}
                subtitle={r.note !== r.title ? r.note : undefined}
                trailing={r.id === selectedRelease ? <Check className="size-5 text-fg" strokeWidth={2.4} aria-label="Selected" /> : null}
              />
            ))}
          </ListGroup>
        )}
      </section>

      <section aria-labelledby="mood" className="flex flex-col gap-2">
        <h2 id="mood" className="px-1 text-footnote text-dim">Mood, pick one or more</h2>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <Chip key={m} selected={moods.includes(m)} onClick={() => toggleMood(m)} className="h-11 px-4">
              {m}
            </Chip>
          ))}
        </div>
      </section>
    </Screen>
  );
}

function CoverResults({ ids, picked, onPick, onEdit }: { ids: string[]; picked: string | null; onPick: (id: string) => void; onEdit: () => void }) {
  if (!ids.length) return <EmptyState pose="off" title="No covers came back" body="Try a different mood or make 4 more." />;
  return (
    <section aria-labelledby="covers" className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="covers" className="text-title3 font-semibold tracking-sub">Pick a cover</h2>
          <p className="text-subhead text-muted">{picked ? "Saved in your library. Download it for your distributor." : "Tap the one that feels like the release."}</p>
        </div>
        <button type="button" onClick={onEdit} className="h-11 shrink-0 text-subhead font-semibold">Change mood</button>
      </div>
      <ul className="grid grid-cols-2 gap-3">
        {ids.map((id, i) => {
          const on = id === picked;
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`Cover ${i + 1}, AI-generated`}
                onClick={() => onPick(id)}
                className={cn("relative block aspect-square w-full overflow-hidden rounded-inner bg-card transition-transform active:scale-[0.97]", on && "after:absolute after:inset-0 after:rounded-inner after:border-[3px] after:border-fg")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={api.mediaUrl(id)} alt="" className="size-full object-cover" />
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-bg/70 px-2 py-0.5 text-caption font-medium">AI-generated</span>
                {on ? (
                  <span className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full bg-fg">
                    <Check className="size-4 text-bg" strokeWidth={3} aria-hidden="true" />
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-footnote text-dim">{AI_NOTE}</p>
    </section>
  );
}
