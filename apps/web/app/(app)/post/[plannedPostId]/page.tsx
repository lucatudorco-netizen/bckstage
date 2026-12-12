import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function PostTodayPage() {
  return (
    <ScreenPlaceholder
      title="Post today"
      route="/post/[plannedPostId]"
      task="A6"
      description="Brief → upload → caption + hashtags → platforms → Approve & Publish. “new” = an unplanned post."
      links={[{"href": "/home", "label": "Back to Home"}]}
    />
  );
}
