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
  if (jobId && done) bottom = <Button onClick={() => router.replace("/tools/shorts")}>Use another music video</Button>;
  else if (jobId && stopped) bottom = <Button onClick={() => { go({ job: null }); }}>Try again</Button>;
  else if (jobId) bottom = <ButtonLink href="/tools" variant="secondary">Back to Tools</ButtonLink>;
  else if (!mediaId) bottom = <VideoUpload asButton label="Choose a music video" hint="MP4 or MOV, up to 500 MB" onUploaded={(m) => go({ media: m.id })} />;
  else
    bottom = (
      <>
        <Button onClick={makeShorts} disabled={shorts.isPending}>{shorts.isPending ? "Starting…" : "Make shorts"}</Button>
        {shorts.error ? <p role="alert" className="pt-1 text-center text-footnote text-bad">{shorts.error.message}</p> : null}
      </>
    );

  return (
    <Screen bottom={bottom}>
      <NavBar back="/tools" />
      <LargeTitle title="Shorts" subtitle="Drop in a music video. We cut its strongest moments into vertical clips." className="pt-0" />

      {jobId ? (
        <JobPanel jobId={jobId} what="your shorts" leaveNote="You can leave, the clips land in your library.">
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
  { icon: Film, title: "Your music video", body: "The full video, landscape is fine" },
  { icon: AudioWaveform, title: "We find the peaks", body: "The loudest moments and the scene changes" },
  { icon: Smartphone, title: "3 to 5 vertical clips", body: "15 to 30 seconds each, cropped to 9:16" },
];

function HowItWorks() {
  return (
    <ListGroup header="How it works">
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
  if (!item) return <ErrorState message="That video isn't in your library anymore. Choose it again." onRetry={onReplace} />;

  const portrait = item.width && item.height ? item.height > item.width : false;
  return (
    <section className="flex flex-col gap-2">
      <video
        src={api.mediaUrl(item.id)}
        playsInline
        muted
        controls
        preload="metadata"
        aria-label="Your music video"
        className={portrait ? "mx-auto aspect-[9/16] max-h-[52dvh] rounded-card bg-card" : "aspect-video w-full rounded-card bg-card"}
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-footnote text-dim">We pick 3 to 5 moments of 15 to 30 seconds and crop them to 9:16.</p>
        <button type="button" onClick={onReplace} className="h-11 shrink-0 text-subhead font-semibold">
          Replace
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
        title="No clips this time"
        body="We couldn't find strong enough moments. Try a video with a clear chorus or a live performance."
      />
    );
  }
  return (
    <section aria-labelledby="clips" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 id="clips" className="text-title3 font-semibold tracking-sub">{ids.length} clips ready</h2>
        <p className="text-subhead text-muted">They&apos;re in your library too. Edit one to trim it or add text.</p>
      </div>
      <ul className="grid grid-cols-2 gap-x-2 gap-y-4">
        {ids.map((id, i) => <ResultVideo key={id} mediaId={id} index={i} />)}
      </ul>
    </section>
  );
}
