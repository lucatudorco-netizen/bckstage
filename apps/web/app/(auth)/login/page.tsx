import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function LogInPage() {
  return (
    <ScreenPlaceholder
      title="Log in"
      route="/login"
      task="A1 (UI) · B1 (logic)"
      description="Email + password or magic link."
      links={[{"href": "/signup", "label": "Create an account"}]}
    />
  );
}
