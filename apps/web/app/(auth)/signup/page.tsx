import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function SignUpPage() {
  return (
    <ScreenPlaceholder
      title="Sign up"
      route="/signup"
      task="A1 (UI) · B1 (logic)"
      description="Create an account, then connect your socials."
      links={[{"href": "/onboarding/connect", "label": "Continue to onboarding"}]}
    />
  );
}
