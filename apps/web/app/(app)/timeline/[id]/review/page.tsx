"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import type { PlannedPost, Timeline } from "@bckstage/core/contracts";
import { ButtonLink } from "@/components/app/Button";
import { Mascot } from "@/components/app/Mascot";
import { Screen } from "@/components/app/Screen";
import { EmptyState, ErrorState, Skeleton } from "@/components/app/States";
import { useToast } from "@/components/app/Toast";
import { CutIdeas } from "@/components/plan/CutIdeas";
import { FlowHeader } from "@/components/plan/FlowHeader";
import { planTypeLabel, plural } from "@/components/plan/labels";
import { DecidedRow, PostIdeaCard } from "@/components/plan/PostIdeaCard";
import { RejectSheet } from "@/components/plan/RejectSheet";
import { useReviewDecisions } from "@/components/plan/useReviewDecisions";
import { ApiError } from "@/lib/api-client";
import { shortDate } from "@/lib/format";
import { useAcceptAll, useTimeline } from "@/lib/queries";

type Row = { post: PlannedPost; decision: "approve" | "reject" | null; reason: string | null };

/** Server status, with the artist's not-yet-sent decisions on top. */
function rowsOf(t: Timeline, local: ReturnType<typeof useReviewDecisions>["local"]): Row[] {
  return t.posts
    .filter((p) => p.status !== "rejected_by_critic")
    .map((post) => {
      const mine = local[post.id];
      if (post.status === "pending_artist" && mine) return { post, decision: mine.decision, reason: mine.reason ?? null };
      if (post.status === "pending_artist") return { post, decision: null, reason: null };
      if (post.status === "rejected") return { post, decision: "reject", reason: post.rejectReason };
      return { post, decision: "approve", reason: null };
    });
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<ReviewSkeleton />}>
      <ReviewRoute />
    </Suspense>
  );
}

function ReviewRoute() {
  const { id } = useParams<{ id: string }>();
  const timeline = useTimeline(id);

  if (timeline.isPending) return <ReviewSkeleton />;
  if (timeline.isError) {
    const missing = timeline.error instanceof ApiError && timeline.error.status === 404;
    return (
      <Screen>
        <FlowHeader icon="close" />
        <ErrorState className="mt-6" message={missing ? "This plan doesn't exist anymore." : timeline.error.message} onRetry={missing ? undefined : () => timeline.refetch()} />
      </Screen>
    );
  }
  return <Review timeline={timeline.data} />;
}

