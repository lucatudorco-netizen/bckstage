"use client";

import { PlusSquare, Share, Smartphone } from "lucide-react";
import { Button, ButtonLink, Mascot, NavBar, Screen, Skeleton } from "@/components/app";
import { useInstallPrompt, usePwaEnv } from "@/components/profile/usePwaEnv";

const STEPS = [
  { icon: Share, title: "Apasă Partajează", body: "Pătratul cu săgeată, jos în Safari." },
  { icon: PlusSquare, title: "Apasă Adaugă pe ecranul principal", body: "Dacă nu-l vezi, derulează în jos, apoi apasă Adaugă." },
  { icon: Smartphone, title: "Deschide Backstage din iconiță", body: "De acum, pornește-l de acolo, nu din Safari." },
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
          <ButtonLink href="/profile">Înapoi la Profil</ButtonLink>
        ) : prompt.canInstall ? (
          <Button onClick={() => void prompt.install()}>
            Instalează aplicația
          </Button>
        ) : undefined
      }
    >
      <NavBar back="/profile" />
      <div className="flex flex-col items-center gap-5 pt-2 text-center">
        <Mascot pose={done ? "playing" : "idle"} size={88} />
        <div className="flex flex-col gap-2">
          <h1 className="text-title1 font-bold tracking-title text-balance">
            {done ? "Gata, e instalat" : "Pune Backstage pe ecranul principal"}
          </h1>
          <p className="text-body font-medium text-muted text-pretty">
            {done
              ? "Pornește notificările din Profil ca să știi când postezi."
              : "Se deschide pe tot ecranul și doar așa primești notificări pe iPhone."}
          </p>
        </div>
      </div>

      {!env ? (
        <Skeleton className="h-64" />
      ) : done ? null : prompt.canInstall && !env.ios ? (
        <p className="rounded-card bg-card p-4 text-subhead text-muted">Apasă Instalează aplicația, mai jos, și confirmă.</p>
      ) : (
        <IosSteps showSafariHint={!env.ios} />
      )}
    </Screen>
  );
}

function IosSteps({ showSafariHint }: { showSafariHint: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="px-1 text-footnote text-dim">{showSafariHint ? "Pe iPhone, în Safari" : "În Safari"}</h2>
      <ol className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
        {STEPS.map(({ icon: Icon, title, body }, i) => (
          <li key={title} className="flex items-start gap-4 p-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-raised text-subhead font-semibold tabular-nums" aria-hidden="true">
              {i + 1}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-body font-semibold">
                <span className="sr-only">Pasul {i + 1}: </span>
                {title}
              </span>
              <span className="text-subhead text-muted">{body}</span>
            </span>
            <Icon className="mt-1 size-5 shrink-0 text-muted" strokeWidth={1.8} aria-hidden="true" />
          </li>
        ))}
      </ol>
      {showSafariHint ? <p className="px-1 text-footnote text-dim">Pe Android, deschide pagina în Chrome și apare butonul Instalează.</p> : null}
    </div>
  );
}
