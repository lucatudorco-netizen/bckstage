"use client";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import type { PersonaSheet } from "@bckstage/core/contracts";
import { Pill, useToast } from "@/components/app";
import { riderCopy as copy } from "@/components/onboarding/copy";
import { FormMessage } from "@/components/onboarding/Field";
import { InputSheet } from "@/components/onboarding/InputSheet";
import { usePatchProfile } from "@/lib/queries";
import { RowCard, Section } from "./parts";

type NeverItem = PersonaSheet["neverDoes"][number];

/**
 * "Never does", editable: remove (optimistic, with undo) and add.
 * Saves the whole list through PATCH /api/artist/profile (each save is a new rider version).
 */
export function NeverDoesSection({
  items,
  editable,
  reveal,
  order,
}: {
  items: NeverItem[];
  editable: boolean;
  reveal: boolean;
  order: number;
}) {
  const patch = usePatchProfile();
  const toast = useToast();
  const [hidden, setHidden] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visible = items.filter((i) => !hidden.includes(i.item));

  function save(neverDoes: NeverItem[]) {
    setError(null);
    return patch.mutateAsync({ persona: { neverDoes } });
  }

  function remove(item: NeverItem) {
    const before = items;
    setHidden((h) => [...h, item.item]);
    save(before.filter((i) => i.item !== item.item))
      .then(() => {
        toast({
          text: copy.neverRemoved(item.item),
          action: {
            label: "Anulează",
            onClick: () =>
              void save(before).catch(() => setError(copy.saveFailed)),
          },
        });
      })
      .catch(() => setError(copy.saveFailed))
      .finally(() => setHidden((h) => h.filter((x) => x !== item.item)));
  }

  // The sheet sits outside the Section: the reveal animation leaves a transform on it,
  // which would trap the sheet's position: fixed inside the section.
  return (
    <>
      <Section
        title={copy.never}
        footer={copy.neverFoot}
        reveal={reveal}
        order={order}
      >
        <RowCard>
          {visible.map((n) => (
            <div
              key={n.item}
              className="flex items-center gap-3 py-3 pl-4 pr-1.5"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-body font-medium">{n.item}</span>
                <span className="text-footnote text-dim">{n.reason}</span>
                <span className="pt-0.5">
                  <Pill>{copy.neverFrom[n.from]}</Pill>
                </span>
              </div>
              {editable ? (
                <button
                  type="button"
                  onClick={() => remove(n)}
                  aria-label={`Șterge ${n.item}`}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-dim active:bg-raised active:text-fg"
                >
                  <X
                    className="size-[18px]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </button>
              ) : null}
            </div>
          ))}
          {editable ? (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="flex min-h-[52px] w-full items-center gap-3 px-4 text-left text-body active:bg-raised"
            >
              <Plus
                className="size-5 text-muted"
                strokeWidth={2}
                aria-hidden="true"
              />
              {copy.neverAdd}
            </button>
          ) : null}
        </RowCard>
        {error ? <FormMessage>{error}</FormMessage> : null}
      </Section>

      <InputSheet
        open={adding}
        onClose={() => setAdding(false)}
        title={copy.neverAddTitle}
        label="Niciodată"
        placeholder={copy.neverAddPlaceholder}
        saveLabel={copy.neverAddSave}
        inputProps={{ autoCapitalize: "sentences", autoComplete: "off" }}
        validate={(v) =>
          items.some((i) => i.item.toLowerCase() === v.toLowerCase())
            ? "E deja pe listă."
            : null
        }
        onSave={(v) =>
          save([...items, { item: v, reason: "Adăugat de tine", from: "artist" }])
        }
      />
    </>
  );
}
