import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function CalendarPage() {
  return (
    <ScreenPlaceholder
      title="Calendar"
      route="/calendar"
      task="A4"
      description="Month grid + day list: planned posts, release deadlines, key moments, missed days."
      links={[]}
    />
  );
}
