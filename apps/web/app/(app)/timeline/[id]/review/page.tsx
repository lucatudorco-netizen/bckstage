"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import type { PlannedPost, Timeline } from "@bckstage/core/contracts";
import { Button, ButtonLink } from "@/components/app/Button";
import { Mascot } from "@/components/app/Mascot";
import { Screen } from "@/components/app/Screen";
import { Sheet } from "@/components/app/Sheet";
import { ProgressBar } from "@/components/app/Stat";
import { EmptyState, ErrorState, Skeleton } from "@/components/app/States";
import { useToast } from "@/components/app/Toast";
import { CutIdeasLink, CutIdeasList } from "@/components/plan/CutIdeas";
import { FlowHeader } from "@/components/plan/FlowHeader";
import { formatLabel, namePlatforms, plural, whenLabel } from "@/components/plan/labels";
import { RejectSheet } from "@/components/plan/RejectSheet";
import { ReviewCard, type ReviewCardHandle } from "@/components/plan/ReviewCard";
import { useReviewDecisions } from "@/components/plan/useReviewDecisions";
import type { SwipeDir } from "@/components/plan/useSwipe";
import { ApiError } from "@/lib/api-client";
import { useAcceptAll, useTimeline } from "@/lib/queries";

type Row = { post: PlannedPost; decision: "approve" | "reject" | null };

