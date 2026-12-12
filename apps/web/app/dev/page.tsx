"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { DemoPersona, DevScenario } from "@bckstage/core/contracts";
import { api } from "@/lib/api-client";
import { ListGroup, ListRow, NavBar, Screen } from "@/components/app";

const PERSONAS: { id: DemoPersona; label: string; sub: string }[] = [
  { id: "trap", label: "Trap artist", sub: "Underground, release in 3 weeks" },
  { id: "pop", label: "Pop artist", sub: "Single out 10 days ago, still growing" },
  { id: "folk", label: "Folk artist", sub: "Concert in Cluj in 2 weeks" },
  { id: "label", label: "Record label", sub: "Roster of 8, Breakout Radar" },
];

const SCENARIOS: { id: DevScenario; label: string; sub: string }[] = [
  { id: "fresh", label: "Fresh (trap)", sub: "New account, no rider or accounts" },
  { id: "onboarded", label: "Onboarded (trap)", sub: "Rider ready, no plan yet" },
  { id: "needs-input", label: "Needs input (trap)", sub: "Plan stopped with a question" },
  { id: "review", label: "Review (trap)", sub: "8 posts to review + 3 cut by the critic" },
  { id: "today", label: "Today (pop)", sub: "Approved post today, no video" },
  { id: "media-ready", label: "Media ready (pop)", sub: "Post with edited video and caption" },
  { id: "posted", label: "Posted (pop)", sub: "12 published posts with stats" },
  { id: "missed", label: "Missed (folk)", sub: "Missed day + reminder" },
  { id: "label", label: "Label", sub: "Label with 8 artists and the radar" },
];

/**
 * Dev and demo shortcuts (plan/06). Also drives headless screenshots:
 * /dev?login=trap&next=/home logs in as the demo artist, then opens `next`.
 * /dev?scenario=review resets the demo data to that scenario first.
 */
function DevInner() {
  const router = useRouter();
  const qc = useQueryClient();
  const params = useSearchParams();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<{ redirectTo: string }>, key: string, next?: string | null) {
    setBusy(key);
    setError(null);
    try {
      const res = await fn();
      qc.clear();
      router.replace(next || res.redirectTo);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work.");
      setBusy(null);
    }
  }

  // Dev mode mounts effects twice: run the shortcut once, or the scenario resets twice in parallel.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const login = params.get("login") as DemoPersona | null;
    const scenario = params.get("scenario") as DevScenario | null;
    const next = params.get("next");
    if (scenario) void run(async () => { if (login) await api.demo(login); return api.devScenario(scenario); }, scenario, next);
    else if (login) void run(() => api.demo(login), login, next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen>
      <NavBar back="/" title="Dev shortcuts" />
      {error ? <p role="alert" className="rounded-card bg-card p-4 text-subhead text-bad">{error}</p> : null}
      <ListGroup header="Log in as">
        {PERSONAS.map((p) => (
          <ListRow key={p.id} title={p.label} subtitle={busy === p.id ? "Opening…" : p.sub} onClick={() => run(() => api.demo(p.id), p.id)} chevron />
        ))}
      </ListGroup>
      <ListGroup header="Jump to a scenario" footer="Resets that demo artist into the state and signs you in as them.">
        {SCENARIOS.map((s) => (
          <ListRow key={s.id} title={s.label} subtitle={busy === s.id ? "Opening…" : s.sub} onClick={() => run(() => api.devScenario(s.id), s.id)} chevron />
        ))}
      </ListGroup>
    </Screen>
  );
}

export default function DevPage() {
  return (
    <Suspense>
      <DevInner />
    </Suspense>
  );
}
