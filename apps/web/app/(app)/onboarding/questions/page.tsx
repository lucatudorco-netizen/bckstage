"use client";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Chip, NavBar, Screen, Skeleton } from "@/components/app";
import { Field, FieldGroup, FormMessage } from "@/components/onboarding/Field";
import { OptionRow } from "@/components/onboarding/OptionRow";
import { goalOptions, isAnswered, neverOptions, QUESTION_COUNT, questionTitles, toAnswers, yearsOptions, type Draft } from "@/components/onboarding/questions";
import { useAnswerDraft } from "@/components/onboarding/useAnswerDraft";
import { useJob, useSaveAnswers } from "@/lib/queries";

const FORM_ID = "question-form";

/**
 * `/onboarding/questions?job=<id>&q=<n>`: one question per screen. Each question is its own
 * history entry, so back (and the iOS edge swipe) goes to the previous question.
 */
function Questions() {
  const router = useRouter();
  const params = useSearchParams();
  const jobId = params.get("job");
  const { draft, update, clear, ready } = useAnswerDraft();
  const job = useJob(jobId);
  const save = useSaveAnswers();

  // Never land past the first unanswered question (deep link, reload).
  const firstOpen = Array.from({ length: QUESTION_COUNT }, (_, i) => i).find((i) => !isAnswered(draft, i)) ?? QUESTION_COUNT - 1;
  const requested = Math.max(0, (Number(params.get("q")) || 1) - 1);
  const index = Math.min(requested, firstOpen, QUESTION_COUNT - 1);
  const isLast = index === QUESTION_COUNT - 1;
  const canContinue = ready && isAnswered(draft, index);

  const href = (q: number) => `/onboarding/questions?${new URLSearchParams({ ...(jobId ? { job: jobId } : {}), q: String(q + 1) })}`;
  const analyzingHref = `/onboarding/analyzing${jobId ? `?job=${jobId}` : ""}`;

  function next(e?: React.FormEvent) {
    e?.preventDefault();
    if (!canContinue || save.isPending) return;
    if (!isLast) return router.push(href(index + 1));
    save.mutate(toAnswers(draft), {
      onSuccess: ({ jobId: finalizeJob }) => {
        clear();
        // A finished rider gets rewritten with the answers: follow that job if the API names it.
        const follow = finalizeJob ?? (job.data?.status === "done" ? null : jobId);
        if (follow) return router.replace(`/onboarding/analyzing?${new URLSearchParams({ job: follow, answered: "1" })}`);
        router.replace(job.data?.status === "done" ? "/onboarding/profile?updating=1" : "/onboarding/analyzing?answered=1");
      },
    });
  }

  return (
    <Screen
      bottom={
        <div className="flex flex-col gap-2">
          {save.isError ? <FormMessage>{save.error.message}</FormMessage> : null}
          <Button type="submit" form={FORM_ID} disabled={!canContinue || save.isPending} aria-busy={save.isPending}>
            {isLast ? "Save answers" : "Continue"}
          </Button>
        </div>
      }
    >
      <NavBar back={index === 0 ? analyzingHref : true} fixedBack progress={{ step: index + 1, of: QUESTION_COUNT }} />
      <form id={FORM_ID} onSubmit={next} className="flex flex-col gap-7 pt-5">
        <div className="flex flex-col gap-2.5">
          <p className="text-subhead text-dim">
            Question {index + 1} of {QUESTION_COUNT}
          </p>
          <h1 className="text-title1 font-bold text-balance tracking-title">{questionTitles[index]}</h1>
        </div>
        {ready ? (
          <div key={index} className="animate-in fade-in slide-in-from-right-4 duration-300 motion-reduce:animate-none">
            <QuestionBody index={index} draft={draft} update={update} />
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[68px] rounded-2xl" />
            ))}
          </div>
        )}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </Screen>
  );
}

function QuestionBody({ index, draft, update }: { index: number; draft: Draft; update: (p: Partial<Draft>) => void }) {
  switch (index) {
    case 0:
      return (
        <div role="radiogroup" aria-label="Your goal" className="flex flex-col gap-2.5">
          {goalOptions.map((o) => (
            <OptionRow key={o.value} label={o.value} hint={o.hint} selected={draft.goal === o.value} onSelect={() => update({ goal: o.value })} />
          ))}
        </div>
      );
    case 1:
      return (
        <div role="radiogroup" aria-label="Years making music" className="flex flex-col gap-2.5">
          {yearsOptions.map((o) => (
            <OptionRow key={o.label} label={o.label} selected={draft.years === o.years} onSelect={() => update({ years: o.years })} />
          ))}
        </div>
      );
    case 2:
      return (
        <div className="flex flex-col gap-5">
          <div role="radiogroup" aria-label="Release planned" className="flex flex-col gap-2.5">
            <OptionRow label="Yes, it has a date" hint="We plan the campaign back from release day" selected={draft.hasRelease === true} onSelect={() => update({ hasRelease: true })} />
            <OptionRow label="Not yet" hint="We'll keep you posting in the meantime" selected={draft.hasRelease === false} onSelect={() => update({ hasRelease: false })} />
          </div>
          {draft.hasRelease ? (
            <FieldGroup className="animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none">
              <Field label="Title" placeholder="Track or album name" autoComplete="off" enterKeyHint="next" value={draft.releaseTitle} onChange={(e) => update({ releaseTitle: e.target.value })} />
              <Field label="Release date" type="date" min={today()} value={draft.releaseDate} onChange={(e) => update({ releaseDate: e.target.value })} />
            </FieldGroup>
          ) : null}
        </div>
      );
    case 3:
      return (
        <FieldGroup footer="One word each. The planner writes in this voice.">
          {(["First word", "Second word", "Third word"] as const).map((label, i) => (
            <Field
              key={label}
              label={label}
              placeholder={["dark", "minimal", "late-night"][i]}
              autoCapitalize="none"
              autoComplete="off"
              enterKeyHint={i < 2 ? "next" : "done"}
              value={draft.words[i]}
              onChange={(e) => {
                const words: Draft["words"] = [...draft.words];
                words[i] = e.target.value.replace(/\s+/g, "");
                update({ words });
              }}
            />
          ))}
        </FieldGroup>
      );
    default:
      return (
        <div className="flex flex-col gap-4">
          <p className="-mt-3 text-subhead text-muted">Pick any. We&apos;ll never suggest them, and the critic rejects plans that include them.</p>
          <div role="group" aria-label="Never on social media" className="flex flex-wrap gap-2">
            {neverOptions.map((item) => {
              const on = draft.never.includes(item);
              return (
                <Chip key={item} selected={on} onClick={() => update({ never: on ? draft.never.filter((x) => x !== item) : [...draft.never, item] })} className="h-11 px-4">
                  {item}
                </Chip>
              );
            })}
            <Chip selected={draft.otherOn} onClick={() => update({ otherOn: !draft.otherOn })} className="h-11 px-4">
              Other
            </Chip>
          </div>
          {draft.otherOn ? (
            <FieldGroup className="animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none">
              <Field label="What else?" placeholder="e.g. Reaction videos" autoFocus enterKeyHint="done" value={draft.neverOther} onChange={(e) => update({ neverOther: e.target.value })} />
            </FieldGroup>
          ) : null}
        </div>
      );
  }
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function QuestionsPage() {
  return (
    <Suspense>
      <Questions />
    </Suspense>
  );
}
