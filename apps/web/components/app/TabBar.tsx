"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, Home, LayoutGrid, User } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/home", label: "Azi", icon: Home },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/tools", label: "Unelte", icon: LayoutGrid },
  { href: "/analytics", label: "Statistici", icon: BarChart3 },
  { href: "/profile", label: "Profil", icon: User },
] as const;

/** Bottom tab bar for the artist app's top-level screens. */
export function TabBar() {
  const path = usePathname();
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[480px] border-t border-raised bg-bg/95 pb-safe backdrop-blur-md">
      <div className="grid grid-cols-5 px-2 pt-1.5">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = path === href || path.startsWith(`${href}/`);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("flex min-h-[49px] flex-col items-center justify-center gap-[3px] text-[10px]", active ? "font-semibold text-fg" : "font-medium text-dim")}>
              <Icon className="size-6" strokeWidth={1.8} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
