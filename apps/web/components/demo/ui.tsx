"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { BarChart3, CalendarDays, Check, ChevronLeft, Home, LayoutGrid, User } from "lucide-react";

/* ---------- Navigation: the presenter moves the pages ---------- */

/** Step numbers, 1-based, in demo order. */
export const S = {
  start: 1,
  accounts: 2,
  analysis: 3,
  profile: 4,
  today: 5,
  plan: 6,
  generating: 7,
  review: 8,
  post: 9,
  numbers: 10,
  calendar: 11,
  clips: 12,
  cover: 13,
  editor: 14,
  done: 15,
} as const;

type Nav = { next: () => void; back: () => void; goTo: (step: number) => void };
const noop = () => {};
export const NavContext = createContext<Nav>({ next: noop, back: noop, goTo: noop });
export const useNav = () => useContext(NavContext);

/* ---------- Timing, only for system work (analysis, plan, covers) ---------- */

export const PausedContext = createContext(false);

/** Milliseconds since `running` became true, frozen while paused. */
export function useElapsed(running = true): number {
  const paused = useContext(PausedContext);
  const [ms, setMs] = useState(0);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      if (!pausedRef.current) setMs((m) => m + (now - last));
      last = now;
    }, 50);
    return () => window.clearInterval(id);
  }, [running]);
  return ms;
}

/** How many of the given moments (ms) have passed since `running` became true. */
export function useBeat(moments: number[], running = true): number {
  const ms = useElapsed(running);
  return running ? moments.filter((t) => ms >= t).length : 0;
}

/* ---------- Building blocks, matching the app's design system ---------- */

export function Screen({ children, tab, scrollRef }: { children: ReactNode; tab?: TabId; scrollRef?: React.Ref<HTMLDivElement> }) {
  return (
    <div className="flex h-full flex-col bg-bg">
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 pb-6 pt-14 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      {tab ? <TabBar active={tab} /> : null}
    </div>
  );
}

export function BackButton({ to }: { to?: number }) {
  const nav = useNav();
  return (
    <button type="button" aria-label="Înapoi" onClick={() => (to ? nav.goTo(to) : nav.back())} className="-ml-1 mb-3 block transition-transform active:scale-90">
      <ChevronLeft className="size-7" />
    </button>
  );
}

export function Title({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-[32px] font-bold leading-tight tracking-title">{children}</h1>
      {sub ? <p className="mt-1.5 text-callout text-muted">{sub}</p> : null}
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="mb-2.5 text-title3 font-semibold tracking-sub">{title}</h2>
      {children}
    </section>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[20px] bg-card p-4 ${className}`}>{children}</div>;
}

export function Source({ children }: { children: ReactNode }) {
  return <p className="mt-1 text-caption text-dim">{children}</p>;
}

export function Tag({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-caption font-medium ${light ? "bg-fg text-bg" : "bg-raised text-muted"}`}>
      {children}
    </span>
  );
}

export function BigButton({ children, onClick, disabled = false, light = true }: { children: ReactNode; onClick?: () => void; disabled?: boolean; light?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex h-[52px] w-full items-center justify-center rounded-[14px] text-callout font-semibold transition-all duration-150 active:scale-[0.96] disabled:active:scale-100 ${
        disabled ? "bg-raised text-dim" : light ? "bg-fg text-bg" : "bg-raised text-fg"
      }`}
    >
      {children}
    </button>
  );
}

export function Bottom({ children }: { children: ReactNode }) {
  return <div className="px-5 pb-8 pt-3">{children}</div>;
}

/** A selectable row, like the app's option lists. */
export function Option({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between rounded-[16px] border px-4 py-3.5 text-left transition-all duration-200 active:scale-[0.98] ${
        on ? "border-fg bg-raised" : "border-line/40 bg-card"
      }`}
    >
      <span className="text-body">{label}</span>
      <span className={`flex size-6 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${on ? "border-fg bg-fg text-bg" : "border-line"}`}>
        {on ? <Check className="size-3.5 animate-in zoom-in-50 duration-200" strokeWidth={3} /> : null}
      </span>
    </button>
  );
}

