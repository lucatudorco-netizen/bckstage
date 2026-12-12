import { cn } from "@/lib/utils";

export function Card({ children, className, raised = false, as: Tag = "section" }: { children: React.ReactNode; className?: string; raised?: boolean; as?: "section" | "div" | "article" | "li" }) {
  return <Tag className={cn("rounded-card p-4", raised ? "bg-raised" : "bg-card", className)}>{children}</Tag>;
}

export function Pill({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex h-6 items-center self-start rounded-full bg-raised px-2.5 text-caption font-medium text-muted", className)}>{children}</span>;
}

export function Dot({ tone, className }: { tone: "ok" | "bad" | "planned" | "neutral"; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block size-2 shrink-0 rounded-full",
        tone === "ok" && "bg-ok",
        tone === "bad" && "bg-bad",
        tone === "neutral" && "bg-muted",
        tone === "planned" && "border-[1.5px] border-muted",
        className,
      )}
    />
  );
}
