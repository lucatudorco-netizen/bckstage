"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSmartBack } from "@/lib/nav";
import { ChevronLeft, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Large title block at the top of a top-level screen. */
export function LargeTitle({ eyebrow, title, subtitle, trailing, className }: { eyebrow?: string; title: React.ReactNode; subtitle?: React.ReactNode; trailing?: React.ReactNode; className?: string }) {
  return (
    <header className={cn("flex items-end justify-between gap-3 pt-2", className)}>
      <div className="flex min-w-0 flex-col gap-0.5">
        {eyebrow ? <p className="text-subhead text-dim">{eyebrow}</p> : null}
        <h1 className="text-large-title font-bold tracking-title">{title}</h1>
        {subtitle ? <p className="pt-1.5 text-body font-medium text-muted">{subtitle}</p> : null}
      </div>
      {trailing}
    </header>
  );
}

/**
 * Navigation bar for pushed screens: back (or close), optional centre/progress, optional right action.
 * `back="/x"` goes back through history when the previous page is ours, else to `/x`. `fixedBack` always goes to `/x` (wizard steps).
 */
export function NavBar({ back, close, title, progress, right, fixedBack = false }: { back?: string | true; close?: string; title?: string; progress?: { step: number; of: number }; right?: React.ReactNode; fixedBack?: boolean }) {
  const router = useRouter();
  const smartBack = useSmartBack(typeof back === "string" ? back : "/home");
  const leading = close ? (
    <Link href={close} aria-label="Închide" className="-ml-3 flex size-11 items-center justify-center"><X className="size-6" strokeWidth={2.2} /></Link>
  ) : back === true ? (
    <button type="button" aria-label="Înapoi" onClick={() => router.back()} className="-ml-3 flex size-11 items-center justify-center"><ChevronLeft className="size-7" strokeWidth={2.2} /></button>
  ) : back && !fixedBack ? (
    <button type="button" aria-label="Înapoi" onClick={smartBack} className="-ml-3 flex size-11 items-center justify-center"><ChevronLeft className="size-7" strokeWidth={2.2} /></button>
  ) : back ? (
    <Link href={back} aria-label="Înapoi" className="-ml-3 flex size-11 items-center justify-center"><ChevronLeft className="size-7" strokeWidth={2.2} /></Link>
  ) : (
    <span className="size-11" />
  );
  return (
    <div className="flex h-11 items-center gap-3">
      {leading}
      <div className="flex min-w-0 flex-1 justify-center">
        {progress ? <Segments step={progress.step} of={progress.of} /> : title ? <span className="truncate text-body font-semibold">{title}</span> : null}
      </div>
      <div className="flex min-w-11 justify-end">{right}</div>
    </div>
  );
}

/** Segmented step progress (onboarding, wizards). */
export function Segments({ step, of }: { step: number; of: number }) {
  return (
    <div aria-label={`Pasul ${step} din ${of}`} className="grid w-full max-w-[240px] gap-1.5" style={{ gridTemplateColumns: `repeat(${of}, minmax(0, 1fr))` }}>
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className={cn("h-1 rounded-full", i < step ? "bg-fg" : "bg-line")} />
      ))}
    </div>
  );
}
