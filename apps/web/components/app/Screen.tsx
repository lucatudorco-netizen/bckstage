import { cn } from "@/lib/utils";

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
    <div className={cn("mx-auto flex min-h-dvh w-full max-w-[480px] flex-col", tabs && "lg:max-w-none lg:pl-[248px]")}>
      <main
        className={cn(
          "rise flex flex-1 flex-col gap-4 px-5 pt-safe",
          tabs && "pb-28 lg:mx-auto lg:w-full lg:max-w-[1040px] lg:px-10 lg:pt-10 lg:pb-12",
          !tabs && !bottom && "pb-safe",
          className,
        )}
      >
        {children}
      </main>
      {bottom ? <BottomAction tabs={tabs}>{bottom}</BottomAction> : null}
    </div>
  );
}

export function BottomAction({ children, tabs = false }: { children: React.ReactNode; tabs?: boolean }) {
  return (
    <div
      className={cn(
        "sticky z-20 flex flex-col gap-1 bg-gradient-to-t from-bg from-70% to-transparent px-5 pt-6",
        tabs ? "bottom-[84px] pb-3 lg:bottom-0 lg:mx-auto lg:w-full lg:max-w-[1040px] lg:px-10 lg:pb-8" : "bottom-0 pb-safe",
      )}
    >
      {children}
    </div>
  );
}
