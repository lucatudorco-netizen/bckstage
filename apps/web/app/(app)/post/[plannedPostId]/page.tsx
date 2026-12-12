"use client";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { PlannedPost } from "@bckstage/core/contracts";
import { Button, ButtonLink, buttonClass } from "@/components/app/Button";
import { Dot, Pill } from "@/components/app/Card";
import { Mascot } from "@/components/app/Mascot";
import { Screen } from "@/components/app/Screen";
import { ErrorState, Skeleton } from "@/components/app/States";
import { StepsList } from "@/components/app/Steps";
import { useToast } from "@/components/app/Toast";
import { addDays, isoToday } from "@/components/plan/dates";
import { FlowHeader } from "@/components/plan/FlowHeader";
import { formatLabel, namePlatforms, plural, whenLabel } from "@/components/plan/labels";
import { WhyFits } from "@/components/plan/WhyFits";
import { CaptionEditor } from "@/components/post/CaptionEditor";
import { PlatformPicker } from "@/components/post/PlatformPicker";
import { PublishResults } from "@/components/post/PublishResults";
import { RefreshSuggestion } from "@/components/post/RefreshSuggestion";
import { Section } from "@/components/post/Section";
import { TikTokConsent } from "@/components/post/TikTokConsent";
import { usePublishPost } from "@/components/post/usePublishPost";
import { VIDEO_INPUT_ID, VideoSlot, currentMedia } from "@/components/post/VideoSlot";
import { isImagePost } from "@/components/post/mediaType";
import { ApiError } from "@/lib/api-client";
import { PLATFORM_LABEL, platforms, relativeDay } from "@/lib/format";
import { keys, useJob, usePlannedPost, useReschedule } from "@/lib/queries";

/** ["TikTok", "Instagram", "YouTube"] → "TikTok, Instagram and YouTube". */
const joinAnd = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** While a post is going out, check on it this often (the publish job may finish in the worker). */
const PUBLISHING_POLL_MS = 4000;

export default function PostPage() {
  return (
    <Suspense fallback={<PostSkeleton />}>
      <PostRoute />
    </Suspense>
  );
}

function PostRoute() {
  const { plannedPostId } = useParams<{ plannedPostId: string }>();
  const post = usePlannedPost(plannedPostId);

  if (post.isPending) return <PostSkeleton />;
  if (post.isError) {
    const missing = post.error instanceof ApiError && post.error.status === 404;
    return (
      <Screen>
        <FlowHeader />
        <ErrorState className="mt-6" message={missing ? "This post isn't on your calendar anymore." : post.error.message} onRetry={missing ? undefined : () => post.refetch()} />
        {missing ? <ButtonLink href="/calendar" variant="secondary">Open your calendar</ButtonLink> : null}
      </Screen>
    );
  }
  return <DaySheet post={post.data} refetch={() => post.refetch()} />;
}

