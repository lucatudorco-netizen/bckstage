"use client";
import { useCallback } from "react";
import { useToast } from "@/components/app";

/**
 * Copies a link and confirms with a toast. Where the clipboard API isn't
 * available (plain http on a phone), it selects the text so the user can copy it.
 */
export function useCopyLink() {
  const toast = useToast();
  return useCallback(
    async (url: string, fallback?: HTMLInputElement | null) => {
      try {
        await navigator.clipboard.writeText(url);
        toast({ text: "Link copiat" });
      } catch {
        fallback?.focus();
        fallback?.select();
        toast({ text: "Copierea e blocată aici. Linkul e selectat, copiază-l manual." });
      }
    },
    [toast],
  );
}
