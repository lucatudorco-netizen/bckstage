"use client";
import { useState } from "react";
import Link from "next/link";
import { Button, ButtonLink, Mascot, Screen } from "@/components/app";
import { DemoSheet } from "@/components/onboarding/DemoSheet";
import { welcomeCopy } from "@/components/onboarding/copy";

/** `/`: the first screen. Sign up, open the demo, or log in. */
export default function WelcomePage() {
  const [demoOpen, setDemoOpen] = useState(false);
  return (
    <Screen
      bottom={
        <div className="flex flex-col gap-3">
          <ButtonLink href="/signup">{welcomeCopy.start}</ButtonLink>
          <Button variant="secondary" onClick={() => setDemoOpen(true)}>
            {welcomeCopy.demo}
          </Button>
          <Link href="/login" className="flex min-h-11 items-center justify-center text-subhead text-muted active:text-fg">
            {welcomeCopy.login}
          </Link>
        </div>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-10 text-center">
        <Mascot size={168} className="animate-in fade-in zoom-in-95 duration-700 motion-reduce:animate-none" />
        <div className="flex flex-col items-center gap-3 animate-in fade-in slide-in-from-bottom-2 fill-mode-both delay-150 duration-700 motion-reduce:animate-none">
          <h1 className="text-large-title leading-[1.1] font-bold tracking-title">{welcomeCopy.title}</h1>
          <p className="max-w-[300px] text-body font-medium text-balance text-muted">{welcomeCopy.pitch}</p>
        </div>
      </div>
      <DemoSheet open={demoOpen} onClose={() => setDemoOpen(false)} />
    </Screen>
  );
}
