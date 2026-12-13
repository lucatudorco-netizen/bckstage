"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Profile } from "@bckstage/core/contracts";
import { Button, Card, PlatformIcon, SourceBadge, Speaker3D } from "@/components/app";
import { cn } from "@/lib/utils";

type Slide = { key: string; title: string; body: string; content?: React.ReactNode; note?: string };

const PLATFORM_NAMES: Record<string, string> = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", spotify: "Spotify" };

/** Four quick cards the jury sees on entry: who we read, what we know, what worked, what is waiting. */
export function JuryWelcome({ profile, reviewTimelineId, onClose }: { profile: Profile | undefined; reviewTimelineId: string | null; onClose: () => void }) {
  const router = useRouter();
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const persona = profile?.persona ?? null;
  const name = profile?.artist.name ?? "Holy Molly";
  const accounts = (profile?.accounts ?? []).filter((a) => a.handle);

  const slides: Slide[] = [
    {
      key: "hello",
      title: `Salut, ${name}`,
      body: "Sunt managerul tău de marketing. Am citit ce ai postat public și ți-am făcut profilul de artist.",
      content: accounts.length ? (
        <div className="flex flex-wrap gap-2">
          {accounts.map((a) => (
            <span key={a.id} className="inline-flex h-9 items-center gap-2 rounded-full bg-card px-3 text-subhead font-medium">
              <PlatformIcon platform={a.platform} className="size-4" />
              {PLATFORM_NAMES[a.platform] ?? a.platform}
            </span>
          ))}
        </div>
      ) : null,
      note: "Doar date publice. Nu postăm nimic fără tine.",
    },
    {
      key: "know",
      title: "Asta știm despre tine",
      body: persona?.who ?? "Profilul tău se pregătește.",
      content: persona ? (
        <div className="flex flex-col gap-2">
          {persona.contentPillars.slice(0, 3).map((p) => {
            const ev = p.evidence[0];
            return (
              <Card key={p.name} className="flex flex-col gap-1 py-3">
                <p className="text-callout font-semibold">{p.name}</p>
                {ev ? <p className="text-footnote text-muted">{ev.label}</p> : null}
                {ev?.source && ev.capturedAt ? <SourceBadge source={ev.source} capturedAt={ev.capturedAt} /> : null}
              </Card>
            );
          })}
        </div>
      ) : null,
    },
    {
      key: "best",
      title: "Ce a mers cel mai bine",
      body: "Postările tale care au adus de zeci de ori mai multe vizualizări decât de obicei. De aici pornesc ideile.",
      content: persona ? (
        <div className="flex flex-col gap-2">
          {persona.topPosts.slice(0, 3).map((t, i) => (
            <Card key={t.postId} className="flex gap-3 py-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-raised text-footnote font-semibold">{i + 1}</span>
              <p className="text-subhead">{t.why}</p>
            </Card>
          ))}
        </div>
      ) : null,
    },
    {
      key: "plan",
      title: "Ți-am pregătit un plan",
      body: "Idei de postări pentru „aproape:”, construite pe ce merge la tine. Glisează dreapta ca să aprobi, stânga ca să respingi. Apoi publici dintr-un click.",
      content: (
        <div className="flex flex-col gap-2">
          {["Azi: ce ai de postat și de ce", "Calendar: planul pe zile", "Unelte: editor, clipuri scurte din concerte, coperți", "Statistici: cifrele tale, cu sursa și data"].map((line) => (
            <Card key={line} className="py-3 text-subhead">
              {line}
            </Card>
          ))}
        </div>
      ),
      note: "În contul pentru juriu, publicarea e simulată: nimic nu ajunge pe conturile ei reale.",
    },
  ];

  const last = index === slides.length - 1;

  function go(i: number) {
    const el = track.current;
    if (!el) return;
    setIndex(i);
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  }

  function next() {
    if (!last) return go(index + 1);
    onClose();
    if (reviewTimelineId) router.push(`/timeline/${reviewTimelineId}/review`);
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Bun venit în Backstage" className="fixed inset-0 z-50 bg-bg">
      <div className="mx-auto flex h-dvh w-full max-w-[480px] flex-col pt-safe">
        <div className="flex items-center justify-between px-5 pt-3">
          <div className="flex gap-1.5" aria-hidden="true">
            {slides.map((s, i) => (
              <span key={s.key} className={cn("h-1.5 rounded-full transition-all", i === index ? "w-6 bg-fg" : "w-1.5 bg-line")} />
            ))}
          </div>
          <button type="button" onClick={onClose} className="flex min-h-11 items-center px-1 text-subhead text-muted active:text-fg">
            Sari peste
          </button>
        </div>

        <div
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
          className="flex flex-1 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((s, i) => (
            <section key={s.key} aria-hidden={i !== index} className="flex w-full shrink-0 snap-center flex-col gap-4 overflow-y-auto px-5 pt-6 pb-4">
              {i === 0 ? <Speaker3D size={112} className="self-center" /> : null}
              <h2 className="text-title1 font-bold tracking-title">{s.title}</h2>
              <p className="text-body text-muted">{s.body}</p>
              {s.content}
              {s.note ? <p className="text-footnote text-dim">{s.note}</p> : null}
            </section>
          ))}
        </div>

        <div className="flex flex-col gap-1 px-5 pb-safe pt-2">
          <Button onClick={next}>{last ? (reviewTimelineId ? "Vezi ideile" : "Începe") : "Mai departe"}</Button>
        </div>
      </div>
    </div>
  );
}
