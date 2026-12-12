"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { Button, ButtonLink, Chip, EmptyState, ErrorState, LargeTitle, ListGroup, ListRow, NavBar, Screen, Skeleton, buttonClass } from "@/components/app";
import { JobPanel } from "@/components/tools/JobPanel";
import { useReleases } from "@/components/tools/useReleases";
import { resultMediaIds, withParams } from "@/components/tools/lib";
import { api } from "@/lib/api-client";
import { useCover, useJob, useMedia } from "@/lib/queries";
import { shortDate } from "@/lib/format";
import type { Media } from "@bckstage/core/contracts";
import { CoverSheet } from "@/components/tools/CoverSheet";
import { cn } from "@/lib/utils";

/** Mood values go to the cover job as-is; only the chip labels are translated. */
const MOODS = ["Dark", "Raw", "Warm", "Minimal", "Nostalgic", "Neon", "Grainy", "Clean"];
const MOOD_LABEL: Record<string, string> = {
  Dark: "Întunecat",
  Raw: "Brut",
  Warm: "Cald",
  Minimal: "Minimal",
  Nostalgic: "Nostalgic",
  Neon: "Neon",
  Grainy: "Granulat",
  Clean: "Curat",
};
const AI_NOTE = "Marcate ca făcute cu AI.";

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
    const releaseTitle = releases.find((r) => r.id === selectedRelease)?.title ?? null;
    const shown = picked ?? (status === "done" && job.data ? (resultMediaIds(job.data)[0] ?? null) : null);
    const bottom =
      status === "done" ? (
        <>
          {shown ? (
            <a href={api.mediaUrl(shown)} download={`${releaseTitle ?? "cover"}.png`} className={buttonClass("primary")}>
              Descarcă coperta
            </a>
          ) : null}
          <Button variant="secondary" onClick={make} disabled={cover.isPending || !selectedRelease || !moods.length}>
            {cover.isPending ? "Pornim…" : "Încă 4"}
          </Button>
        </>
      ) : status === "failed" || status === "needs_input" ? (
        <Button onClick={() => router.replace(withParams(params, { job: null }), { scroll: false })}>Schimbă și încearcă din nou</Button>
      ) : (
        <ButtonLink href="/tools" variant="secondary">Înapoi la Unelte</ButtonLink>
      );
    return (
      <Screen bottom={bottom}>
        <NavBar back="/tools" />
        <LargeTitle title="Copertă" subtitle={releaseTitle ?? undefined} className="pt-0" />
        <JobPanel jobId={jobId} what="4 coperți" leaveNote="Poți ieși, le salvăm în bibliotecă.">
          {(done) => <CoverResults ids={resultMediaIds(done)} shown={shown} onPick={setPicked} onEdit={() => router.replace(withParams(params, { job: null }), { scroll: false })} />}
        </JobPanel>
      </Screen>
    );
  }

  const missing = !selectedRelease ? "Alege întâi lansarea" : !moods.length ? "Alege cel puțin o atmosferă" : null;

  return (
    <Screen
      bottom={
        <>
          <Button onClick={make} disabled={Boolean(missing) || cover.isPending}>{cover.isPending ? "Pornim…" : "Fă 4 coperți"}</Button>
          <p role={cover.error ? "alert" : undefined} className={cn("pt-1 text-center text-footnote text-balance", cover.error ? "text-bad" : "text-dim")}>
            {cover.error?.message ?? missing ?? AI_NOTE}
          </p>
        </>
      }
    >
      <NavBar back="/tools" />
      <LargeTitle title="Copertă" subtitle="4 idei de copertă, făcute cu AI." className="pt-0" />

      <LatestCovers />

      <section aria-labelledby="release" className="flex flex-col gap-2">
        <h2 id="release" className="px-1 text-footnote text-dim">Lansare</h2>
        {isPending ? (
          <Skeleton className="h-[104px]" />
        ) : error ? (
          <ErrorState message={error.message} onRetry={() => void refetch()} />
        ) : releases.length === 0 ? (
          <div className="rounded-card bg-card">
            <EmptyState
              className="py-6"
              title="Coperta pornește de la o lansare"
              body="Nu ai încă o lansare. Fă un plan pentru ea, apoi revino."
              action={<ButtonLink href="/timeline/new" variant="secondary" size="md">Planifică o lansare</ButtonLink>}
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
                trailing={r.id === selectedRelease ? <Check className="size-5 text-fg" strokeWidth={2.4} aria-label="Ales" /> : null}
              />
            ))}
          </ListGroup>
        )}
      </section>

      <section aria-labelledby="mood" className="flex flex-col gap-2">
        <h2 id="mood" className="px-1 text-footnote text-dim">Atmosferă, alege una sau mai multe</h2>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <Chip key={m} selected={moods.includes(m)} onClick={() => toggleMood(m)} className="h-11 px-4">
              {MOOD_LABEL[m] ?? m}
            </Chip>
          ))}
        </div>
      </section>
    </Screen>
  );
}

