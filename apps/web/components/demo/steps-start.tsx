"use client";

import { useState } from "react";
import { CalendarPlus, Check, ChevronRight, Lock } from "lucide-react";
import { album, artist, ideas, profile, questions, stats, tip, todayPost } from "./data";
import {
  BigButton,
  Bottom,
  Card,
  Field,
  Mascot,
  Option,
  S,
  Screen,
  Section,
  Source,
  Stagger,
  Tag,
  TickList,
  Title,
  useBeat,
  useNav,
} from "./ui";

/* 1 · Start */
export function StepStart() {
  const nav = useNav();
  return (
    <div className="flex h-full flex-col bg-bg">
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <div className="animate-in fade-in zoom-in-90 fill-mode-both duration-700">
          <Mascot size={110} playing />
        </div>
        <div className="mt-10 animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-700 [animation-delay:350ms]">
          <h1 className="text-[40px] font-bold tracking-title">Backstage</h1>
          <p className="mt-2 text-title3 text-muted">Managerul tău de marketing.</p>
        </div>
      </div>
      <Bottom>
        <BigButton onClick={nav.next}>Începe</BigButton>
      </Bottom>
    </div>
  );
}

/* 2 · Accounts, then the 5 questions. The presenter types and clicks. */
const ACCOUNTS = [
  { name: "TikTok", placeholder: artist.handles.tiktok },
  { name: "Instagram", placeholder: artist.handles.instagram },
  { name: "YouTube", placeholder: artist.handles.youtube },
  { name: "Spotify", placeholder: artist.handles.spotify },
];

function Progress({ total, at }: { total: number; at: number }) {
  return (
    <div className="mb-8 flex gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-raised">
          <span className="block h-full bg-fg transition-all duration-500" style={{ width: i <= at ? "100%" : "0%" }} />
        </span>
      ))}
    </div>
  );
}

export function StepAccounts() {
  const nav = useNav();
  const [page, setPage] = useState(-1); // -1 = accounts, 0..4 = questions
  const [handles, setHandles] = useState<string[]>(["", "", "", ""]);
  const [texts, setTexts] = useState<Record<number, string>>({});
  const [choice, setChoice] = useState<Record<number, string[]>>({});

  if (page === -1) {
    return (
      <div className="flex h-full flex-col">
        <Screen>
          <Title sub="Ca să vedem ce postezi și ce îți merge.">Conectează-ți conturile</Title>
          <Card className="space-y-3">
            {ACCOUNTS.map((a, i) => (
              <Stagger key={a.name} i={i}>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-callout font-medium">{a.name}</span>
                  {handles[i] ? <Check className="size-4 text-ok animate-in zoom-in-50 duration-200" strokeWidth={3} /> : null}
                </div>
                <Field
                  value={handles[i] ?? ""}
                  placeholder={a.placeholder}
                  onChange={(v) => setHandles((h) => h.map((x, j) => (j === i ? v : x)))}
                />
              </Stagger>
            ))}
          </Card>
          <p className="mt-3 flex gap-2 px-1 text-footnote text-dim">
            <Lock className="mt-0.5 size-3.5 shrink-0" /> Citim doar ce e public. Nu postăm nimic fără tine.
          </p>
        </Screen>
        <Bottom>
          <BigButton onClick={() => setPage(0)}>Continuă</BigButton>
        </Bottom>
      </div>
    );
  }

  const q = questions[page]!;
  const picked = choice[page] ?? [];
  const last = page === questions.length - 1;
  const advance = () => (last ? nav.next() : setPage(page + 1));
  // A click on an option selects it and, a moment later, moves to the next question.
  const pickOption = (o: string) => {
    if (picked.length) return;
    setChoice((c) => ({ ...c, [page]: [o] }));
    window.setTimeout(advance, 380);
  };
  return (
    <div className="flex h-full flex-col">
      <Screen>
        <Progress total={questions.length} at={page} />
        <div key={page} className="animate-in fade-in slide-in-from-right-6 duration-300">
          <p className="text-footnote text-dim">Întrebarea {page + 1} din 5</p>
          <h1 className="mb-6 mt-2 text-title1 font-bold tracking-title">{q.q}</h1>
          {q.kind === "text" ? (
            <Field big value={texts[page] ?? ""} placeholder={q.placeholder} onChange={(v) => setTexts((t) => ({ ...t, [page]: v }))} onEnter={advance} />
          ) : (
            <div className="space-y-2.5">
              {q.options.map((o) => (
                <Option key={o} label={o} on={picked.includes(o)} onClick={() => pickOption(o)} />
              ))}
            </div>
          )}
        </div>
      </Screen>
      {q.kind === "text" ? (
        <Bottom>
          <BigButton onClick={advance}>{last ? "Gata" : "Continuă"}</BigButton>
        </Bottom>
      ) : null}
    </div>
  );
}

