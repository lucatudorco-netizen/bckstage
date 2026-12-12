"use client";
import { useCallback, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

const KEY = "bk:in-app-navs";

/** Counts navigations inside this tab, so Back knows whether there's an app page behind it. */
export function useNavTracker() {
  const path = usePathname();
  useEffect(() => {
    try {
      const seen = sessionStorage.getItem("bk:first-path");
      if (!seen) sessionStorage.setItem("bk:first-path", path);
      else sessionStorage.setItem(KEY, String(Number(sessionStorage.getItem(KEY) ?? "0") + 1));
    } catch {
      /* private mode: Back falls back to the fixed route */
    }
  }, [path]);
}

function hasInAppHistory() {
  try {
    return Number(sessionStorage.getItem(KEY) ?? "0") > 0 && window.history.length > 1;
  } catch {
    return false;
  }
}

/** Back that uses history when the previous page is ours, else goes to `fallback` (cold open from a push or a link). */
export function useSmartBack(fallback: string) {
  const router = useRouter();
  return useCallback(() => {
    if (hasInAppHistory()) router.back();
    else router.replace(fallback);
  }, [router, fallback]);
}
