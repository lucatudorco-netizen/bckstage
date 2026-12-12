import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function ReviewYourPostsPage() {
  return (
    <ScreenPlaceholder
      title="Review your posts"
      route="/timeline/[id]/review"
      task="A5"
      description="Accept or reject each idea (with a reason). “Rejected by your manager” section."
      links={[{"href": "/calendar", "label": "Go to calendar"}]}
    />
  );
}
