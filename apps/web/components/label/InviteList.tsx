"use client";
import { Copy } from "lucide-react";
import type { Invite } from "@bckstage/core/contracts";
import { Dot, Mascot, Skeleton } from "@/components/app";
import { relativeDay } from "@/lib/format";
import { useCopyLink } from "./useCopyLink";

const STATUS: Record<Invite["status"], string> = {
  pending: "În așteptare",
  accepted: "Acceptată",
  expired: "Expirată",
  canceled: "Anulată",
};

export function InviteList({ invites }: { invites: Invite[] }) {
  const copy = useCopyLink();
  return (
    <section aria-labelledby="invites-title" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between px-1">
        <h2 id="invites-title" className="text-title3 font-semibold tracking-sub">
          Invitații
        </h2>
        {invites.length > 0 ? <span className="text-footnote text-dim tabular-nums">{invites.filter((i) => i.status === "pending").length} în așteptare</span> : null}
      </div>
      {invites.length === 0 ? (
        <div className="flex items-center gap-4 rounded-card bg-card px-4 py-5">
          <Mascot size={44} />
          <p className="text-subhead text-muted text-pretty">Nicio invitație încă. Creează un link mai sus.</p>
        </div>
      ) : (
        <ul className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
          {invites.map((inv) => (
            <li key={inv.id} className="flex min-h-[60px] items-center gap-3 py-2.5 pr-2 pl-4">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-body">{inv.email ?? "Invitație prin link"}</span>
                <span className="text-footnote text-dim">Creată {createdLabel(inv.createdAt)}</span>
              </span>
              <InviteStatus status={inv.status} />
              {inv.status === "pending" ? (
                <button
                  type="button"
                  onClick={() => copy(inv.url)}
                  aria-label={`Copiază linkul${inv.email ? ` pentru ${inv.email}` : ""}`}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted active:bg-raised"
                >
                  <Copy aria-hidden="true" className="size-[18px]" strokeWidth={2} />
                </button>
              ) : (
                <span aria-hidden="true" className="size-11 shrink-0" />
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function InviteStatus({ status }: { status: Invite["status"] }) {
  if (status === "accepted")
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 text-footnote text-muted">
        <Dot tone="ok" /> {STATUS.accepted}
      </span>
    );
  return <span className={`shrink-0 text-footnote ${status === "pending" ? "text-muted" : "text-dim"}`}>{STATUS[status]}</span>;
}

/** "Creată azi", "Creată ieri", "Creată sâm. 5 dec.". */
function createdLabel(iso: string): string {
  const day = relativeDay(iso);
  return day.charAt(0).toLowerCase() + day.slice(1);
}

export function InviteListSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Se încarcă invitațiile">
      <Skeleton className="h-6 w-24 rounded-full" />
      <Skeleton className="h-[180px]" />
    </div>
  );
}
