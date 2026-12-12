import { cn } from "@/lib/utils";

/**
 * Phone-width page container. Every screen renders inside one.
 * `tabs`: leaves room for the bottom tab bar. `bottom`: a sticky bottom action area.
 */
export function Screen({
  children,
  className,
  tabs = false,
  bottom,
}: {
  children: React.ReactNode;
  className?: string;
  tabs?: boolean;
  bottom?: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-bg">
      <main className={cn("flex flex-1 flex-col gap-4 px-5 pt-safe", tabs && "pb-28", !tabs && !bottom && "pb-safe", className)}>
        {children}
      </main>
      {bottom ? <BottomAction tabs={tabs}>{bottom}</BottomAction> : null}
    </div>
  );
}

/** Sticky area at the bottom for the screen's primary action (thumb zone). */
export function BottomAction({ children, tabs = false }: { children: React.ReactNode; tabs?: boolean }) {
  return (
    <div
      className={cn(
        "sticky z-20 flex flex-col gap-1 bg-gradient-to-t from-bg from-70% to-transparent px-5 pt-6",
        tabs ? "bottom-[84px] pb-3" : "bottom-0 pb-safe",
      )}
    >
      {children}
    </div>
  );
}
