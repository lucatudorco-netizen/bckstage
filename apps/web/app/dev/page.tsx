"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { DemoPersona, DevScenario } from "@bckstage/core/contracts";
import { api } from "@/lib/api-client";
import { ListGroup, ListRow, NavBar, Screen } from "@/components/app";

const PERSONAS: { id: DemoPersona; label: string; sub: string }[] = [
  { id: "trap", label: "Artist trap", sub: "Underground, lansare în 3 săptămâni" },
  { id: "pop", label: "Artistă pop", sub: "Single lansat acum 10 zile, încă crește" },
  { id: "folk", label: "Artist folk", sub: "Concert la Cluj în 2 săptămâni" },
  { id: "label", label: "Casă de discuri", sub: "8 artiști, Breakout radar" },
];

const SCENARIOS: { id: DevScenario; label: string; sub: string }[] = [
  { id: "fresh", label: "Cont nou (trap)", sub: "Fără profil de artist, fără conturi" },
  { id: "onboarded", label: "Cu profil (trap)", sub: "Profil gata, fără plan" },
  { id: "needs-input", label: "Are o întrebare (trap)", sub: "Planul s-a oprit cu o întrebare" },
  { id: "review", label: "De verificat (trap)", sub: "8 postări de verificat + 3 tăiate de critic" },
  { id: "today", label: "Azi (pop)", sub: "Postare aprobată azi, fără video" },
  { id: "media-ready", label: "Video gata (pop)", sub: "Postare cu video editat și caption" },
  { id: "posted", label: "Publicate (pop)", sub: "12 postări publicate, cu cifre" },
  { id: "missed", label: "Ratat (folk)", sub: "Zi ratată + reamintire" },
  { id: "label", label: "Casă de discuri", sub: "8 artiști și radarul" },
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
      setError(e instanceof Error ? e.message : "N-a mers.");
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
      <NavBar back="/" title="Scurtături demo" />
      {error ? <p role="alert" className="rounded-card bg-card p-4 text-subhead text-bad">{error}</p> : null}
      <ListGroup header="Intră ca">
        {PERSONAS.map((p) => (
          <ListRow key={p.id} title={p.label} subtitle={busy === p.id ? "Se deschide…" : p.sub} onClick={() => run(() => api.demo(p.id), p.id)} chevron />
        ))}
      </ListGroup>
      <ListGroup header="Sari la un scenariu">
        {SCENARIOS.map((s) => (
          <ListRow key={s.id} title={s.label} subtitle={busy === s.id ? "Se deschide…" : s.sub} onClick={() => run(() => api.devScenario(s.id), s.id)} chevron />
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
