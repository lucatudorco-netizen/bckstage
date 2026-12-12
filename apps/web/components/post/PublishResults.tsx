"use client";
import { ArrowUpRight } from "lucide-react";
import type { PublishResult } from "@bckstage/core/contracts";
import { Dot } from "@/components/app/Card";
import { PLATFORM_LABEL } from "@/lib/format";
import { Spinner } from "./Section";

const STATUS_TEXT: Record<PublishResult["status"], string> = {
  queued: "Waiting to post",
  publishing: "Posting…",
  posted: "Published",
  failed: "Didn't go out",
};

/** One row per platform: published with a link, still going, or failed with a retry. */
export function PublishResults({ results, onRetry, retrying }: { results: PublishResult[]; onRetry?: () => void; retrying?: boolean }) {
  if (!results.length) return null;
  return (
    <ul aria-label="Where it went out" className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
      {results.map((r) => (
        <li key={r.platform} className="flex min-h-[60px] items-center gap-3 px-4 py-2.5">
          {r.status === "posted" ? <Dot tone="ok" /> : r.status === "failed" ? <Dot tone="bad" /> : <Spinner className="size-3" />}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-body">{PLATFORM_LABEL[r.platform]}</span>
            <span className={r.status === "failed" ? "text-footnote text-bad" : "text-footnote text-dim"}>{r.status === "failed" && r.error ? r.error : STATUS_TEXT[r.status]}</span>
          </div>
          {r.status === "posted" && r.url ? (
            <a href={r.url} target="_blank" rel="noreferrer" className="-mr-2 flex h-11 items-center gap-1 rounded-full px-3 text-subhead font-semibold active:bg-raised">
              Open
              <ArrowUpRight className="size-4" aria-hidden="true" />
              <span className="sr-only">on {PLATFORM_LABEL[r.platform]}</span>
            </a>
          ) : null}
          {r.status === "failed" && onRetry ? (
            <button type="button" onClick={onRetry} disabled={retrying} className="h-9 shrink-0 rounded-full bg-raised px-4 text-subhead font-semibold disabled:opacity-40">
              Retry
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
