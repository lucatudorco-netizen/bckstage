"use client";
import { useState } from "react";
import type { DataGap, Platform, Preference, SocialAccount } from "@bckstage/core/contracts";
import { Dot, ListGroup, ListRow } from "@/components/app";
import { PLATFORM_LABEL } from "@/lib/format";
import { AccountSheet } from "./AccountSheet";

const PLATFORM_ORDER: Platform[] = ["instagram", "tiktok", "youtube", "spotify", "facebook"];

/** Every platform, with how much we can see of it. */
export function AccountsGroup({ accounts }: { accounts: SocialAccount[] }) {
  const [editing, setEditing] = useState<Platform | null>(null);
  return (
    <>
    <ListGroup header="Connected accounts" footer="Connect an account to publish in one tap.">
      {PLATFORM_ORDER.map((platform) => {
        const account = accounts.find((a) => a.platform === platform) ?? null;
        return (
          <ListRow
            key={platform}
            title={PLATFORM_LABEL[platform]}
            subtitle={account?.handle ? formatHandle(platform, account.handle) : undefined}
            trailing={<AccountStatus account={account} spotify={platform === "spotify"} />}
            onClick={() => setEditing(platform)}
            chevron
          />
        );
      })}
    </ListGroup>
    <AccountSheet platform={editing} account={accounts.find((a) => a.platform === editing) ?? null} onClose={() => setEditing(null)} />
    </>
  );
}

function AccountStatus({ account, spotify }: { account: SocialAccount | null; spotify: boolean }) {
  if (!account) return <span>{spotify ? "Add link" : "Not added"}</span>;
  if (spotify && account.handle) return <span className="flex items-center gap-1.5"><Dot tone="ok" />Linked</span>;
  if (account.status === "error") return <span className="flex items-center gap-1.5"><Dot tone="bad" />Needs attention</span>;
  if (account.status === "pending") return <span>Connecting</span>;
  if (account.status === "disconnected") return <span>Disconnected</span>;
  if (account.connection === "manual") return <span>Handle only</span>;
  return <span className="flex items-center gap-1.5"><Dot tone="ok" />Connected</span>;
}

const formatHandle = (platform: Platform, handle: string) =>
  platform === "spotify" ? (/^(https?:|spotify:)/.test(handle) ? "Artist profile" : handle) : handle.startsWith("@") ? handle : `@${handle}`;

/** What we can't see yet, why it matters and how to fix it. */
export function DataGapsGroup({ gaps, accounts }: { gaps: DataGap[]; accounts: SocialAccount[] }) {
  const [editing, setEditing] = useState<Platform | null>(null);
  if (gaps.length === 0) {
    return (
      <ListGroup header="Missing data">
        <ListRow title="Nothing missing" subtitle="We have what we need for your plan and numbers." />
      </ListGroup>
    );
  }
  return (
    <>
    <ListGroup header="Missing data">
      {gaps.map((gap) => (
        <ListRow
          key={gap.what}
          title={gap.what}
          subtitle={
            <>
              <span className="block text-muted">{gap.fix}</span>
              <span className="block">{gap.impact}</span>
            </>
          }
          {...(platformIn(`${gap.what} ${gap.fix}`) ? { onClick: () => setEditing(platformIn(`${gap.what} ${gap.fix}`)), chevron: true } : {})}
        />
      ))}
    </ListGroup>
    <AccountSheet platform={editing} account={accounts.find((a) => a.platform === editing) ?? null} onClose={() => setEditing(null)} />
    </>
  );
}

/** "Connect TikTok" → "tiktok", so a gap row opens the right account sheet. */
function platformIn(text: string): Platform | null {
  const t = text.toLowerCase();
  return PLATFORM_ORDER.find((p) => t.includes(p)) ?? null;
}

/** Preferences learned from the artist's decisions ("You don't do: dance challenges"). */
export function LearnedGroup({ preferences }: { preferences: Preference[] }) {
  return (
    <ListGroup
      header="What I've learned about you"
      footer={preferences.length === 0 ? "When you turn down a post idea, I note why and stop suggesting it." : "I won't suggest these again."}
    >
      {preferences.length === 0 ? (
        <ListRow title="Nothing yet" subtitle="Your rejections teach me what isn't you." />
      ) : (
        preferences.map((p) => <ListRow key={p.id} title={preferenceTitle(p)} subtitle={learnedFrom(p)} />)
      )}
    </ListGroup>
  );
}

function preferenceTitle(p: Preference) {
  if (p.kind === "rejected_format") return `You don't do: ${lowerFirst(p.value)}`;
  if (p.kind === "liked_format") return `You like: ${lowerFirst(p.value)}`;
  return p.value;
}

function learnedFrom(p: Preference) {
  if (p.learnedFrom <= 0) return "From your answers";
  const n = p.learnedFrom;
  return p.kind === "rejected_format" ? `Learned from ${n} ${n === 1 ? "rejection" : "rejections"}` : `Learned from ${n} ${n === 1 ? "decision" : "decisions"}`;
}

const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
