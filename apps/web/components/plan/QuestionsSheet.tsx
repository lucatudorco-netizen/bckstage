"use client";
import { useState } from "react";
import type { PipelineQuestion } from "@bckstage/core/contracts";
import { Button } from "@/components/app/Button";
import { Chip } from "@/components/app/Chip";
import { Sheet } from "@/components/app/Sheet";

type Props = {
  open: boolean;
  onClose: () => void;
  questions: PipelineQuestion[];
  sending: boolean;
  error: string | null;
  onSubmit: (answers: { questionId: string; answer: string }[]) => void;
};

/** The pipeline paused to ask something only the artist knows ("Is the video shot yet?"). */
export function QuestionsSheet({ open, onClose, questions, sending, error, onSubmit }: Props) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const complete = questions.length > 0 && questions.every((q) => (answers[q.id] ?? "").trim());
  const setAnswer = (id: string, value: string) => setAnswers((a) => ({ ...a, [id]: value }));

  return (
    <Sheet open={open} onClose={onClose} title={questions.length > 1 ? "A few questions first" : "One question first"}>
      <p className="-mt-2 text-subhead text-muted">Your manager needs this to finish the plan.</p>
      <div className="flex flex-col gap-6">
        {questions.map((q) => {
          const value = answers[q.id] ?? "";
          const picked = q.options?.includes(value) ? value : null;
          return (
            <fieldset key={q.id} className="flex flex-col gap-3">
              <legend className="pb-3 text-body font-semibold text-pretty">{q.question}</legend>
              {q.options?.length ? (
                <div className="flex flex-wrap gap-2">
                  {q.options.map((o) => (
                    <Chip key={o} selected={picked === o} onClick={() => setAnswer(q.id, o)} className="h-11 px-4">
                      {o}
                    </Chip>
                  ))}
                </div>
              ) : null}
              <input
                type="text"
                value={picked ? "" : value}
                onChange={(e) => setAnswer(q.id, e.target.value)}
                placeholder={q.options?.length ? "Or write your own" : "Your answer"}
                aria-label={q.options?.length ? `Other answer to: ${q.question}` : `Answer to: ${q.question}`}
                autoComplete="off"
                enterKeyHint="send"
                className="h-12 w-full rounded-inner bg-card px-4 text-body outline-none placeholder:text-dim"
              />
            </fieldset>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="text-subhead text-bad">
          {error}
        </p>
      ) : null}
      <Button
        onClick={() => onSubmit(questions.map((q) => ({ questionId: q.id, answer: (answers[q.id] ?? "").trim() })))}
        disabled={!complete || sending}
        className="mt-1"
      >
        {sending ? "Sending…" : questions.length > 1 ? "Send answers" : "Send answer"}
      </Button>
      <Button variant="ghost" onClick={onClose} className="-mt-3">
        Not now
      </Button>
    </Sheet>
  );
}
