import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function AnalyzingYourProfilePage() {
  return (
    <ScreenPlaceholder
      title="Analyzing your profile"
      route="/onboarding/analyzing"
      task="A2"
      description="Live progress from Agent 1: “Reading 34 TikTok posts…”, “Finding similar artists…”."
      links={[{"href": "/onboarding/questions", "label": "Next: questions"}]}
    />
  );
}
