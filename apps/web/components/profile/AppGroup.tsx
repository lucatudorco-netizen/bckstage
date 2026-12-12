"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ListGroup, ListRow, Sheet } from "@/components/app";
import { useLogout as useLogoutMutation } from "@/lib/queries";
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
          <Button variant="danger" onClick={logout.run} disabled={logout.busy}>
            {logout.busy ? "Logging out…" : "Log out"}
          </Button>
          <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
        </div>
      </Sheet>
    </>
  );
}

/** Ends the session; we leave for "/" even if the call fails (offline). */
function useLogout() {
  const router = useRouter();
  const logout = useLogoutMutation();
  const run = () => logout.mutate(undefined, { onSettled: () => router.replace("/") });
  return { run, busy: logout.isPending || logout.isSuccess };
}
