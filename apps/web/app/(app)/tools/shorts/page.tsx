import { Suspense } from "react";
import { Screen, ScreenSkeleton } from "@/components/app";
import { ShortsScreen } from "./ShortsScreen";

export default function ShortsPage() {
  return (
    <Suspense fallback={<Screen><ScreenSkeleton blocks={2} /></Screen>}>
      <ShortsScreen />
    </Suspense>
  );
}
