"use client";

import { Check, PlusSquare, Share, Smartphone } from "lucide-react";
import { Button, ButtonLink, Mascot, NavBar, Screen, Skeleton } from "@/components/app";
import { useInstallPrompt, usePwaEnv } from "@/components/profile/usePwaEnv";

const STEPS = [
  { icon: Share, title: "Tap Share", body: "The square with the arrow, in Safari's bottom bar." },
  { icon: PlusSquare, title: "Tap Add to Home Screen", body: "Scroll down the share sheet if you don't see it, then tap Add." },
  { icon: Smartphone, title: "Open Backstage from the icon", body: "From now on, start Backstage from there instead of Safari." },
] as const;

/** How to put the PWA on the Home Screen: iOS steps, the Android prompt, or "you're all set". */
export default function InstallPage() {
  const { env } = usePwaEnv();
  const prompt = useInstallPrompt();
  const done = env?.standalone || prompt.installed;

  return (
    <Screen
      bottom={
        done ? (
          <ButtonLink href="/profile">Back to Profile</ButtonLink>
        ) : prompt.canInstall ? (
          <Button onClick={() => void prompt.install()}>
            Install app
          </Button>
        ) : undefined
      }
    >
      <NavBar back="/profile" />
      <div className="flex flex-col items-center gap-5 pt-2 text-center">
        <Mascot pose={done ? "playing" : "idle"} size={88} />
        <div className="flex flex-col gap-2">
          <h1 className="text-title1 font-bold tracking-title text-balance">
            {done ? "You're all set" : "Put Backstage on your Home Screen"}
          </h1>
          <p className="text-body font-medium text-muted text-pretty">
            {done
              ? "Backstage is on your Home Screen. Turn on notifications in Profile and I'll tell you when it's post day."
              : "It opens full screen, starts faster, and it's the only way to get post-day reminders on iPhone."}
          </p>
        </div>
      </div>

      {!env ? (
        <Skeleton className="h-64" />
      ) : done ? (
        <DoneCard />
      ) : prompt.canInstall && !env.ios ? (
        <p className="rounded-card bg-card p-4 text-subhead text-muted">Tap Install app below. Your browser asks you to confirm, and the icon lands on your Home Screen.</p>
      ) : (
        <IosSteps showSafariHint={!env.ios} />
      )}
    </Screen>
  );
}

function IosSteps({ showSafariHint }: { showSafariHint: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="px-1 text-footnote text-dim">{showSafariHint ? "On iPhone, in Safari" : "In Safari"}</h2>
      <ol className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
        {STEPS.map(({ icon: Icon, title, body }, i) => (
          <li key={title} className="flex items-start gap-4 p-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-raised text-subhead font-semibold tabular-nums" aria-hidden="true">
              {i + 1}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-body font-semibold">
                <span className="sr-only">Step {i + 1}: </span>
                {title}
              </span>
              <span className="text-subhead text-muted">{body}</span>
            </span>
            <Icon className="mt-1 size-5 shrink-0 text-muted" strokeWidth={1.8} aria-hidden="true" />
          </li>
        ))}
      </ol>
      <p className="px-1 text-footnote text-dim">
        Notifications on iPhone need the installed app and iOS 16.4 or later.
        {showSafariHint ? " On Android, open this page in Chrome and an Install button appears." : ""}
      </p>
    </div>
  );
}

function DoneCard() {
  return (
    <div className="flex items-center gap-3 rounded-card bg-card p-4">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-fg">
        <Check className="size-4 text-bg" strokeWidth={3} aria-hidden="true" />
      </span>
      <p className="text-subhead text-muted">Running from your Home Screen.</p>
    </div>
  );
}
