import { cn } from "@/lib/utils";

/** A titled block on the post screen. */
export function Section({ title, trailing, children, className }: { title: string; trailing?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-2.5", className)}>
      <div className="flex min-h-6 items-center justify-between gap-3 px-1">
        <h2 className="text-body font-semibold">{title}</h2>
        {trailing}
      </div>
      {children}
    </section>
  );
}

/** Small inline spinner for work in progress (uploads, saves). */
export function Spinner({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("inline-block size-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-fg", className)} />;
}
