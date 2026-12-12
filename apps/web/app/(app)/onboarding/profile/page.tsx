import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function YourProfilePage() {
  return (
    <ScreenPlaceholder
      title="Your profile"
      route="/onboarding/profile"
      task="A2"
      description="The persona sheet (editable) plus the missing-data card."
      links={[{"href": "/home", "label": "Go to Home"}]}
    />
  );
}
