"use client";

import { useState } from "react";
import type { DevScenario } from "@bckstage/core/contracts";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api-client";

const SCENARIOS: { id: DevScenario; artist: string; state: string }[] = [
  { id: "fresh", artist: "trap", state: "New account, no rider or accounts" },
  { id: "onboarded", artist: "trap", state: "Rider ready, no plan yet" },
  { id: "needs-input", artist: "trap", state: "Plan stopped with a question" },
  { id: "review", artist: "trap", state: "8 posts to review + 3 cut by the critic" },
  { id: "today", artist: "pop", state: "Approved post today, no video" },
  { id: "media-ready", artist: "pop", state: "Post with edited video and caption" },
  { id: "posted", artist: "pop", state: "12 published posts with stats" },
  { id: "missed", artist: "folk", state: "Missed day + reminder" },
  { id: "label", artist: "label", state: "Label with 8 artists and the radar" },
];

export function DevScenarios() {
  const [busy, setBusy] = useState<DevScenario | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(id: DevScenario) {
    setBusy(id);
    setError(null);
    try {
      const { redirectTo } = await api.devScenario(id);
      window.location.assign(redirectTo);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't reset the scenario.");
      setBusy(null);
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-3">
      {SCENARIOS.map((s) => (
        <Button key={s.id} variant="outline" className="h-auto justify-start py-3 text-left" disabled={busy !== null} onClick={() => run(s.id)}>
          <span className="flex flex-col items-start gap-0.5">
            <span className="font-medium">
              {s.id} · {s.artist}
            </span>
            <span className="text-xs text-muted-foreground">{busy === s.id ? "Resetting…" : s.state}</span>
          </span>
        </Button>
      ))}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
