"use client";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { CalendarItem } from "@bckstage/core/contracts";
import { Pill, useToast } from "@/components/app";
import { cn } from "@/lib/utils";
import { ApiError } from "@/lib/api-client";
import { platforms, shortDate } from "@/lib/format";
import { usePlannedPost, useReschedule } from "@/lib/queries";
import { addDays, todayIso } from "./dates";
import { Marker, markerOf } from "./markers";

/** All-day items (deadlines, moments) first, then by time. */
export function sortItems(items: CalendarItem[]): CalendarItem[] {
  return [...items].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
}

export function DayAgenda({ items }: { items: CalendarItem[] }) {
  return (
    <ul className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
      {sortItems(items).map((item) => (
        <AgendaRow key={item.id} item={item} />
      ))}
    </ul>
  );
}

function AgendaRow({ item }: { item: CalendarItem }) {
  const kind = markerOf(item);
  const href = item.plannedPostId ? `/post/${item.plannedPostId}` : null;
  const body = (
    <>
      <span className="flex w-12 shrink-0 flex-col items-start gap-1.5 pt-0.5">
        <span className="text-footnote font-semibold tabular-nums">{item.time ?? "All day"}</span>
        <Marker kind={kind} className="scale-150 ml-0.5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-body font-medium text-pretty">{item.title}</span>
        <Subtitle item={item} />
        <KindLabel item={item} />
      </span>
      {href ? <ChevronRight aria-hidden="true" className="mt-1 size-4 shrink-0 text-dim" strokeWidth={2.4} /> : null}
    </>
  );
  const rowClass = "flex w-full items-start gap-3 px-4 py-3.5 text-left";
  return (
    <li>
      {href ? (
        <Link href={href} className={`${rowClass} transition-colors active:bg-raised`}>
          {body}
        </Link>
      ) : (
        <div className={rowClass}>{body}</div>
      )}
      {kind === "missed" && item.plannedPostId ? <MoveToTomorrow id={item.plannedPostId} originalDate={item.date} /> : null}
    </li>
  );
}

/** Platforms come from the planned post (CalendarItem has none); deadlines and moments show their reason. */
function Subtitle({ item }: { item: CalendarItem }) {
  const isPost = item.kind === "post" || item.kind === "missed";
  if (isPost && item.plannedPostId) return <PostPlatforms id={item.plannedPostId} />;
  if (item.description) return <span className="text-subhead text-muted text-pretty">{item.description}</span>;
  return null;
}

function PostPlatforms({ id }: { id: string }) {
  const { data } = usePlannedPost(id);
  const list = data ? platforms(data.platforms) : "";
  return <span className="min-h-5 text-subhead text-muted">{list}</span>;
}

const STATUS_WORD: Partial<Record<NonNullable<CalendarItem["status"]>, string>> = {
  posted: "Posted",
  publishing: "Publishing",
  media_ready: "Ready to publish",
  approved: "Planned",
  pending_artist: "Needs your approval",
  proposed: "Idea",
  missed: "Missed",
};

function KindLabel({ item }: { item: CalendarItem }) {
  if (item.kind === "deadline") return <Pill className="mt-0.5 border border-line bg-transparent text-fg">Deadline</Pill>;
  if (item.kind === "key_moment") return <Pill className="mt-0.5 border border-line bg-transparent text-fg">Moment</Pill>;
  const word = item.status ? STATUS_WORD[item.status] : null;
  if (!word) return null;
  return <span className={cn("text-footnote", item.status === "missed" ? "text-bad" : "text-dim")}>{word}</span>;
}

function MoveToTomorrow({ id, originalDate }: { id: string; originalDate: string }) {
  const toast = useToast();
  const reschedule = useReschedule();
  const tomorrow = addDays(todayIso(), 1);

  const move = () =>
    reschedule.mutate(
      { id, date: tomorrow },
      {
        onSuccess: () =>
          toast({
            text: `Moved to tomorrow, ${shortDate(tomorrow)}`,
            action: { label: "Undo", onClick: () => reschedule.mutate({ id, date: originalDate }) },
          }),
        onError: (e) => toast({ text: e instanceof ApiError ? e.message : "Couldn't move this post. Try again." }),
      },
    );

  return (
    <div className="px-4 pb-3.5 pl-[76px]">
      <button
        type="button"
        onClick={move}
        disabled={reschedule.isPending}
        className="h-11 rounded-full bg-raised px-4 text-subhead font-semibold transition-transform active:scale-[0.96] disabled:opacity-50"
      >
        {reschedule.isPending ? "Moving…" : "Move to tomorrow"}
      </button>
    </div>
  );
}
