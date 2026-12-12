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
    <section aria-label={isToday ? "Postarea de azi" : "Următoarea postare"} className="flex flex-col gap-4 rounded-card bg-card p-5">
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
        <p className="-mt-1 text-footnote text-muted">N-ai timp să filmezi? Ți-am tăiat un clip din arhivă.</p>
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
  media_ready: "Gata de publicat",
  publishing: "Se publică acum",
  posted: "Publicat",
  missed: "N-a ieșit",
  pending_artist: "Așteaptă aprobarea ta",
};

function whenLabel(post: PlannedPost, isToday: boolean): string {
  const day = isToday ? (post.time && Number(post.time.slice(0, 2)) >= 17 ? "Diseară" : "Azi") : relativeDay(post.date);
  // "în 3 zile, 19:00" reads badly; within the week the weekday is clearer.
  const dayLabel = day.startsWith("în ") ? capitalize(fromIso(post.date).toLocaleDateString("ro-RO", { weekday: "long" })) : day;
  return post.time ? `${dayLabel}, ${post.time}` : dayLabel;
}

function actionLabel(post: PlannedPost): string {
  if (post.kind !== "content") return "Deschide";
  switch (post.status) {
    case "posted":
      return "Vezi postarea";
    case "publishing":
      return "Vezi progresul";
    case "media_ready":
      return "Verifică și publică";
    case "pending_artist":
    case "proposed":
      return "Vezi ideea";
    case "missed":
      return "Deschide postarea";
    default:
      return post.media.length > 0 ? "Continuă" : isImagePost(post) ? "Adaugă imaginea" : "Adaugă video-ul";
  }
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
