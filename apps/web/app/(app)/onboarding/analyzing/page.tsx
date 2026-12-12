"use client";
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Job } from "@bckstage/core/contracts";
import { Button, ButtonLink, ErrorState, Mascot, NavBar, Screen, Skeleton, StepsList } from "@/components/app";
import { FormMessage } from "@/components/onboarding/Field";
import { analyzingCopy as copy } from "@/components/onboarding/copy";
import { QUESTION_COUNT } from "@/components/onboarding/questions";
import { ApiError } from "@/lib/api-client";
import { useAnalyze, useJob, useRefreshArtist } from "@/lib/queries";

type Phase = "none" | "loading" | "unreachable" | Job["status"];

/**
 * `/onboarding/analyzing?job=<id>` (step 2 of 3): the persona.build job's real steps.
 * The questions can be answered while it runs (`&answered=1` once saved).
 * Done + answered → the rider. A queued job is shown as queued: the artist can leave.
 */
function Analyzing() {
  const router = useRouter();
  const params = useSearchParams();
  const jobId = params.get("job");
  const answered = params.get("answered") === "1";
  const job = useJob(jobId);
  const analyze = useAnalyze();

  const jobMissing = job.error instanceof ApiError && job.error.status === 404;
  const phase: Phase = !jobId || jobMissing ? "none" : job.isPending ? "loading" : job.isError ? "unreachable" : job.data.status;

  const refreshArtist = useRefreshArtist();
  useEffect(() => {
    if (phase !== "done") return;
    void refreshArtist().then(() => {
      if (answered) router.replace("/onboarding/profile");
    });
  }, [phase, answered, router, refreshArtist]);

  function restart() {
    analyze.mutate(undefined, { onSuccess: ({ jobId: id }) => router.replace(`/onboarding/analyzing?job=${id}${answered ? "&answered=1" : ""}`) });
  }

  const questionsHref = `/onboarding/questions${jobId ? `?job=${jobId}` : ""}`;
  const pose = phase === "running" || phase === "done" ? "playing" : phase === "failed" ? "off" : "idle";
  const subtitle = {
    none: jobMissing ? copy.missingJob : copy.noJob,
    loading: copy.running,
    unreachable: copy.running,
    queued: copy.queued,
    running: copy.running,
    needs_input: copy.needsInput,
    done: copy.done,
    failed: job.data?.error?.message ? `${copy.failed} ${job.data.error.message}` : copy.failed,
  }[phase];

  return (
    <Screen bottom={<BottomActions phase={phase} answered={answered} questionsHref={questionsHref} onRestart={restart} restarting={analyze.isPending} restartError={analyze.error?.message} />}>
      <NavBar back="/onboarding/connect" fixedBack progress={{ step: 2, of: 3 }} />
      <div className="flex flex-1 flex-col justify-center gap-9 py-6">
        <div className="flex flex-col items-center gap-6 text-center">
          <Mascot pose={pose} size={104} />
          <div className="flex flex-col gap-2">
            <h1 className="text-title1 font-bold tracking-title">{copy.title}</h1>
            <p aria-live="polite" className="text-body font-medium text-pretty text-muted">{subtitle}</p>
          </div>
        </div>
        {phase === "loading" ? (
          <Skeleton className="h-[268px]" />
        ) : phase === "unreachable" ? (
          <ErrorState message={job.error?.message ?? "We couldn't check the analysis."} onRetry={() => job.refetch()} />
        ) : job.data ? (
          <StepsList steps={job.data.steps} />
        ) : null}
      </div>
    </Screen>
  );
}

function BottomActions({
  phase,
  answered,
  questionsHref,
  onRestart,
  restarting,
  restartError,
}: {
  phase: Phase;
  answered: boolean;
  questionsHref: string;
  onRestart: () => void;
  restarting: boolean;
  restartError?: string;
}) {
  const error = restartError ? <FormMessage>{restartError}</FormMessage> : null;

  if (phase === "none" || phase === "failed") {
    return (
      <div className="flex flex-col gap-1">
        {error}
        <Button onClick={onRestart} disabled={restarting} aria-busy={restarting}>
          {phase === "none" ? copy.start : copy.retry}
        </Button>
        {!answered ? <ButtonLink href={questionsHref} variant="ghost" className="h-11">{copy.answer(QUESTION_COUNT)}</ButtonLink> : <span className="h-11" />}
      </div>
    );
  }

  if (!answered) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-center text-subhead text-muted">{phase === "done" ? copy.lastStep : copy.whileYouWait}</p>
        <ButtonLink href={questionsHref}>{copy.answer(QUESTION_COUNT)}</ButtonLink>
      </div>
    );
  }

  // Answered: done redirects on its own; otherwise let the artist leave while it keeps going.
  return (
    <div className="flex flex-col gap-1">
      <p className="pb-2 text-center text-subhead text-muted">{copy.answered}</p>
      <ButtonLink href={phase === "done" ? "/onboarding/profile" : "/home"}>{phase === "done" ? copy.seeRider : copy.goToday}</ButtonLink>
      {phase !== "done" ? <ButtonLink href="/onboarding/profile" variant="ghost" className="h-11">{copy.seeRider}</ButtonLink> : null}
    </div>
  );
}

export default function AnalyzingPage() {
  return (
    <Suspense>
      <Analyzing />
    </Suspense>
  );
}
