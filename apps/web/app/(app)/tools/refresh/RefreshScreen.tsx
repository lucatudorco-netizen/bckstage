"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Minus, Plus } from "lucide-react";
import type { ArchiveItem } from "@bckstage/core/contracts";
import { Button, ButtonLink, EmptyState, ErrorState, LargeTitle, NavBar, Screen, Skeleton, useToast } from "@/components/app";
import { ArchiveList } from "@/components/refresh/ArchiveList";
import { RefreshClips } from "@/components/refresh/RefreshClips";
import { JobPanel } from "@/components/tools/JobPanel";
import { VideoUpload } from "@/components/tools/VideoUpload";
import { resultMediaIds, withParams } from "@/components/tools/lib";
import { keys, useArchive, useImportArchive, useJob, useRefresh } from "@/lib/queries";

const MIN_CLIPS = 1;
const MAX_CLIPS = 5;
const DEFAULT_CLIPS = 3;
const POLL_MS = 1500;
/** Ready videos first: they're the ones the artist can pick. */
const STATUS_ORDER: Record<ArchiveItem["status"], number> = { ready: 0, downloading: 1, listed: 2, failed: 3 };

/**
 * Content refresh (plan/16 A3): the artist's existing videos → new vertical clips.
 * Jobs live in the URL (?import=, ?job=) so a reload lands in the same place; ?post= is the post the clips are for.
 */
