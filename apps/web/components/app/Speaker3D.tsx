"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { Mascot } from "./Mascot";
import type { SpeakerPose, SpeakerScene } from "./speaker3d/scene";

type Speaker3DProps = { pose?: SpeakerPose; size?: number; className?: string };

type Phase = "loading" | "ready" | "failed";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

// Server and hydration render as "reduced" so nothing three-related renders before the client decides.
function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => true,
  );
}

/**
 * The speaker mascot as a live 3D line drawing. Same footprint as <Mascot>.
 * three.js is fetched lazily; the flat PNG shows while it loads, with reduced motion, or without WebGL.
 */
export function Speaker3D({ pose = "idle", size = 96, className }: Speaker3DProps) {
  const reducedMotion = usePrefersReducedMotion();
  const hostRef = useRef<HTMLSpanElement>(null);
  const sceneRef = useRef<SpeakerScene | null>(null);
  const poseRef = useRef(pose);
  const [phase, setPhase] = useState<Phase>("loading");
  const [flatGone, setFlatGone] = useState(false);

  const use3D = !reducedMotion && phase !== "failed";
  const showFlat = !use3D || !flatGone;

  useEffect(() => {
    poseRef.current = pose;
    sceneRef.current?.setPose(pose);
  }, [pose]);

  useEffect(() => {
    const host = hostRef.current;
    if (!use3D || !host) return;
    let cancelled = false;
    let onScreen = true;
    let observer: IntersectionObserver | null = null;

    const sync = () => sceneRef.current?.setRunning(onScreen && document.visibilityState === "visible");
    const fail = () => {
      if (!cancelled) setPhase("failed");
    };

    import("./speaker3d/scene")
      .then(({ mountSpeaker }) => {
        if (cancelled) return;
        sceneRef.current = mountSpeaker(host, {
          pose: poseRef.current,
          onReady: () => {
            if (!cancelled) setPhase("ready");
          },
          onFail: fail,
        });
        observer = new IntersectionObserver(([entry]) => {
          onScreen = entry?.isIntersecting ?? true;
          sync();
        });
        observer.observe(host);
        document.addEventListener("visibilitychange", sync);
        sync();
      })
      .catch(fail);

    return () => {
      cancelled = true;
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      sceneRef.current?.dispose();
      sceneRef.current = null;
      setPhase((current) => (current === "failed" ? current : "loading"));
      setFlatGone(false);
    };
  }, [use3D]);

  const ready = use3D && phase === "ready";

  return (
    <span className={cn("relative inline-flex", className)} style={{ width: size, height: size * 1.19 }} aria-hidden="true">
      {use3D ? (
        <span ref={hostRef} className={cn("absolute inset-0 transition-opacity duration-500 ease-out", ready ? "opacity-100" : "opacity-0")} />
      ) : null}
      {showFlat ? (
        <span
          className={cn("absolute inset-0 inline-flex transition-opacity duration-500 ease-out", ready ? "opacity-0" : "opacity-100")}
          onTransitionEnd={(event) => {
            if (ready && event.target === event.currentTarget) setFlatGone(true);
          }}
        >
          <Mascot pose={pose} size={size} />
        </span>
      ) : null}
    </span>
  );
}
