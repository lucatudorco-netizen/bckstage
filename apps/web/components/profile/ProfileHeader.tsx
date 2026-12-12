import type { ArtistSummary } from "@bckstage/core/contracts";
import { LargeTitle } from "@/components/app";

/** Artist name as the large title, genre and city underneath, avatar on the right. */
export function ProfileHeader({ artist }: { artist: ArtistSummary }) {
  const line = [artist.genre, artist.city].filter(Boolean).join(", ");
  return <LargeTitle title={artist.name} subtitle={line || undefined} trailing={<Avatar artist={artist} />} />;
}

function Avatar({ artist }: { artist: ArtistSummary }) {
  if (artist.avatarUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={artist.avatarUrl} alt="" className="size-16 shrink-0 rounded-full bg-raised object-cover" />;
  return (
    <span aria-hidden="true" className="flex size-16 shrink-0 items-center justify-center rounded-full bg-raised text-title3 font-semibold tracking-sub">
      {initials(artist.name)}
    </span>
  );
}

/** "Ion Brădean" → "IB", "Mira" → "M". */
function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
  return letters.map((p) => p[0]?.toUpperCase() ?? "").join("");
}
