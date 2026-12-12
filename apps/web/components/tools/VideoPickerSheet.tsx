"use client";

import { useRouter } from "next/navigation";
import { Sheet, Skeleton } from "@/components/app";
import { useMedia } from "@/lib/queries";
import { MediaTile } from "./MediaTile";
import { VideoUpload } from "./VideoUpload";
import { isVideo } from "./lib";

/** "Which video do you want to edit?": upload a new one or pick a recent one. */
export function VideoPickerSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const media = useMedia();
  const videos = (media.data ?? []).filter(isVideo).slice(0, 9);

  return (
    <Sheet open={open} onClose={onClose} title="Pick a video to edit">
      <VideoUpload label="Upload a video" hint="From your camera roll or files" onUploaded={(m) => router.push(`/tools/editor/${m.id}`)} />
      <div className="flex flex-col gap-2 pb-2">
        <h3 className="text-footnote text-dim">Recent videos</h3>
        {media.isPending ? (
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="aspect-square rounded-inner" />)}
          </div>
        ) : media.error ? (
          <p className="text-subhead text-muted">Your library didn&apos;t load. Close this and try again.</p>
        ) : videos.length ? (
          <div className="grid grid-cols-3 gap-2">
            {videos.map((m) => <MediaTile key={m.id} media={m} href={`/tools/editor/${m.id}`} />)}
          </div>
        ) : (
          <p className="text-subhead text-muted">No videos yet. Upload one above.</p>
        )}
      </div>
    </Sheet>
  );
}
