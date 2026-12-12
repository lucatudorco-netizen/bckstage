"use client";
import { useState } from "react";
import type { PlannedPost } from "@bckstage/core/contracts";
import { Button } from "@/components/app/Button";
import { Sheet } from "@/components/app/Sheet";
import { cn } from "@/lib/utils";
import { formatLabel, namePlatforms, plural } from "./labels";

/** "3 ideas cut, see why": a quiet link that opens the critic's reasons in a sheet. */
export function CutIdeasLink({ posts, className }: { posts: PlannedPost[]; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!posts.length) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn("flex min-h-11 items-center justify-center text-subhead text-dim active:opacity-60", className)}>
        {plural(posts.length, "idea")} cut,&nbsp;<span className="font-semibold text-fg underline decoration-line underline-offset-4">see why</span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Ideas your manager cut">
        <p className="-mt-2 text-subhead text-muted">These didn&apos;t fit how you post, so they never made your plan.</p>
        <CutIdeasList posts={posts} />
        <Button variant="secondary" onClick={() => setOpen(false)} className="mb-2">
          Got it
        </Button>
      </Sheet>
    </>
  );
}

export function CutIdeasList({ posts }: { posts: PlannedPost[] }) {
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

/**
 * The critic's reason as one plain sentence. Raw slugs ("fit_check") become words,
 * lower-case platform names get their capitals, and a missing reason gets a human default.
 */
export function plainReason(reason: string | null, format: string): string {
  const fallback = `${formatLabel(format)} isn't something you post, so it wouldn't sound like you.`;
  if (!reason?.trim()) return fallback;
  let s = reason
    .trim()
    .replace(/^(reject(ed)?|verdict|critic)\s*[:\-–]\s*/i, "")
    .replace(/\b[a-z]+(?:_[a-z]+)+\b/g, (slug) => formatLabel(slug).toLowerCase());
  s = namePlatforms(s);
  // Short reasons stay whole; long ones keep their first sentence.
  const first = s.match(/^.+?[.!?](\s|$)/)?.[0]?.trim() ?? s;
  const out = s.length <= 140 || first.length < 30 ? s : first;
  return out[0]!.toUpperCase() + out.slice(1) + (/[.!?]$/.test(out) ? "" : ".");
}
