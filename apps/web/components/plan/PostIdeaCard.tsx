"use client";
import { useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { PlannedPost } from "@bckstage/core/contracts";
import { Button } from "@/components/app/Button";
import { Pill } from "@/components/app/Card";
import { platforms } from "@/lib/format";
import { cn } from "@/lib/utils";
import { formatLabel, whenLabel } from "./labels";
import { WhyFits } from "./WhyFits";

/** One proposed post in Review: everything the artist needs to say yes or no. */
export function PostIdeaCard({ post, onAccept, onReject }: { post: PlannedPost; onAccept: () => void; onReject: () => void }) {
  const [showScript, setShowScript] = useState(false);
  const scriptId = useId();
  return (
    <article className="flex flex-col gap-4 rounded-card bg-card p-5 animate-in fade-in duration-200">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-subhead font-semibold tabular-nums">{whenLabel(post.date, post.time)}</span>
          <span className="truncate text-footnote text-dim">{platforms(post.platforms)}</span>
        </div>
        <Pill>{formatLabel(post.format)}</Pill>
        <h2 className="text-title3 font-semibold tracking-sub text-pretty">{post.title}</h2>
      </div>

      {post.script ? (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-expanded={showScript}
            aria-controls={scriptId}
            onClick={() => setShowScript((v) => !v)}
            className="-my-2 flex min-h-11 items-center gap-1.5 self-start text-subhead font-semibold"
          >
            {showScript ? "Hide script" : "Show script"}
            <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform duration-200", showScript && "rotate-180")} strokeWidth={2.4} />
          </button>
          {showScript ? (
            <p id={scriptId} className="rounded-inner bg-raised px-4 py-3 text-subhead text-muted text-pretty animate-in fade-in duration-150">
              {post.script}
            </p>
          ) : null}
        </div>
      ) : null}

      {post.caption || post.hashtags.length ? (
        <div className="flex flex-col gap-1">
          <h3 className="text-footnote font-semibold text-dim">Caption</h3>
          {post.caption ? <p className="text-body text-fg text-pretty">{post.caption}</p> : null}
          {post.hashtags.length ? <p className="text-subhead text-dim">{post.hashtags.join(" ")}</p> : null}
        </div>
      ) : null}

      <WhyFits why={post.why} />

      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <Button variant="secondary" size="md" onClick={onReject} aria-label={`Reject: ${post.title}`}>
          Reject
        </Button>
        <Button size="md" onClick={onAccept} aria-label={`Accept: ${post.title}`}>
          Accept
        </Button>
      </div>
    </article>
  );
}

/** Accepted or rejected post, folded down to one line. */
export function DecidedRow({ post, decision, reason }: { post: PlannedPost; decision: "approve" | "reject"; reason?: string | null }) {
  const accepted = decision === "approve";
  return (
    <div className="flex min-h-[60px] items-center gap-3 px-4 py-2.5 animate-in fade-in duration-200">
      {accepted ? (
        <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-fg">
          <Check className="size-3.5 text-bg" strokeWidth={3} aria-hidden="true" />
        </span>
      ) : (
        <span aria-hidden="true" className="mx-0.5 size-[18px] shrink-0 rounded-full border-2 border-line" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn("truncate text-body", !accepted && "text-dim line-through decoration-line")}>{post.title}</span>
        <span className="truncate text-footnote text-dim tabular-nums">
          {whenLabel(post.date, post.time)}
          {accepted ? "" : ` · ${reason || "Rejected"}`}
        </span>
      </div>
      <span className="sr-only">{accepted ? "Accepted" : "Rejected"}</span>
    </div>
  );
}