/** A text field the presenter types into. The placeholder is the suggested answer. */
export function Field({
  value,
  onChange,
  placeholder,
  big = false,
  onEnter,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  big?: boolean;
  onEnter?: () => void;
}) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && onEnter) {
          e.preventDefault();
          onEnter();
        }
      }}
      placeholder={placeholder}
      spellCheck={false}
      autoComplete="off"
      className={`w-full rounded-[16px] border border-line/50 bg-card px-4 text-fg outline-none transition-colors placeholder:text-dim focus:border-fg ${big ? "py-4 text-body" : "py-3 text-callout"}`}
    />
  );
}

export function Mascot({ size = 72, playing = false }: { size?: number; playing?: boolean }) {
  return (
    <span className="relative inline-flex items-center justify-center" style={{ width: size, height: size * 1.19 }} aria-hidden="true">
      {playing ? (
        <>
          <span className="absolute inset-[-12%] animate-ping rounded-full border border-fg/25 [animation-duration:2.4s]" />
          <span className="absolute inset-[-28%] animate-ping rounded-full border border-fg/10 [animation-delay:0.6s] [animation-duration:2.4s]" />
        </>
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/mascot/speaker-line.png" alt="" className="relative h-full w-full object-contain" />
    </span>
  );
}

/** A list of steps that tick one by one. */
export function TickList({ items, done }: { items: string[]; done: number }) {
  return (
    <Card className="p-0">
      {items.map((t, i) => {
        const ok = i < done;
        const active = i === done;
        return (
          <div key={t} className="flex items-center gap-3 border-b border-line/40 px-4 py-3.5 last:border-0">
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                ok ? "border-fg bg-fg text-bg" : active ? "border-fg" : "border-line"
              }`}
            >
              {ok ? <Check className="size-3.5 animate-in zoom-in-50 duration-200" strokeWidth={3} /> : null}
            </span>
            <span className={`text-callout transition-colors duration-300 ${ok || active ? "text-fg" : "text-dim"}`}>{t}</span>
          </div>
        );
      })}
    </Card>
  );
}

/** Children appear one after another when the screen opens. */
export function Stagger({ children, i, className = "" }: { children: ReactNode; i: number; className?: string }) {
  return (
    <div className={`animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500 ${className}`} style={{ animationDelay: `${80 + i * 70}ms` }}>
      {children}
    </div>
  );
}

/* ---------- Tab bar: the tabs work ---------- */

export type TabId = "azi" | "calendar" | "unelte" | "cifre" | "profil";

const TABS: { id: TabId; label: string; Icon: typeof Home; step: number }[] = [
  { id: "azi", label: "Azi", Icon: Home, step: S.today },
  { id: "calendar", label: "Calendar", Icon: CalendarDays, step: S.calendar },
  { id: "unelte", label: "Unelte", Icon: LayoutGrid, step: S.clips },
  { id: "cifre", label: "Cifre", Icon: BarChart3, step: S.numbers },
  { id: "profil", label: "Profil", Icon: User, step: S.done },
];

export function TabBar({ active }: { active: TabId }) {
  const nav = useNav();
  return (
    <nav className="flex shrink-0 justify-around border-t border-line/50 bg-bg/95 px-2 pb-6 pt-2">
      {TABS.map(({ id, label, Icon, step }) => (
        <button
          key={id}
          type="button"
          onClick={() => id !== active && nav.goTo(step)}
          className={`flex w-16 flex-col items-center gap-1 text-[11px] transition-transform active:scale-90 ${id === active ? "font-semibold text-fg" : "text-dim"}`}
        >
          <Icon className="size-6" strokeWidth={id === active ? 2.2 : 1.6} />
          {label}
        </button>
      ))}
    </nav>
  );
}

/* ---------- Video that plays itself ---------- */

export function AutoVideo({ src, poster, className = "", play = true }: { src: string; poster?: string; className?: string; play?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const paused = useContext(PausedContext);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (play && !paused) void v.play().catch(() => {});
    else v.pause();
  }, [play, paused]);
  return <video ref={ref} src={src} poster={poster} muted loop playsInline preload="auto" className={className} />;
}
