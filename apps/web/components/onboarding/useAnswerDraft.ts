"use client";
import { useCallback, useEffect, useState } from "react";
import { emptyDraft, type Draft } from "./questions";

const KEY = "backstage.onboarding.answers";

/**
 * The questions draft, kept in sessionStorage so back/forward and a reload don't lose answers.
 * `ready` is false until the stored draft has been read (avoids a flash of the first question).
 */
export function useAnswerDraft() {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) setDraft({ ...emptyDraft, ...(JSON.parse(raw) as Partial<Draft>) });
    } catch {
      // Private mode or a corrupt value: start empty.
    }
    setReady(true);
  }, []);

  const update = useCallback((patch: Partial<Draft>) => {
    setDraft((d) => {
      const next = { ...d, ...patch };
      try {
        sessionStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // Storage full or blocked: the draft still lives in memory.
      }
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      // Nothing to clear.
    }
  }, []);

  return { draft, update, clear, ready };
}
