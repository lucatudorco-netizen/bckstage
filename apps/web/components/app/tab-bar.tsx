"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, Clapperboard, House, Plus, Sparkles, Upload, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const TABS = [
  { href: "/home", label: "Home", icon: House },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  null, // the ＋ button sits in the middle
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/profile", label: "Profile", icon: User },
] as const;

const PLUS_ACTIONS = [
  { href: "/timeline/new", label: "New timeline", description: "Plan posts for a release, tour or goal", icon: Sparkles },
  { href: "/post/new", label: "Post now", description: "Upload a video and publish it", icon: Upload },
  { href: "/tools", label: "Tools", description: "Album covers and video tools", icon: Clapperboard },
] as const;

/** Reads the URL to highlight the active tab. Render inside <Suspense> (see AppShell). */
export function TabBar() {
  const pathname = usePathname();
  return <TabBarView pathname={pathname} />;
}

/** The bar itself. Without a pathname (Suspense fallback) no tab is highlighted. */
export function TabBarView({ pathname }: { pathname?: string }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[480px] border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="grid grid-cols-5">
        {TABS.map((tab) => {
          if (tab === null) {
            return (
              <li key="plus" className="flex items-center justify-center">
                <PlusMenu />
              </li>
            );
          }
          const active = pathname !== undefined && (pathname === tab.href || pathname.startsWith(`${tab.href}/`));
          const Icon = tab.icon;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function PlusMenu() {
  return (
    <Sheet>
      <SheetTrigger
        aria-label="Create"
        className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform active:scale-95"
      >
        <Plus className="size-6" aria-hidden />
      </SheetTrigger>
      <SheetContent side="bottom" className="mx-auto w-full max-w-[480px] rounded-t-2xl pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        <SheetHeader>
          <SheetTitle>What do you want to do?</SheetTitle>
        </SheetHeader>
        <ul className="flex flex-col gap-2 px-4">
          {PLUS_ACTIONS.map(({ href, label, description, icon: Icon }) => (
            <li key={href}>
              <SheetClose
                render={<Link href={href} />}
                nativeButton={false}
                className="flex min-h-14 w-full items-center gap-3 rounded-xl bg-muted px-4 py-3 text-left"
              >
                <Icon className="size-5 text-primary" aria-hidden />
                <span className="flex flex-col">
                  <span className="font-medium">{label}</span>
                  <span className="text-xs text-muted-foreground">{description}</span>
                </span>
              </SheetClose>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
