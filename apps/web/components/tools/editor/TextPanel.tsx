"use client";

import { useId } from "react";
import { Chip } from "@/components/app";
import type { TextOverlay } from "./EditorStage";

const POSITIONS: { value: TextOverlay["position"]; label: string }[] = [
  { value: "top", label: "Sus" },
  { value: "center", label: "Mijloc" },
  { value: "bottom", label: "Jos" },
];

const PRESETS: { value: TextOverlay["preset"]; label: string }[] = [
  { value: "clean", label: "Simplu" },
  { value: "bold", label: "Mare" },
  { value: "subtitle", label: "Subtitrare" },
];

/** Text, position and one of 3 white style presets. */
export function TextPanel({ text, onChange }: { text: TextOverlay; onChange: (t: TextOverlay) => void }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="text-footnote text-dim">Text pe video</label>
        <input
          id={id}
          type="text"
          value={text.value}
          maxLength={80}
          enterKeyHint="done"
          autoComplete="off"
          placeholder="Iese vineri"
          onChange={(e) => onChange({ ...text, value: e.target.value })}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="h-12 rounded-inner bg-card px-4 text-body text-fg outline-none placeholder:text-dim focus-visible:outline-2 focus-visible:outline-fg"
        />
      </div>
      <ChoiceRow label="Poziție" options={POSITIONS} value={text.position} onChange={(position) => onChange({ ...text, position })} />
      <ChoiceRow label="Stil" options={PRESETS} value={text.preset} onChange={(preset) => onChange({ ...text, preset })} />
    </div>
  );
}

function ChoiceRow<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1.5">
      <span className="text-footnote text-dim">{label}</span>
      <div className="flex gap-2">
        {options.map((o) => (
          <Chip key={o.value} selected={o.value === value} onClick={() => onChange(o.value)} className="h-11">
            {o.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}
