"use client";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Platform, PublishPlatform, SocialAccount } from "@bckstage/core/contracts";
import { Button, Sheet, useToast } from "@/components/app";
import { Field, FieldGroup, FormMessage } from "@/components/onboarding/Field";
import { api } from "@/lib/api-client";
import { PLATFORM_LABEL } from "@/lib/format";
import { keys, useSaveAccounts } from "@/lib/queries";

/** Where the connect page sends the artist after the provider redirect (it lands on /onboarding/connect). */
export const CONNECT_RETURN_KEY = "bk:connect-return";

const PUBLISHABLE: Platform[] = ["tiktok", "instagram", "youtube", "facebook"];
const SPOTIFY_ARTIST = /(open\.spotify\.com\/(intl-[a-z-]+\/)?artist\/[A-Za-z0-9]+)|(spotify:artist:[A-Za-z0-9]+)/;
const cleanHandle = (h: string) => h.trim().replace(/^@+/, "").replace(/\s+/g, "");
export const SAVED_TOAST = "Salvat. Îți actualizăm cifrele.";

/** One account, edited in place from Profile: connect through the provider, or give a handle / Spotify link. Never re-runs onboarding. */
export function AccountSheet({ platform, account, onClose }: { platform: Platform | null; account: SocialAccount | null; onClose: () => void }) {
  return (
    <Sheet open={platform !== null} onClose={onClose} title={platform ? PLATFORM_LABEL[platform] : undefined}>
      {platform ? <AccountForm key={platform} platform={platform} account={account} onClose={onClose} /> : null}
    </Sheet>
  );
}

function AccountForm({ platform, account, onClose }: { platform: Platform; account: SocialAccount | null; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const save = useSaveAccounts();
  const spotify = platform === "spotify";
  const canConnect = PUBLISHABLE.includes(platform);
  const label = PLATFORM_LABEL[platform] ?? platform;
  const [value, setValue] = useState(spotify ? (account?.handle?.startsWith("http") ? account.handle : "") : (account?.handle ?? ""));
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  const connected = account?.connection === "provider" && account.status === "connected";
  const broken = account?.status === "error" || account?.status === "disconnected" || account?.status === "pending";

  async function connect() {
    setConnecting(true);
    setConnectError(null);
    try {
      const { url } = await api.connectUrl(platform as PublishPlatform);
      try {
        sessionStorage.setItem(CONNECT_RETURN_KEY, "/profile");
      } catch {
        /* private mode: the connect page still returns to Profile for onboarded artists */
      }
      window.location.assign(url);
    } catch (e) {
      setConnectError(e instanceof Error ? e.message : "Linkul de conectare nu s-a deschis. Încearcă din nou.");
      setConnecting(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = value.trim();
    if (!v || save.isPending) return;
    if (spotify && !SPOTIFY_ARTIST.test(v)) return setError("Nu pare un link de artist Spotify. Trebuie să conțină open.spotify.com/artist/.");
    if (!spotify && !cleanHandle(v)) return setError("Scrie numele de utilizator fără spații.");
    setError(null);
    const url = v.startsWith("http") || v.startsWith("spotify:") ? v : `https://${v}`;
    try {
      await save.mutateAsync(
        spotify
          ? { accounts: [{ platform: "spotify", handle: url, connection: "manual" }], spotifyArtistUrl: url }
          : { accounts: [{ platform, handle: cleanHandle(v), connection: account?.connection === "provider" ? "provider" : "manual" }] },
      );
      await Promise.all([keys.profile, keys.home, keys.analytics, keys.me].map((queryKey) => qc.invalidateQueries({ queryKey })));
      toast({ text: SAVED_TOAST });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nu s-a salvat. Încearcă din nou.");
    }
  }

  return (
    <>
      <p className="-mt-2 text-subhead text-muted text-pretty">{statusLine(platform, account)}</p>

      {canConnect ? (
        <div className="flex flex-col gap-2">
          <Button onClick={connect} disabled={connecting} aria-busy={connecting} variant={connected ? "secondary" : "primary"}>
            {connecting ? "Se deschide…" : connected ? `Reconectează ${label}` : broken ? `Conectează ${label} din nou` : `Conectează ${label}`}
          </Button>
          {connectError ? (
            <FormMessage>
              {connectError}{" "}
              <button type="button" onClick={connect} className="font-semibold text-fg underline underline-offset-2">
                Reîncearcă
              </button>
            </FormMessage>
          ) : null}
        </div>
      ) : null}

      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        {canConnect ? <h3 className="pt-1 text-footnote font-semibold text-dim">Sau doar numele de utilizator</h3> : null}
        <FieldGroup>
          <Field
            label={spotify ? "Link de artist" : "Utilizator"}
            prefix={spotify ? undefined : "@"}
            placeholder={spotify ? "open.spotify.com/artist/…" : "numeletau"}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
            enterKeyHint="done"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="off"
            inputMode={spotify ? "url" : "text"}
            type={spotify ? "url" : "text"}
            className="bg-bg/40"
          />
        </FieldGroup>
        {error ? <FormMessage>{error}</FormMessage> : spotify ? <FormMessage tone="muted">În Spotify: pagina ta de artist, ···, Distribuie, Copiază linkul.</FormMessage> : null}
        <Button type="submit" variant={canConnect ? "secondary" : "primary"} disabled={!value.trim() || save.isPending} aria-busy={save.isPending}>
          {save.isPending ? "Se salvează…" : spotify ? "Salvează linkul" : "Salvează"}
        </Button>
        <Button variant="ghost" onClick={onClose} className="-mt-2 mb-1 h-11">
          Anulează
        </Button>
      </form>
    </>
  );
}

function statusLine(platform: Platform, account: SocialAccount | null): string {
  const label = PLATFORM_LABEL[platform] ?? platform;
  if (!account) return platform === "spotify" ? "Adaugă linkul de artist ca să-ți vedem stream-urile și ascultătorii." : `Încă nu ai adăugat ${label}.`;
  if (account.status === "error") return `${label} nu mai merge. Conectează-l din nou.`;
  if (account.status === "pending") return `${label} nu s-a conectat până la capăt. Încearcă din nou.`;
  if (account.status === "disconnected") return `${label} e deconectat. Conectează-l ca să publici din Backstage.`;
  if (account.connection === "manual") return platform === "spotify" ? "Linkul e salvat. Citim cifrele tale publice." : `Vedem doar postările publice. Conectează-l ca să publici dintr-o atingere.`;
  return `Conectat${account.publishHandle || account.handle ? ` ca @${account.publishHandle ?? account.handle}` : ""}. Publici dintr-o atingere.`;
}