/* 3 · Analysis (system work: it ticks on its own, then waits) */
const ANALYSIS = ["Citim postările tale", "Numărăm vizualizările", "Vedem ce îți merge", "Scriem profilul tău"];

export function StepAnalysis() {
  const nav = useNav();
  const done = useBeat([700, 1400, 2100, 2800]);
  return (
    <div className="flex h-full flex-col">
      <Screen>
        <div className="flex flex-col items-center pt-6 text-center">
          <Mascot size={96} playing={done < 4} />
          <h1 key={done < 4 ? "a" : "b"} className="mt-8 animate-in fade-in duration-300 text-title1 font-bold tracking-title">
            {done < 4 ? "Te cunoaștem" : "Gata"}
          </h1>
          <p className="mt-1.5 text-callout text-muted">TikTok, Instagram, YouTube și Spotify</p>
        </div>
        <div className="mt-8">
          <TickList items={ANALYSIS} done={done} />
        </div>
        <p className={`mt-4 text-center text-footnote text-dim transition-opacity duration-500 ${done >= 4 ? "opacity-100" : "opacity-0"}`}>
          Am citit {profile.totalPosts} de postări.
        </p>
      </Screen>
      <Bottom>
        <BigButton disabled={done < 4} onClick={nav.next}>
          Vezi profilul
        </BigButton>
      </Bottom>
    </div>
  );
}

