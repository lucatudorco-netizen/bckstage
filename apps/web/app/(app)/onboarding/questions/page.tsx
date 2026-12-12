import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function AFewQuestionsPage() {
  return (
    <ScreenPlaceholder
      title="A few questions"
      route="/onboarding/questions"
      task="A2"
      description="4–5 questions, one per screen: goal, years making music, release, 3 words, never-do."
      links={[{"href": "/onboarding/profile", "label": "Next: your profile"}]}
    />
  );
}
