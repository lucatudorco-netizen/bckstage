"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { PublishPlatform, type PlannedPost } from "@bckstage/core/contracts";
import { Chip } from "@/components/app/Chip";
import { useToast } from "@/components/app/Toast";
import { PLATFORM_LABEL } from "@/lib/format";
import { usePatchPlannedPost } from "@/lib/queries";
import { Section } from "./Section";

/** Where this post goes. Optimistic: the chip flips right away and flips back if the save fails. */
export function PlatformPicker({ post, locked }: { post: PlannedPost; locked: boolean }) {
  const toast = useToast();
  const patch = usePatchPlannedPost(post.id);
  const [optimistic, setOptimistic] = useState<PlannedPost["platforms"] | null>(null);
  const selected = optimistic ?? post.platforms;

  const toggle = (p: PlannedPost["platforms"][number]) => {
    const next = selected.includes(p) ? selected.filter((x) => x !== p) : [...selected, p];
    if (!next.length) return toast({ text: "Păstrează cel puțin o platformă." });
    setOptimistic(next);
    patch.mutate(
      { platforms: next },
      {
        onSettled: () => setOptimistic(null),
        onError: (e) => toast({ text: e.message }),
      },
    );
  };

  if (locked) return null;
  return (
    <Section title="Unde postezi">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Platforme">
        {PublishPlatform.options.map((p) => {
          const on = selected.includes(p);
          return (
            <Chip key={p} selected={on} onClick={() => toggle(p)} className="h-11 px-4">
              {on ? <Check className="size-4" strokeWidth={2.6} aria-hidden="true" /> : null}
              {PLATFORM_LABEL[p]}
            </Chip>
          );
        })}
      </div>
    </Section>
  );
}
