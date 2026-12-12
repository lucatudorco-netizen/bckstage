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
        toast({ text: "Link copied" });
      } catch {
        fallback?.focus();
        fallback?.select();
        toast({ text: "Copying is blocked here. The link is selected, so copy it by hand." });
      }
    },
    [toast],
  );
}
