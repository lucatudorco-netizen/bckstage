import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function ListGroup({ children, className, header, footer }: { children: React.ReactNode; className?: string; header?: string; footer?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {header ? <h3 className="px-4 text-footnote text-dim">{header}</h3> : null}
      <div className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">{children}</div>
      {footer ? <p className="px-4 text-footnote text-dim">{footer}</p> : null}
    </div>
  );
}

type RowProps = {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  chevron?: boolean;
  className?: string;
};

export function ListRow({ title, subtitle, leading, trailing, href, onClick, chevron, className }: RowProps) {
  const inner = (
    <>
      {leading ? <span className="flex shrink-0 items-center">{leading}</span> : null}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <span className="truncate text-body">{title}</span>
        {subtitle ? <span className="text-footnote text-dim [overflow-wrap:anywhere]">{subtitle}</span> : null}
      </span>
      {trailing ? <span className="flex shrink-0 items-center gap-2 text-body text-dim">{trailing}</span> : null}
      {chevron || href ? <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-dim" strokeWidth={2.4} /> : null}
    </>
  );
  const cls = cn("flex min-h-[52px] w-full items-center gap-3 px-4 py-2.5", (href || onClick) && "transition-colors duration-200 hover:bg-fg/[0.025] active:bg-raised", className);
  if (href) return <Link href={href} className={cls}>{inner}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={cls}>{inner}</button>;
  return <div className={cls}>{inner}</div>;
}
