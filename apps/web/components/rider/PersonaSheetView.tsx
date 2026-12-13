"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { DataGap, PersonaSheet, Profile } from "@bckstage/core/contracts";
import { Pill, ProgressBar } from "@/components/app";
import { riderCopy as copy } from "@/components/onboarding/copy";
import { namePlatforms } from "@/components/plan/labels";
import { cn } from "@/lib/utils";
import { PLATFORM_LABEL } from "@/lib/format";
import { NeverDoesSection } from "./NeverDoesSection";
import { revealProps, RowCard, Section } from "./parts";

const STAGE: Record<PersonaSheet["careerStage"], string> = { emerging: "La început", developing: "În creștere", established: "Consacrat" };
const CAPTION: Record<PersonaSheet["voice"]["captionLength"], string> = { "1-3 words": "1–3 cuvinte", short: "Scurte", long: "Lungi" };
const EMOJI: Record<PersonaSheet["voice"]["emoji"], string> = { none: "Deloc", rare: "Rar", frequent: "Des" };
const platformName = (p: string) => PLATFORM_LABEL[p.toLowerCase()] ?? p;

export function PersonaSheetView({ profile, persona, editable = true, reveal = false }: { profile: Profile; persona: PersonaSheet; editable?: boolean; reveal?: boolean }) {
  const gaps = profile.dataGaps.length ? profile.dataGaps : persona.dataGaps;
  const sourceLine = profile.artist.isDemo ? copy.sourceDemo : copy.sourceReal(profile.personaVersion);
  let order = 0;
  const next = () => order++;

  return (
    <div className="flex flex-col gap-8">
      <WhoCard profile={profile} persona={persona} reveal={reveal} order={next()} />

      {persona.contentPillars.length ? (
        <Section title={copy.pillars} footer={`${copy.pillarsFoot} ${sourceLine}.`} reveal={reveal} order={next()}>
          <RowCard>
            {[...persona.contentPillars]
              .sort((a, b) => b.share - a.share)
              .map((p) => (
                <div key={p.name} className="flex flex-col gap-2.5 px-4 py-3.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-body font-medium">{p.name}</span>
                    <span className="text-title3 font-bold tracking-title tabular-nums">{Math.round(p.share * 100)}%</span>
                  </div>
                  <ProgressBar value={p.share * 100} label={`${p.name}: ${Math.round(p.share * 100)}% din postările tale`} />
                  {p.evidence.length ? (
                    <ul className="flex flex-col gap-0.5">
                      {p.evidence.map((e) => (
                        <li key={e.id} className="text-footnote text-dim">
                          {e.label}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ))}
          </RowCard>
        </Section>
      ) : null}

      <NeverDoesSection items={persona.neverDoes} editable={editable} reveal={reveal} order={next()} />

      <Section title={copy.voice} reveal={reveal} order={next()}>
        <div className="flex flex-col gap-4 rounded-card bg-card p-4">
          <p className="text-title3 font-semibold text-pretty tracking-sub">{persona.voice.tone}</p>
          <dl className="grid grid-cols-2 gap-2">
            <Fact label={copy.captions} value={CAPTION[persona.voice.captionLength]} />
            <Fact label={copy.emoji} value={EMOJI[persona.voice.emoji]} />
            <Fact label={copy.language} value={persona.voice.language} wide />
          </dl>
          {persona.voice.examples.length ? (
            <div className="flex flex-col gap-2">
              <span className="text-footnote text-dim">{copy.examples}</span>
              <ul className="flex flex-wrap gap-2">
                {persona.voice.examples.map((ex) => (
                  <li key={ex} className="flex min-h-8 items-center rounded-full bg-raised px-3 text-subhead">
                    &ldquo;{ex}&rdquo;
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Section>

      {persona.topPosts.length ? (
        <Section title={copy.topPosts} reveal={reveal} order={next()}>
          <RowCard>
            {persona.topPosts.map((p, i) => (
              <div key={p.postId} className="flex items-start gap-3 px-4 py-3.5">
                <span className="w-5 shrink-0 text-body font-semibold text-dim tabular-nums">{i + 1}</span>
                <span className="text-body">{p.why}</span>
              </div>
            ))}
          </RowCard>
        </Section>
      ) : null}

      {persona.bestTimes.length ? (
        <Section title={copy.bestTimes} reveal={reveal} order={next()}>
          <RowCard>
            {persona.bestTimes.map((t) => (
              <div key={`${t.platform}-${t.day}-${t.hour}`} className="flex flex-col gap-1 px-4 py-3.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-body font-medium">{platformName(t.platform)}</span>
                  <span className="text-body tabular-nums">
                    {t.day}, {t.hour}
                  </span>
                </div>
                {t.evidence[0] ? <span className="text-footnote text-dim">{t.evidence[0].label}</span> : null}
              </div>
            ))}
          </RowCard>
        </Section>
      ) : null}

      <Section title={copy.audience} reveal={reveal} order={next()}>
        <dl className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1 rounded-card bg-card p-4">
            <dt className="text-footnote text-dim">{copy.mainPlatform}</dt>
            <dd className="text-title3 font-semibold tracking-sub">{platformName(persona.audience.mainPlatform)}</dd>
          </div>
          <div className="flex flex-col gap-1 rounded-card bg-card p-4">
            <dt className="text-footnote text-dim">{copy.topCities}</dt>
            <dd className="text-body font-medium">{persona.audience.topCities.length ? persona.audience.topCities.join(", ") : "Încă nu știm"}</dd>
          </div>
        </dl>
      </Section>

      {persona.similarArtists.length ? (
        <Section title={copy.similar} reveal={reveal} order={next()}>
          <RowCard>
            {persona.similarArtists.map((a) => (
              <div key={a.name} className="flex flex-col gap-0.5 px-4 py-3.5">
                <span className="text-body font-medium">{a.name}</span>
                <span className="text-footnote text-dim">{a.why}</span>
              </div>
            ))}
          </RowCard>
        </Section>
      ) : null}

      {persona.selfVsData.length ? (
        <Section title={copy.selfVsData} footer={copy.selfVsDataFoot} reveal={reveal} order={next()}>
          <div className="flex flex-col gap-2">
            {persona.selfVsData.map((s) => (
              <div key={s.claim} className="grid grid-cols-2 overflow-hidden rounded-card bg-card">
                <div className="flex flex-col gap-1 p-4">
                  <span className="text-footnote text-dim">{copy.youSay}</span>
                  <span className="text-body font-medium">&ldquo;{s.claim}&rdquo;</span>
                </div>
                <div className="flex flex-col gap-1 border-l border-raised p-4">
                  <span className="text-footnote text-dim">{copy.youPost}</span>
                  <span className="text-body">{s.reality}</span>
                </div>
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      <GapsSection gaps={gaps} reveal={reveal} order={next()} />
    </div>
  );
}

function WhoCard({ profile, persona, reveal, order }: { profile: Profile; persona: PersonaSheet; reveal: boolean; order: number }) {
  const r = revealProps(reveal, order);
  const { artist } = profile;
  return (
    <section aria-label={copy.who} className={cn("flex flex-col gap-3 rounded-card bg-card p-5", r.className)} style={r.style}>
      <div className="flex flex-col gap-1">
        <h2 className="text-title2 font-bold tracking-title">{artist.name}</h2>
        <p className="text-subhead text-muted">{[persona.genre, persona.scene !== persona.genre ? persona.scene : null].filter(Boolean).join(" · ")}</p>
      </div>
      <ShortText text={persona.who} />
      <div className="flex flex-wrap gap-1.5">
        <Pill>{STAGE[persona.careerStage]}</Pill>
        {artist.city ? <Pill>{artist.city}</Pill> : null}
      </div>
    </section>
  );
}

function Fact({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-0.5 rounded-inner bg-raised px-3 py-2.5", wide && "col-span-2")}>
      <dt className="text-footnote text-dim">{label}</dt>
      <dd className="text-subhead font-medium">{value}</dd>
    </div>
  );
}

function GapsSection({ gaps, reveal, order }: { gaps: DataGap[]; reveal: boolean; order: number }) {
  return (
    <Section title={copy.gaps} footer={gaps.length ? copy.gapsFoot : undefined} reveal={reveal} order={order}>
      {gaps.length ? (
        <RowCard>
          {gaps.map((g) => {
            const canConnect = /connect|conecteaz/i.test(g.fix);
            const fix = (
              <>
                <span className="flex-1">{g.fix}</span>
                {canConnect ? <ChevronRight className="size-4 shrink-0 text-dim" strokeWidth={2.4} aria-hidden="true" /> : null}
              </>
            );
            return (
              <div key={g.what} className="flex flex-col gap-2 px-4 pt-3.5 pb-2">
                <div className="flex flex-col gap-0.5">
                  <span className="text-body font-medium">{gapTitle(g.what)}</span>
                  <span className="text-footnote text-dim">{g.impact}</span>
                </div>
                {canConnect ? (
                  <Link href="/onboarding/connect" className="-mx-2 flex min-h-11 items-center gap-2 rounded-inner px-2 text-subhead font-semibold active:bg-raised">
                    {fix}
                  </Link>
                ) : (
                  <p className="flex min-h-11 items-center gap-2 text-subhead text-muted">{fix}</p>
                )}
              </div>
            );
          })}
        </RowCard>
      ) : (
        <p className="rounded-card bg-card p-4 text-subhead text-muted">{copy.noGaps}</p>
      )}
    </Section>
  );
}

function gapTitle(what: string) {
  const named = namePlatforms(what);
  return named.charAt(0).toUpperCase() + named.slice(1);
}

/** A long paragraph shows its first sentence; the rest is one tap away. */
function ShortText({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const m = /^(.{20,180}?[.!?])\s+\S/.exec(text.trim());
  if (!m || open) return <p className="text-body text-pretty">{text}</p>;
  return (
    <p className="text-body text-pretty">
      {m[1]}{" "}
      <button type="button" onClick={() => setOpen(true)} className="text-subhead text-dim underline-offset-2 active:opacity-60">
        Mai mult
      </button>
    </p>
  );
}
