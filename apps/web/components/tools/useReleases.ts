"use client";

import { useMemo } from "react";
import type { DataRef } from "@bckstage/core/contracts";
import { useHome } from "@/lib/queries";

export type ReleaseOption = { id: string; title: string; note: string };

/**
 * The contracts don't list releases yet (no `GET /api/releases`, no ids on
 * Profile or Timeline). The only place a release id reaches the UI is a
 * `dataRef` of type "release" on Home, so we collect those.
 */
export function useReleases() {
  const home = useHome();
  const releases = useMemo(() => (home.data ? collectReleases(home.data) : []), [home.data]);
  return { releases, isPending: home.isPending, error: home.error, refetch: home.refetch };
}

function collectReleases(root: unknown): ReleaseOption[] {
  const found = new Map<string, ReleaseOption>();
  const visit = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== "object") return;
    if (isReleaseRef(node) && !found.has(node.id)) found.set(node.id, { id: node.id, title: titleFrom(node.label), note: node.label });
    Object.values(node).forEach(visit);
  };
  visit(root);
  return [...found.values()];
}

function isReleaseRef(x: object): x is DataRef {
  const r = x as Partial<DataRef>;
  return r.type === "release" && typeof r.id === "string" && typeof r.label === "string";
}

/** "“Pe drum” turns 1 in 5 days" → "Pe drum"; "Beton out in 21 days" → "Beton". */
function titleFrom(label: string): string {
  const quoted = label.match(/[“"‘']([^”"’']+)[”"’']/);
  if (quoted?.[1]) return quoted[1];
  const head = label.replace(/\s+(out|turns|drops|is out|releases?|comes out)\b.*$/i, "").trim();
  return head || label;
}
