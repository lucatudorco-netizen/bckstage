"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/app";
import { api } from "@/lib/api-client";
import { shortDate } from "@/lib/format";
import { keys } from "@/lib/queries";
import { addDays, todayIso } from "./dates";

const UNDO_MS = 5200;

export function useMoveToTomorrow() {
  const qc = useQueryClient();
  const toast = useToast();
  const queue = useRef(new Map<string, { date: string; timer: ReturnType<typeof setTimeout> }>());
  const [moved, setMoved] = useState<Record<string, string>>({});

  const forget = useCallback((id: string) => {
    setMoved((cur) => {
      const next = { ...cur };
      delete next[id];
      return next;
    });
  }, []);

  const send = useCallback(
    async (id: string) => {
      const pending = queue.current.get(id);
      if (!pending) return;
      clearTimeout(pending.timer);
      queue.current.delete(id);
      try {
        await api.reschedule(id, pending.date);
        await Promise.all([["calendar"], keys.home, keys.plannedPost(id)].map((queryKey) => qc.invalidateQueries({ queryKey })));
      } catch (e) {
        toast({ text: e instanceof Error ? e.message : "Nu am putut muta postarea. Încearcă din nou." });
      } finally {
        forget(id);
      }
    },
    [forget, qc, toast],
  );

  const move = useCallback(
    (id: string) => {
      const date = addDays(todayIso(), 1);
      clearTimeout(queue.current.get(id)?.timer);
      queue.current.set(id, { date, timer: setTimeout(() => void send(id), UNDO_MS) });
      setMoved((cur) => ({ ...cur, [id]: date }));
      toast({
        text: `Mutată pe mâine, ${shortDate(date)}`,
        action: {
          label: "Anulează",
          onClick: () => {
            clearTimeout(queue.current.get(id)?.timer);
            queue.current.delete(id);
            forget(id);
          },
        },
      });
    },
    [forget, send, toast],
  );

  useEffect(() => {
    const pending = queue.current;
    const flush = () => {
      for (const id of [...pending.keys()]) void send(id);
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [send]);

  return { moved, move };
}
