"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { RefreshSound } from "@bckstage/core/contracts";
import { Button, ButtonLink, Chip, ChipRow, EmptyState, ErrorState, LargeTitle, NavBar, Screen, Skeleton, useToast } from "@/components/app";
import { RefreshResultView } from "@/components/refresh/RefreshResult";
import { MAX_SOURCES, SourcePicker, originals } from "@/components/refresh/SourcePicker";
import { JobPanel } from "@/components/tools/JobPanel";
import { VideoUpload } from "@/components/tools/VideoUpload";
import { withParams } from "@/components/tools/lib";
import { useJob, useMakeClip, useMedia, usePlannedPost, useRefresh, useSongs } from "@/lib/queries";

export function RefreshScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const jobId = params.get("job");
  const postId = params.get("post");
  const go = (changes: Record<string, string | null>) => router.replace(withParams(params, changes), { scroll: false });

  const media = useMedia();
  const songs = useSongs();
  const post = usePlannedPost(postId ?? "");
  const refresh = useRefresh();
  const makeClip = useMakeClip();
  const job = useJob(jobId);

  const [selected, setSelected] = useState<string[]>([]);
  const [song, setSong] = useState<string | null>(null);

  // Coming from an idea: the clips "Fă clipul" chose are already ticked.
  const suggested = post.data?.suggestedSourceMediaIds;
  useEffect(() => {
    if (suggested?.length) setSelected((cur) => (cur.length ? cur : suggested.slice(0, MAX_SOURCES)));
  }, [suggested]);

  const items = originals(media.data ?? []);
  const picked = selected.filter((id) => items.some((m) => m.id === id));
  const toggle = (id: string) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= MAX_SOURCES ? cur : [...cur, id]));

  const start = () => {
    const sound: RefreshSound = song ? { mode: "song", mediaId: song } : { mode: "original" };
    const brief = post.data ? [post.data.title, post.data.script].filter(Boolean).join("\n") : undefined;
    refresh.mutate(
      { count: 3, mediaIds: picked, sound, ...(brief ? { brief } : {}), ...(postId ? { plannedPostId: postId } : {}) },
      { onSuccess: ({ jobId: id }) => go({ job: id }) },
    );
  };
  const letAiChoose = () => {
    if (!postId) return;
    makeClip.mutate(postId, { onSuccess: ({ jobId: id }) => go({ job: id }), onError: (e) => toast({ text: e.message }) });
  };

  const jobStatus = job.data?.status;
  const error = refresh.error ?? makeClip.error;
  let bottom: React.ReactNode;
  if (jobId && jobStatus === "done") bottom = postId ? <ButtonLink href={`/post/${postId}`} variant="secondary">Înapoi la postare</ButtonLink> : <Button variant="secondary" onClick={() => go({ job: null })}>Fă alte clipuri</Button>;
  else if (jobId && (jobStatus === "failed" || jobStatus === "needs_input")) bottom = <Button onClick={() => go({ job: null })}>Încearcă din nou</Button>;
  else if (jobId) bottom = <ButtonLink href={postId ? `/post/${postId}` : "/tools"} variant="secondary">Ies, termină singur</ButtonLink>;
  else if (media.isPending || media.error) bottom = null;
  else if (!picked.length && postId) bottom = <Button onClick={letAiChoose} disabled={makeClip.isPending}>{makeClip.isPending ? "Pornim…" : "Alege AI-ul clipurile"}</Button>;
  else
    bottom = (
      <Button onClick={start} disabled={refresh.isPending || picked.length === 0}>
        {refresh.isPending ? "Pornim…" : picked.length ? "Fă variantele" : "Alege cel puțin un clip"}
      </Button>
    );

  return (
    <Screen
      className="gap-5"
      bottom={
        bottom || error ? (
          <>
            {error && !jobId ? <p role="alert" className="pb-1 text-center text-footnote text-bad">{error.message}</p> : null}
            {bottom}
          </>
        ) : undefined
      }
    >
      <NavBar back={postId ? `/post/${postId}` : "/tools"} />
      <LargeTitle title="Reîmprospătează" className="pt-0" />

      {jobId ? (
        <JobPanel jobId={jobId} what="clipul" leaveNote="Durează cam un minut. Poți ieși, variantele ajung în bibliotecă.">
          {(finished) => <RefreshResultView job={finished} postId={postId} />}
        </JobPanel>
      ) : media.isPending ? (
        <div className="grid grid-cols-3 gap-2" aria-busy="true" aria-label="Se încarcă galeria">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-inner" />)}
        </div>
      ) : media.error ? (
        <ErrorState message={media.error.message} onRetry={() => void media.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title="Galeria e goală" body="Adaugă un clip de la concert sau din studio." className="py-6" />
      ) : (
        <>
          {post.data ? <p className="-mt-3 text-subhead text-muted text-pretty">Pentru „{post.data.title}”</p> : null}
          <section aria-labelledby="sources" className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3 px-1">
              <h2 id="sources" className="text-title3 font-semibold tracking-sub">1. Clipurile</h2>
              <span className="text-footnote text-dim tabular-nums">{picked.length ? `${picked.length} din ${MAX_SOURCES}` : `până la ${MAX_SOURCES}`}</span>
            </div>
            <SourcePicker items={items} selected={picked} onToggle={toggle} />
          </section>

          <section aria-labelledby="sound" className="flex flex-col gap-3">
            <h2 id="sound" className="px-1 text-title3 font-semibold tracking-sub">2. Sunetul</h2>
            <ChipRow>
              <Chip selected={song === null} onClick={() => setSong(null)}>Original</Chip>
              {(songs.data?.items ?? []).map((s) => (
                <Chip key={s.mediaId} selected={song === s.mediaId} onClick={() => setSong(s.mediaId)}>
                  «{s.song}»
                </Chip>
              ))}
            </ChipRow>
            <p className="px-1 text-footnote text-dim">Doar piesele tale. Pun refrenul peste clip.</p>
          </section>

          <VideoUpload archive label="Adaugă un clip" hint="De la concert sau din studio" onUploaded={() => toast({ text: "Clip adăugat în galerie." })} />
        </>
      )}
    </Screen>
  );
}
