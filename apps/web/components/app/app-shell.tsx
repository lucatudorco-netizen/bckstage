import { Suspense } from "react";
import { TabBar, TabBarView } from "@/components/app/tab-bar";

/** Artist area with the bottom tab bar (Home · Calendar · ＋ · Analytics · Profile). */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="flex flex-1 flex-col pb-[calc(5rem+env(safe-area-inset-bottom))]">{children}</main>
      {/* usePathname needs a Suspense boundary with Cache Components (Next 16). */}
      <Suspense fallback={<TabBarView />}>
        <TabBar />
      </Suspense>
    </>
  );
}
