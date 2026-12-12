import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function YourRosterPage() {
  return (
    <ScreenPlaceholder
      title="Your roster"
      route="/label"
      task="A8"
      description="Seats used, Breakout Radar and the roster with consistency and trend."
      links={[{"href": "/label/artists/demo", "label": "Artist detail (preview)"}, {"href": "/label/seats", "label": "Seats & invites"}]}
    />
  );
}
