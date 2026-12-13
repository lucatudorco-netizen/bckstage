"use client";
import { useEffect } from "react";
import { cn } from "@/lib/utils";

export function Sheet({ open, onClose, title, children, className }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode; className?: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <button type="button" aria-label="Închide" onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-300" />
      <div role="dialog" aria-modal="true" aria-label={title} className={cn("relative z-10 flex max-h-[90dvh] w-full max-w-[480px] flex-col gap-4 overflow-y-auto rounded-t-[24px] bg-raised px-5 pt-3 pb-safe shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] animate-in slide-in-from-bottom duration-300 ease-[var(--ease-out)] md:max-h-[80dvh] md:rounded-[24px] md:px-6 md:pt-6 md:pb-6 md:slide-in-from-bottom-4 md:zoom-in-[0.98]", className)}>
        <span aria-hidden="true" className="mx-auto h-1.5 w-10 rounded-full bg-line md:hidden" />
        {title ? <h2 className="text-title3 font-semibold tracking-sub">{title}</h2> : null}
        {children}
      </div>
    </div>
  );
}
