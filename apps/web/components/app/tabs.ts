import { BarChart3, CalendarDays, Home, LayoutGrid, User } from "lucide-react";

export const TABS = [
  { href: "/home", label: "Azi", icon: Home },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/tools", label: "Unelte", icon: LayoutGrid },
  { href: "/analytics", label: "Statistici", icon: BarChart3 },
  { href: "/profile", label: "Profil", icon: User },
] as const;

/** Position of the tab a path belongs to, or -1 outside the tabs. */
export function tabIndex(path: string): number {
  return TABS.findIndex(({ href }) => path === href || path.startsWith(`${href}/`));
}
