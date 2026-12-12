import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function ConnectYourAccountsPage() {
  return (
    <ScreenPlaceholder
      title="Connect your accounts"
      route="/onboarding/connect"
      task="A2"
      description="TikTok, Instagram, YouTube (via Zernio) or just a handle; Spotify artist link for identity."
      links={[{"href": "/onboarding/analyzing", "label": "Next: analyzing"}]}
    />
  );
}
