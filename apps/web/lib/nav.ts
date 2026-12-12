"use client";
import { useCallback, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

const KEY = "bk:in-app-navs";

export function useNavTracker() {
  const path = usePathname();
  useEffect(() => {
    try {
      const seen = sessionStorage.getItem("bk:first-path");
      if (!seen) sessionStorage.setItem("bk:first-path", path);
      else sessionStorage.setItem(KEY, String(Number(sessionStorage.getItem(KEY) ?? "0") + 1));
    } catch {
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

export function useSmartBack(fallback: string) {
  const router = useRouter();
  return useCallback(() => {
    if (hasInAppHistory()) router.back();
    else router.replace(fallback);
  }, [router, fallback]);
}
