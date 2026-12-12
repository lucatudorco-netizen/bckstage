import { TabBar } from "@/components/app/TabBar";

/** Top-level artist screens share the bottom tab bar. */
export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <TabBar />
    </>
  );
}
