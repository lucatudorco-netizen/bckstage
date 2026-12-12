import { Suspense } from "react";
import { Screen, ScreenSkeleton } from "@/components/app";
import { CoverScreen } from "./CoverScreen";

export default function CoverPage() {
  return (
    <Suspense fallback={<Screen><ScreenSkeleton blocks={2} /></Screen>}>
      <CoverScreen />
    </Suspense>
  );
}
