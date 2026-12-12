import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function JoinYourLabelPage() {
  return (
    <ScreenPlaceholder
      title="Join your label"
      route="/invite/[token]"
      task="A1 (UI) · B1 (logic)"
      description="An artist accepts a record label's invite and takes a seat."
      links={[]}
    />
  );
}
