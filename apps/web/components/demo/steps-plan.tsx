"use client";

import { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, ExternalLink, Sparkles, X } from "lucide-react";
import { album, artist, calendar, covers, editor, ideas, recentPosts, refreshClips, rejectReasons, songs, songsSource, todayPost, type Idea } from "./data";
import { AutoVideo, BackButton, BigButton, Bottom, Card, S, Screen, Section, Source, Stagger, Tag, Title, useBeat, useNav } from "./ui";

/* 8 · The ideas, one card at a time. The presenter clicks Da / Nu. */
function IdeaCard({ idea }: { idea: Idea }) {
  return (
    <div className="flex h-full flex-col rounded-[24px] bg-card p-5 shadow-[0_10px_40px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-between">
        <span className="text-callout font-semibold">{idea.date}</span>
        <Tag>{idea.format}</Tag>
      </div>
      <h2 className="mt-5 text-[30px] font-bold leading-[1.1] tracking-title">{idea.title}</h2>
      <p className="mt-6 text-footnote text-dim">Ce filmezi</p>
      <p className="mt-1 text-body">{idea.film}</p>
      <div className="mt-auto border-t border-line/40 pt-4">
        <p className="text-footnote text-dim">De ce</p>
        <p className="mt-1 text-body">{idea.why}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Tag light>Din datele tale</Tag>
          <span className="text-caption text-dim">{idea.source}</span>
        </div>
      </div>
    </div>
  );
}

