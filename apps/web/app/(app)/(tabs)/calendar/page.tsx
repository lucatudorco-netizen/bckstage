import { redirect } from "next/navigation";

/** The calendar tab is gone; old links (notifications, agent deep links) land on Today. */
export default function CalendarPage() {
  redirect("/home");
}
