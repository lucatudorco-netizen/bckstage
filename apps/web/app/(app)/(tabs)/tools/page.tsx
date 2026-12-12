import { ScreenPlaceholder } from "@/components/app/screen-placeholder";

export default function ToolsPage() {
  return (
    <ScreenPlaceholder
      title="Tools"
      route="/tools"
      task="A9"
      description="Album cover generator now; video tools (auto shorts, editor) come at the end (D15)."
      links={[{"href": "/tools/cover", "label": "Album cover"}, {"href": "/tools/shorts", "label": "Auto shorts (later)"}, {"href": "/tools/editor/demo", "label": "Editor (later)"}]}
    />
  );
}
