"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Profile } from "@bckstage/core/contracts";
import { Button, Card, PlatformIcon, SourceBadge, Speaker3D } from "@/components/app";
import { cn } from "@/lib/utils";

type Slide = { key: string; title: string; body: string; content?: React.ReactNode; note?: string; tryHref: string };

/** First sentence only: the full profile is one tap away. */
const firstSentence = (t: string) => {
  const m = /^(.{20,170}?[.!?])(\s|$)/.exec(t.trim());
  return m ? m[1]! : t.length > 170 ? `${t.slice(0, 167).trimEnd()}…` : t;
};

/** "de 1,4 ori mai multe" / "(0,8×)" → 1.4 / 0.8, to show first what works best for her. */
const timesUsual = (label: string | undefined) => {
  const m = /(\d+(?:,\d+)?)\s*(?:×|ori)/.exec(label ?? "");
  return m ? Number(m[1]!.replace(",", ".")) : 0;
};

const PLATFORM_NAMES: Record<string, string> = { tiktok: "TikTok", instagram: "Instagram", youtube: "YouTube", spotify: "Spotify" };

/** Four cards the jury sees on entry, one per thing the app does, each with a way straight into it. */
export function JuryWelcome({ profile, reviewTimelineId, onClose }: { profile: Profile | undefined; reviewTimelineId: string | null; onClose: () => void }) {
  const router = useRouter();
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const persona = profile?.persona ?? null;
  const name = profile?.artist.name ?? "Holy Molly";
  const accounts = (profile?.accounts ?? []).filter((a) => a.handle);
  const reviewHref = reviewTimelineId ? `/timeline/${reviewTimelineId}/review` : "/calendar";

  const slides: Slide[] = [
    {
      key: "knows",
      title: `Te știu, ${name}`,
      body: persona?.who ? firstSentence(persona.who) : "Am citit ce ai postat public și ți-am făcut profilul.",
      content: (
        <div className="flex flex-col gap-3">
          {accounts.length ? (
            <div className="flex flex-wrap gap-2">
              {accounts.map((a) => (
                <span key={a.id} className="inline-flex h-8 items-center gap-2 rounded-full px-3 text-footnote text-muted shadow-[inset_0_0_0_1px_rgb(242_239_233/0.12)]">
                  <PlatformIcon platform={a.platform} className="size-3.5" />
                  {PLATFORM_NAMES[a.platform] ?? a.platform}
                </span>
              ))}
            </div>
          ) : null}
          {[...(persona?.contentPillars ?? [])].sort((a, b) => timesUsual(b.evidence[0]?.label) - timesUsual(a.evidence[0]?.label)).slice(0, 2).map((p) => {
            const ev = p.evidence[0];
            return (
              <Card key={p.name} className="flex flex-col gap-1 py-3">
                <p className="text-callout font-semibold">{p.name}</p>
                {ev ? <p className="line-clamp-2 text-footnote text-muted">{ev.label}</p> : null}
                {ev?.source && ev.capturedAt ? <SourceBadge source={ev.source} capturedAt={ev.capturedAt} /> : null}
              </Card>
            );
          })}
        </div>
      ),
      note: "Doar date publice.",
      tryHref: "/profile",
    },
    {
      key: "ideas",
      title: "Îți spun ce să postezi",
      body: "Din postările tale care au mers.",
      content: persona ? (
        <div className="flex flex-col gap-2">
          {persona.topPosts.slice(0, 2).map((t, i) => (
            <Card key={t.postId} className="flex gap-3 py-3">
              <span className="w-4 shrink-0 text-footnote text-dim tabular-nums">{i + 1}</span>
              <p className="line-clamp-3 text-subhead">{t.why}</p>
            </Card>
          ))}
        </div>
      ) : null,
      tryHref: reviewHref,
    },
    {
      key: "clip",
      title: "Îți fac clipul",
      body: "Din video-urile pe care le ai deja. Aleg momentele, tai vertical, pun piesa ta.",
      tryHref: "/tools/refresh",
    },
    {
      key: "publish",
      title: "Publici dintr-un click",
      body: "Aprobi, publici, vezi ce a mers.",
      note: "Aici publicarea e simulată.",
      tryHref: "/analytics",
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
    if (reviewTimelineId) router.push(reviewHref);
  }

  function tryIt(href: string) {
    onClose();
    router.push(href);
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Bun venit în Backstage" className="fixed inset-0 z-50 bg-bg/95 backdrop-blur-md animate-in fade-in duration-300">
      <div className="mx-auto flex h-dvh w-full max-w-[480px] flex-col pt-safe">
        <div className="flex items-center justify-between px-5 pt-3">
          <div className="flex gap-1.5" aria-hidden="true">
            {slides.map((s, i) => (
              <span key={s.key} className={cn("h-1 rounded-full transition-[width,background-color] duration-300", i === index ? "w-6 bg-fg" : "w-1.5 bg-line")} />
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

        <div className="grid grid-cols-2 gap-2 px-5 pb-safe pt-2">
          <Button variant="secondary" onClick={() => tryIt(slides[index].tryHref)}>
            Încearcă
          </Button>
          <Button onClick={next}>{last ? (reviewTimelineId ? "Vezi ideile" : "Începe") : "Mai departe"}</Button>
        </div>
      </div>
    </div>
  );
}
