"use client";

import type { Media } from "@bckstage/core/contracts";
import { Sheet, buttonClass } from "@/components/app";
import { api } from "@/lib/api-client";
import { shortDate } from "@/lib/format";

/** Full-size cover preview with its AI label and a download. */
export function CoverSheet({ cover, onClose }: { cover: Media | null; onClose: () => void }) {
  return (
    <Sheet open={cover !== null} onClose={onClose} title="Copertă">
      {cover ? (
        <>
          <figure className="relative overflow-hidden rounded-inner bg-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={api.mediaUrl(cover.id)} alt="Copertă generată cu AI" className="aspect-square w-full object-cover" />
            <figcaption className="absolute bottom-2 left-2 rounded-full bg-bg/70 px-2.5 py-1 text-caption font-medium">Făcută cu AI</figcaption>
          </figure>
          <p className="text-footnote text-dim">Făcută pe {shortDate(cover.createdAt)}</p>
          <a href={api.mediaUrl(cover.id)} download className={buttonClass("primary", "lg", "mb-2")}>
            Descarcă coperta
          </a>
        </>
      ) : null}
    </Sheet>
  );
}
