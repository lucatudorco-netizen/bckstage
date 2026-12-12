"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import type { PublishPlatform, SocialAccount } from "@bckstage/core/contracts";
import { Button, ErrorState, LargeTitle, NavBar, Screen, Skeleton, useToast } from "@/components/app";
import { AccountRow, PillButton, StatusLabel } from "@/components/onboarding/AccountRow";
import { FormMessage } from "@/components/onboarding/Field";
import { InputSheet } from "@/components/onboarding/InputSheet";
import { connectCopy as copy, socialPlatforms } from "@/components/onboarding/copy";
import { api, ApiError } from "@/lib/api-client";
import { useAnalyze, useMe, useProfile, useSaveAccounts, useSyncAccounts } from "@/lib/queries";
import { CONNECT_RETURN_KEY, SAVED_TOAST } from "@/components/profile/AccountSheet";

type SheetTarget = PublishPlatform | "spotify" | null;

const SPOTIFY_ARTIST = /(open\.spotify\.com\/(intl-[a-z-]+\/)?artist\/[A-Za-z0-9]+)|(spotify:artist:[A-Za-z0-9]+)/;
const cleanHandle = (h: string) => h.trim().replace(/^@+/, "").replace(/\s+/g, "");

/** `/onboarding/connect` (step 1 of 3): connect accounts or add public handles, then start the analysis. */
function Connect() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const profile = useProfile();
  const me = useMe();
  const save = useSaveAccounts();
  const sync = useSyncAccounts();
  const analyze = useAnalyze();
  const [sheet, setSheet] = useState<SheetTarget>(null);
  const [connecting, setConnecting] = useState<PublishPlatform | null>(null);
  const [connectError, setConnectError] = useState<string | null>(null);

  const accounts = profile.data?.accounts ?? [];
  const connectedParam = params.get("connected");
  const onboarded = me.data?.onboarded === true;

  // Onboarding is done and this isn't a provider return: nothing to do here (no loop back into setup).
  useEffect(() => {
    if (onboarded && !connectedParam) router.replace("/home");
  }, [onboarded, connectedParam, router]);
  const accountFor = (p: string): SocialAccount | undefined => accounts.find((a) => a.platform === p);

  // Ask the provider what it connected. If it doesn't list the platform yet, keep it as pending.
  useProviderReturn(connectedParam, Boolean((profile.data || profile.isError) && (me.data || me.isError)), accountFor, async (platform, handle) => {
    // Opened from Profile (or by an artist who's already set up): go back there, not into onboarding.
    const returnTo = takeReturn() ?? (onboarded ? "/profile" : null);
    try {
      const synced = await sync.mutateAsync();
      const confirmed = synced.some((a) => a.platform === platform && a.connection === "provider" && a.status === "connected");
      if (!confirmed) await save.mutateAsync({ accounts: [{ platform, handle, connection: "provider" }] });
      toast({ text: confirmed ? (returnTo ? `${labelOf(platform)} conectat. ${SAVED_TOAST.replace(/^[^.]*\.\s*/, "")}` : copy.connectedToast(labelOf(platform))) : copy.pendingToast(labelOf(platform)) });
    } catch (e) {
      const message = e instanceof Error ? e.message : "N-a mers. Încearcă din nou.";
      if (returnTo) toast({ text: `${labelOf(platform)} nu s-a conectat. ${message} Încearcă din nou din Profil.` });
      else setConnectError(message);
    } finally {
      router.replace(returnTo ?? "/onboarding/connect");
    }
  });

  async function connect(platform: PublishPlatform) {
    setConnecting(platform);
    setConnectError(null);
    try {
      const { url } = await api.connectUrl(platform);
      window.location.assign(url);
    } catch (e) {
      setConnectError(e instanceof Error ? e.message : "N-a mers. Încearcă din nou.");
      setConnecting(null);
    }
  }

  function start() {
    analyze.mutate(undefined, { onSuccess: ({ jobId }) => router.push(`/onboarding/analyzing?job=${jobId}`) });
  }

  const spotify = accountFor("spotify");
  const socialTarget = sheet && sheet !== "spotify" ? sheet : null;

  return (
    <Screen
      bottom={
        <div className="flex flex-col gap-1">
          {analyze.isError ? <FormMessage>{analyze.error.message}</FormMessage> : null}
          <Button onClick={start} disabled={analyze.isPending || accounts.length === 0} aria-busy={analyze.isPending}>
            {copy.continue}
          </Button>
          <Button variant="ghost" onClick={start} disabled={analyze.isPending || profile.isError} className="h-11">
            {copy.skip}
          </Button>
        </div>
      }
    >
      <NavBar back="/" fixedBack progress={{ step: 1, of: 3 }} />
      <LargeTitle title={copy.title} subtitle={copy.sub} />

      <div className="flex flex-col gap-4 pt-2">
        {profile.isPending ? (
          <Skeleton className="h-64" />
        ) : profile.isError ? (
          <ErrorState message={profile.error.message} onRetry={isClientError(profile.error) ? undefined : () => profile.refetch()} />
        ) : (
          <div className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
            {socialPlatforms.map((p) => {
              const acc = accountFor(p.id);
              const viaProvider = acc?.connection === "provider" && (acc.status === "connected" || acc.status === "pending");
              const manual = acc?.connection === "manual" && acc.handle ? acc.handle : null;
              return (
                <AccountRow
                  key={p.id}
                  label={p.label}
                  subtitle={viaProvider ? (acc.handle ? `@${acc.handle}` : p.reads) : manual ? copy.manual(manual) : copy.orHandle}
                  onOpen={viaProvider ? undefined : () => setSheet(p.id)}
                  trailing={
                    viaProvider ? (
                      <StatusLabel tone={acc.status === "connected" ? "ok" : "dim"}>{acc.status === "connected" ? copy.connected : copy.pending}</StatusLabel>
                    ) : (
                      <PillButton onClick={() => connect(p.id)} busy={connecting === p.id} label={`${copy.connect} ${p.label}`}>
                        {copy.connect}
                      </PillButton>
                    )
                  }
                />
              );
            })}
            <AccountRow
              label={copy.spotify}
              subtitle={spotify?.handle ? (spotify.handle.startsWith("http") ? copy.spotifyAdded : spotify.handle) : copy.spotifySub}
              onOpen={() => setSheet("spotify")}
              trailing={
                spotify ? (
                  <StatusLabel tone="ok">Adăugat</StatusLabel>
                ) : (
                  <PillButton variant="secondary" onClick={() => setSheet("spotify")}>
                    {copy.addLink}
                  </PillButton>
                )
              }
            />
          </div>
        )}

        {connectError ? <FormMessage>{connectError}</FormMessage> : null}

        <p className="flex gap-2.5 px-1 text-footnote text-dim">
          <Lock className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
          {copy.trust}
        </p>
      </div>

      <InputSheet
        open={socialTarget !== null}
        onClose={() => setSheet(null)}
        title={copy.handleSheetTitle(labelOf(socialTarget ?? "tiktok"))}
        body={copy.handleSheetBody}
        label="Nume"
        prefix="@"
        initial={socialTarget ? (accountFor(socialTarget)?.handle ?? "") : ""}
        placeholder="numeletău"
        saveLabel={copy.handleSave}
        inputProps={{ autoCapitalize: "none", autoCorrect: "off", spellCheck: false, autoComplete: "off", inputMode: "text" }}
        validate={(v) => (cleanHandle(v) ? null : "Scrie numele fără spații.")}
        onSave={async (v) => {
          if (!socialTarget) return;
          await save.mutateAsync({ accounts: [{ platform: socialTarget, handle: cleanHandle(v), connection: "manual" }] });
          toast({ text: copy.savedToast(`Numele de ${labelOf(socialTarget)}`) });
        }}
      />

      <InputSheet
        open={sheet === "spotify"}
        onClose={() => setSheet(null)}
        title={copy.spotifySheetTitle}
        body={copy.spotifySheetBody}
        label="Link de artist"
        initial={spotify?.handle?.startsWith("http") ? spotify.handle : ""}
        placeholder="open.spotify.com/artist/…"
        saveLabel={copy.spotifySave}
        inputProps={{ type: "url", inputMode: "url", autoCapitalize: "none", autoCorrect: "off", spellCheck: false, autoComplete: "url" }}
        validate={(v) => (SPOTIFY_ARTIST.test(v) ? null : copy.spotifyInvalid)}
        onSave={async (v) => {
          const url = v.startsWith("http") || v.startsWith("spotify:") ? v : `https://${v}`;
          await save.mutateAsync({ accounts: [{ platform: "spotify", handle: url, connection: "manual" }], spotifyArtistUrl: url });
          toast({ text: copy.savedToast("Linkul de Spotify") });
        }}
      />
    </Screen>
  );
}

