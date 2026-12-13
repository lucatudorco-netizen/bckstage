"use client";
import { Button, Screen, Speaker3D } from "@/components/app";
import { welcomeCopy } from "@/components/onboarding/copy";
import { useJuryEntry } from "@/components/onboarding/useJuryEntry";

export default function WelcomePage() {
  const jury = useJuryEntry();
  return (
    <Screen>
      <div className="flex flex-1 flex-col items-center justify-center gap-10 text-center">
        <Speaker3D size={168} className="animate-in fade-in zoom-in-95 duration-700 motion-reduce:animate-none" />
        <h1 className="text-large-title leading-[1.1] font-bold tracking-title animate-in fade-in slide-in-from-bottom-2 fill-mode-both delay-150 duration-700 motion-reduce:animate-none">
          {welcomeCopy.title}
        </h1>
        <div className="flex w-full max-w-[340px] flex-col items-center gap-3">
          <Button onClick={jury.enter} disabled={jury.busy} aria-busy={jury.busy} className="w-full">
            {jury.busy ? <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-bg/25 border-t-bg" /> : null}
            {welcomeCopy.demo}
          </Button>
          <p className="text-caption text-dim">{welcomeCopy.juryHint}</p>
        </div>
      </div>
    </Screen>
  );
}
