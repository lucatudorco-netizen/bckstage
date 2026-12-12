import type { PlannedPost } from "@bckstage/core/contracts";
import { ButtonLink } from "@/components/app";
import { platforms, relativeDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fromIso } from "@/components/calendar/dates";
import { namePlatforms } from "@/components/plan/labels";
import { isImagePost } from "@/components/post/mediaType";

/** The one thing to do today (or the next post when today is free). */
export function TodayCard({ post, isToday }: { post: PlannedPost; isToday: boolean }) {
  const platformList = platforms(post.platforms);
  return (
    <section aria-label={isToday ? "Today's post" : "Next post"} className="flex flex-col gap-4 rounded-card bg-card p-5">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="shrink-0 text-subhead font-semibold tabular-nums">{whenLabel(post, isToday)}</span>
          {platformList ? <span className="truncate text-footnote text-dim">{platformList}</span> : null}
        </div>
        <h2 className="text-title2 font-semibold tracking-sub text-pretty">{namePlatforms(post.title)}</h2>
        <p className="line-clamp-3 text-subhead text-muted text-pretty">{namePlatforms(post.why.text)}</p>
      </div>
      <StatusNote status={post.status} />
      {post.suggestedRefreshMediaId && post.media.length === 0 && (post.status === "approved" || post.status === "missed") ? (
        <p className="-mt-1 text-footnote text-muted">No time to film? I cut a clip from your archive. It&apos;s on the post.</p>
      ) : null}
      <ButtonLink href={`/post/${post.id}`} className="h-[50px]">
        {actionLabel(post)}
      </ButtonLink>
    </section>
  );
}

function StatusNote({ status }: { status: PlannedPost["status"] }) {
  const note = STATUS_NOTE[status];
  if (!note) return null;
  return <p className={cn("-mt-1 text-footnote", status === "missed" ? "text-bad" : "text-dim")}>{note}</p>;
}

const STATUS_NOTE: Partial<Record<PlannedPost["status"], string>> = {
  media_ready: "Ready to publish",
  publishing: "Publishing now",
  posted: "Published",
  missed: "This one didn't go out",
  pending_artist: "Waiting for your approval",
};

function whenLabel(post: PlannedPost, isToday: boolean): string {
  const day = isToday ? (post.time && Number(post.time.slice(0, 2)) >= 17 ? "Tonight" : "Today") : relativeDay(post.date);
  // "in 3 days, 19:00" reads badly; within the week the weekday is clearer.
  const dayLabel = day.startsWith("in ") ? fromIso(post.date).toLocaleDateString("en-GB", { weekday: "long" }) : day;
  return post.time ? `${dayLabel}, ${post.time}` : dayLabel;
}

function actionLabel(post: PlannedPost): string {
  if (post.kind !== "content") return "Open";
  switch (post.status) {
    case "posted":
      return "View post";
    case "publishing":
      return "See progress";
    case "media_ready":
      return "Review and publish";
    case "pending_artist":
    case "proposed":
      return "Review idea";
    case "missed":
      return "Open post";
    default:
      return post.media.length > 0 ? "Continue" : isImagePost(post) ? "Add your image" : "Add your video";
  }
}
