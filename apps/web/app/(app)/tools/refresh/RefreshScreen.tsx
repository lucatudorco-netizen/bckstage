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
    void qc.invalidateQueries({ queryKey: keys.archive }).then(() => toast({ text: "Arhiva e la zi." }));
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
  if (jobId && jobStatus === "done") bottom = <Button variant="secondary" onClick={() => go({ job: null })}>Fă alte clipuri</Button>;
  else if (jobId && (jobStatus === "failed" || jobStatus === "needs_input")) bottom = <Button onClick={() => go({ job: null })}>Încearcă din nou</Button>;
  else if (jobId) bottom = <ButtonLink href="/tools" variant="secondary">Înapoi la Unelte</ButtonLink>;
  else if (archive.isPending || archive.error) bottom = null;
  else if (ready.length === 0)
    bottom = (
      <Button onClick={runImport} disabled={importing || startImport.isPending}>
        {importing || startImport.isPending ? "Se importă…" : "Importă video-urile mele"}
      </Button>
    );
  else
    bottom = (
      <>
        <Button onClick={makeClips} disabled={refresh.isPending || importing}>
          {refresh.isPending ? "Pornim…" : count === 1 ? "Fă 1 clip nou" : `Fă ${count} clipuri noi`}
        </Button>
        <p className="pt-1 text-center text-footnote text-dim">
          {picked.length ? `Din ${picked.length === 1 ? "video-ul ales" : `cele ${picked.length} video-uri alese`}` : "Aleg eu cele mai bune momente din arhivă"}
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
      <LargeTitle title="Clipuri noi" subtitle="Din video-urile pe care le ai deja." className="pt-0" />

      {jobId ? (
        <JobPanel jobId={jobId} what="clipurile noi" leaveNote="Poți ieși, clipurile ajung în bibliotecă.">
          {(finished) => <RefreshClips ids={resultMediaIds(finished)} postId={postId} />}
        </JobPanel>
      ) : (
        <>
          {importId && importing ? (
            <JobPanel jobId={importId} what="arhiva" leaveNote="Poți ieși, importul continuă.">
              {() => null}
            </JobPanel>
          ) : importId && importJob.data?.status === "failed" ? (
            <ErrorState message={importJob.data.error?.message ?? "Importul s-a oprit înainte de final."} onRetry={runImport} />
          ) : null}

          {ready.length ? <CountStepper value={count} onChange={setCount} /> : null}

          {archive.isPending ? (
            <div className="flex flex-col gap-2" aria-busy="true" aria-label="Se încarcă arhiva">
              <Skeleton className="h-5 w-32 rounded-full" />
              <Skeleton className="h-60" />
            </div>
          ) : archive.error ? (
            <ErrorState message={archive.error.message} onRetry={() => void archive.refetch()} />
          ) : items.length === 0 ? (
            importing ? null : (
              <EmptyState
                title="Arhiva e goală"
                body="Importă video-urile din conturile conectate sau adaugă un clip live de pe telefon."
                className="py-6"
              />
            )
          ) : (
            <section aria-labelledby="archive" className="flex flex-col gap-3">
              <div className="flex items-end justify-between gap-3 px-1">
                <div className="flex flex-col gap-0.5">
                  <h2 id="archive" className="text-title3 font-semibold tracking-sub">Arhiva ta</h2>
                  <p className="text-footnote text-dim">{picked.length ? `${picked.length} ${picked.length === 1 ? "ales" : "alese"}` : "Alege video-uri sau lasă-mă pe mine"}</p>
                </div>
                <button type="button" onClick={runImport} disabled={importing || startImport.isPending} className="-mr-1 h-11 shrink-0 px-1 text-subhead font-semibold disabled:opacity-40">
                  {importing ? "Se importă…" : "Importă din nou"}
                </button>
              </div>
              <ArchiveList items={items} selected={selected} onToggle={toggle} />
            </section>
          )}

          {archive.data ? <VideoUpload archive label="Adaugă un clip live" hint="De la concert sau din studio" onUploaded={() => toast({ text: "Clip live adăugat în arhivă." })} /> : null}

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
        <span className="text-body font-semibold">Clipuri noi</span>
        <span className="text-footnote text-dim">15–30 de secunde, 9:16</span>
      </div>
      <div className="flex items-center gap-3" role="group" aria-label="Câte clipuri">
        <button type="button" className={step} onClick={() => onChange(value - 1)} disabled={value <= MIN_CLIPS} aria-label="Mai puține clipuri">
          <Minus className="size-5" strokeWidth={2.2} aria-hidden="true" />
        </button>
        <span className="w-5 text-center text-title3 font-semibold tabular-nums" aria-live="polite">{value}</span>
        <button type="button" className={step} onClick={() => onChange(value + 1)} disabled={value >= MAX_CLIPS} aria-label="Mai multe clipuri">
          <Plus className="size-5" strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
