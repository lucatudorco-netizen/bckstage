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
    <ListGroup header="Conturi conectate">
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
  if (!account) return <span>{spotify ? "Adaugă link" : "Neadăugat"}</span>;
  if (spotify && account.handle) return <span className="flex items-center gap-1.5"><Dot tone="ok" />Adăugat</span>;
  if (account.status === "error") return <span className="flex items-center gap-1.5"><Dot tone="bad" />Verifică</span>;
  if (account.status === "pending") return <span>Se conectează</span>;
  if (account.status === "disconnected") return <span>Deconectat</span>;
  if (account.connection === "manual") return <span>Doar public</span>;
  return <span className="flex items-center gap-1.5"><Dot tone="ok" />Conectat</span>;
}

const formatHandle = (platform: Platform, handle: string) =>
  platform === "spotify" ? (/^(https?:|spotify:)/.test(handle) ? "Profil de artist" : handle) : handle.startsWith("@") ? handle : `@${handle}`;

/** What we can't see yet, why it matters and how to fix it. */
export function DataGapsGroup({ gaps, accounts }: { gaps: DataGap[]; accounts: SocialAccount[] }) {
  const [editing, setEditing] = useState<Platform | null>(null);
  if (gaps.length === 0) {
    return (
      <ListGroup header="Date lipsă">
        <ListRow title="Nu lipsește nimic" />
      </ListGroup>
    );
  }
  return (
    <>
    <ListGroup header="Date lipsă">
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
      header="Ce am învățat despre tine"
      footer={preferences.length === 0 ? undefined : "Nu ți le mai propun."}
    >
      {preferences.length === 0 ? (
        <ListRow title="Nimic încă" subtitle="Când refuzi o idee, rețin de ce și n-o mai propun." />
      ) : (
        preferences.map((p) => <ListRow key={p.id} title={preferenceTitle(p)} subtitle={learnedFrom(p)} />)
      )}
    </ListGroup>
  );
}

function preferenceTitle(p: Preference) {
  if (p.kind === "rejected_format") return `Nu faci: ${lowerFirst(p.value)}`;
  if (p.kind === "liked_format") return `Îți place: ${lowerFirst(p.value)}`;
  return p.value;
}

function learnedFrom(p: Preference) {
  if (p.learnedFrom <= 0) return "Din răspunsurile tale";
  const n = p.learnedFrom;
  // Romanian puts "de" before plural nouns from 20 up: "20 de refuzuri".
  const de = n % 100 >= 20 || (n >= 100 && n % 100 === 0) ? "de " : "";
  return p.kind === "rejected_format" ? `Din ${n} ${n === 1 ? "refuz" : `${de}refuzuri`}` : `Din ${n} ${n === 1 ? "decizie" : `${de}decizii`}`;
}

const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
