"use client";
import { cn } from "@/lib/utils";

export function Chip({ selected, onClick, children, className }: { selected?: boolean; onClick?: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-subhead transition-[transform,background-color,color] duration-200 active:scale-[0.97]",
        selected ? "bg-fg font-medium text-bg" : "bg-transparent font-normal text-muted shadow-[inset_0_0_0_1px_rgb(242_239_233/0.14)] hover:text-fg in-[.bg-raised]:bg-line",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function ChipRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]", className)}>{children}</div>;
}
