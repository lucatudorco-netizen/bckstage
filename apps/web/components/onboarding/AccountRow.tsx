"use client";
import { Check } from "lucide-react";
import { PlatformIcon } from "@/components/app/PlatformIcon";
import { cn } from "@/lib/utils";

export function AccountRow({ label, subtitle, onOpen, trailing, platform }: { label: string; subtitle: string; onOpen?: () => void; trailing: React.ReactNode; platform?: string }) {
  const text = (
    <>
      <span className="text-body font-medium">{label}</span>
      <span className="truncate text-footnote text-dim">{subtitle}</span>
    </>
  );
  return (
    <div className={cn("flex min-h-16 items-center gap-3 pr-4", platform && "pl-4")}>
      {platform ? (
        <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-raised">
          <PlatformIcon platform={platform} className="size-[18px]" />
        </span>
      ) : null}
      {onOpen ? (
        <button type="button" onClick={onOpen} className={cn("flex min-h-16 min-w-0 flex-1 flex-col justify-center gap-0.5 text-left active:opacity-60", !platform && "pl-4")}>
          {text}
        </button>
      ) : (
        <div className={cn("flex min-h-16 min-w-0 flex-1 flex-col justify-center gap-0.5", !platform && "pl-4")}>{text}</div>
      )}
      {trailing}
    </div>
  );
}

export function StatusLabel({ tone, children }: { tone: "ok" | "dim"; children: React.ReactNode }) {
  return (
    <span className={cn("flex shrink-0 items-center gap-1.5 text-subhead", tone === "ok" ? "text-ok" : "text-dim")}>
      {tone === "ok" ? <Check className="size-4" strokeWidth={2.4} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

export function PillButton({ children, onClick, variant = "primary", busy, label }: { children: React.ReactNode; onClick: () => void; variant?: "primary" | "secondary"; busy?: boolean; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-label={label}
      aria-busy={busy}
      className="relative -my-1 flex h-11 shrink-0 items-center active:scale-[0.97] disabled:opacity-60"
    >
      <span className={cn("flex h-9 min-w-[88px] items-center justify-center rounded-full px-4 text-subhead font-semibold", variant === "primary" ? "bg-fg text-bg" : "bg-raised text-fg")}>
        {busy ? <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-bg/25 border-t-bg" /> : children}
      </span>
    </button>
  );
}
