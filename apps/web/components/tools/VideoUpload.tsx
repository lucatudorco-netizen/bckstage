"use client";

import { useId, useState } from "react";
import { Film, Upload } from "lucide-react";
import type { Media } from "@bckstage/core/contracts";
import { buttonClass } from "@/components/app";
import { useUpload, useUploadArchive } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { fileSize } from "./lib";

type Props = {
  label: string;
  hint?: string;
  onUploaded: (media: Media) => void;
  /** Render the picker as the screen's primary bottom button instead of a card. */
  asButton?: boolean;
  /** Save it to the Content refresh archive (a live clip) instead of the plain library. */
  archive?: boolean;
  className?: string;
};

/**
 * Picks a video from the phone and uploads it through useUpload.
 * fetch() gives no byte progress, so the bar says "uploading" without a fake percentage.
 */
export function VideoUpload({ label, hint, onUploaded, asButton = false, archive = false, className }: Props) {
  const inputId = useId();
  const libraryUpload = useUpload();
  const archiveUpload = useUploadArchive();
  const upload = archive ? archiveUpload : libraryUpload;
  const [file, setFile] = useState<File | null>(null);

  const start = (f: File) => {
    setFile(f);
    upload.mutate(f, { onSuccess: onUploaded });
  };

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <input
        id={inputId}
        type="file"
        accept="video/*"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) start(f);
        }}
      />
      {upload.isPending && file ? (
        <div className="flex flex-col gap-3 rounded-card bg-card p-4" aria-live="polite">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-inner bg-raised">
              <Film className="size-5" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-body font-medium">{file.name}</span>
              <span className="text-footnote text-dim tabular-nums">Se încarcă {fileSize(file.size)}</span>
            </div>
          </div>
          <div role="progressbar" aria-label={`Se încarcă ${file.name}`} className="h-1 overflow-hidden rounded-full bg-line">
            <div className="h-full w-full animate-pulse rounded-full bg-fg/70" />
          </div>
        </div>
      ) : asButton ? (
        <>
          <label htmlFor={inputId} className={buttonClass("primary", "lg", "cursor-pointer has-[:focus-visible]:outline-2")}>
            {label}
          </label>
          {hint ? <span className="text-center text-footnote text-dim">{hint}</span> : null}
        </>
      ) : (
        <label
          htmlFor={inputId}
          className="flex min-h-[64px] cursor-pointer items-center gap-3 rounded-card bg-card p-4 transition-transform active:scale-[0.98] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-fg"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-inner bg-fg text-bg">
            <Upload className="size-5" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-body font-semibold">{label}</span>
            {hint ? <span className="text-footnote text-dim">{hint}</span> : null}
          </span>
        </label>
      )}
      {upload.error ? (
        <div role="alert" className="flex items-center justify-between gap-3 px-1">
          <p className="text-footnote text-bad">{upload.error.message}</p>
          {file ? (
            <button type="button" onClick={() => start(file)} className="h-11 shrink-0 px-2 text-subhead font-semibold">
              Încearcă din nou
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
