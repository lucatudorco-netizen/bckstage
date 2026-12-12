"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** How far (px) or how fast (px/ms) a drag must go to count as a decision. */
const DISTANCE = 110;
const VELOCITY = 0.6;
/** Movement before a press becomes a drag, so taps on "More" still work. */
const SLOP = 8;
export const FLY_MS = 240;

export type SwipeDir = "left" | "right";

type Drag = { id: number; x0: number; y0: number; t0: number; active: boolean };

/** Respects the OS "reduce motion" setting. */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduced;
}

/**
 * Pointer-driven swipe for one card: the card follows the finger, tilts, and on release either
 * flies out (right = accept, left = reject) or springs back. `fly(dir)` runs the same exit from a button.
 */
export function useSwipe(onSwipe: (dir: SwipeDir) => void) {
  const reduced = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [exit, setExit] = useState<SwipeDir | null>(null);
  const drag = useRef<Drag | null>(null);

  const fly = useCallback(
    (dir: SwipeDir) => {
      if (exit) return;
      setExit(dir);
      setDragging(false);
      window.setTimeout(() => onSwipe(dir), reduced ? 0 : FLY_MS);
    },
    [exit, onSwipe, reduced],
  );

  const reset = useCallback(() => {
    setExit(null);
    setOffset({ x: 0, y: 0 });
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    if (exit || (e.pointerType === "mouse" && e.button !== 0)) return;
    if ((e.target as HTMLElement).closest("button, a")) return;
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), active: false };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const x = e.clientX - d.x0;
    const y = e.clientY - d.y0;
    if (!d.active) {
      if (Math.hypot(x, y) < SLOP) return;
      d.active = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setDragging(true);
    }
    setOffset({ x, y: y * 0.25 });
  };

  const onPointerEnd = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId || !d.active) return;
    const x = e.clientX - d.x0;
    const v = Math.abs(x) / Math.max(1, performance.now() - d.t0);
    setDragging(false);
    if (Math.abs(x) > DISTANCE || (Math.abs(x) > 40 && v > VELOCITY)) fly(x > 0 ? "right" : "left");
    else setOffset({ x: 0, y: 0 });
  };

  const x = exit ? (exit === "right" ? 1 : -1) * 520 : offset.x;
  const y = offset.y;
  const rotate = reduced ? 0 : x / 18;
  const style: React.CSSProperties = reduced
    ? { opacity: exit ? 0 : 1, transition: "opacity 120ms linear", transform: dragging ? `translateX(${offset.x}px)` : undefined }
    : {
        transform: `translate3d(${x}px, ${y}px, 0) rotate(${rotate}deg)`,
        transition: dragging ? "none" : `transform ${exit ? FLY_MS : 320}ms cubic-bezier(0.2, 0.8, 0.2, 1), translate 300ms ease, scale 300ms ease, opacity 300ms ease`,
      };

  /** -1 (reject) … 1 (accept): how close the drag is to a decision, for the stamp. */
  const lean = exit ? (exit === "right" ? 1 : -1) : Math.max(-1, Math.min(1, offset.x / DISTANCE));

  return {
    style,
    lean,
    fly,
    reset,
    handlers: { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd },
  };
}
