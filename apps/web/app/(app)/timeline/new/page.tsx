import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function NewTimelinePage() {
  return (
    <ScreenPlaceholder
      title="New timeline"
      route="/timeline/new"
      task="A5"
      description="4 steps: type → goal → period (+ release date) → how many posts."
      links={[{"href": "/timeline/demo/generating", "label": "Generate (preview)"}]}
    />
  );
}
