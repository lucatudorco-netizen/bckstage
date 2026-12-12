"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import type { Notification } from "@bckstage/core/contracts";
import { Sheet, Skeleton } from "@/components/app";
import { relativeDay } from "@/lib/format";
import { useMarkRead, useNotifications } from "@/lib/queries";
import { cn } from "@/lib/utils";

/** Bell in the Home header: unread dot + the inbox as a bottom sheet. */
export function NotificationsButton() {
  const [open, setOpen] = useState(false);
  const { data } = useNotifications();
  const unread = data?.filter((n) => !n.readAt).length ?? 0;
  const label = unread > 0 ? `Notifications, ${unread} new` : "Notifications";

  return (
    <>
      <button
        type="button"
        aria-label={label}
        onClick={() => setOpen(true)}
        className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-card transition-transform active:scale-[0.96]"
      >
        <Bell className="size-5" strokeWidth={1.8} aria-hidden="true" />
        {unread > 0 ? <span aria-hidden="true" className="absolute top-2.5 right-[11px] size-2.5 rounded-full border-2 border-card bg-fg" /> : null}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Notifications">
        <Inbox onOpen={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

function Inbox({ onOpen }: { onOpen: () => void }) {
  const router = useRouter();
  const { data, isPending, isError, refetch } = useNotifications();
  const markRead = useMarkRead();

  if (isPending)
    return (
      <div className="flex flex-col gap-2 pb-4" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-16 bg-card" />
        <Skeleton className="h-16 bg-card" />
      </div>
    );
  if (isError)
    return (
      <div className="flex flex-col items-start gap-3 pb-4">
        <p className="text-subhead text-muted">Your notifications didn&apos;t load. Check your connection and try again.</p>
        <button type="button" onClick={() => refetch()} className="h-10 rounded-full bg-card px-5 text-subhead font-semibold active:scale-[0.96]">
          Try again
        </button>
      </div>
    );
  if (data.length === 0) return <p className="pb-6 text-subhead text-muted">Nothing new. Post-day reminders and milestones land here.</p>;

  const open = (n: Notification) => {
    if (!n.readAt) markRead.mutate(n.id);
    onOpen();
    router.push(n.deepLink);
  };

  return (
    <ul className="-mx-1 flex flex-col pb-4">
      {data.map((n) => (
        <li key={n.id}>
          <button type="button" onClick={() => open(n)} className="flex w-full items-start gap-3 rounded-inner px-1 py-3 text-left active:bg-card">
            <span aria-hidden="true" className={cn("mt-[7px] size-2 shrink-0 rounded-full", n.readAt ? "bg-transparent" : "bg-fg")} />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-baseline justify-between gap-3">
                <span className={cn("truncate text-body", n.readAt ? "font-normal text-muted" : "font-semibold")}>{n.title}</span>
                <span className="shrink-0 text-footnote text-dim tabular-nums">{timeLabel(n.createdAt)}</span>
              </span>
              <span className="text-subhead text-muted text-pretty">{n.body}</span>
            </span>
            {!n.readAt ? <span className="sr-only">Unread</span> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** "08:00" today, otherwise "Yesterday" / "Thu 10 Dec". */
function timeLabel(iso: string): string {
  const d = new Date(iso);
  if (d.toDateString() === new Date().toDateString()) return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return relativeDay(iso);
}