export function StepReview() {
  const nav = useNav();
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<"accept" | "reject" | null>(null);
  const [sheet, setSheet] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(0);

  const advance = (kind: "accept" | "reject") => {
    setLeaving(kind);
    if (kind === "accept") setAccepted((a) => a + 1);
    window.setTimeout(() => {
      setLeaving(null);
      setReason(null);
      setIndex((i) => i + 1);
    }, 380);
  };
  const chooseReason = (r: string) => {
    setReason(r);
    window.setTimeout(() => {
      setSheet(false);
      advance("reject");
    }, 350);
  };

  if (index >= ideas.length) {
    return (
      <div className="flex h-full flex-col">
        <Screen>
          <div className="flex flex-col items-center pt-20 text-center animate-in fade-in zoom-in-95 duration-300">
            <span className="flex size-20 items-center justify-center rounded-full bg-fg text-bg">
              <Check className="size-10" strokeWidth={3} />
            </span>
            <h1 className="mt-6 text-title1 font-bold tracking-title">Planul e în calendar</h1>
            <p className="mt-1.5 text-callout text-muted">
              {accepted} postări acceptate până pe {album.date}.
            </p>
          </div>
        </Screen>
        <Bottom>
          <BigButton onClick={nav.next}>Vezi postarea de azi</BigButton>
        </Bottom>
      </div>
    );
  }

  const idea = ideas[index]!;
  const next = ideas[index + 1];
  return (
    <div className="relative flex h-full flex-col">
      <div className="flex items-center justify-between px-5 pb-3 pt-14">
        <button type="button" aria-label="Închide" onClick={nav.back}>
          <X className="size-6" />
        </button>
        <span className="text-callout font-semibold">
          {index + 1} din {ideas.length}
        </span>
        <span className="w-6" />
      </div>
      <div className="mx-5 h-1 rounded-full bg-raised">
        <div className="h-full rounded-full bg-fg transition-all duration-300" style={{ width: `${(index / ideas.length) * 100}%` }} />
      </div>
      <p className="px-5 pt-2 text-footnote text-dim">
        {album.title} · {album.date}
      </p>

      <div className="relative mx-5 mt-3 flex-1">
        {next ? (
          <div className={`absolute inset-0 transition-all duration-300 ${leaving ? "scale-100 opacity-100" : "scale-[0.95] opacity-40"}`}>
            <IdeaCard idea={next} />
          </div>
        ) : null}
        <div
          key={index}
          className="absolute inset-0 animate-in fade-in zoom-in-95 duration-200 transition-all ease-in"
          style={{
            transitionDuration: "380ms",
            transform: leaving ? `translateX(${leaving === "accept" ? 130 : -130}%) rotate(${leaving === "accept" ? 14 : -14}deg)` : "none",
            opacity: leaving ? 0 : 1,
          }}
        >
          <IdeaCard idea={idea} />
          {leaving ? (
            <span
              className={`absolute top-16 rounded-[10px] border-2 px-3 py-1 text-title3 font-bold ${
                leaving === "accept" ? "left-5 rotate-[-10deg] border-ok text-ok" : "right-5 rotate-[10deg] border-bad text-bad"
              }`}
            >
              {leaving === "accept" ? "DA" : "NU"}
            </span>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 px-5 pb-8 pt-4">
        <BigButton light={false} onClick={() => !leaving && setSheet(true)}>
          Nu
        </BigButton>
        <BigButton onClick={() => !leaving && advance("accept")}>Da</BigButton>
      </div>

      <div
        onClick={() => setSheet(false)}
        className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${sheet ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <div className={`absolute inset-x-0 bottom-0 rounded-t-[28px] bg-raised px-5 pb-10 pt-6 transition-transform duration-[400ms] ease-out ${sheet ? "translate-y-0" : "translate-y-full"}`}>
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-line" />
        <p className="text-title2 font-bold tracking-sub">De ce nu?</p>
        <p className="mt-1 text-callout text-muted">Ținem minte pentru planurile următoare.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {rejectReasons.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => chooseReason(r)}
              className={`rounded-full px-4 py-2.5 text-callout transition-all duration-200 active:scale-95 ${reason === r ? "bg-fg text-bg" : "bg-card text-fg"}`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* 9 · Today's post: approve, then one click */
export function StepPost() {
  const nav = useNav();
  const [seen, setSeen] = useState(false);
  const [state, setState] = useState<"idle" | "publishing" | "done">("idle");
  const publish = () => {
    setState("publishing");
    window.setTimeout(() => setState("done"), 1100);
  };

  if (state === "done") {
    return (
      <div className="flex h-full flex-col">
        <Screen>
          <div className="flex flex-col items-center pt-10 text-center">
            <span className="flex size-20 items-center justify-center rounded-full bg-ok text-bg animate-in zoom-in-50 duration-300">
              <Check className="size-10" strokeWidth={3} />
            </span>
            <div className="animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500 [animation-delay:150ms]">
              <h1 className="mt-6 text-title1 font-bold tracking-title">Publicat pe TikTok</h1>
              <p className="mt-1.5 text-callout text-muted">{todayPost.title}</p>
              <p className="mt-1 text-footnote text-dim">Cont de test</p>
            </div>
            <div className="mt-7 w-40 overflow-hidden rounded-[16px] animate-in fade-in zoom-in-95 fill-mode-both duration-500 [animation-delay:300ms]">
              <AutoVideo src={todayPost.video} poster={todayPost.poster} className="aspect-[9/16] w-full object-cover" />
            </div>
            <p className="mt-5 flex items-center gap-1.5 text-callout font-semibold">
              Vezi postarea <ExternalLink className="size-4" />
            </p>
          </div>
        </Screen>
        <Bottom>
          <BigButton onClick={nav.next}>Gata</BigButton>
        </Bottom>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col">
      <Screen>
        <BackButton to={S.today} />
        <Stagger i={0}>
          <p className="text-footnote font-semibold">{todayPost.when}</p>
          <h1 className="mt-1 text-title1 font-bold tracking-title">{todayPost.title}</h1>
          <p className="mt-1 text-footnote text-dim">{todayPost.platforms}</p>
        </Stagger>
        <Stagger i={1}>
          <div className="mt-4 flex gap-3">
            <div className="w-[132px] shrink-0 overflow-hidden rounded-[16px] bg-raised">
              <AutoVideo src={todayPost.video} poster={todayPost.poster} className="aspect-[9/16] w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-footnote text-dim">Descriere</p>
              <p className="mt-1 text-callout">{todayPost.caption}</p>
              <p className="mt-4 text-footnote text-dim">De ce azi</p>
              <p className="mt-1 text-callout">{todayPost.why}</p>
              <Source>{todayPost.source}</Source>
            </div>
          </div>
        </Stagger>
      </Screen>
      <div className="px-5">
        <button type="button" onClick={() => setSeen((s) => !s)} className="flex items-center gap-3 py-2 text-left">
          <span className={`flex size-6 shrink-0 items-center justify-center rounded-[7px] border transition-all duration-200 ${seen ? "border-fg bg-fg text-bg" : "border-line"}`}>
            {seen ? <Check className="size-4 animate-in zoom-in-50 duration-150" strokeWidth={3} /> : null}
          </span>
          <span className="text-footnote text-muted">Am văzut clipul. E gata.</span>
        </button>
      </div>
      <Bottom>
        <BigButton disabled={!seen || state === "publishing"} onClick={publish}>
          {state === "publishing" ? "Se publică…" : "Publică pe TikTok"}
        </BigButton>
      </Bottom>
    </div>
  );
}

/* 10 · Numbers (the presenter scrolls) */
export function StepNumbers() {
  const grown = useBeat([250]) > 0;
  const max = Math.max(...recentPosts.map((p) => p.v));
  const [first, ...rest] = songs;
  return (
    <Screen tab="cifre">
      <Stagger i={0}>
        <Title sub="Actualizat azi, la 06:00.">Cifrele tale</Title>
      </Stagger>
      <Stagger i={1}>
        <h2 className="mb-2.5 text-title3 font-semibold tracking-sub">Cele mai ascultate piese</h2>
        {first ? (
          <Card className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={first.cover} alt="" className="size-24 rounded-[12px] object-cover" />
            <div>
              <p className="text-footnote text-dim">Piesa ta #1</p>
              <p className="text-title3 font-bold">{first.title}</p>
              <p className="mt-1 text-[28px] font-bold tracking-title">{first.streams}</p>
              <p className="text-caption text-dim">ascultări · {songsSource}</p>
            </div>
          </Card>
        ) : null}
      </Stagger>
      <Stagger i={2}>
        <Card className="mt-2.5 p-0">
          {rest.map((s, i) => (
            <div key={s.title} className="flex items-center gap-3 border-b border-line/40 px-4 py-3 last:border-0">
              <span className="w-4 text-footnote text-dim">{i + 2}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.cover} alt="" className="size-11 rounded-[8px] object-cover" />
              <span className="flex-1 text-callout font-medium">{s.title}</span>
              <span className="text-callout font-semibold">{s.streams}</span>
            </div>
          ))}
        </Card>
        <Source>{songsSource}</Source>
      </Stagger>

      <Section title="Vizualizări pe postare">
        <Card>
          <div className="flex h-44 items-end gap-1.5">
            {recentPosts.map((p, i) => (
              <div key={p.d} className="flex flex-1 flex-col items-center justify-end">
                <div
                  className="w-full rounded-t-[4px] bg-fg transition-all duration-700 ease-out"
                  style={{ height: grown ? `${(p.v / max) * 150}px` : "0px", transitionDelay: `${i * 50}ms` }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-caption text-dim">
            <span>{recentPosts[0]?.d}</span>
            <span>{recentPosts[recentPosts.length - 1]?.d}</span>
          </div>
          <p className="mt-3 text-callout">Cea mai văzută: 16K, pe 28 sep.</p>
        </Card>
        <Source>Postările tale de pe TikTok din ultimele 3 luni · 12 dec</Source>
      </Section>
    </Screen>
  );
}

/* 11 · Calendar: the presenter clicks days and months */
const MONTHS = [
  { name: "Decembrie 2026", offset: 1, days: 31, items: calendar.december, today: 12 },
  { name: "Ianuarie 2027", offset: 4, days: 31, items: calendar.january, today: 0 },
];
const KIND_LABEL = { post: "Postare", release: "Lansare", deadline: "Termen" } as const;

/** The small mark under a day: it never touches the number. */
function Mark({ kind }: { kind: "post" | "release" | "deadline" | null }) {
  if (kind === "release") return <span className="block h-1 w-3 rounded-full bg-fg" />;
  if (kind === "deadline") return <span className="block h-1 w-3 rounded-full bg-dim" />;
  if (kind === "post") return <span className="block size-1 rounded-full bg-fg" />;
  return <span className="block h-1" />;
}

export function StepCalendar() {
  const [m, setM] = useState(0);
  const [selected, setSelected] = useState(12);
  const month = MONTHS[m]!;
  const items = month.items.filter((it) => it.day === selected);
  const switchMonth = (to: number) => {
    setM(to);
    setSelected(to === 0 ? 12 : 16);
  };
  return (
    <Screen tab="calendar">
      <Title>Calendar</Title>
      <Card>
        <div className="mb-3 flex items-center justify-between">
          <p key={month.name} className="animate-in fade-in duration-200 text-title3 font-semibold">
            {month.name}
          </p>
          <div className="flex gap-1">
            <button type="button" aria-label="Luna trecută" disabled={m === 0} onClick={() => switchMonth(0)} className="rounded-full p-1.5 transition-transform active:scale-90 disabled:opacity-30">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" aria-label="Luna viitoare" disabled={m === 1} onClick={() => switchMonth(1)} className="rounded-full p-1.5 transition-transform active:scale-90 disabled:opacity-30">
              <ChevronRight className="size-5" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 text-center text-caption text-dim">
          {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
        <div key={month.name} className="mt-1 grid grid-cols-7 text-center animate-in fade-in slide-in-from-right-4 duration-300">
          {Array.from({ length: month.offset }).map((_, i) => (
            <span key={`e${i}`} />
          ))}
          {Array.from({ length: month.days }).map((_, i) => {
            const day = i + 1;
            const it = month.items.find((x) => x.day === day);
            const on = day === selected;
            const today = day === month.today;
            return (
              <button key={day} type="button" onClick={() => setSelected(day)} className="flex flex-col items-center gap-1 py-1 transition-transform active:scale-90">
                <span
                  className={`flex size-9 items-center justify-center rounded-full text-callout transition-all duration-200 ${
                    on ? "bg-fg font-semibold text-bg" : today ? "font-bold text-fg underline underline-offset-4" : it ? "font-semibold" : "text-muted"
                  }`}
                >
                  {day}
                </span>
                <Mark kind={it?.kind ?? null} />
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex gap-4 text-caption text-dim">
          {(["post", "release", "deadline"] as const).map((k) => (
            <span key={k} className="flex items-center gap-1.5">
              <Mark kind={k} /> {KIND_LABEL[k]}
            </span>
          ))}
        </div>
      </Card>
      <div className="mt-4 space-y-2">
        <p className="px-1 text-footnote text-dim">
          {selected} {m === 0 ? "decembrie" : "ianuarie"}
        </p>
        {items.length ? (
          items.map((it) => (
            <Card key={`${m}-${selected}-${it.label}`} className="flex items-center justify-between animate-in fade-in slide-in-from-bottom-2 duration-300">
              <span className="text-callout font-medium">{it.label}</span>
              <Tag light={it.kind === "release"}>{KIND_LABEL[it.kind]}</Tag>
            </Card>
          ))
        ) : (
          <p key={`none-${m}-${selected}`} className="px-1 text-callout text-dim animate-in fade-in duration-200">
            Nimic planificat în ziua asta.
          </p>
        )}
      </div>
    </Screen>
  );
}

/* 12 · New clips from his music videos */
export function StepClips() {
  return (
    <Screen tab="unelte">
      <Stagger i={0}>
        <Title sub="Clipuri noi din videoclipurile pe care le ai deja. Nu trebuie să filmezi.">Clipuri din videoclipuri</Title>
      </Stagger>
      <div className="grid grid-cols-3 gap-2">
        {refreshClips.map((c, i) => (
          <Stagger key={c.src} i={1 + i * 2}>
            <div className="overflow-hidden rounded-[14px] bg-raised">
              <AutoVideo src={c.src} poster={c.poster} className="aspect-[9/16] w-full object-cover" />
            </div>
            <p className="mt-1.5 text-footnote text-muted">din „{c.from}”</p>
          </Stagger>
        ))}
      </div>
    </Screen>
  );
}

/* 13 · Album cover: the presenter asks for 3 AI covers */
export function StepCover() {
  const [asked, setAsked] = useState(false);
  const ready = useBeat([900, 1400, 1900], asked);
  return (
    <div className="flex h-full flex-col">
      <Screen>
        <BackButton />
        <Title sub={`${album.title} · ${album.date}`}>Copertă</Title>
        <div className="grid grid-cols-2 gap-3">
          {covers.map((c, i) => {
            const show = i === 0 || ready >= i;
            const loading = i > 0 && asked && !show;
            return (
              <div key={c.src} className={i > 0 && !asked ? "opacity-0" : "animate-in fade-in duration-300"}>
                <div className="relative aspect-square overflow-hidden rounded-[14px] bg-raised">
                  {loading ? <div className="absolute inset-0 animate-pulse bg-line/40" /> : null}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.src} alt="" className={`h-full w-full object-cover transition-all duration-500 ${show ? "scale-100 opacity-100" : "scale-105 opacity-0"}`} />
                </div>
                <p className="mt-1.5 text-footnote text-muted">{c.label}</p>
              </div>
            );
          })}
        </div>
        {asked ? <p className="mt-4 text-footnote text-dim">Variantele făcute cu AI sunt marcate. Alegi tu.</p> : null}
      </Screen>
      <Bottom>
        <BigButton disabled={asked} onClick={() => setAsked(true)}>
          <Sparkles className="mr-2 size-4" /> {asked ? "Gata: 3 variante" : "Fă 3 variante cu AI"}
        </BigButton>
      </Bottom>
    </div>
  );
}

/* 14 · Editor: the presenter clicks the tabs */
export function StepEditor() {
  const [tab, setTab] = useState<number | null>(null);
  const [trimmed, setTrimmed] = useState(false);
  const [vertical, setVertical] = useState(false);
  const [text, setText] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (tab === 0) setTrimmed(true);
    if (tab === 1) setVertical(true);
    if (tab === 2) setText(true);
  }, [tab]);
  return (
    <div className="relative flex h-full flex-col">
      <Screen>
        <div className="flex items-center justify-between">
          <BackButton />
          <span className="mb-3 text-callout font-semibold">Editează clipul</span>
          <span className="w-6" />
        </div>
        <div className="mt-1 grid grid-cols-3 rounded-[12px] bg-card p-1 text-center text-footnote">
          {["Taie", "Încadrează 9:16", "Text"].map((t, i) => (
            <button key={t} type="button" onClick={() => setTab(i)} className={`rounded-[9px] py-2 transition-colors duration-200 ${i === tab ? "bg-raised font-semibold text-fg" : "text-dim"}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="mt-5 flex h-[380px] items-center justify-center">
          <div
            className="relative overflow-hidden rounded-[16px] bg-raised transition-all duration-700 ease-in-out"
            style={vertical ? { width: 214, height: 380 } : { width: 350, height: 197 }}
          >
            <AutoVideo src={editor.src} poster={editor.poster} className="h-full w-full object-cover" />
            <span
              className={`absolute inset-x-3 bottom-10 whitespace-pre-line text-center text-callout font-extrabold uppercase tracking-tight text-fg drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] transition-all duration-500 ${
                text ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
              }`}
            >
              {editor.text}
            </span>
          </div>
        </div>
        <div className="relative mt-5 h-12 rounded-[10px] bg-card">
          <div
            className="absolute inset-y-0 rounded-[10px] border-2 border-fg bg-raised transition-all duration-700"
            style={trimmed ? { left: "18%", right: "22%" } : { left: 0, right: 0 }}
          />
        </div>
        <div className="mt-2 flex justify-between text-caption text-dim">
          <span>Început</span>
          <span className="font-semibold text-fg">{trimmed ? "12 s" : "20 s"}</span>
          <span>Sfârșit</span>
        </div>
      </Screen>
      <Bottom>
        <BigButton onClick={() => setSaved(true)}>{saved ? "Salvat în bibliotecă" : "Exportă"}</BigButton>
      </Bottom>
    </div>
  );
}

/* 15 · Profile: connected accounts */
const ROWS = [
  { name: "TikTok", handle: `@${artist.handles.tiktok}` },
  { name: "Instagram", handle: `@${artist.handles.instagram}` },
  { name: "YouTube", handle: artist.handles.youtube },
  { name: "Spotify", handle: artist.name },
];

export function StepAccountsDone() {
  return (
    <Screen tab="profil">
      <Stagger i={0}>
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-[32px] font-bold tracking-title">{artist.name}</h1>
            <p className="text-callout text-muted">{artist.genre}</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={album.cover} alt="" className="size-16 rounded-full object-cover" />
        </div>
      </Stagger>
      <p className="mb-2 px-1 text-footnote text-dim">Conturi citite</p>
      <Card className="p-0">
        {ROWS.map((r, i) => (
          <Stagger key={r.name} i={1 + i}>
            <div className={`flex items-center justify-between px-4 py-3.5 ${i < ROWS.length - 1 ? "border-b border-line/40" : ""}`}>
              <div>
                <p className="text-callout font-medium">{r.name}</p>
                <p className="text-footnote text-dim">{r.handle}</p>
              </div>
              <span className="flex items-center gap-1.5 text-footnote text-muted">
                <span className="size-2 rounded-full bg-ok" /> Conectat
              </span>
            </div>
          </Stagger>
        ))}
      </Card>
      <Stagger i={6}>
        <p className="mb-2 mt-6 px-1 text-footnote text-dim">Publicare</p>
        <Card className="flex items-center justify-between">
          <div>
            <p className="text-callout font-medium">TikTok</p>
            <p className="text-footnote text-dim">Cont de test</p>
          </div>
          <span className="flex items-center gap-1.5 text-footnote text-muted">
            <span className="size-2 rounded-full bg-ok" /> Conectat
          </span>
        </Card>
        <p className="mt-3 px-1 text-footnote text-dim">Nu publicăm nimic fără aprobarea ta.</p>
      </Stagger>
    </Screen>
  );
}
