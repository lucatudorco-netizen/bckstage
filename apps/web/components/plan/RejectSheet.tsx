"use client";
import { useState } from "react";
import { Button } from "@/components/app/Button";
import { Sheet } from "@/components/app/Sheet";
import { REJECT_REASONS } from "./labels";

export function RejectSheet({ title, onClose, onConfirm }: { title: string | null; onClose: () => void; onConfirm: (reason: string) => void }) {
  return (
    <Sheet open={title !== null} onClose={onClose} title="De ce nu?">
      {title !== null ? <RejectForm key={title} title={title} onConfirm={onConfirm} onCancel={onClose} /> : null}
    </Sheet>
  );
}

function RejectForm({ title, onConfirm, onCancel }: { title: string; onConfirm: (reason: string) => void; onCancel: () => void }) {
  const [other, setOther] = useState(false);
  const [note, setNote] = useState("");

  return (
    <>
      <p className="-mt-2 line-clamp-2 text-subhead text-muted text-pretty">&bdquo;{title}&rdquo;</p>
      {other ? (
        <>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            maxLength={200}
            autoFocus
            aria-label="Motivul tău"
            placeholder="ex. Nu filmez acasă"
            className="w-full resize-none rounded-inner bg-card px-4 py-3 text-body outline-none placeholder:text-dim"
          />
          <Button onClick={() => onConfirm(note.trim())} disabled={!note.trim()}>
            Respinge
          </Button>
          <Button variant="ghost" onClick={() => setOther(false)} className="mb-2">
            Înapoi
          </Button>
        </>
      ) : (
        <>
          <ul className="flex flex-col overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised" aria-label="Alege un motiv">
            {REJECT_REASONS.map((r) => (
              <li key={r}>
                <button type="button" onClick={() => onConfirm(r)} className="flex min-h-13 w-full items-center px-4 py-3.5 text-left text-body font-medium active:bg-raised">
                  {r}
                </button>
              </li>
            ))}
            <li>
              <button type="button" onClick={() => setOther(true)} className="flex min-h-13 w-full items-center px-4 py-3.5 text-left text-body text-muted active:bg-raised">
                Altceva…
              </button>
            </li>
          </ul>
          <Button variant="ghost" onClick={onCancel} className="mb-2">
            Păstreaz-o
          </Button>
        </>
      )}
    </>
  );
}
