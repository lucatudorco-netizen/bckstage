import { useMemo } from "react";
import type { ReleaseItem } from "@bckstage/core/contracts";
import { useReleases as useReleasesQuery } from "@/lib/queries";

export type ReleaseOption = { id: string; title: string; note: string };

const TYPE_LABEL: Record<ReleaseItem["type"], string> = { single: "Single", ep: "EP", album: "Album" };

/** The artist's releases from GET /api/releases, newest first, as picker options. */
export function useReleases() {
  const query = useReleasesQuery();
  const releases = useMemo(() => (query.data ? query.data.items.map(toOption) : []), [query.data]);
  return { releases, isPending: query.isPending, error: query.error, refetch: query.refetch };
}

/** "Single · lansat 17 dec. 2025" / "EP · iese 3 ian. 2027". */
function toOption(r: ReleaseItem): ReleaseOption {
  const date = new Date(`${r.releaseDate}T12:00:00`).toLocaleDateString("ro-RO", { day: "numeric", month: "short", year: "numeric" });
  return { id: r.id, title: r.title, note: `${TYPE_LABEL[r.type]} · ${r.status === "released" ? "lansat" : "iese"} ${date}` };
}