function DaySheet({ post, refetch }: { post: PlannedPost; refetch: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const publish = usePublishPost(post.id);
  const [tiktokConsent, setTiktokConsent] = useState(false);
  const needsTiktokConsent = post.platforms.includes("tiktok");
  const reschedule = useReschedule();
  const [publishJobId, setPublishJobId] = useState<string | null>(null);
  const job = useJob(publishJobId);

  const media = currentMedia(post);
  const decided = ["approved", "media_ready", "missed"].includes(post.status);
  const locked = !decided;

  // Publishing finishes in the worker; keep the per-platform rows fresh.
  useEffect(() => {
    if (post.status !== "publishing") return;
    const t = setInterval(refetch, PUBLISHING_POLL_MS);
    return () => clearInterval(t);
  }, [post.status, refetch]);

  const jobStatus = job.data?.status;
  useEffect(() => {
    if (jobStatus === "done" || jobStatus === "failed") void qc.invalidateQueries({ queryKey: keys.plannedPost(post.id) });
  }, [jobStatus, post.id, qc]);

  const startPublish = () =>
    publish.mutate(needsTiktokConsent ? { tiktok: { contentPreviewConfirmed: tiktokConsent, expressConsentGiven: tiktokConsent } } : {}, {
      onSuccess: ({ jobId }) => {
        setPublishJobId(jobId);
        void qc.invalidateQueries({ queryKey: keys.plannedPost(post.id) });
        void qc.invalidateQueries({ queryKey: keys.home });
      },
    });

  const moveToTomorrow = () =>
    reschedule.mutate(
      { id: post.id, date: addDays(isoToday(), 1) },
      {
        onSuccess: () => toast({ text: "Moved to tomorrow." }),
        onError: (e) => toast({ text: e.message }),
      },
    );

  const n = post.platforms.length;
  const bottom = (() => {
    switch (post.status) {
      case "media_ready":
        return (
          <>
            {publish.isError ? (
              <p role="alert" className="pb-2 text-center text-subhead text-bad">
                {publish.error.message}
              </p>
            ) : null}
            {needsTiktokConsent ? (
              // Solid behind the row: the bottom bar's fade would let the video show through the text.
              <div className="-mx-5 bg-bg px-5">
                <TikTokConsent checked={tiktokConsent} onChange={setTiktokConsent} disabled={publish.isPending} />
              </div>
            ) : null}
            <Button onClick={startPublish} disabled={publish.isPending || n === 0 || (needsTiktokConsent && !tiktokConsent)}>
              {publish.isPending ? "Publishing…" : n === 1 ? `Publish to ${PLATFORM_LABEL[post.platforms[0]!]}` : `Publish to ${n} platforms`}
            </Button>
          </>
        );
      case "approved":
        return (
          <>
            <label htmlFor={VIDEO_INPUT_ID} className={buttonClass("primary", "lg", "cursor-pointer")}>
              {isImagePost(post) ? "Add your image" : "Add your video"}
            </label>
            <p className="pt-1 text-center text-footnote text-dim">Then publish to {joinAnd(post.platforms.map((x) => PLATFORM_LABEL[x] ?? x)) || "your platforms"}.</p>
          </>
        );
      case "missed":
        return (
          <Button onClick={moveToTomorrow} disabled={reschedule.isPending}>
            {reschedule.isPending ? "Moving…" : "Move to tomorrow"}
          </Button>
        );
      case "publishing":
        return (
          <Button disabled>
            Publishing…
          </Button>
        );
      case "posted":
        return (
          <ButtonLink href="/home" variant="secondary">
            Back to Today
          </ButtonLink>
        );
      case "proposed":
      case "pending_artist":
        return post.timelineId ? (
          <ButtonLink href={`/timeline/${post.timelineId}/review`}>
            Review it in your plan
          </ButtonLink>
        ) : undefined;
      default:
        return undefined;
    }
  })();

  return (
    <Screen bottom={bottom} className="gap-6">
      <FlowHeader />

      {post.status === "posted" ? (
        <Published post={post} />
      ) : (
        <header className="flex flex-col gap-2">
          <p className="text-subhead font-semibold tabular-nums">{whenLabel(post.date, post.time)}</p>
          <h1 className="text-title1 font-bold tracking-title text-balance">{namePlatforms(post.title)}</h1>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <Pill>{formatLabel(post.format)}</Pill>
            {n ? <span className="text-footnote text-dim">{platforms(post.platforms)}</span> : null}
          </div>
        </header>
      )}

      <StatusNotice post={post} />

      {post.status === "publishing" || (publishJobId && job.data && jobStatus !== "done") ? (
        <Section title="Publishing">
          {job.data?.steps.length && jobStatus !== "done" ? <StepsList steps={job.data.steps} /> : null}
          <PublishResults results={post.publish} />
          {jobStatus === "queued" || (!job.data && post.publish.every((r) => r.status === "queued")) ? (
            <p className="px-1 text-footnote text-dim">In line to go out. You can leave this screen; we&apos;ll notify you when it&apos;s live.</p>
          ) : null}
          {jobStatus === "failed" && job.data?.error ? (
            <p role="alert" className="px-1 text-footnote text-bad">
              {job.data.error.message}
            </p>
          ) : null}
        </Section>
      ) : null}

      {post.status !== "posted" && post.status !== "publishing" && post.publish.some((r) => r.status === "failed") ? (
        <Section title="Last attempt">
          <PublishResults results={post.publish} onRetry={post.status === "media_ready" && (!needsTiktokConsent || tiktokConsent) ? startPublish : undefined} retrying={publish.isPending} />
        </Section>
      ) : null}

      {post.status !== "posted" ? (
        <section className="flex flex-col gap-4 rounded-card bg-card p-5">
          {post.script ? <ScriptBlock post={post} /> : null}
          <WhyFits why={post.why} />
        </section>
      ) : null}

      {!locked && !media && post.suggestedRefreshMediaId ? <RefreshSuggestion post={post} /> : null}
      <VideoSlot post={post} locked={locked} />
      {post.status !== "posted" ? <CaptionEditor post={post} locked={locked} hasMedia={Boolean(media)} /> : null}
      <PlatformPicker post={post} locked={locked} />
    </Screen>
  );
}

/** "What to film" in 1–2 sentences, with More for the rest of the script. */
function ScriptBlock({ post }: { post: PlannedPost }) {
  const [open, setOpen] = useState(false);
  const text = namePlatforms(post.script.trim());
  const sentences = text.match(/[^.!?]+[.!?]+(\s|$)/g) ?? [text];
  const short = sentences.slice(0, 2).join("").trim() || text;
  const more = short.length < text.length;
  return (
    <div className="flex flex-col gap-1.5">
      <h2 className="text-footnote font-semibold text-dim">{isImagePost(post) ? "What to make" : "What to film"}</h2>
      <p className="text-body text-fg text-pretty">{open || !more ? text : short}</p>
      {more ? (
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="-my-2 flex min-h-11 items-center self-start text-subhead font-semibold active:opacity-60">
          {open ? "Less" : "More"}
        </button>
      ) : null}
    </div>
  );
}

/** Context the artist needs before anything else: missed, not reviewed yet, turned down. */
function StatusNotice({ post }: { post: PlannedPost }) {
  if (post.status === "missed") {
    return (
      <div role="status" className="flex items-start gap-3 rounded-card bg-card p-4">
        <Dot tone="bad" className="mt-2" />
        <div className="flex flex-col gap-0.5">
          <p className="text-body font-semibold">This one didn&apos;t go out</p>
          <p className="text-subhead text-muted text-pretty">It was planned for {relativeDay(post.date) === "Yesterday" ? "yesterday" : relativeDay(post.date)}. It still works tomorrow.</p>
        </div>
      </div>
    );
  }
  if (post.status === "proposed" || post.status === "pending_artist") {
    return <p className="rounded-card bg-card p-4 text-subhead text-muted">You haven&apos;t accepted this idea yet. Nothing goes out until you do.</p>;
  }
  if (post.status === "rejected" || post.status === "rejected_by_critic") {
    return (
      <p className="rounded-card bg-card p-4 text-subhead text-muted text-pretty">
        {post.status === "rejected" ? `You turned this idea down${post.rejectReason ? `: ${post.rejectReason}` : "."}` : `Your manager cut this idea: ${post.criticReason ?? "it didn't fit your rider."}`}
      </p>
    );
  }
  return null;
}

function Published({ post }: { post: PlannedPost }) {
  const live = post.publish.filter((r) => r.status === "posted").map((r) => PLATFORM_LABEL[r.platform]);
  const failed = post.publish.filter((r) => r.status === "failed").length;
  return (
    <div className="flex flex-col items-center gap-5 pt-2 text-center animate-in fade-in zoom-in-95 duration-300">
      <Mascot pose="playing" size={96} />
      <div className="flex flex-col gap-2">
        <h1 className="text-title1 font-bold tracking-title">Published</h1>
        <p className="text-body font-medium text-muted text-balance">
          &ldquo;{post.title}&rdquo; {live.length ? `is live on ${joinAnd(live)}.` : "went out."}
          {failed ? ` ${plural(failed, "platform")} didn't take it.` : ""}
        </p>
      </div>
      <div className="w-full text-left">
        <PublishResults results={post.publish} />
      </div>
    </div>
  );
}

function PostSkeleton() {
  return (
    <Screen className="gap-6">
      <div className="h-11" />
      <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-3">
        <Skeleton className="h-4 w-28 rounded-full" />
        <Skeleton className="h-8 w-64 rounded-xl" />
        <Skeleton className="h-6 w-36 rounded-full" />
        <Skeleton className="mt-3 h-40" />
        <Skeleton className="h-[148px]" />
        <Skeleton className="h-28" />
      </div>
    </Screen>
  );
}
