import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function GeneratingYourPlanPage() {
  return (
    <ScreenPlaceholder
      title="Generating your plan"
      route="/timeline/[id]/generating"
      task="A5"
      description="Agent steps with progress, plus question pop-ups when the pipeline needs input."
      links={[{"href": "/timeline/demo/review", "label": "Next: review (preview)"}]}
    />
  );
}
