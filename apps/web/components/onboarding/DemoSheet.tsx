"use client";
import { useRouter } from "next/navigation";
import { Building2, Disc3, Guitar, Mic, type LucideIcon } from "lucide-react";
import type { DemoPersona } from "@bckstage/core/contracts";
import { ListGroup, ListRow, Sheet } from "@/components/app";
import { useDemoLogin } from "@/lib/queries";
import { demoChoices, demoCopy } from "./copy";
import { FormMessage } from "./Field";

const ICONS: Record<DemoPersona, LucideIcon> = { trap: Mic, pop: Disc3, folk: Guitar, label: Building2 };

/** Bottom sheet with the four demo profiles. Signs in as the picked one and opens its start screen. */
export function DemoSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const demo = useDemoLogin();

  function pick(persona: DemoPersona) {
    if (demo.isPending) return;
    demo.mutate(persona, { onSuccess: (res) => router.push(res.redirectTo) });
  }

  return (
    <Sheet open={open} onClose={onClose} title={demoCopy.title}>
      <p className="-mt-2 text-subhead text-muted">{demoCopy.body}</p>
      <ListGroup>
        {demoChoices.map(({ id, label, sub }) => {
          const Icon = ICONS[id];
          const busy = demo.isPending && demo.variables === id;
          return (
            <ListRow
              key={id}
              onClick={() => pick(id)}
              title={label}
              subtitle={sub}
              chevron={!busy}
              leading={
                <span className="flex size-9 items-center justify-center rounded-inner bg-raised">
                  <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
                </span>
              }
              trailing={busy ? <span aria-label="Se deschide" className="size-5 animate-spin rounded-full border-2 border-line border-t-fg" /> : undefined}
              className={demo.isPending && !busy ? "opacity-40" : undefined}
            />
          );
        })}
      </ListGroup>
      {demo.isError ? <FormMessage>{demoCopy.failed}</FormMessage> : null}
      <span className="h-1" />
    </Sheet>
  );
}