/* 4 · Profile (the presenter scrolls) */
export function StepProfile() {
  const nav = useNav();
  const max = Math.max(...profile.formats.map((f) => f.count));
  return (
    <div className="flex h-full flex-col">
      <Screen>
        <Stagger i={0}>
          <Title sub="Scris din postările tale.">Profilul tău</Title>
        </Stagger>
        <Stagger i={1}>
          <Card>
            <p className="text-title2 font-bold">{artist.name}</p>
            <p className="text-footnote text-dim">{artist.genre}</p>
            <p className="mt-3 text-callout leading-relaxed">{profile.who}</p>
          </Card>
        </Stagger>

        <Stagger i={2}>
          <Section title="Ce postezi">
            <Card className="space-y-3.5">
              {profile.formats.map((f, i) => (
                <div key={f.name}>
                  <div className="flex justify-between text-callout">
                    <span>{f.name}</span>
                    <span className="font-semibold">{f.count}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-raised">
                    <div
                      className="h-full origin-left animate-in slide-in-from-left-full fill-mode-both rounded-full bg-fg duration-700"
                      style={{ width: `${(f.count / max) * 100}%`, animationDelay: `${300 + i * 120}ms` }}
                    />
                  </div>
                </div>
              ))}
            </Card>
            <Source>Din cele {profile.totalPosts} de postări ale tale · 12 dec</Source>
          </Section>
        </Stagger>

        <Section title="Cele mai bune postări">
          <div className="grid grid-cols-3 gap-2">
            {profile.best.map((p) => (
              <div key={p.thumb}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumb} alt="" className="aspect-[3/4] w-full rounded-[12px] bg-raised object-cover" />
                <p className="mt-1.5 text-callout font-semibold">{p.views}</p>
                <p className="text-caption text-dim">{p.source}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Nu faci niciodată">
          <Card className="p-0">
            {profile.never.map((n) => (
              <div key={n} className="flex items-center justify-between border-b border-line/40 px-4 py-3.5 last:border-0">
                <span className="text-callout">{n}</span>
                <Tag>Ai spus tu</Tag>
              </div>
            ))}
          </Card>
          <Source>Nu-ți propunem niciodată așa ceva.</Source>
        </Section>
      </Screen>
      <Bottom>
        <BigButton onClick={nav.next}>Mergi la Azi</BigButton>
      </Bottom>
    </div>
  );
}

/* 5 · Today */
export function StepToday() {
  const nav = useNav();
  return (
    <Screen tab="azi">
      <Stagger i={0}>
        <p className="text-footnote text-dim">Sâmbătă, 12 decembrie</p>
        <h1 className="mb-4 text-[32px] font-bold tracking-title">Azi</h1>
      </Stagger>
      <Stagger i={1}>
        <div className="mb-4 flex items-center gap-3">
          <Mascot size={36} />
          <p className="text-callout">{tip}</p>
        </div>
      </Stagger>
      <Stagger i={2}>
        <Card>
          <div className="flex justify-between text-footnote">
            <span className="font-semibold">{todayPost.when}</span>
            <span className="text-dim">{todayPost.platforms}</span>
          </div>
          <p className="mt-2 text-title2 font-bold tracking-sub">{todayPost.title}</p>
          <p className="mt-1.5 text-callout text-muted">{todayPost.why}</p>
          <div className="mt-4">
            <BigButton onClick={() => nav.goTo(S.post)}>Vezi și publică</BigButton>
          </div>
        </Card>
      </Stagger>
      <Stagger i={3}>
        <button type="button" onClick={nav.next} className="mt-3 flex w-full items-center gap-3 rounded-[20px] bg-card p-4 text-left transition-transform active:scale-[0.98]">
          <span className="flex size-10 items-center justify-center rounded-[12px] bg-raised">
            <CalendarPlus className="size-5" />
          </span>
          <span className="flex-1">
            <span className="block text-callout font-semibold">Plan nou</span>
            <span className="block text-footnote text-dim">Pentru o lansare, un concert sau un obiectiv</span>
          </span>
          <ChevronRight className="size-5 text-dim" />
        </button>
      </Stagger>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {stats.map((s, i) => (
          <Stagger key={s.label} i={4 + i} className={i === 2 ? "col-span-2" : ""}>
            <Card>
              <p className="text-footnote text-muted">{s.label}</p>
              <p className="mt-1 text-[30px] font-bold tracking-title">{s.value}</p>
              <Source>{s.source}</Source>
            </Card>
          </Stagger>
        ))}
      </div>
    </Screen>
  );
}

/* 6 · New plan wizard + the manager's question */
const OPTIONS_1 = ["Lansare", "Mereu activ", "Concert", "Un obiectiv"];
const OPTIONS_2 = ["Single", "EP", "Album"];

export function StepNewPlan() {
  const nav = useNav();
  const [page, setPage] = useState(0);
  const [kind, setKind] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [sheet, setSheet] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const yes = `Da: ${album.single}, ${album.singleDate}`;

  // On the two option pages a click selects and moves on; no Continue needed.
  const choose = (set: (v: string) => void, o: string) => {
    set(o);
    const target = page + 1; // a fast double click lands on the same page, never skips one
    window.setTimeout(() => setPage(target), 380);
  };

  const pick = (a: string) => {
    setAnswer(a);
    window.setTimeout(nav.next, 450);
  };

  return (
    <div className="relative flex h-full flex-col">
      <Screen>
        <Progress total={4} at={page} />
        <div key={page} className="animate-in fade-in slide-in-from-right-6 duration-300">
          {page === 0 ? (
            <>
              <h1 className="mb-5 text-title1 font-bold tracking-title">Pentru ce e planul?</h1>
              <div className="space-y-2.5">
                {OPTIONS_1.map((o) => (
                  <Option key={o} label={o} on={kind === o} onClick={() => kind === null && choose(setKind, o)} />
                ))}
              </div>
            </>
          ) : page === 1 ? (
            <>
              <h1 className="mb-5 text-title1 font-bold tracking-title">Ce lansezi?</h1>
              <div className="space-y-2.5">
                {OPTIONS_2.map((o) => (
                  <Option key={o} label={o} on={type === o} onClick={() => type === null && choose(setType, o)} />
                ))}
              </div>
            </>
          ) : page === 2 ? (
            <>
              <h1 className="mb-5 text-title1 font-bold tracking-title">Cum se numește?</h1>
              <Field big value={name} placeholder={album.title} onChange={setName} onEnter={() => setPage(3)} />
            </>
          ) : (
            <>
              <h1 className="mb-5 text-title1 font-bold tracking-title">Când iese?</h1>
              <Card className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={album.cover} alt="" className="size-20 rounded-[12px] object-cover" />
                <div>
                  <p className="text-title3 font-semibold">{name || album.title}</p>
                  <p className="text-callout text-muted">Album · {album.date}</p>
                </div>
              </Card>
              <p className="mt-4 text-footnote text-dim">Punem în calendar tot ce trebuie făcut până atunci.</p>
            </>
          )}
        </div>
      </Screen>
      {page >= 2 ? (
        <Bottom>
          <BigButton onClick={() => (page < 3 ? setPage(page + 1) : setSheet(true))}>{page === 3 ? "Fă-mi planul" : "Continuă"}</BigButton>
        </Bottom>
      ) : null}

      {/* The manager's question */}
      <div className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${sheet ? "opacity-100" : "pointer-events-none opacity-0"}`} />
      <div
        className={`absolute inset-x-0 bottom-0 rounded-t-[28px] bg-raised px-5 pb-10 pt-6 transition-transform duration-500 ease-out ${
          sheet ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-line" />
        <div className="flex items-center gap-3">
          <Mascot size={36} />
          <p className="text-footnote text-muted">O întrebare, ca planul să fie bun</p>
        </div>
        <p className="mt-4 text-title2 font-bold tracking-sub">Scoți un single înainte de album?</p>
        <div className="mt-5 space-y-2.5">
          <Option label="Nu" on={answer === "Nu"} onClick={() => pick("Nu")} />
          <Option label={yes} on={answer === yes} onClick={() => pick(yes)} />
        </div>
      </div>
    </div>
  );
}

/* 7 · The plan is being made (system work), then the presenter opens the ideas */
const PLAN_STEPS = ["Citim profilul tău", "Alegem idei din postările tale", "Le punem în calendar", "Verificăm că ți se potrivesc"];

export function StepGenerating() {
  const nav = useNav();
  const done = useBeat([700, 1400, 2100, 2800]);
  return (
    <div className="flex h-full flex-col">
      <Screen>
        <div className="flex flex-col items-center pt-6 text-center">
          <Mascot size={96} playing={done < 4} />
          <h1 key={done < 4 ? "a" : "b"} className="mt-8 animate-in fade-in duration-300 text-title1 font-bold tracking-title">
            {done < 4 ? "Îți facem planul" : "Planul e gata"}
          </h1>
          <p className="mt-1.5 text-callout text-muted">
            {album.title} · {album.date}
          </p>
        </div>
        <div className="mt-8">
          <TickList items={PLAN_STEPS} done={done} />
        </div>
        <p className={`mt-4 text-center text-callout font-semibold transition-opacity duration-500 ${done >= 4 ? "opacity-100" : "opacity-0"}`}>
          {ideas.length} idei, din postările tale.
        </p>
      </Screen>
      <Bottom>
        <BigButton disabled={done < 4} onClick={nav.next}>
          Vezi ideile
        </BigButton>
      </Bottom>
    </div>
  );
}
