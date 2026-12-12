import { Suspense } from "react";
import { Screen, ScreenSkeleton } from "@/components/app";
import { EditorScreen } from "./EditorScreen";

export default function EditorPage() {
  return (
    <Suspense fallback={<Screen><ScreenSkeleton blocks={2} /></Screen>}>
      <EditorScreen />
    </Suspense>
  );
}
