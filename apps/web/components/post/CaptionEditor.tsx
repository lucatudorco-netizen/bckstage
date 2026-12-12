"use client";
import { useEffect, useRef, useState } from "react";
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
  // Bumped on every keystroke: a save that lands after more typing must not mark the fields clean.
  const editRev = useRef(0);

  // Fresh server text (after a caption job or a save elsewhere) replaces the fields unless the artist is mid-edit.
  // Only when the server values change: re-syncing on a `dirty` flip would paste stale props over new typing.
  const serverText = `${post.caption}\u0000${post.hashtags.join(" ")}`;
  const [syncedText, setSyncedText] = useState(serverText);
  if (serverText !== syncedText) {
    setSyncedText(serverText);
    if (!dirty) {
      setText(post.caption);
      setTags(post.hashtags.join(" "));
    }
  }

  const jobStatus = job.data?.status;
  useEffect(() => {
    if (jobStatus === "done" || jobStatus === "failed") {
      setDirty(false);
      void qc.invalidateQueries({ queryKey: keys.plannedPost(post.id) });
    }
  }, [jobStatus, post.id, qc]);

  const writing = caption.isPending || jobStatus === "queued" || jobStatus === "running";
  // While the manager writes, the job's text replaces the fields when it lands: lock them so no edit gets lost.
  const readOnly = locked || writing;

  const save = () => {
    if (writing) return;
    const hashtags = parseTags(tags);
    const changed = text !== post.caption || hashtags.join(" ") !== post.hashtags.join(" ");
    if (!changed) return setDirty(false);
    const rev = editRev.current;
    patch.mutate(
      { caption: text, hashtags },
      {
        onSuccess: () => {
          if (editRev.current === rev) setDirty(false);
          setSaved(true);
          setTimeout(() => setSaved(false), 2000);
        },
      },
    );
  };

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
          readOnly={readOnly}
          aria-busy={writing || undefined}
          onChange={(e) => {
            setText(e.target.value);
            editRev.current += 1;
            setDirty(true);
          }}
          onBlur={save}
          rows={3}
          maxLength={2200}
          placeholder={hasMedia ? "Write it yourself, or let your manager write it" : "Add your video and your manager writes this"}
          className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-body outline-none transition-opacity placeholder:text-dim aria-busy:opacity-50"
        />
        <label className="sr-only" htmlFor="hashtags">
          Hashtags
        </label>
        <input
          id="hashtags"
          value={tags}
          readOnly={readOnly}
          aria-busy={writing || undefined}
          onChange={(e) => {
            setTags(e.target.value);
            editRev.current += 1;
            setDirty(true);
          }}
          onBlur={save}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="#hashtags"
          className="min-h-11 w-full border-t border-raised bg-transparent px-4 text-subhead text-muted outline-none transition-opacity placeholder:text-dim aria-busy:opacity-50"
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
