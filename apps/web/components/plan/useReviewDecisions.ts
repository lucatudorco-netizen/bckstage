"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { DecisionRequest } from "@bckstage/core/contracts";
import { useToast } from "@/components/app/Toast";
import { api } from "@/lib/api-client";
import { keys } from "@/lib/queries";

/**
 * Slightly longer than the toast (5 s), so Undo can never race the request.
 * The API has no way to take a decision back, so we hold it locally and only
 * send it once the undo window has passed (or the artist leaves the screen).
 */
const UNDO_MS = 5200;

type Pending = { body: DecisionRequest; timer: ReturnType<typeof setTimeout> };

export function useReviewDecisions(timelineId: string) {
  const qc = useQueryClient();
  const toast = useToast();
  const [local, setLocal] = useState<Record<string, DecisionRequest>>({});
  const queue = useRef(new Map<string, Pending>());
  const [unsent, setUnsent] = useState(0);

  const forget = useCallback((ids: string[]) => {
    setLocal((cur) => {
      const next = { ...cur };
      for (const id of ids) delete next[id];
      return next;
    });
  }, []);

  const send = useCallback(
    async (ids: string[]) => {
      const batch = ids.flatMap((id) => {
        const p = queue.current.get(id);
        if (!p) return [];
        clearTimeout(p.timer);
        queue.current.delete(id);
        return [{ id, body: p.body }];
      });
      setUnsent(queue.current.size);
      if (!batch.length) return;
      const results = await Promise.allSettled(batch.map(({ id, body }) => api.decide(id, body)));
      const failed = batch.filter((_, i) => results[i]!.status === "rejected");
      if (failed.length) {
        forget(failed.map((f) => f.id));
        const first = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
        toast({ text: first?.reason instanceof Error ? first.reason.message : "Nu s-a salvat. Încearcă din nou." });
      }
      await Promise.all([keys.timeline(timelineId), keys.home, keys.profile, ["calendar"]].map((queryKey) => qc.invalidateQueries({ queryKey })));
    },
    [forget, qc, timelineId, toast],
  );

  /** Decide one or more posts now; returns an undo that works until the request goes out. */
  const decide = useCallback(
    (ids: string[], body: DecisionRequest) => {
      setLocal((cur) => ({ ...cur, ...Object.fromEntries(ids.map((id) => [id, body])) }));
      for (const id of ids) clearTimeout(queue.current.get(id)?.timer);
      const timer = setTimeout(() => void send(ids), UNDO_MS);
      for (const id of ids) queue.current.set(id, { body, timer });
      setUnsent(queue.current.size);
      return () => {
        for (const id of ids) {
          const p = queue.current.get(id);
          if (p) clearTimeout(p.timer);
          queue.current.delete(id);
        }
        setUnsent(queue.current.size);
        forget(ids);
      };
    },
    [forget, send],
  );

  const flush = useCallback(() => send([...queue.current.keys()]), [send]);

  // Leaving the screen sends what's still waiting, so no decision is lost.
  useEffect(() => {
    const onHide = () => void flush();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      void flush();
    };
  }, [flush]);

  return { local, decide, flush, unsent };
}
