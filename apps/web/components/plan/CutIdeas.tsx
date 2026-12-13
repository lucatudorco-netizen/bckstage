"use client";
import { useState } from "react";
import type { PlannedPost } from "@bckstage/core/contracts";
import { Button } from "@/components/app/Button";
import { Sheet } from "@/components/app/Sheet";
import { cn } from "@/lib/utils";
import { formatLabel, namePlatforms, plural } from "./labels";

/** The critic can cut two versions of the same idea; show it once. */
const uniqueByTitle = (posts: PlannedPost[]) => posts.filter((p, i) => posts.findIndex((q) => q.title.trim().toLowerCase() === p.title.trim().toLowerCase()) === i);

export function CutIdeasLink({ posts: all, className }: { posts: PlannedPost[]; className?: string }) {
  const posts = uniqueByTitle(all);
  const [open, setOpen] = useState(false);
  if (!posts.length) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn("flex min-h-11 items-center justify-center text-subhead text-dim active:opacity-60", className)}>
        {plural(posts.length, "idee tăiată", "idei tăiate")},&nbsp;<span className="font-semibold text-fg underline decoration-line underline-offset-4">vezi de ce</span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Idei tăiate">
        <p className="-mt-2 text-subhead text-muted">Nu se potriveau cu ce postezi tu.</p>
        <CutIdeasList posts={posts} />
        <Button variant="secondary" onClick={() => setOpen(false)} className="mb-2">
          Am înțeles
        </Button>
      </Sheet>
    </>
  );
}

export function CutIdeasList({ posts: all }: { posts: PlannedPost[] }) {
  const posts = uniqueByTitle(all);
  return (
    <ul className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
      {posts.map((p) => (
        <li key={p.id} className="flex flex-col gap-1 px-4 py-3">
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 text-body font-medium text-pretty">{namePlatforms(p.title)}</span>
            <span className="shrink-0 text-caption text-dim">{formatLabel(p.format)}</span>
          </div>
          <p className="text-subhead text-muted text-pretty">{plainReason(p.criticReason, p.format)}</p>
        </li>
      ))}
    </ul>
  );
}

export function plainReason(reason: string | null, format: string): string {
  const fallback = `${formatLabel(format)} nu e ceva ce postezi, n-ar suna a tine.`;
  if (!reason?.trim()) return fallback;
  let s = reason
    .trim()
    .replace(/^(reject(ed)?|verdict|critic)\s*[:\-–]\s*/i, "")
    .replace(/\b[a-z]+(?:_[a-z]+)+\b/g, (slug) => formatLabel(slug).toLowerCase());
  s = namePlatforms(s);
  const first = s.match(/^.+?[.!?](\s|$)/)?.[0]?.trim() ?? s;
  const out = s.length <= 140 || first.length < 30 ? s : first;
  return out[0]!.toUpperCase() + out.slice(1) + (/[.!?]$/.test(out) ? "" : ".");
}
