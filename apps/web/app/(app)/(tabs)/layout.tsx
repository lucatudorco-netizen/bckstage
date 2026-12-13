import { SideNav } from "@/components/app/SideNav";
import { TabBar } from "@/components/app/TabBar";

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SideNav />
      {children}
      <TabBar />
    </>
  );
}
