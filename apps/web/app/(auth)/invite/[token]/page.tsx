"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ButtonLink, Mascot, NavBar, Screen } from "@/components/app";
import { inviteCopy } from "@/components/onboarding/copy";

/**
 * `/invite/[token]`: an artist accepts a label's invite.
 * No endpoint returns the invite's label yet (see summary), so the copy stays generic.
 * The token rides along to signup/login; accepting it is B1.
 */
export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const query = `?invite=${encodeURIComponent(token)}`;
  return (
    <Screen
      bottom={
        <div className="flex flex-col gap-1">
          <ButtonLink href={`/signup${query}`}>{inviteCopy.join}</ButtonLink>
          <Link href={`/login${query}`} className="flex min-h-11 items-center justify-center text-subhead text-muted active:text-fg">
            {inviteCopy.login}
          </Link>
        </div>
      }
    >
      <NavBar back="/" />
      <div className="flex flex-1 flex-col items-center justify-center gap-8 pb-8 text-center">
        <Mascot size={120} className="animate-in fade-in zoom-in-95 duration-700 motion-reduce:animate-none" />
        <div className="flex flex-col items-center gap-3">
          <h1 className="text-title1 font-bold text-balance tracking-title">{inviteCopy.title}</h1>
          <p className="max-w-[320px] text-body font-medium text-pretty text-muted">{inviteCopy.body}</p>
        </div>
      </div>
    </Screen>
  );
}
