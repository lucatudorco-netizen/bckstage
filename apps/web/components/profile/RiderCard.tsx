import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { PersonaSheet } from "@bckstage/core/contracts";

const RIDER_HREF = "/onboarding/profile?from=profile";

export function RiderCard({ persona }: { persona: PersonaSheet | null }) {
  if (!persona) {
    return (
      <Link href="/onboarding/connect?from=profile" className="flex items-center gap-3 rounded-card bg-card p-5 active:bg-raised">
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-body font-semibold">Profilul tău de artist nu e gata</span>
          <span className="text-subhead text-muted">Adaugă-ți conturile și îl scriu din postările tale.</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-dim" strokeWidth={2.4} />
      </Link>
    );
  }

  return (
    <Link href={RIDER_HREF} className="flex flex-col gap-3 rounded-card bg-card p-5 active:bg-raised">
      <span className="flex items-center justify-between">
        <span className="text-body font-semibold">Profilul tău de artist</span>
        <ChevronRight aria-hidden="true" className="size-4 text-dim" strokeWidth={2.4} />
      </span>
      <span className="line-clamp-3 text-subhead text-muted">{persona.who}</span>
    </Link>
  );
}
