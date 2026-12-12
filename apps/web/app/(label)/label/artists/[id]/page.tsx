import { Suspense } from "react";
import { ArtistDetail, ArtistLoading } from "@/components/label/ArtistDetail";

/** /label/artists/[id]: the client view reads the id, so it waits inside Suspense. */
export default function LabelArtistPage() {
  return (
    <Suspense fallback={<ArtistLoading />}>
      <ArtistDetail />
    </Suspense>
  );
}
