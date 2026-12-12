"use client";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * TikTok's direct-post rules: the artist confirms they saw the preview and
 * agrees to the Music Usage Confirmation before anything goes to TikTok.
 * Never pre-checked (the API refuses the publish without it).
 */
export function TikTokConsent({ checked, onChange, disabled }: { checked: boolean; onChange: (next: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="-mx-1 flex min-h-11 items-center gap-3 rounded-inner px-1 py-1.5 text-left active:opacity-70 disabled:opacity-40"
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-[22px] shrink-0 items-center justify-center rounded-[7px] border-2 transition-colors duration-150",
          checked ? "border-fg bg-fg" : "border-line bg-transparent",
        )}
      >
        {checked ? <Check className="size-3.5 text-bg" strokeWidth={3} /> : null}
      </span>
      <span className="text-footnote text-muted text-pretty">
        I&apos;ve watched the video and agree to TikTok&apos;s Music Usage Confirmation.
      </span>
    </button>
  );
}
