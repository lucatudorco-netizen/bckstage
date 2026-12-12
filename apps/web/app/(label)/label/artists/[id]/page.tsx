import { Suspense } from "react";
import { ArtistDetail, ArtistLoading } from "@/components/label/ArtistDetail";

export default function LabelArtistPage() {
  return (
    <Suspense fallback={<ArtistLoading />}>
      <ArtistDetail />
    </Suspense>
  );
}