export function RefreshScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const qc = useQueryClient();
  const toast = useToast();
  const importId = params.get("import");
  const jobId = params.get("job");
  const postId = params.get("post");
  const go = (changes: Record<string, string | null>) => router.replace(withParams(params, changes), { scroll: false });

  const importJob = useJob(importId);
  const importing = Boolean(importId) && !["done", "failed", "needs_input"].includes(importJob.data?.status ?? "");
  const archive = useArchive(importing ? POLL_MS : false);
  const startImport = useImportArchive();
  const refresh = useRefresh();
  const job = useJob(jobId);

  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [count, setCount] = useState(DEFAULT_CLIPS);

  // The import finished: read the archive again and step out of the job view.
  const importStatus = importJob.data?.status;
  useEffect(() => {
    if (importStatus !== "done") return;
    void qc.invalidateQueries({ queryKey: keys.archive }).then(() => toast({ text: "Your archive is up to date." }));
    router.replace(withParams(new URLSearchParams(window.location.search), { import: null }), { scroll: false });
  }, [importStatus, qc, router, toast]);

  const items = [...(archive.data?.items ?? [])].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
  const ready = items.filter((i) => i.status === "ready");
  const picked = [...selected].filter((id) => ready.some((i) => i.id === id));

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const runImport = () => startImport.mutate(undefined, { onSuccess: ({ jobId: id }) => go({ import: id }) });
  const makeClips = () =>
    refresh.mutate(
      { count, ...(picked.length ? { archiveItemIds: picked } : {}), ...(postId ? { plannedPostId: postId } : {}) },
      { onSuccess: ({ jobId: id }) => go({ job: id }) },
    );

  const jobStatus = job.data?.status;
  const error = startImport.error ?? refresh.error;
  let bottom: React.ReactNode;
  if (jobId && jobStatus === "done") bottom = <Button variant="secondary" onClick={() => go({ job: null })}>Make more clips</Button>;
  else if (jobId && (jobStatus === "failed" || jobStatus === "needs_input")) bottom = <Button onClick={() => go({ job: null })}>Try again</Button>;
  else if (jobId) bottom = <ButtonLink href="/tools" variant="secondary">Back to Tools</ButtonLink>;
  else if (archive.isPending || archive.error) bottom = null;
  else if (ready.length === 0)
    bottom = (
      <Button onClick={runImport} disabled={importing || startImport.isPending}>
        {importing || startImport.isPending ? "Importing…" : "Import my videos"}
      </Button>
    );
  else
    bottom = (
      <>
        <Button onClick={makeClips} disabled={refresh.isPending || importing}>
          {refresh.isPending ? "Starting…" : count === 1 ? "Make 1 new clip" : `Make ${count} new clips`}
        </Button>
        <p className="pt-1 text-center text-footnote text-dim">
          {picked.length ? `From the ${picked.length === 1 ? "video" : `${picked.length} videos`} you picked` : "I'll pick the best moments from your whole archive"}
        </p>
      </>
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
      <LargeTitle title="Content refresh" subtitle="New clips from videos you already have. No filming needed." className="pt-0" />

      {jobId ? (
        <JobPanel jobId={jobId} what="your new clips" leaveNote="You can leave, the clips land in your library.">
          {(finished) => <RefreshClips ids={resultMediaIds(finished)} postId={postId} />}
        </JobPanel>
      ) : (
        <>
          {importId && importing ? (
            <JobPanel jobId={importId} what="your archive" leaveNote="You can leave, the import keeps going.">
              {() => null}
            </JobPanel>
          ) : importId && importJob.data?.status === "failed" ? (
            <ErrorState message={importJob.data.error?.message ?? "The import stopped before the end."} onRetry={runImport} />
          ) : null}

          {ready.length ? <CountStepper value={count} onChange={setCount} /> : null}

          {archive.isPending ? (
            <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading your archive">
              <Skeleton className="h-5 w-32 rounded-full" />
              <Skeleton className="h-60" />
            </div>
          ) : archive.error ? (
            <ErrorState message={archive.error.message} onRetry={() => void archive.refetch()} />
          ) : items.length === 0 ? (
            importing ? null : (
              <EmptyState
                title="Your archive is empty"
                body="Import the videos from your connected accounts, or add a live clip from your phone. I cut new clips from them."
                className="py-6"
              />
            )
          ) : (
            <section aria-labelledby="archive" className="flex flex-col gap-3">
              <div className="flex items-end justify-between gap-3 px-1">
                <div className="flex flex-col gap-0.5">
                  <h2 id="archive" className="text-title3 font-semibold tracking-sub">Your archive</h2>
                  <p className="text-footnote text-dim">{picked.length ? `${picked.length} picked` : "Pick videos, or leave it to me"}</p>
                </div>
                <button type="button" onClick={runImport} disabled={importing || startImport.isPending} className="-mr-1 h-11 shrink-0 px-1 text-subhead font-semibold disabled:opacity-40">
                  {importing ? "Importing…" : "Import again"}
                </button>
              </div>
              <ArchiveList items={items} selected={selected} onToggle={toggle} />
            </section>
          )}

          {archive.data ? <VideoUpload archive label="Add a live clip" hint="A concert or studio video from your phone" onUploaded={() => toast({ text: "Live clip added to your archive." })} /> : null}

        </>
      )}
    </Screen>
  );
}

function CountStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const step = "flex size-11 items-center justify-center rounded-full bg-raised active:scale-[0.94] disabled:opacity-30 transition-transform";
  return (
    <div className="flex min-h-[64px] items-center justify-between gap-3 rounded-card bg-card px-4 py-2">
      <div className="flex flex-col">
        <span className="text-body font-semibold">New clips</span>
        <span className="text-footnote text-dim">15 to 30 seconds, 9:16</span>
      </div>
      <div className="flex items-center gap-3" role="group" aria-label="How many clips">
        <button type="button" className={step} onClick={() => onChange(value - 1)} disabled={value <= MIN_CLIPS} aria-label="Fewer clips">
          <Minus className="size-5" strokeWidth={2.2} aria-hidden="true" />
        </button>
        <span className="w-5 text-center text-title3 font-semibold tabular-nums" aria-live="polite">{value}</span>
        <button type="button" className={step} onClick={() => onChange(value + 1)} disabled={value >= MAX_CLIPS} aria-label="More clips">
          <Plus className="size-5" strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
