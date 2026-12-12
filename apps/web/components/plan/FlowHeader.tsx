"use client";
import { useSmartBack } from "@/lib/nav";
import { ChevronLeft, X } from "lucide-react";
import { Segments } from "@/components/app/Header";

type Props = {
  /** Custom back (wizard steps). Without it, back goes to the previous page or to `fallback`. */
  onBack?: () => void;
  /** Where back goes when there's no history (opened from a notification). */
  fallback?: string;
  icon?: "back" | "close";
  progress?: { step: number; of: number };
  title?: string;
  right?: React.ReactNode;
};

/** Navigation bar for pushed screens that also works when the page is opened cold from a push. */
export function FlowHeader({ onBack, fallback = "/home", icon = "back", progress, title, right }: Props) {
  const smartBack = useSmartBack(fallback);
  const goBack = () => (onBack ? onBack() : smartBack());
  return (
    <div className="flex h-11 shrink-0 items-center gap-3">
      <button type="button" aria-label={icon === "close" ? "Închide" : "Înapoi"} onClick={goBack} className="-ml-3 flex size-11 items-center justify-center rounded-full active:bg-card">
        {icon === "close" ? <X className="size-6" strokeWidth={2.2} /> : <ChevronLeft className="size-7" strokeWidth={2.2} />}
      </button>
      <div className="flex min-w-0 flex-1 justify-center">
        {progress ? <Segments step={progress.step} of={progress.of} /> : title ? <span className="truncate text-body font-semibold">{title}</span> : null}
      </div>
      <div className="flex min-w-11 justify-end">{right}</div>
    </div>
  );
}
