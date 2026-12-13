"use client";
import Link from "next/link";
import { Button, ButtonLink, Screen, Speaker3D } from "@/components/app";
import { welcomeCopy } from "@/components/onboarding/copy";
import { useJuryEntry } from "@/components/onboarding/useJuryEntry";

export default function WelcomePage() {
  const jury = useJuryEntry();
  return (
    <Screen
      bottom={
        <div className="flex flex-col gap-3">
          <Button onClick={jury.enter} disabled={jury.busy} aria-busy={jury.busy}>
            {jury.busy ? <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-bg/25 border-t-bg" /> : null}
            {welcomeCopy.demo}
          </Button>
          <p className="-mt-1 text-center text-footnote text-muted">{welcomeCopy.juryHint}</p>
          <ButtonLink href="/signup" variant="secondary">
            {welcomeCopy.start}
          </ButtonLink>
          <Link href="/login" className="flex min-h-11 items-center justify-center text-subhead text-muted active:text-fg">
            {welcomeCopy.login}
          </Link>
        </div>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-10 text-center">
        <Speaker3D size={168} className="animate-in fade-in zoom-in-95 duration-700 motion-reduce:animate-none" />
        <div className="flex flex-col items-center gap-3 animate-in fade-in slide-in-from-bottom-2 fill-mode-both delay-150 duration-700 motion-reduce:animate-none">
          <h1 className="text-large-title leading-[1.1] font-bold tracking-title">{welcomeCopy.title}</h1>
          <p className="max-w-[300px] text-body font-medium text-balance text-muted">{welcomeCopy.pitch}</p>
        </div>
      </div>
    </Screen>
  );
}
