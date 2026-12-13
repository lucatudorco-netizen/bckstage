import type { ArtistSummary } from "@bckstage/core/contracts";

/** Centered: photo, name, genre and city. */
export function ProfileHeader({ artist }: { artist: ArtistSummary }) {
  const line = [artist.genre, artist.city].filter(Boolean).join(", ");
  return (
    <header className="flex flex-col items-center gap-3 pt-4 text-center">
      <Avatar artist={artist} />
      <div className="flex flex-col gap-1">
        <h1 className="text-large-title font-bold tracking-title">{artist.name}</h1>
        {line ? <p className="text-body font-medium text-muted">{line}</p> : null}
      </div>
    </header>
  );
}

function Avatar({ artist }: { artist: ArtistSummary }) {
  if (artist.avatarUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={artist.avatarUrl} alt="" className="size-28 shrink-0 rounded-full bg-raised object-cover shadow-[0_0_0_1px_rgb(242_239_233/0.1)]" />;
  return (
    <span aria-hidden="true" className="flex size-28 shrink-0 items-center justify-center rounded-full bg-raised text-title1 font-semibold tracking-sub">
      {initials(artist.name)}
    </span>
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
  return letters.map((p) => p[0]?.toUpperCase() ?? "").join("");
}
