"use client";
import Link from "next/link";
import { CalendarPlus, ChevronRight, Clapperboard, Disc3, Scissors, Video } from "lucide-react";
import { ButtonLink } from "@/components/app/Button";
import { LargeTitle } from "@/components/app/Header";
import { ListGroup, ListRow } from "@/components/app/List";
import { Screen } from "@/components/app/Screen";
import { Skeleton } from "@/components/app/States";
import { formatLabel, whenLabel } from "@/components/plan/labels";
import { platforms } from "@/lib/format";
import { useHome } from "@/lib/queries";

/** The + tab: start a plan, post today's post, or open a tool. */
export default function CreatePage() {
  return (
    <Screen tabs className="gap-6">
      <LargeTitle title="Create" />
      <NewPlanCard />
      <PostNowCard />
      <ToolsGroup />
    </Screen>
  );
}

function NewPlanCard() {
  return (
    <section className="flex flex-col gap-4 rounded-card bg-card p-5">
      <span className="flex size-11 items-center justify-center rounded-inner bg-raised">
        <CalendarPlus className="size-5" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-1.5">
        <h2 className="text-title2 font-semibold tracking-sub">New plan</h2>
        <p className="text-subhead text-muted text-pretty">Posts built around a release, a show or a goal, written from what already works for you.</p>
      </div>
      <ButtonLink href="/timeline/new">Start a plan</ButtonLink>
    </section>
  );
}

function PostNowCard() {
  const home = useHome();

  if (home.isPending) return <Skeleton className="h-[132px]" />;

  if (home.isError) {
    return (
      <section className="flex flex-col gap-3 rounded-card bg-card p-5" role="alert">
        <h2 className="text-body font-semibold">Post now</h2>
        <p className="text-subhead text-muted">We couldn&apos;t check today&apos;s post. {home.error.message}</p>
        <button type="button" onClick={() => home.refetch()} className="h-10 self-start rounded-full bg-raised px-5 text-subhead font-semibold active:scale-[0.97]">
          Try again
        </button>
      </section>
    );
  }

  const post = home.data.today ?? home.data.next;
  if (!post) {
    return (
      <section className="flex flex-col gap-1.5 rounded-card bg-card p-5">
        <div className="flex items-center gap-2 text-dim">
          <Clapperboard className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
          <h2 className="text-body font-semibold">Post now</h2>
        </div>
        <p className="text-subhead text-muted text-pretty">Nothing on your calendar yet. Start a plan and your posts show up here.</p>
      </section>
    );
  }

  const isToday = Boolean(home.data.today);
  return (
    <Link href={`/post/${post.id}`} className="flex flex-col gap-3 rounded-card bg-card p-5 transition-transform active:scale-[0.98]">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-subhead font-semibold">
          <Clapperboard className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
          {isToday ? "Post now" : "Next up"}
        </span>
        <span className="truncate text-footnote text-dim">{platforms(post.platforms)}</span>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-footnote text-dim tabular-nums">
          {whenLabel(post.date, post.time)} · {formatLabel(post.format)}
        </p>
        <h2 className="text-title3 font-semibold tracking-sub text-pretty">{post.title}</h2>
      </div>
      <span className="flex items-center gap-1 self-start text-subhead font-semibold">
        {isToday ? "Open today’s post" : "Get it ready early"}
        <ChevronRight className="size-4" strokeWidth={2.4} aria-hidden="true" />
      </span>
    </Link>
  );
}

function ToolsGroup() {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between px-1">
        <h2 className="text-title3 font-semibold tracking-sub">Tools</h2>
        <Link href="/tools" className="-my-2 py-2 text-subhead text-muted">
          See all
        </Link>
      </div>
      <ListGroup>
        <ListRow href="/tools/shorts" leading={<ToolIcon icon={Scissors} />} title="Shorts from a music video" subtitle="3 to 5 vertical clips from the best moments" />
        <ListRow href="/tools" leading={<ToolIcon icon={Video} />} title="Video editor" subtitle="Trim, crop to 9:16, add text" />
        <ListRow href="/tools/cover" leading={<ToolIcon icon={Disc3} />} title="Album cover" subtitle="4 options from your release and mood" />
      </ListGroup>
    </section>
  );
}

function ToolIcon({ icon: Icon }: { icon: typeof Scissors }) {
  return (
    <span className="flex size-9 items-center justify-center rounded-inner bg-raised">
      <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
    </span>
  );
}
