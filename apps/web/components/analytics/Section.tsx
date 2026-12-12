import { cn } from "@/lib/utils";

/** A titled block on the Analytics screen. */
export function Section({ title, caption, children, className }: { title: string; caption?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-3", className)} aria-label={title}>
      <div className="flex flex-col gap-0.5 px-1">
        <h2 className="text-title3 font-semibold tracking-sub">{title}</h2>
        {caption ? <p className="text-footnote text-dim">{caption}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** What a section shows when the API sent nothing for it: say what's missing, never disappear. */
export function SectionEmpty({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-card bg-card p-4">
      <p className="text-subhead text-muted text-pretty">{children}</p>
      {action}
    </div>
  );
}
