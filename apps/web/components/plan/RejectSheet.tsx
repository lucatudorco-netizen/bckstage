"use client";
import { useState } from "react";
import { Button } from "@/components/app/Button";
import { Chip } from "@/components/app/Chip";
import { Sheet } from "@/components/app/Sheet";
import { REJECT_REASONS } from "./labels";

/** Why the artist turns an idea down. The reason teaches the manager what not to suggest again. */
export function RejectSheet({ title, onClose, onConfirm }: { title: string | null; onClose: () => void; onConfirm: (reason: string) => void }) {
  return (
    <Sheet open={title !== null} onClose={onClose} title="Why not this one?">
      {title !== null ? <RejectForm key={title} title={title} onConfirm={onConfirm} onCancel={onClose} /> : null}
    </Sheet>
  );
}

function RejectForm({ title, onConfirm, onCancel }: { title: string; onConfirm: (reason: string) => void; onCancel: () => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const toggle = (r: string) => setPicked((cur) => (cur.includes(r) ? cur.filter((x) => x !== r) : [...cur, r]));
  const reason = [...picked, note.trim()].filter(Boolean).join(". ");

  return (
    <>
      <p className="-mt-2 text-subhead text-muted text-pretty">
        &ldquo;{title}&rdquo;. Your manager remembers this and won&apos;t pitch it again.
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Reasons">
        {REJECT_REASONS.map((r) => (
          <Chip key={r} selected={picked.includes(r)} onClick={() => toggle(r)} className="h-11 px-4">
            {r}
          </Chip>
        ))}
      </div>
      <label className="flex flex-col gap-2">
        <span className="text-footnote text-dim">Anything else? (optional)</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={200}
          placeholder="e.g. I don't film at home"
          className="w-full resize-none rounded-inner bg-card px-4 py-3 text-body outline-none placeholder:text-dim"
        />
      </label>
      <div className="flex flex-col gap-1 pt-1">
        <Button onClick={() => onConfirm(reason)} disabled={!reason}>
          Reject idea
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Keep it
        </Button>
      </div>
    </>
  );
}
