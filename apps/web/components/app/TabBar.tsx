"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { NEW_PLAN_HREF, TABS, tabIndex } from "./tabs";

/** Four tabs with "Plan nou" as a raised button in the middle, so a new plan is one tap away from every tab. */
export function TabBar() {
  const path = usePathname();
  const current = tabIndex(path);
  // Cells on screen: two tabs, the plan button, two tabs.
  const cell = current < 0 ? -1 : current >= 2 ? current + 1 : current;
  const left = TABS.slice(0, 2);
  const right = TABS.slice(2);
  const planActive = path.startsWith("/timeline/new");
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[480px] border-t border-fg/[0.07] bg-bg/85 pb-safe backdrop-blur-xl lg:hidden">
      <div className="relative grid grid-cols-5 px-2 pt-1.5">
        {/* One hairline that glides to the active tab. */}
        <span
          aria-hidden="true"
          className={cn("absolute top-0 left-2 h-px w-[calc((100%-16px)/5)] transition-[transform,opacity] duration-300 ease-[var(--ease-out)]", cell < 0 && "opacity-0")}
          style={{ transform: `translateX(${Math.max(0, cell) * 100}%)` }}
        >
          <span className="mx-auto block h-px w-8 bg-fg" />
        </span>
        {left.map((t) => (
          <Tab key={t.href} tab={t} path={path} />
        ))}
        <Link
          href={NEW_PLAN_HREF}
          aria-current={planActive ? "page" : undefined}
          className="flex min-h-[49px] flex-col items-center justify-center gap-[3px] text-[10px] font-medium text-fg transition-transform duration-200 active:scale-[0.92]"
        >
          <span className="-mt-3 flex size-9 items-center justify-center rounded-full bg-fg text-bg shadow-[0_6px_20px_rgb(242_239_233/0.18)]">
            <Plus className="size-5" strokeWidth={2.4} aria-hidden="true" />
          </span>
          Plan nou
        </Link>
        {right.map((t) => (
          <Tab key={t.href} tab={t} path={path} />
        ))}
      </div>
    </nav>
  );
}

function Tab({ tab: { href, label, icon: Icon }, path }: { tab: (typeof TABS)[number]; path: string }) {
  const active = path === href || path.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={cn("flex min-h-[49px] flex-col items-center justify-center gap-[3px] text-[10px] transition-[color,transform] duration-200 active:scale-[0.92]", active ? "font-medium text-fg" : "font-normal text-dim")}>
      <Icon className="size-6" strokeWidth={1.8} aria-hidden="true" />
      {label}
    </Link>
  );
}

export { TABS, tabIndex } from "./tabs";
