"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import type { JobStatus, Timeline } from "@bckstage/core/contracts";
import { Button, ButtonLink } from "@/components/app/Button";
import { Mascot } from "@/components/app/Mascot";
import { Screen } from "@/components/app/Screen";
import { ErrorState, Skeleton } from "@/components/app/States";
import { StepsList } from "@/components/app/Steps";
import { FlowHeader } from "@/components/plan/FlowHeader";
import { QuestionsSheet } from "@/components/plan/QuestionsSheet";
import { ApiError } from "@/lib/api-client";
import { formatLabel, namePlatforms } from "@/components/plan/labels";
import { useAnswerTimeline, useCreateTimeline, useJob, useProfile, useTimeline } from "@/lib/queries";

type Phase = "loading" | "queued" | "running" | "needs_input" | "failed" | "done";

/** How long a job may sit in the queue before we tell the artist they can leave. */
const SLOW_QUEUE_MS = 6000;
/** The timeline carries the questions and the final status; refresh it while the job works. */
const TIMELINE_POLL_MS = 4000;

function phaseOf(jobStatus: JobStatus | undefined, timeline: Timeline | undefined): Phase {
  if (timeline && (timeline.status === "review" || timeline.status === "active")) return "done";
  if (jobStatus === "done") return "done";
  if (jobStatus === "failed") return "failed";
  if (jobStatus === "needs_input" || timeline?.status === "needs_input") return "needs_input";
  if (jobStatus === "running") return "running";
  if (jobStatus === "queued" || timeline?.status === "generating") return "queued";
  return "loading";
}

export default function GeneratingPage() {
  return (
    <Suspense fallback={null}>
      <Generating />
    </Suspense>
  );
}

function Generating() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const search = useSearchParams();
  const [jobOverride, setJobOverride] = useState<string | null>(search.get("job"));

  const timeline = useTimeline(id);
  const jobId = jobOverride ?? timeline.data?.jobId ?? null;
  const job = useJob(jobId);
  const phase = phaseOf(job.data?.status, timeline.data);

  const answer = useAnswerTimeline(id);
  const retry = useCreateTimeline();
  const [sheetOpen, setSheetOpen] = useState(false);
  const slow = useSlowQueue(phase === "queued");

  const { refetch: refetchTimeline } = timeline;
  useEffect(() => {
    if (phase !== "queued" && phase !== "running") return;
    const t = setInterval(() => refetchTimeline(), TIMELINE_POLL_MS);
    return () => clearInterval(t);
  }, [phase, refetchTimeline]);

  // When the job pauses or finishes, the timeline has the questions or the posts.
  const jobStatus = job.data?.status;
  useEffect(() => {
    if (jobStatus === "needs_input" || jobStatus === "done") refetchTimeline();
  }, [jobStatus, refetchTimeline]);

  useEffect(() => {
    if (phase === "done") router.replace(`/timeline/${id}/review`);
  }, [phase, id, router]);

  const questions = timeline.data?.questions ?? [];
  const asked = useRef(false);
  useEffect(() => {
    if (phase === "needs_input" && questions.length && !asked.current) {
      asked.current = true;
      setSheetOpen(true);
    }
  }, [phase, questions.length]);

  const sendAnswers = (answers: { questionId: string; answer: string }[]) =>
    answer.mutate(answers, {
      onSuccess: ({ jobId: next }) => {
        setSheetOpen(false);
        asked.current = false;
        setJobOverride(next);
        router.replace(`/timeline/${id}/generating?job=${encodeURIComponent(next)}`);
      },
    });

  const startOver = () => {
    const t = timeline.data;
    if (!t) return router.push("/timeline/new");
    retry.mutate(
      {
        type: t.type,
        goal: t.goal,
        periodStart: t.periodStart,
        periodEnd: t.periodEnd,
        postsCount: t.postsCount,
        ...(t.release ? { releaseDate: t.release.date, releaseTitle: t.release.title } : {}),
      },
      { onSuccess: ({ timelineId, jobId: next }) => router.replace(`/timeline/${timelineId}/generating?job=${encodeURIComponent(next)}`) },
    );
  };

  if (timeline.isError && (!jobId || job.isError)) {
    const missing = timeline.error instanceof ApiError && timeline.error.status === 404;
    return (
      <Screen>
        <FlowHeader icon="close" />
        <ErrorState
          className="mt-6"
          message={missing ? "This plan doesn't exist anymore. Start a new one from Create." : timeline.error.message}
          onRetry={missing ? undefined : () => timeline.refetch()}
        />
        {missing ? <ButtonLink href="/timeline/new" variant="secondary">Start a new plan</ButtonLink> : null}
      </Screen>
    );
  }

  const bottom =
    phase === "needs_input" && !sheetOpen && questions.length ? (
      <Button onClick={() => setSheetOpen(true)}>
        {questions.length > 1 ? `Answer ${questions.length} questions` : "Answer the question"}
      </Button>
    ) : phase === "failed" ? (
      <Button onClick={startOver} disabled={retry.isPending}>
        {retry.isPending ? "Starting again…" : "Try again"}
      </Button>
    ) : (
      <ButtonLink href="/home" variant="secondary">
        Back to Today
      </ButtonLink>
    );

  return (
    <Screen bottom={bottom} className="gap-8">
      <FlowHeader icon="close" />
      <div className="flex flex-col items-center gap-6 pt-2 text-center">
        <Mascot pose={phase === "failed" ? "off" : "playing"} size={104} />
        <div className="flex flex-col gap-2">
          <h1 className="text-title1 font-bold tracking-title">{phase === "failed" ? "The plan didn’t finish" : phase === "needs_input" ? "One thing first" : "Building your plan"}</h1>
          {timeline.data?.goal ? <p className="text-body font-medium text-muted text-balance">{timeline.data.goal}</p> : <Skeleton className="mx-auto h-5 w-48 rounded-full" />}
        </div>
      </div>

      {job.data?.steps.length ? <StepsList steps={job.data.steps} /> : <StepsSkeleton />}

      {phase !== "failed" ? <BuildingOn timeline={timeline.data} /> : null}

      <StatusLine phase={phase} slow={slow} error={job.data?.error?.message ?? (retry.isError ? retry.error.message : null)} jobError={job.isError ? job.error.message : null} />

      <QuestionsSheet
        open={sheetOpen && phase === "needs_input"}
        onClose={() => setSheetOpen(false)}
        questions={questions}
        sending={answer.isPending}
        error={answer.isError ? answer.error.message : null}
        onSubmit={sendAnswers}
      />
    </Screen>
  );
}

