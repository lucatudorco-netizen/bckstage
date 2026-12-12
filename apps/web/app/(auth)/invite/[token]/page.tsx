"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ButtonLink, ErrorState, Mascot, NavBar, Screen, Skeleton } from "@/components/app";
import { inviteCopy as copy } from "@/components/onboarding/copy";
import { ApiError } from "@/lib/api-client";
import { useInviteInfo } from "@/lib/queries";

/**
 * `/invite/[token]`: an artist accepts a label's invite.
 * Shows who invited them (`GET /api/invites/:id`); the token rides along to signup/login,
 * which accept it once the artist is signed in.
 */
export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const info = useInviteInfo(token);
  const query = `?invite=${encodeURIComponent(token)}`;

  const missing = info.error instanceof ApiError && info.error.status === 404;
  const status = missing ? "missing" : info.data?.status;
  const dead = status && status !== "pending" ? copy.dead[status] : null;

  return (
    <Screen
      bottom={
        info.isPending || (info.isError && !missing) ? undefined : dead ? (
          <div className="flex flex-col gap-1">
            <ButtonLink href={status === "accepted" ? "/login" : "/"}>{status === "accepted" ? copy.login : copy.deadAction}</ButtonLink>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <ButtonLink href={`/signup${query}`}>{copy.join}</ButtonLink>
            <Link href={`/login${query}`} className="flex min-h-11 items-center justify-center text-subhead text-muted active:text-fg">
              {copy.login}
            </Link>
          </div>
        )
      }
    >
      <NavBar back="/" />
      <div className="flex flex-1 flex-col items-center justify-center gap-8 pb-8 text-center">
        <Mascot size={120} pose={dead ? "off" : "idle"} className="animate-in fade-in zoom-in-95 duration-700 motion-reduce:animate-none" />
        {info.isPending ? (
          <div aria-busy="true" aria-label="Se încarcă invitația" className="flex w-full flex-col items-center gap-3">
            <Skeleton className="h-8 w-60 rounded-xl" />
            <Skeleton className="h-5 w-72 rounded-full" />
            <Skeleton className="h-5 w-56 rounded-full" />
          </div>
        ) : info.isError && !missing ? (
          <ErrorState message={info.error.message} onRetry={() => info.refetch()} />
        ) : (
          <div className="flex flex-col items-center gap-3">
            <h1 className="text-title1 font-bold text-balance tracking-title">
              {dead ? copy.deadTitle : info.data ? copy.titleNamed(info.data.labelName) : copy.title}
            </h1>
            <p className="max-w-[320px] text-body font-medium text-pretty text-muted">{dead ?? copy.body}</p>
          </div>
        )}
      </div>
    </Screen>
  );
}
