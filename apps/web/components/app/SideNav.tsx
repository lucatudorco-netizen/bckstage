"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonClass } from "./Button";
import { Mascot } from "./Mascot";
import { NEW_PLAN_HREF, TABS, tabIndex } from "./tabs";

/** Wide screens only (lg and up): the same tabs as the bottom bar, as a left column, with "Plan nou" right under the logo. */
export function SideNav() {
  const path = usePathname();
  const current = tabIndex(path);
  return (
    <nav aria-label="Principal" className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-fg/[0.07] px-5 py-8 lg:flex">
      <Link href="/home" className="flex items-center gap-3 px-2">
        <Mascot size={22} />
        <span className="text-title3 font-bold tracking-title">Backstage</span>
      </Link>

      <Link href={NEW_PLAN_HREF} className={buttonClass("primary", "md", "mt-10 w-full")}>
        <Plus className="size-[18px]" strokeWidth={2.2} aria-hidden="true" />
        Plan nou
      </Link>

      <ul className="relative mt-8 flex flex-col gap-0.5">
        {/* One hairline that glides to the active item (rows are 40px with a 2px gap). */}
        <span
          aria-hidden="true"
          className={cn("absolute top-2.5 -left-5 h-5 w-px bg-fg transition-[transform,opacity] duration-300 ease-[var(--ease-out)]", current < 0 && "opacity-0")}
          style={{ transform: `translateY(${Math.max(0, current) * 42}px)` }}
        />
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = path === href || path.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex h-10 items-center gap-3 rounded-inner px-2 text-subhead transition-colors duration-300",
                  active ? "text-fg" : "text-dim hover:text-fg",
                )}
              >
                <Icon className="size-[18px]" strokeWidth={1.5} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
