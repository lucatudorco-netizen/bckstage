"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Button, ListGroup, ListRow, Sheet } from "@/components/app";
import { usePwaEnv } from "./usePwaEnv";

/** Install, dev shortcuts and log out. */
export function AppGroup({ email }: { email: string | null }) {
  const { env } = usePwaEnv();
  const [confirming, setConfirming] = useState(false);
  const logout = useLogout();

  return (
    <>
      <ListGroup header="App">
        <ListRow title="Install on your phone" trailing={env?.standalone ? <span>Installed</span> : undefined} href="/install" />
        <ListRow title="Dev shortcuts" subtitle="Demo accounts and scenarios" href="/dev" />
        <ListRow title="Log out" subtitle={email ? `Signed in as ${email}` : undefined} onClick={() => setConfirming(true)} />
      </ListGroup>
      <Sheet open={confirming} onClose={() => setConfirming(false)} title="Log out of Backstage?">
        <p className="text-subhead text-muted">Your rider, plan and posts stay saved. You can log back in any time.</p>
        <div className="flex flex-col gap-2 pb-2">
          <Button variant="danger" onClick={() => void logout.run()} disabled={logout.busy}>
            {logout.busy ? "Logging out…" : "Log out"}
          </Button>
          <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
        </div>
      </Sheet>
    </>
  );
}

/**
 * Ends the Better Auth session. The api client has no sign-out call yet, so this
 * posts to the auth endpoint directly; we leave for "/" even if the call fails.
 */
function useLogout() {
  const router = useRouter();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await fetch("/api/auth/sign-out", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: "{}" });
    } catch {
      // Offline: the cookie stays, but the artist still lands on the welcome screen.
    }
    qc.clear();
    router.replace("/");
  };
  return { run, busy };
}
