"use client";

import { useCallback, useEffect, useMemo, useState, type ComponentType } from "react";
import { allMedia } from "./data";
import { NavContext, PausedContext } from "./ui";
import { StepAccounts, StepAnalysis, StepGenerating, StepNewPlan, StepProfile, StepStart, StepToday } from "./steps-start";
import { StepAccountsDone, StepCalendar, StepClips, StepCover, StepEditor, StepNumbers, StepPost, StepReview } from "./steps-plan";

const STEPS: { title: string; Screen: ComponentType }[] = [
  { title: "Start", Screen: StepStart },
  { title: "Conturi", Screen: StepAccounts },
  { title: "Analiza", Screen: StepAnalysis },
  { title: "Profilul", Screen: StepProfile },
  { title: "Azi", Screen: StepToday },
  { title: "Plan nou", Screen: StepNewPlan },
  { title: "Planul se face", Screen: StepGenerating },
  { title: "Ideile", Screen: StepReview },
  { title: "Postarea de azi", Screen: StepPost },
  { title: "Cifrele", Screen: StepNumbers },
  { title: "Calendar", Screen: StepCalendar },
  { title: "Clipuri", Screen: StepClips },
  { title: "Copertă", Screen: StepCover },
  { title: "Editor", Screen: StepEditor },
  { title: "Conturi conectate", Screen: StepAccountsDone },
];

/** How a page comes in: from the right going forward, from the left going back, zooming in for a tab jump. */
const ENTER = {
  next: "slide-in-from-right-12",
  back: "slide-in-from-left-12",
  jump: "zoom-in-95",
} as const;

const FRAME_W = 390;
const FRAME_H = 844;

/** Loads every image and video once, so no step waits on the network. */
function preload() {
  for (const src of allMedia.images) {
    const img = new Image();
    img.src = src;
  }
  for (const src of allMedia.videos) {
    const v = document.createElement("video");
    v.preload = "auto";
    v.muted = true;
    v.src = src;
    v.load();
  }
}

function useFrameScale() {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerHeight - 90) / FRAME_H, (window.innerWidth - 40) / FRAME_W));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return scale;
}

export function DemoPlayer() {
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [motion, setMotion] = useState<"next" | "back" | "jump">("next");
  const scale = useFrameScale();

  useEffect(preload, []);

  // /demo?step=8 opens straight at step 8 (rehearsal and screenshots).
  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("step"));
    if (Number.isInteger(n) && n >= 1 && n <= STEPS.length) {
      setIndex(n - 1);
      setStarted(true);
    }
  }, []);

  const go = useCallback((delta: number) => {
    setPaused(false);
    setMotion(delta > 0 ? "next" : "back");
    setIndex((i) => Math.max(0, Math.min(STEPS.length - 1, i + delta)));
  }, []);

  const nav = useMemo(
    () => ({
      next: () => go(1),
      back: () => go(-1),
      goTo: (step: number) => {
        setPaused(false);
        setMotion("jump");
        setIndex(Math.max(0, Math.min(STEPS.length - 1, step - 1)));
      },
    }),
    [go],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Typing in a field is the presenter's: keys go to the field, not to the player.
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) {
        if (e.key === "Escape") t.blur();
        return;
      }
      // A button clicked a moment ago keeps focus: Space must move the page, not click it again.
      if (t && t.tagName === "BUTTON") t.blur();
      if (!started) {
        if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
          e.preventDefault();
          setStarted(true);
        }
        return;
      }
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
      } else if (e.key === "p" || e.key === "P") {
        setPaused((p) => !p);
      } else if (e.key === "Escape") {
        setStarted(false);
        setIndex(0);
        setPaused(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, go]);

  if (!started) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-black px-6 text-center">
        <h1 className="text-[44px] font-bold tracking-title">Backstage</h1>
        <p className="mt-2 text-title3 text-muted">Demo cu 6teenmolly</p>
        <button
          type="button"
          onClick={() => setStarted(true)}
          className="mt-10 h-[56px] rounded-[16px] bg-fg px-10 text-callout font-semibold text-bg transition-transform active:scale-[0.96]"
        >
          Pornește demo
        </button>
        <p className="mt-6 text-footnote text-dim">→ înainte · ← înapoi · P pauză · Esc ieșire</p>
      </main>
    );
  }

  const step = STEPS[index]!;
  const Current = step.Screen;
  return (
    <main className="flex h-dvh flex-col items-center justify-center overflow-hidden bg-black">
      <div style={{ width: FRAME_W * scale, height: FRAME_H * scale }}>
        <div
          className="relative origin-top-left overflow-hidden rounded-[54px] border-[10px] border-[#1c1c1e] bg-bg shadow-[0_0_0_2px_#2c2c2e]"
          style={{ width: FRAME_W, height: FRAME_H, transform: `scale(${scale})` }}
        >
          <div className="absolute left-1/2 top-3 z-20 h-[30px] w-[110px] -translate-x-1/2 rounded-full bg-black" />
          <NavContext.Provider value={nav}>
            <PausedContext.Provider value={paused}>
              <div key={index} className={`h-full animate-in fade-in duration-[450ms] ease-out ${ENTER[motion]}`}>
                <Current />
              </div>
            </PausedContext.Provider>
          </NavContext.Provider>
        </div>
      </div>
      <div className="mt-4 flex w-[390px] max-w-full items-center justify-between px-2 text-footnote text-dim">
        <button type="button" onClick={() => go(-1)} disabled={index === 0} className="px-2 py-1 disabled:opacity-30">
          Înapoi
        </button>
        <span>
          {index + 1} / {STEPS.length} · {step.title}
          {paused ? " · pauză" : ""}
        </span>
        <button type="button" onClick={() => go(1)} disabled={index === STEPS.length - 1} className="px-2 py-1 text-fg disabled:opacity-30">
          Înainte
        </button>
      </div>
    </main>
  );
}