/** The page to go back to after a provider redirect started outside onboarding (read once). */
function takeReturn(): string | null {
  try {
    const v = sessionStorage.getItem(CONNECT_RETURN_KEY);
    sessionStorage.removeItem(CONNECT_RETURN_KEY);
    return v && v.startsWith("/") && !v.startsWith("//") ? v : null;
  } catch {
    return null;
  }
}

/** 4xx (no artist profile, signed out) won't fix itself on retry. */
const isClientError = (e: Error) => e instanceof ApiError && e.status >= 400 && e.status < 500;

const labelOf = (p: string) => socialPlatforms.find((s) => s.id === p)?.label ?? "Spotify";

/**
 * Coming back from the connect provider (`?connected=tiktok`): save that account once,
 * keeping the handle we already know so it isn't wiped.
 */
function useProviderReturn(
  connected: string | null,
  ready: boolean,
  accountFor: (p: string) => SocialAccount | undefined,
  onReturn: (platform: PublishPlatform, handle: string | null) => void,
) {
  const handled = useRef(false);
  useEffect(() => {
    if (!connected || !ready || handled.current) return;
    const platform = socialPlatforms.find((p) => p.id === connected)?.id;
    if (!platform) return;
    handled.current = true;
    onReturn(platform, accountFor(platform)?.handle ?? null);
  }, [connected, ready, accountFor, onReturn]);
}

export default function ConnectPage() {
  return (
    <Suspense>
      <Connect />
    </Suspense>
  );
}