/** Server status, with the artist's not-yet-sent decisions on top. */
function rowsOf(t: Timeline, local: ReturnType<typeof useReviewDecisions>["local"]): Row[] {
  return t.posts
    .filter((p) => p.status !== "rejected_by_critic")
    .map((post) => {
      const mine = local[post.id];
      if (post.status === "pending_artist") return { post, decision: mine ? mine.decision : null };
      if (post.status === "rejected") return { post, decision: "reject" };
      return { post, decision: "approve" };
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
        <FlowHeader icon="close" fallback="/calendar" />
        <ErrorState className="mt-6" message={missing ? "This plan doesn't exist anymore." : timeline.error.message} onRetry={missing ? undefined : () => timeline.refetch()} />
        {missing ? <ButtonLink href="/timeline/new" variant="secondary">Start a new plan</ButtonLink> : null}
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
  const [scriptOf, setScriptOf] = useState<PlannedPost | null>(null);
  const [bounce, setBounce] = useState(0);
  const topCard = useRef<ReviewCardHandle>(null);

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

  const current = open[0]?.post ?? null;
  const next = open[1]?.post ?? null;

  const onSwipe = (post: PlannedPost, dir: SwipeDir) => {
    if (dir === "left") return setRejecting(post);
    const undo = decide([post.id], { decision: "approve" });
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(10);
    toast({ text: "Accepted. It goes on your calendar.", action: { label: "Undo", onClick: undo } });
  };
  const confirmReject = (reason: string) => {
    if (!rejecting) return;
    const undo = decide([rejecting.id], { decision: "reject", reason });
    setRejecting(null);
    toast({ text: "Rejected. Your manager won't pitch it again.", action: { label: "Undo", onClick: undo } });
  };
  const cancelReject = () => {
    setRejecting(null);
    setBounce((n) => n + 1);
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
        <FlowHeader icon="close" fallback="/calendar" />
        <EmptyState
          title="No posts made the cut"
          body={cut.length ? "Every idea clashed with how you post. Try a different goal or more time." : "This plan has no posts yet. Try a different goal or more time."}
          action={<ButtonLink href="/timeline/new" size="md">Start a new plan</ButtonLink>}
        />
        {cut.length ? <CutIdeasList posts={cut} /> : null}
      </Screen>
    );
  }

  if (!current) {
    return (
      <Screen bottom={<ButtonLink href="/calendar">See it in your calendar</ButtonLink>}>
        <FlowHeader icon="close" fallback="/calendar" />
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center animate-in fade-in zoom-in-95 duration-300 motion-reduce:animate-none">
          <Mascot pose="playing" size={104} />
          <div className="flex flex-col gap-2">
            <h1 className="text-title1 font-bold tracking-title">Plan ready</h1>
            <p className="text-body font-medium text-muted text-balance tabular-nums">
              {accepted ? `${plural(accepted, "post")} accepted and on your calendar.` : "Nothing went on your calendar this time."}
            </p>
          </div>
          <CutIdeasLink posts={cut} />
        </div>
      </Screen>
    );
  }

  const position = rows.length - open.length + 1;
  return (
    <div className="mx-auto flex h-dvh w-full max-w-[480px] flex-col overflow-hidden bg-bg px-5 pt-safe pb-safe">
      <FlowHeader
        icon="close"
        fallback="/calendar"
        title={`${position} of ${rows.length}`}
        right={
          open.length > 1 ? (
            <button type="button" onClick={acceptRest} className="-mr-2 h-11 rounded-full px-2 text-subhead font-semibold active:opacity-60">
              Accept the rest
            </button>
          ) : null
        }
      />
      <ProgressBar value={((position - 1) / rows.length) * 100} label={`Post ${position} of ${rows.length}`} className="mt-1 shrink-0" />
      <p className="truncate pt-3 text-footnote text-dim" title={timeline.goal}>
        {timeline.release ? `${timeline.release.title}: ` : ""}
        {timeline.goal}
      </p>

      <div className="relative mt-3 mb-5 min-h-0 flex-1">
        {next ? <ReviewCard key={next.id} post={next} depth={1} onSwipe={() => {}} onMore={() => {}} resetKey={0} /> : null}
        <ReviewCard
          key={current.id}
          ref={topCard}
          post={current}
          depth={0}
          onSwipe={(dir) => onSwipe(current, dir)}
          onMore={() => setScriptOf(current)}
          resetKey={bounce}
        />
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-3">
        <Button variant="secondary" onClick={() => topCard.current?.fly("left")} aria-label={`Reject: ${current.title}`}>
          Reject
        </Button>
        <Button onClick={() => topCard.current?.fly("right")} aria-label={`Accept: ${current.title}`}>
          Accept
        </Button>
      </div>
      {cut.length ? <CutIdeasLink posts={cut} className="-mb-2 shrink-0" /> : <p className="flex min-h-11 items-center justify-center text-footnote text-dim">Swipe right to accept, left to reject</p>}

      <RejectSheet title={rejecting?.title ?? null} onClose={cancelReject} onConfirm={confirmReject} />
      <ScriptSheet post={scriptOf} onClose={() => setScriptOf(null)} />
    </div>
  );
}

/** The full script, caption and hashtags behind "More". */
function ScriptSheet({ post, onClose }: { post: PlannedPost | null; onClose: () => void }) {
  return (
    <Sheet open={post !== null} onClose={onClose} title={post ? namePlatforms(post.title) : undefined}>
      {post ? (
        <>
          <p className="-mt-2 text-subhead text-dim tabular-nums">
            {formatLabel(post.format)} · {whenLabel(post.date, post.time)}
          </p>
          <section className="flex flex-col gap-1.5">
            <h3 className="text-footnote font-semibold text-dim">What you&apos;ll film</h3>
            <p className="whitespace-pre-line text-body text-fg text-pretty">{namePlatforms(post.script)}</p>
          </section>
          {post.caption || post.hashtags.length ? (
            <section className="flex flex-col gap-1.5">
              <h3 className="text-footnote font-semibold text-dim">Caption</h3>
              {post.caption ? <p className="text-body text-fg text-pretty">{post.caption}</p> : null}
              {post.hashtags.length ? <p className="text-subhead text-dim">{post.hashtags.join(" ")}</p> : null}
            </section>
          ) : null}
          {post.why.text ? (
            <section className="flex flex-col gap-1.5">
              <h3 className="text-footnote font-semibold text-dim">Why this fits you</h3>
              <p className="text-subhead text-muted text-pretty">{namePlatforms(post.why.text)}</p>
            </section>
          ) : null}
          <Button variant="secondary" onClick={onClose} className="mb-2">
            Close
          </Button>
        </>
      ) : null}
    </Sheet>
  );
}

function ReviewSkeleton() {
  return (
    <div className="mx-auto flex h-dvh w-full max-w-[480px] flex-col overflow-hidden bg-bg px-5 pt-safe pb-safe" aria-busy="true" aria-label="Loading">
      <div className="h-11" />
      <Skeleton className="mt-1 h-1 rounded-full" />
      <Skeleton className="mt-3 h-4 w-48 rounded-full" />
      <Skeleton className="mt-3 mb-5 flex-1" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-[52px] rounded-button" />
        <Skeleton className="h-[52px] rounded-button" />
      </div>
      <div className="h-11" />
    </div>
  );
}
