import type { JobStep } from "@bckstage/core/contracts";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Real job steps from the worker (done / running / pending), shown as a list. */
export function StepsList({ steps, className }: { steps: JobStep[]; className?: string }) {
  return (
    <ol className={cn("rounded-card bg-card px-4 py-1 [&>*+*]:border-t [&>*+*]:border-raised", className)}>
      {steps.map((s) => (
        <li key={s.key} className="flex min-h-[52px] items-center gap-3">
          <StepIcon status={s.status} />
          <span className={cn("flex-1 text-body", (s.status === "pending" || s.status === "skipped") && "text-dim")}>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}

function StepIcon({ status }: { status: JobStep["status"] }) {
  if (status === "done")
    return (
      <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-fg">
        <Check className="size-3.5 text-bg" strokeWidth={3} aria-hidden="true" />
      </span>
    );
  if (status === "failed")
    return (
      <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full bg-bad">
        <X className="size-3.5 text-bg" strokeWidth={3} aria-hidden="true" />
      </span>
    );
  if (status === "running")
    return <span aria-label="In progress" className="size-[22px] shrink-0 animate-spin rounded-full border-2 border-line border-t-fg" />;
  return <span aria-hidden="true" className="mx-0.5 size-[18px] shrink-0 rounded-full border-2 border-line" />;
}
