"use client";
import { useCallback, useEffect, useState } from "react";
import { emptyDraft, type Draft } from "./questions";

const KEY = "backstage.onboarding.answers";

export function useAnswerDraft() {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) setDraft({ ...emptyDraft, ...(JSON.parse(raw) as Partial<Draft>) });
    } catch {
    }
    setReady(true);
  }, []);

  const update = useCallback((patch: Partial<Draft>) => {
    setDraft((d) => {
      const next = { ...d, ...patch };
      try {
        sessionStorage.setItem(KEY, JSON.stringify(next));
      } catch {
      }
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
    }
  }, []);

  return { draft, update, clear, ready };
}
