import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function ArtistDetailPage() {
  return (
    <ScreenPlaceholder
      title="Artist detail"
      route="/label/artists/[id]"
      task="A8"
      description="Read-only: stats, calendar, goals, post history."
      links={[{"href": "/label", "label": "Back to roster"}]}
    />
  );
}
