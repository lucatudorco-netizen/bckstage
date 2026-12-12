import { cn } from "@/lib/utils";

/** Staggered fade-up for the rider reveal. Off when the artist prefers reduced motion. */
export function revealProps(reveal: boolean, order: number): { className: string; style?: React.CSSProperties } {
  if (!reveal) return { className: "" };
  return {
    className: "animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500 ease-out motion-reduce:animate-none",
    style: { animationDelay: `${120 + order * 70}ms` },
  };
}

/** A titled block of the rider: title, optional trailing control, content, optional footnote. */
export function Section({
  title,
  footer,
  trailing,
  children,
  reveal = false,
  order = 0,
}: {
  title: string;
  footer?: React.ReactNode;
  trailing?: React.ReactNode;
  children: React.ReactNode;
  reveal?: boolean;
  order?: number;
}) {
  const r = revealProps(reveal, order);
  const id = `rider-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-2.5", r.className)} style={r.style}>
      <div className="flex min-h-7 items-end justify-between gap-3 px-1">
        <h2 id={id} className="text-title3 font-semibold tracking-sub">
          {title}
        </h2>
        {trailing}
      </div>
      {children}
      {footer ? <p className="px-1 text-footnote text-dim">{footer}</p> : null}
    </section>
  );
}

/** Card whose direct children are rows separated by hairlines. */
export function RowCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised", className)}>{children}</div>;
}
