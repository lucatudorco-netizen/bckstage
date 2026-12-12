"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { api } from "@/lib/api-client";
import { buttonClass } from "@/components/app";
import { cn } from "@/lib/utils";

/** A finished vertical clip: playable, downloadable, editable. */
export function ResultVideo({ mediaId, index, className }: { mediaId: string; index: number; className?: string }) {
  const src = api.mediaUrl(mediaId);
  return (
    <li className={cn("flex flex-col gap-2", className)}>
      <video
        src={src}
        playsInline
        controls
        preload="metadata"
        aria-label={`Clip ${index + 1}`}
        className="aspect-[9/16] w-full rounded-inner bg-card object-cover"
      />
      <div className="flex gap-2">
        <Link href={`/tools/editor/${mediaId}`} className={buttonClass("secondary", "md", "flex-1")}>
          Editează
        </Link>
        <a href={src} download aria-label={`Descarcă clipul ${index + 1}`} className={buttonClass("secondary", "md", "w-11 px-0")}>
          <Download className="size-5" strokeWidth={2} aria-hidden="true" />
        </a>
      </div>
    </li>
  );
}
