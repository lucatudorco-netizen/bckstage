import { Suspense } from "react";
import { Screen, ScreenSkeleton } from "@/components/app";
import { RefreshScreen } from "./RefreshScreen";

export default function RefreshPage() {
  return (
    <Suspense fallback={<Screen><ScreenSkeleton blocks={2} /></Screen>}>
      <RefreshScreen />
    </Suspense>
  );
}
