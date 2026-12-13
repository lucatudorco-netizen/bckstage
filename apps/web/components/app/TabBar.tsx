"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { TABS, tabIndex } from "./tabs";


export function TabBar() {
  const path = usePathname();
  const current = tabIndex(path);
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-[480px] border-t border-fg/[0.07] bg-bg/85 pb-safe backdrop-blur-xl lg:hidden">
      <div className="relative grid grid-cols-5 px-2 pt-1.5">
        {/* One hairline that glides to the active tab. */}
        <span
          aria-hidden="true"
          className={cn("absolute top-0 left-2 h-px w-[calc((100%-16px)/5)] transition-[transform,opacity] duration-300 ease-[var(--ease-out)]", current < 0 && "opacity-0")}
          style={{ transform: `translateX(${Math.max(0, current) * 100}%)` }}
        >
          <span className="mx-auto block h-px w-8 bg-fg" />
        </span>
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = path === href || path.startsWith(`${href}/`);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("flex min-h-[49px] flex-col items-center justify-center gap-[3px] text-[10px] transition-[color,transform] duration-200 active:scale-[0.92]", active ? "font-medium text-fg" : "font-normal text-dim")}>
              <Icon className="size-6" strokeWidth={1.8} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export { TABS, tabIndex } from "./tabs";
