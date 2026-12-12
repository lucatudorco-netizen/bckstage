import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function BackstagePage() {
  return (
    <ScreenPlaceholder
      title="Backstage"
      route="/"
      task="A1"
      description="Your AI marketing manager, in your pocket. Landing with Get started and Try demo."
      links={[{"href": "/signup", "label": "Get started"}, {"href": "/home", "label": "Try demo: artist (temporary link)"}, {"href": "/label", "label": "Try demo: record label (temporary link)"}, {"href": "/onboarding/connect", "label": "Onboarding (preview)"}]}
    />
  );
}
