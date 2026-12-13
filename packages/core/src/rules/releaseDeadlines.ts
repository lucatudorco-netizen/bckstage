/** Release deadlines as plain code: distributor delivery, pre-save, Spotify and Apple pitching, YouTube premiere, post-release window. */
import { addDays } from "../lib/dates";

export const RELEASE_DEADLINES = [
  { offset: -28, key: "distributor", title: "Trimite piesa la distribuitor" },
  { offset: -21, key: "announce", title: "Anunță data, pre-save-ul și primul fragment" },
  { offset: -14, key: "pitch", title: "Pitch editorial în Spotify for Artists (cu 7+ zile înainte)" },
  { offset: -10, key: "canvas", title: "Încarcă Canvas și versurile" },
  { offset: -7, key: "teaser", title: "Al doilea fragment sau teaser" },
  { offset: -1, key: "countdown", title: "Postare cu numărătoare inversă" },
  { offset: 0, key: "release", title: "Postarea de lansare, Artist Pick și link în bio" },
  { offset: 3, key: "sustain-3", title: "Ține piesa vie: prima postare după lansare" },
  { offset: 7, key: "sustain-7", title: "Ține piesa vie: n-o lăsa cât încă crește" },
] as const;

export type ReleaseDeadline = { key: string; date: string; title: string; offset: number };

export function releaseDeadlines(releaseDate: string, releaseTitle: string): ReleaseDeadline[] {
  return RELEASE_DEADLINES.map((d) => ({
    key: d.key,
    offset: d.offset,
    date: addDays(releaseDate, d.offset),
    title: `${d.title} · ${releaseTitle}`,
  }));
}
