import Link from "next/link";

/** Record label admin area: its own simple header, no artist tab bar. */
export default function LabelLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/95 px-5 pt-[env(safe-area-inset-top)] backdrop-blur">
        <Link href="/label" className="flex h-14 items-center text-sm font-semibold">
          Backstage · Label
        </Link>
        <Link href="/label/seats" className="flex h-14 items-center text-sm text-muted-foreground">
          Seats
        </Link>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </>
  );
}
