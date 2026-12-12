import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function HomePage() {
  return (
    <ScreenPlaceholder
      title="Home"
      route="/home"
      task="A3"
      description="3 stat cards, the goal, this week's posting days, the Today card and the tip of the day."
      links={[{"href": "/post/today-demo", "label": "Open “Post today” (preview)"}]}
    />
  );
}
