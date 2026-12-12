"use client";
import { useSmartBack } from "@/lib/nav";
import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import type { CreateTimelineRequest, TimelineType } from "@bckstage/core/contracts";
import { Button } from "@/components/app/Button";
import { Chip } from "@/components/app/Chip";
import { Screen } from "@/components/app/Screen";
import { addDays, daySpan, isoToday } from "@/components/plan/dates";
import { FlowHeader } from "@/components/plan/FlowHeader";
import { GOAL_SUGGESTIONS, PLAN_TYPES, POST_COUNTS, planTypeLabel, plural } from "@/components/plan/labels";
import { OptionRow } from "@/components/plan/OptionRow";
import { DateRow, FieldGroup, StepHeading, TextRow } from "@/components/plan/WizardFields";
import { shortDate } from "@/lib/format";
import { useCreateTimeline } from "@/lib/queries";
import { cn } from "@/lib/utils";

type Draft = {
  type: TimelineType | null;
  goal: string;
  releaseTitle: string;
  releaseDate: string;
  periodStart: string;
  periodEnd: string;
  /** Once the artist picks an end date, the release date stops moving it. */
  endTouched: boolean;
  postsCount: number;
};

const QUESTION_STEPS = 4;
const SUMMARY = QUESTION_STEPS; // index of the summary screen

function initialDraft(): Draft {
  const today = isoToday();
  return { type: null, goal: "", releaseTitle: "", releaseDate: "", periodStart: today, periodEnd: addDays(today, 27), endTouched: false, postsCount: 8 };
}

/** What blocks the current step, as a sentence the artist can act on. Null when it's fine. */
function stepProblem(step: number, d: Draft): string | null {
  if (step === 0 && !d.type) return "Pick the kind of plan.";
  if (step === 1 && d.goal.trim().length < 3) return "Write your goal in a few words.";
  if (step === 2) {
    if (d.type === "release_campaign" && !d.releaseDate) return "Tell me when the release comes out.";
    if (!d.periodStart || !d.periodEnd) return "Pick a start and an end date.";
    if (d.periodStart > d.periodEnd) return "The plan has to end after it starts.";
  }
  return null;
}

export default function NewTimelinePage() {
  return (
    <Suspense fallback={null}>
      <Wizard />
    </Suspense>
  );
}

function Wizard() {
  const router = useRouter();
  const create = useCreateTimeline();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const set = (patch: Partial<Draft>) => {
    create.reset();
    setDraft((d) => ({ ...d, ...patch }));
  };

  const problem = stepProblem(step, draft);
  const leave = useSmartBack("/home");
  const back = () => (step === 0 ? leave() : setStep(step - 1));
  const next = () => !problem && setStep(step + 1);

  const submit = () => {
    if (!draft.type) return setStep(0);
    const isRelease = draft.type === "release_campaign";
    const body: CreateTimelineRequest = {
      type: draft.type,
      goal: draft.goal.trim(),
      periodStart: draft.periodStart,
      periodEnd: draft.periodEnd,
      postsCount: draft.postsCount,
      ...(isRelease && draft.releaseDate ? { releaseDate: draft.releaseDate } : {}),
      ...(isRelease && draft.releaseTitle.trim() ? { releaseTitle: draft.releaseTitle.trim() } : {}),
    };
    create.mutate(body, {
      onSuccess: ({ timelineId, jobId }) => router.replace(`/timeline/${timelineId}/generating?job=${encodeURIComponent(jobId)}`),
    });
  };

  const bottom =
    step === SUMMARY ? (
      <>
        {create.isError ? (
          <p role="alert" className="pb-2 text-center text-subhead text-bad">
            {create.error.message}
          </p>
        ) : null}
        <Button onClick={submit} disabled={create.isPending || create.isSuccess}>
          {create.isPending || create.isSuccess ? "Making your plan…" : "Make my plan"}
        </Button>
      </>
    ) : (
      <Button onClick={next} disabled={Boolean(problem)}>
        Continue
      </Button>
    );

  return (
    <Screen bottom={bottom} className="gap-6">
      <FlowHeader onBack={back} icon={step === 0 ? "close" : "back"} progress={{ step: step + 1, of: QUESTION_STEPS + 1 }} />
      <div key={step} className="flex flex-col gap-7 animate-in fade-in slide-in-from-right-4 duration-200">
        {step === 0 ? <TypeStep draft={draft} set={set} /> : null}
        {step === 1 ? <GoalStep draft={draft} set={set} onSubmit={next} /> : null}
        {step === 2 ? <PeriodStep draft={draft} set={set} problem={problem} /> : null}
        {step === 3 ? <CountStep draft={draft} set={set} /> : null}
        {step === SUMMARY ? <Summary draft={draft} edit={setStep} /> : null}
      </div>
    </Screen>
  );
}

type StepProps = { draft: Draft; set: (patch: Partial<Draft>) => void };

function TypeStep({ draft, set }: StepProps) {
  return (
    <>
      <StepHeading step={1} of={QUESTION_STEPS} title="What is this plan for?" />
      <div role="radiogroup" aria-label="Plan type" className="flex flex-col gap-2.5">
        {PLAN_TYPES.map((t) => (
          <OptionRow key={t.value} label={t.label} hint={t.hint} selected={draft.type === t.value} onSelect={() => set({ type: t.value })} />
        ))}
      </div>
    </>
  );
}