function CoverResults({ ids, shown, onPick, onEdit }: { ids: string[]; shown: string | null; onPick: (id: string) => void; onEdit: () => void }) {
  if (!ids.length) return <EmptyState pose="off" title="N-a ieșit nicio copertă" body="Încearcă altă atmosferă sau încă 4." />;
  const current = shown && ids.includes(shown) ? shown : ids[0]!;
  return (
    <section aria-labelledby="covers" className="flex flex-col gap-3 animate-in fade-in duration-300 motion-reduce:animate-none">
      <div className="flex items-center justify-between gap-3">
        <h2 id="covers" className="text-title3 font-semibold tracking-sub">Coperțile tale</h2>
        <button type="button" onClick={onEdit} className="-mr-1 h-11 shrink-0 px-1 text-subhead font-semibold active:opacity-60">Schimbă atmosfera</button>
      </div>
      <figure className="relative overflow-hidden rounded-card bg-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={api.mediaUrl(current)} alt={`Coperta ${ids.indexOf(current) + 1} din ${ids.length}, făcută cu AI`} className="aspect-square w-full object-cover" />
        <figcaption className="absolute bottom-3 left-3 rounded-full bg-bg/70 px-2.5 py-1 text-caption font-medium">Făcută cu AI</figcaption>
      </figure>
      <ul className="grid grid-cols-4 gap-2" aria-label="Alege o copertă">
        {ids.map((id, i) => {
          const on = id === current;
          return (
            <li key={id}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`Coperta ${i + 1}`}
                onClick={() => onPick(id)}
                className={cn("relative block aspect-square w-full overflow-hidden rounded-inner bg-card transition-[transform,opacity] active:scale-[0.97]", on ? "after:absolute after:inset-0 after:rounded-inner after:border-[3px] after:border-fg" : "opacity-60")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={api.mediaUrl(id)} alt="" className="size-full object-cover" />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="flex items-center gap-1.5 text-footnote text-dim">
        <Check className="size-3.5 text-ok" strokeWidth={2.6} aria-hidden="true" />
        Salvate în bibliotecă.
      </p>
    </section>
  );
}

/** The newest covers the artist made, so they're never lost after leaving the screen. */
function LatestCovers() {
  const media = useMedia("cover");
  const [open, setOpen] = useState<Media | null>(null);
  if (!media.data?.length) return null;
  const latest = [...media.data].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4);
  return (
    <section aria-labelledby="latest" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between px-1">
        <h2 id="latest" className="text-footnote text-dim">Ultimele coperți</h2>
        <span className="text-footnote text-dim">{shortDate(latest[0]!.createdAt)}</span>
      </div>
      <ul className="grid grid-cols-4 gap-2">
        {latest.map((m, i) => (
          <li key={m.id}>
            <button type="button" onClick={() => setOpen(m)} aria-label={`Coperta ${i + 1}, făcută cu AI`} className="relative block aspect-square w-full overflow-hidden rounded-inner bg-card active:scale-[0.97]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={api.mediaUrl(m.id)} alt="" loading="lazy" className="size-full object-cover" />
              <span className="absolute bottom-1 left-1 rounded-full bg-bg/70 px-1.5 text-[10px] font-semibold leading-4">AI</span>
            </button>
          </li>
        ))}
      </ul>
      <CoverSheet cover={open} onClose={() => setOpen(null)} />
    </section>
  );
}
