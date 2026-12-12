"use client";
import { useEffect, useState } from "react";
import { Button, Sheet } from "@/components/app";
import { Field, FieldGroup, FormMessage } from "./Field";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  body?: string;
  label: string;
  initial?: string;
  prefix?: string;
  placeholder?: string;
  saveLabel: string;
  inputProps?: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "size">;
  /** Returns an error message to show, or null when the value is fine. */
  validate?: (value: string) => string | null;
  onSave: (value: string) => Promise<unknown>;
};

/** Bottom sheet with one text field and a save button. The sheet closes only when the save succeeds. */
export function InputSheet({ open, onClose, title, body, label, initial = "", prefix, placeholder, saveLabel, inputProps, validate, onSave }: Props) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setValue(initial);
      setError(null);
    }
  }, [open, initial]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = value.trim();
    if (!v || saving) return;
    const invalid = validate?.(v) ?? null;
    if (invalid) return setError(invalid);
    setSaving(true);
    setError(null);
    try {
      await onSave(v);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That didn't save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {body ? <p className="-mt-2 text-subhead text-muted">{body}</p> : null}
      <form onSubmit={submit} className="flex flex-col gap-3">
        <FieldGroup>
          <Field
            label={label}
            prefix={prefix}
            placeholder={placeholder}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
            autoFocus
            enterKeyHint="done"
            className="bg-bg/40"
            {...inputProps}
          />
        </FieldGroup>
        {error ? <FormMessage>{error}</FormMessage> : null}
        <div className="flex flex-col gap-1 pt-1">
          <Button type="submit" disabled={!value.trim() || saving} aria-busy={saving}>
            {saveLabel}
          </Button>
          <Button variant="ghost" onClick={onClose} className="h-11">
            Cancel
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
