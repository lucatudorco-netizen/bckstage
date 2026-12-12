"use client";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { CalendarItem } from "@bckstage/core/contracts";
import { Pill } from "@/components/app";
import { cn } from "@/lib/utils";
import { platforms } from "@/lib/format";
import { usePlannedPost } from "@/lib/queries";
import { Marker, markerOf } from "./markers";

/** All-day items (deadlines, moments) first, then by time. */
export function sortItems(items: CalendarItem[]): CalendarItem[] {
  return [...items].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
}

/** `onMove` offers "Move to tomorrow" on missed posts (the calendar owns the undo window). */
export function DayAgenda({ items, onMove }: { items: CalendarItem[]; onMove?: (plannedPostId: string) => void }) {
  return (
    <ul className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
      {sortItems(items).map((item) => (
        <AgendaRow key={item.id} item={item} onMove={onMove} />
      ))}
    </ul>
  );
}

function AgendaRow({ item, onMove }: { item: CalendarItem; onMove?: (plannedPostId: string) => void }) {
  const kind = markerOf(item);
  const href = item.plannedPostId ? `/post/${item.plannedPostId}` : null;
  const body = (
    <>
      <span className="flex w-12 shrink-0 flex-col items-start gap-1.5 pt-0.5">
        <span className="text-footnote font-semibold tabular-nums">{item.time ?? "Toată ziua"}</span>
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
  const plannedPostId = item.plannedPostId;
  return (
    <li>
      {href ? (
        <Link href={href} className={`${rowClass} transition-colors active:bg-raised`}>
          {body}
        </Link>
      ) : (
        <div className={rowClass}>{body}</div>
      )}
      {kind === "missed" && plannedPostId && onMove ? (
        <div className="px-4 pb-3.5 pl-[76px]">
          <button
            type="button"
            onClick={() => onMove(plannedPostId)}
            className="h-11 rounded-full bg-raised px-4 text-subhead font-semibold transition-transform active:scale-[0.96]"
          >
            Mută pe mâine
          </button>
        </div>
      ) : null}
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
  posted: "Publicat",
  publishing: "Se publică",
  media_ready: "Gata de publicat",
  approved: "Planificat",
  pending_artist: "Așteaptă aprobarea ta",
  proposed: "Idee",
  missed: "Ratat",
};

function KindLabel({ item }: { item: CalendarItem }) {
  if (item.kind === "deadline") return <Pill className="mt-0.5 border border-line bg-transparent text-fg">Termen</Pill>;
  if (item.kind === "key_moment") return <Pill className="mt-0.5 border border-line bg-transparent text-fg">Moment</Pill>;
  const word = item.status ? STATUS_WORD[item.status] : null;
  if (!word) return null;
  return <span className={cn("text-footnote", item.status === "missed" ? "text-bad" : "text-dim")}>{word}</span>;
}
