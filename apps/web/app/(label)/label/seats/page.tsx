import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function SeatsInvitesPage() {
  return (
    <ScreenPlaceholder
      title="Seats & invites"
      route="/label/seats"
      task="A8"
      description="Invite artists by link or email; list of invites."
      links={[{"href": "/label", "label": "Back to roster"}]}
    />
  );
}
