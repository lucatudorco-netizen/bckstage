import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function EditorPage() {
  return (
    <ScreenPlaceholder
      title="Editor"
      route="/tools/editor/[mediaId]"
      task="A9 · B8 (at the end, D15)"
      description="Trim, crop 9:16, text overlay. Built after everything else works."
      links={[]}
    />
  );
}