function GoalStep({ draft, set, onSubmit }: StepProps & { onSubmit: () => void }) {
  const suggestions = draft.type ? GOAL_SUGGESTIONS[draft.type] : [];
  return (
    <>
      <StepHeading step={2} of={QUESTION_STEPS} title="What should it get you?" hint="One goal. Your manager plans every post around it." />
      <div className="flex flex-col gap-3">
        <label className="sr-only" htmlFor="goal">
          Goal
        </label>
        <textarea
          id="goal"
          value={draft.goal}
          onChange={(e) => set({ goal: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSubmit();
            }
          }}
          rows={3}
          maxLength={160}
          enterKeyHint="next"
          placeholder="e.g. 50K streams in the first month"
          className="w-full resize-none rounded-card bg-card px-4 py-3.5 text-body outline-none placeholder:text-dim focus-visible:outline-2 focus-visible:outline-line"
        />
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <Chip key={s} selected={draft.goal === s} onClick={() => set({ goal: s })} className="h-auto min-h-11 px-4 py-2 text-left">
              {s}
            </Chip>
          ))}
        </div>
      </div>
    </>
  );
}

function PeriodStep({ draft, set, problem }: StepProps & { problem: string | null }) {
  const isRelease = draft.type === "release_campaign";
  const setRelease = (releaseDate: string) =>
    set(draft.endTouched || !releaseDate ? { releaseDate } : { releaseDate, periodEnd: addDays(releaseDate, 7) });
  const rangeBad = Boolean(draft.periodStart && draft.periodEnd && draft.periodStart > draft.periodEnd);
  return (
    <>
      <StepHeading
        step={3}
        of={QUESTION_STEPS}
        title={isRelease ? "When does it come out?" : "When should it run?"}
        hint={isRelease ? "Release deadlines are counted back from this date." : undefined}
      />
      {isRelease ? (
        <FieldGroup>
          <TextRow label="Title" value={draft.releaseTitle} placeholder="Optional" onChange={(releaseTitle) => set({ releaseTitle })} />
          <DateRow label="Release date" value={draft.releaseDate} min={isoToday()} onChange={setRelease} />
        </FieldGroup>
      ) : null}
      <FieldGroup
        footer={
          problem && (rangeBad || draft.releaseDate || !isRelease) ? (
            <span role="alert" className="text-bad">
              {problem}
            </span>
          ) : (
            `${plural(daySpan(draft.periodStart, draft.periodEnd), "day")} of posts.`
          )
        }
      >
        <DateRow label="Starts" value={draft.periodStart} onChange={(periodStart) => set({ periodStart })} invalid={rangeBad} />
        <DateRow label="Ends" value={draft.periodEnd} min={draft.periodStart} onChange={(periodEnd) => set({ periodEnd, endTouched: true })} invalid={rangeBad} />
      </FieldGroup>
    </>
  );
}

function CountStep({ draft, set }: StepProps) {
  const weeks = Math.max(1, daySpan(draft.periodStart, draft.periodEnd) / 7);
  const perWeek = draft.postsCount / weeks;
  const pace = perWeek >= 1 ? `About ${Math.round(perWeek)} a week` : `About one every ${Math.round(7 / perWeek)} days`;
  return (
    <>
      <StepHeading step={4} of={QUESTION_STEPS} title="How many posts?" hint="Pick what you can actually film. Fewer posts done well beat a full calendar." />
      <div role="radiogroup" aria-label="Number of posts" className="grid grid-cols-4 gap-2.5">
        {POST_COUNTS.map((n) => {
          const selected = draft.postsCount === n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => set({ postsCount: n })}
              className={cn(
                "flex h-[76px] flex-col items-center justify-center rounded-2xl border-[1.5px] transition-[background-color,border-color,transform] duration-150 active:scale-[0.96]",
                selected ? "border-fg bg-raised" : "border-card bg-card",
              )}
            >
              <span className="text-title1 font-bold tracking-title tabular-nums">{n}</span>
              <span className="text-caption text-dim">posts</span>
            </button>
          );
        })}
      </div>
      <p className="text-subhead text-muted tabular-nums">
        {pace} over {plural(Math.round(weeks), "week")}.
      </p>
    </>
  );
}

function Summary({ draft, edit }: { draft: Draft; edit: (step: number) => void }) {
  const rows: { label: string; value: string; step: number }[] = [
    { label: "Plan", value: draft.type ? planTypeLabel(draft.type) : "Not set", step: 0 },
    { label: "Goal", value: draft.goal.trim(), step: 1 },
    ...(draft.type === "release_campaign"
      ? [{ label: "Release", value: `${draft.releaseTitle.trim() || "New release"}, ${draft.releaseDate ? shortDate(draft.releaseDate) : "no date"}`, step: 2 }]
      : []),
    { label: "Runs", value: `${shortDate(draft.periodStart)} – ${shortDate(draft.periodEnd)}`, step: 2 },
    { label: "Posts", value: String(draft.postsCount), step: 3 },
  ];
  return (
    <>
      <div className="flex flex-col gap-2.5">
        <h1 className="text-title1 font-bold tracking-title">Ready to plan</h1>
        <p className="text-body font-medium text-muted text-pretty">Your manager writes every post from your rider and your own best posts, then cuts what doesn&apos;t sound like you.</p>
      </div>
      <dl className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
        {rows.map((r) => (
          <div key={r.label} className="flex min-h-[52px] items-center gap-3 py-2.5 pl-4 pr-1.5">
            <dt className="w-[72px] shrink-0 text-subhead text-dim">{r.label}</dt>
            <dd className="min-w-0 flex-1 text-body tabular-nums text-pretty">{r.value}</dd>
            <button type="button" onClick={() => edit(r.step)} aria-label={`Edit ${r.label.toLowerCase()}`} className="h-11 shrink-0 rounded-full px-3 text-subhead text-muted active:bg-raised">
              Edit
            </button>
          </div>
        ))}
      </dl>
    </>
  );
}
