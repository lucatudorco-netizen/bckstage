"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Job } from "@bckstage/core/contracts";
import { ErrorState, ProgressBar, Skeleton, StepsList } from "@/components/app";
import { useJob } from "@/lib/queries";

type Props = {
  jobId: string;
  /** What the job is making, for the headline: "your shorts". */
  what: string;
  /** Where the output lands if the artist leaves. */
  leaveNote: string;
  /** Rendered once the job is done. */
  children: (job: Job) => React.ReactNode;
};

/** Polls a tools job and shows its real steps until it's done. */
export function JobPanel({ jobId, what, leaveNote, children }: Props) {
  const job = useJob(jobId);
  const qc = useQueryClient();
  const done = job.data?.status === "done";

  // Every tools job adds files: the library (and the editor/picker lists) must not show a cached copy.
  useEffect(() => {
    if (done) void qc.invalidateQueries({ queryKey: ["media"] });
  }, [done, qc]);

  if (job.isPending) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-6 w-48 rounded-full" />
        <Skeleton className="h-40" />
      </div>
    );
  }
  if (job.error) return <ErrorState message={job.error.message} onRetry={() => void job.refetch()} />;

  const data = job.data;
  if (data.status === "done") return <>{children(data)}</>;

  return (
    <section aria-live="polite" className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-title3 font-semibold tracking-sub">{headline(data, what)}</h2>
        <p className="text-subhead text-muted">{detail(data, leaveNote)}</p>
      </div>
      {data.status === "running" ? <ProgressBar value={data.progress} label={`Making ${what}`} /> : null}
      <StepsList steps={data.steps} />
    </section>
  );
}

function headline(job: Job, what: string) {
  switch (job.status) {
    case "queued":
      return `Waiting to start ${what}`;
    case "running":
      return `Making ${what}`;
    case "needs_input":
      return "This job stopped with a question";
    case "failed":
      return "This didn't finish";
    default:
      return "";
  }
}

function detail(job: Job, leaveNote: string) {
  if (job.status === "failed") return job.error?.message ?? "The server stopped before the end. Try again.";
  if (job.status === "needs_input") return "Tools jobs can't take answers yet. Start it again from this screen.";
  return `${leaveNote} The result appears here when it's ready.`;
}
