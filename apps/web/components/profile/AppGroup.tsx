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
      <ListGroup header="Aplicația">
        <ListRow title="Instalează pe telefon" trailing={env?.standalone ? <span>Instalată</span> : undefined} href="/install" />
        <ListRow title="Conturi demo și scenarii" href="/dev" />
        <ListRow title="Ieși din cont" subtitle={email ? `Conectat ca ${email}` : undefined} onClick={() => setConfirming(true)} />
      </ListGroup>
      <Sheet open={confirming} onClose={() => setConfirming(false)} title="Ieși din Backstage?">
        <p className="text-subhead text-muted">Profilul, planul și postările rămân salvate.</p>
        <div className="flex flex-col gap-2 pb-2">
          <Button variant="danger" onClick={logout.run} disabled={logout.busy}>
            {logout.busy ? "Ieșim…" : "Ieși din cont"}
          </Button>
          <Button variant="ghost" onClick={() => setConfirming(false)}>Anulează</Button>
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
