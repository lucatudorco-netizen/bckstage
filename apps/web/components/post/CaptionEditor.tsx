"use client";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Check, PenLine } from "lucide-react";
import type { PlannedPost } from "@bckstage/core/contracts";
import { buttonClass } from "@/components/app/Button";
import { StepsList } from "@/components/app/Steps";
import { keys, useCaption, useJob, usePatchPlannedPost } from "@/lib/queries";
import { Section, Spinner } from "./Section";

const parseTags = (raw: string) =>
  raw
    .split(/[\s,]+/)
    .map((t) => t.replace(/^#+/, "").trim())
    .filter(Boolean)
    .map((t) => `#${t}`);

/** Caption + hashtags: written by the manager in the artist's voice, always editable. */
export function CaptionEditor({ post, locked, hasMedia }: { post: PlannedPost; locked: boolean; hasMedia: boolean }) {
  const qc = useQueryClient();
  const patch = usePatchPlannedPost(post.id);
  const caption = useCaption(post.id);
  const [jobId, setJobId] = useState<string | null>(null);
  const job = useJob(jobId);

  const [text, setText] = useState(post.caption);
  const [tags, setTags] = useState(post.hashtags.join(" "));
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);

  // Fresh server text (after a caption job or a save elsewhere) replaces the field unless the artist is mid-edit.
  useEffect(() => {
    if (dirty) return;
    setText(post.caption);
    setTags(post.hashtags.join(" "));
  }, [post.caption, post.hashtags, dirty]);

  const jobStatus = job.data?.status;
  useEffect(() => {
    if (jobStatus === "done" || jobStatus === "failed") {
      setDirty(false);
      void qc.invalidateQueries({ queryKey: keys.plannedPost(post.id) });
    }
  }, [jobStatus, post.id, qc]);

  const save = () => {
    const hashtags = parseTags(tags);
    const changed = text !== post.caption || hashtags.join(" ") !== post.hashtags.join(" ");
    if (!changed) return setDirty(false);
    patch.mutate(
      { caption: text, hashtags },
      {
        onSuccess: () => {
          setDirty(false);
          setSaved(true);
          setTimeout(() => setSaved(false), 2000);
        },
      },
    );
  };

  const writing = caption.isPending || jobStatus === "queued" || jobStatus === "running";
  const write = () =>
    caption.mutate(undefined, {
      onSuccess: ({ jobId: next }) => setJobId(next),
    });

  const status = patch.isPending ? (
    <span className="flex items-center gap-1.5 text-footnote text-dim">
      <Spinner className="size-3" /> Saving
    </span>
  ) : saved ? (
    <span className="text-footnote text-dim">Saved</span>
  ) : null;

  return (
    <Section title="Caption" trailing={status}>
      <div className="flex flex-col overflow-hidden rounded-card bg-card">
        <label className="sr-only" htmlFor="caption">
          Caption
        </label>
        <textarea
          id="caption"
          value={text}
          readOnly={locked}
          onChange={(e) => {
            setText(e.target.value);
            setDirty(true);
          }}
          onBlur={save}
          rows={3}
          maxLength={2200}
          placeholder={hasMedia ? "Write it yourself, or let your manager write it" : "Add your video and your manager writes this"}
          className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-body outline-none placeholder:text-dim"
        />
        <label className="sr-only" htmlFor="hashtags">
          Hashtags
        </label>
        <input
          id="hashtags"
          value={tags}
          readOnly={locked}
          onChange={(e) => {
            setTags(e.target.value);
            setDirty(true);
          }}
          onBlur={save}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="#hashtags"
          className="min-h-11 w-full border-t border-raised bg-transparent px-4 text-subhead text-muted outline-none placeholder:text-dim"
        />
      </div>

      {patch.isError ? (
        <p role="alert" className="px-1 text-footnote text-bad">
          {patch.error.message} Your text is still here; tap outside the field to try again.
        </p>
      ) : null}

      {post.criticVerdict === "approve" && !writing ? (
        <p className="flex items-center gap-1.5 px-1 text-footnote text-dim">
          <Check className="size-3.5" strokeWidth={2.6} aria-hidden="true" />
          Checked against your rider
        </p>
      ) : post.criticVerdict === "reject" && post.criticReason ? (
        <p className="px-1 text-footnote text-dim">Your manager flagged this: {post.criticReason}</p>
      ) : null}

      {jobId && job.data && (writing || jobStatus === "failed") ? (
        <div className="flex flex-col gap-2">
          <StepsList steps={job.data.steps} />
          {jobStatus === "queued" ? <p className="px-1 text-footnote text-dim">Waiting for your manager. You can keep going and come back to it.</p> : null}
          {jobStatus === "failed" ? (
            <p role="alert" className="px-1 text-footnote text-bad">
              {job.data.error?.message ?? "The caption didn't come through."} Try again or write it yourself.
            </p>
          ) : null}
        </div>
      ) : null}

      {!locked ? (
        <div className="flex flex-col gap-1.5">
          <button type="button" onClick={write} disabled={!hasMedia || writing} className={buttonClass("secondary", "md", "w-full")}>
            {writing ? <Spinner /> : <PenLine className="size-4" aria-hidden="true" />}
            {writing ? "Writing your caption…" : post.caption ? "Rewrite my caption" : "Write my caption"}
          </button>
          {!hasMedia ? <p className="px-1 text-footnote text-dim">Add your video first. Your manager writes the caption from it.</p> : null}
          {caption.isError ? (
            <p role="alert" className="px-1 text-footnote text-bad">
              {caption.error.message}
            </p>
          ) : null}
        </div>
      ) : null}
    </Section>
  );
}
