"use client";
import { useCallback, useEffect, useState } from "react";
import { enablePush, getPushState } from "@/lib/push";

export type PushPermission = "default" | "granted" | "denied" | "unsupported" | "unavailable";

type PwaEnv = {
  /** Running from the Home Screen icon (display-mode: standalone). */
  standalone: boolean;
  /** iPhone or iPad Safari, where push needs the installed app (iOS 16.4+). */
  ios: boolean;
  permission: PushPermission;
};

/** Where the app is running and what the browser allows. `null` until read on the client. */
export function usePwaEnv() {
  const [env, setEnv] = useState<PwaEnv | null>(null);

  useEffect(() => {
    const read = (): PwaEnv => ({
      standalone: isStandalone(),
      ios: isIos(),
      permission: readPermission(),
    });
    setEnv(read());
    // "granted" alone isn't enough: only a saved push subscription counts as on.
    void getPushState().then((state) => {
      if (state === "default" && readPermission() === "granted") setEnv((e) => (e ? { ...e, permission: "default" } : e));
    });
    const mq = window.matchMedia("(display-mode: standalone)");
    const onChange = () => setEnv(read());
    mq.addEventListener("change", onChange);
    document.addEventListener("visibilitychange", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
      document.removeEventListener("visibilitychange", onChange);
    };
  }, []);

  /** Asks permission, subscribes this device and saves it on the server (lib/push.ts). */
  const requestPermission = useCallback(async () => {
    if (readPermission() === "unsupported") return;
    const state = await enablePush();
    const permission: PushPermission =
      state === "subscribed" ? "granted" : state === "denied" ? "denied" : state === "unavailable" ? "unavailable" : state === "unsupported" || state === "needs-install" ? "unsupported" : "default";
    setEnv((e) => (e ? { ...e, permission } : e));
  }, []);

  return { env, requestPermission };
}

function isStandalone() {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

function isIos() {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac; touch points give it away.
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

function readPermission(): PushPermission {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/**
 * Android/Chrome install prompt. The browser fires `beforeinstallprompt` once per
 * page load, so this only catches it when the screen is open at that moment.
 */
export function useInstallPrompt() {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!event) return;
    await event.prompt();
    const { outcome } = await event.userChoice;
    if (outcome === "accepted") setInstalled(true);
    setEvent(null);
  }, [event]);

  return { canInstall: event !== null, installed, install };
}