function Review({ timeline }: { timeline: Timeline }) {
  const toast = useToast();
  const { local, decide, unsent } = useReviewDecisions(timeline.id);
  const acceptAll = useAcceptAll(timeline.id);
  const [rejecting, setRejecting] = useState<PlannedPost | null>(null);

  const rows = rowsOf(timeline, local);
  const cut = timeline.posts.filter((p) => p.status === "rejected_by_critic");
  const open = rows.filter((r) => r.decision === null);
  const accepted = rows.filter((r) => r.decision === "approve").length;
  const stillBuilding = timeline.status === "generating" || timeline.status === "needs_input" || timeline.status === "draft";

  // Once every post is decided and saved, the plan goes live on the calendar.
  const activated = useRef(false);
  const serverPending = timeline.posts.some((p) => p.status === "pending_artist");
  useEffect(() => {
    if (timeline.status !== "review" || serverPending || unsent > 0 || activated.current || !rows.length) return;
    activated.current = true;
    const activate = () =>
      acceptAll.mutate(undefined, {
        onError: (e) => toast({ text: `Your plan isn't on the calendar yet. ${e.message}`, action: { label: "Retry", onClick: activate } }),
      });
    activate();
  }, [timeline.status, serverPending, unsent, rows.length, acceptAll, toast]);

  const accept = (post: PlannedPost) => {
    const undo = decide([post.id], { decision: "approve" });
    toast({ text: "Accepted. It's on your calendar.", action: { label: "Undo", onClick: undo } });
  };
  const confirmReject = (reason: string) => {
    if (!rejecting) return;
    const undo = decide([rejecting.id], { decision: "reject", reason });
    setRejecting(null);
    toast({ text: "Rejected. Your manager will remember why.", action: { label: "Undo", onClick: undo } });
  };
  const acceptRest = () => {
    const ids = open.map((r) => r.post.id);
    const undo = decide(ids, { decision: "approve" });
    toast({ text: `Accepted ${plural(ids.length, "post")}.`, action: { label: "Undo", onClick: undo } });
  };

  if (stillBuilding) {
    return (
      <Screen>
        <FlowHeader icon="close" />
        <EmptyState
          pose="playing"
          title="Your plan is still being built"
          body="The posts show up here once your manager is done."
          action={<ButtonLink href={`/timeline/${timeline.id}/generating`} variant="secondary" size="md">See progress</ButtonLink>}
        />
      </Screen>
    );
  }

  if (!rows.length) {
    return (
      <Screen>
        <FlowHeader icon="close" />
        <EmptyState
          title="No posts made the cut"
          body={cut.length ? "Every idea clashed with how you work. Try a different goal or more time." : "This plan has no posts yet. Try a different goal or more time."}
          action={<ButtonLink href="/timeline/new" size="md">Start a new plan</ButtonLink>}
        />
        <CutIdeas posts={cut} />
      </Screen>
    );
  }

  const done = open.length === 0;
  const subtitle = timeline.release ? `${timeline.release.title}, out ${shortDate(timeline.release.date)}` : planTypeLabel(timeline.type);

  return (
    <Screen
      className="gap-5"
      bottom={
        done ? (
          <ButtonLink href="/calendar">
            See it in your calendar
          </ButtonLink>
        ) : undefined
      }
    >
      <FlowHeader
        icon="close"
        fallback="/calendar"
        right={
          open.length > 1 ? (
            <button type="button" onClick={acceptRest} className="-mr-2 h-11 rounded-full px-2 text-body font-semibold active:opacity-60">
              Accept all
            </button>
          ) : null
        }
      />

      {done ? (
        <PlanReady accepted={accepted} cut={cut.length} />
      ) : (
        <header className="flex flex-col gap-1.5">
          <p className="text-subhead text-dim">{subtitle}</p>
          <h1 className="text-title1 font-bold tracking-title text-balance">{timeline.goal}</h1>
          <p className="pt-1 text-body font-medium text-muted tabular-nums" aria-live="polite">
            {plural(open.length, "post")} to review
          </p>
        </header>
      )}

      <div className="flex flex-col gap-3">
        {rows.map((r) => (r.decision === null ? <PostIdeaCard key={r.post.id} post={r.post} onAccept={() => accept(r.post)} onReject={() => setRejecting(r.post)} /> : null))}
      </div>

      {rows.some((r) => r.decision !== null) ? (
        <section aria-label="Decided" className="flex flex-col gap-2">
          {!done ? <h2 className="px-1 text-footnote text-dim">Decided</h2> : null}
          <div className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
            {rows.map((r) => (r.decision !== null ? <DecidedRow key={r.post.id} post={r.post} decision={r.decision} reason={r.reason} /> : null))}
          </div>
        </section>
      ) : null}

      <CutIdeas posts={cut} />

      <RejectSheet title={rejecting?.title ?? null} onClose={() => setRejecting(null)} onConfirm={confirmReject} />
    </Screen>
  );
}

function PlanReady({ accepted, cut }: { accepted: number; cut: number }) {
  return (
    <div className="flex flex-col items-center gap-5 py-4 text-center animate-in fade-in zoom-in-95 duration-300">
      <Mascot pose="playing" size={104} />
      <div className="flex flex-col gap-2">
        <h1 className="text-title1 font-bold tracking-title">Your plan is ready</h1>
        <p className="text-body font-medium text-muted text-balance tabular-nums">
          {accepted ? `${plural(accepted, "post")} on your calendar.` : "Nothing went on your calendar this time."}
          {cut ? ` I cut ${cut} that ${cut === 1 ? "wasn’t" : "weren’t"} you.` : ""}
        </p>
      </div>
    </div>
  );
}

function ReviewSkeleton() {
  return (
    <Screen className="gap-5">
      <div className="h-11" />
      <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-3">
        <Skeleton className="h-4 w-28 rounded-full" />
        <Skeleton className="h-8 w-64 rounded-xl" />
        <Skeleton className="h-5 w-32 rounded-full" />
        <Skeleton className="mt-2 h-[380px]" />
        <Skeleton className="h-[120px]" />
      </div>
    </Screen>
  );
}