function StatusLine({ phase, slow, error, jobError }: { phase: Phase; slow: boolean; error: string | null; jobError: string | null }) {
  const cls = "text-center text-subhead text-muted text-pretty";
  if (phase === "failed")
    return (
      <p role="alert" className={cls}>
        {error ?? "Something stopped the plan midway."} Try again with the same answers, or change them in a new plan.
      </p>
    );
  if (jobError) return <p className={cls}>We lost track of the progress. It&apos;s still running; we&apos;ll keep checking.</p>;
  if (phase === "needs_input") return <p className={cls}>Your manager paused to ask you something. Answer it and the plan picks up where it stopped.</p>;
  if (phase === "queued" && slow) return <p className={cls}>Your manager is getting started. You can leave this screen; we&apos;ll notify you when the plan is ready.</p>;
  if (phase === "running") return <p className={cls}>You can leave this screen. We&apos;ll notify you when the plan is ready.</p>;
  return null;
}

/**
 * Something real while the plan is written: the ideas as they land (when the planner has saved some),
 * otherwise what the plan is built on, the artist's own content pillars from the rider.
 */
function BuildingOn({ timeline }: { timeline: Timeline | undefined }) {
  const profile = useProfile();
  const ideas = (timeline?.posts ?? []).filter((p) => p.status !== "rejected_by_critic").slice(0, 5);
  if (ideas.length) {
    return (
      <section aria-labelledby="ideas" aria-live="polite" className="flex flex-col gap-2">
        <h2 id="ideas" className="px-1 text-footnote text-dim">Ideas from your own posts</h2>
        <ul className="rounded-card bg-card px-4 py-1 [&>*+*]:border-t [&>*+*]:border-raised">
          {ideas.map((p) => (
            <li key={p.id} className="flex min-h-[52px] items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
              <span className="min-w-0 truncate text-body">{namePlatforms(p.title)}</span>
              <span className="shrink-0 text-caption text-dim">{formatLabel(p.format)}</span>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  const pillars = [...(profile.data?.persona?.contentPillars ?? [])].sort((a, b) => b.share - a.share).slice(0, 3);
  if (!pillars.length) return null;
  return (
    <section aria-labelledby="building-on" className="flex flex-col gap-2">
      <h2 id="building-on" className="px-1 text-footnote text-dim">Building on what already works for you</h2>
      <ul className="rounded-card bg-card px-4 py-1 [&>*+*]:border-t [&>*+*]:border-raised">
        {pillars.map((p) => (
          <li key={p.name} className="flex min-h-[52px] items-center justify-between gap-3">
            <span className="min-w-0 truncate text-body">{namePlatforms(p.name)}</span>
            <span className="shrink-0 text-subhead text-muted tabular-nums">{Math.round(p.share * 100)}% of your posts</span>
          </li>
        ))}
      </ul>
      <p className="px-1 text-caption text-dim">From your rider</p>
    </section>
  );
}

function StepsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading steps" className="flex flex-col gap-px overflow-hidden rounded-card">
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-[52px] rounded-none" />
      ))}
    </div>
  );
}

/** True once `active` has stayed true for SLOW_QUEUE_MS. */
function useSlowQueue(active: boolean) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(() => setSlow(true), SLOW_QUEUE_MS);
    return () => clearTimeout(t);
  }, [active]);
  return active && slow;
}
