"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { AudioWaveform, Film, Smartphone } from "lucide-react";
import { Button, ButtonLink, EmptyState, ErrorState, LargeTitle, ListGroup, ListRow, NavBar, Screen, Skeleton } from "@/components/app";
import { JobPanel } from "@/components/tools/JobPanel";
import { ResultVideo } from "@/components/tools/ResultVideo";
import { VideoUpload } from "@/components/tools/VideoUpload";
import { resultMediaIds, withParams } from "@/components/tools/lib";
import { api } from "@/lib/api-client";
import { useJob, useMedia, useShorts } from "@/lib/queries";

/**
 * Upload a music video → "Make shorts" → job → vertical clips.
 * The step lives in the URL (?media=, ?job=) so a refresh or a return visit lands in the same place.
 */
export function ShortsScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const mediaId = params.get("media");
  const jobId = params.get("job");
  const go = (changes: Record<string, string | null>) => router.replace(withParams(params, changes), { scroll: false });

  const shorts = useShorts();
  const job = useJob(jobId);
  const done = job.data?.status === "done";
  const stopped = job.data?.status === "failed" || job.data?.status === "needs_input";

  const makeShorts = () => {
    if (!mediaId) return;
    shorts.mutate(mediaId, { onSuccess: ({ jobId: id }) => go({ job: id }) });
  };

  let bottom: React.ReactNode = null;
  if (jobId && done) bottom = <Button onClick={() => router.replace("/tools/shorts")}>Alege alt videoclip</Button>;
  else if (jobId && stopped) bottom = <Button onClick={() => { go({ job: null }); }}>Încearcă din nou</Button>;
  else if (jobId) bottom = <ButtonLink href="/tools" variant="secondary">Înapoi la Unelte</ButtonLink>;
  else if (!mediaId) bottom = <VideoUpload asButton label="Alege un videoclip" hint="MP4 sau MOV, până la 500 MB" onUploaded={(m) => go({ media: m.id })} />;
  else
    bottom = (
      <>
        <Button onClick={makeShorts} disabled={shorts.isPending}>{shorts.isPending ? "Pornim…" : "Fă Shorts"}</Button>
        {shorts.error ? <p role="alert" className="pt-1 text-center text-footnote text-bad">{shorts.error.message}</p> : null}
      </>
    );

  return (
    <Screen bottom={bottom}>
      <NavBar back="/tools" />
      <LargeTitle title="Shorts" subtitle="Tăiem cele mai bune momente din videoclip." className="pt-0" />

      {jobId ? (
        <JobPanel jobId={jobId} what="clipurile" leaveNote="Poți ieși, clipurile ajung în bibliotecă.">
          {(finished) => <Results ids={resultMediaIds(finished)} />}
        </JobPanel>
      ) : mediaId ? (
        <SourcePreview mediaId={mediaId} onReplace={() => go({ media: null })} />
      ) : (
        <HowItWorks />
      )}
    </Screen>
  );
}

const HOW = [
  { icon: Film, title: "Videoclipul tău", body: "Întreg, poate fi și orizontal" },
  { icon: AudioWaveform, title: "Găsim momentele tari", body: "Unde crește sunetul sau se schimbă scena" },
  { icon: Smartphone, title: "3–5 clipuri verticale", body: "15–30 de secunde, în 9:16" },
];

function HowItWorks() {
  return (
    <ListGroup header="Cum merge">
      {HOW.map(({ icon: Icon, title, body }) => (
        <ListRow
          key={title}
          title={title}
          subtitle={body}
          leading={
            <span className="flex size-9 items-center justify-center rounded-[10px] bg-raised">
              <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
            </span>
          }
        />
      ))}
    </ListGroup>
  );
}

function SourcePreview({ mediaId, onReplace }: { mediaId: string; onReplace: () => void }) {
  const media = useMedia();
  if (media.isPending) return <Skeleton className="aspect-video" />;
  if (media.error) return <ErrorState message={media.error.message} onRetry={() => void media.refetch()} />;
  const item = media.data.find((m) => m.id === mediaId);
  if (!item) return <ErrorState message="Video-ul nu mai e în bibliotecă. Alege-l din nou." onRetry={onReplace} />;

  const portrait = item.width && item.height ? item.height > item.width : false;
  return (
    <section className="flex flex-col gap-2">
      <video
        src={api.mediaUrl(item.id)}
        playsInline
        muted
        controls
        preload="metadata"
        aria-label="Videoclipul tău"
        className={portrait ? "mx-auto aspect-[9/16] max-h-[52dvh] rounded-card bg-card" : "aspect-video w-full rounded-card bg-card"}
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-footnote text-dim">Alegem 3–5 momente de 15–30 de secunde, în 9:16.</p>
        <button type="button" onClick={onReplace} className="h-11 shrink-0 text-subhead font-semibold">
          Schimbă
        </button>
      </div>
    </section>
  );
}

function Results({ ids }: { ids: string[] }) {
  if (!ids.length) {
    return (
      <EmptyState
        pose="off"
        title="Niciun clip de data asta"
        body="N-am găsit momente destul de bune. Încearcă un video cu refrenul clar sau unul live."
      />
    );
  }
  return (
    <section aria-labelledby="clips" className="flex flex-col gap-3">
      <h2 id="clips" className="text-title3 font-semibold tracking-sub">{ids.length === 1 ? "1 clip gata" : `${ids.length} clipuri gata`}</h2>
      <ul className="grid grid-cols-2 gap-x-2 gap-y-4">
        {ids.map((id, i) => <ResultVideo key={id} mediaId={id} index={i} />)}
      </ul>
    </section>
  );
}
