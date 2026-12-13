"use client";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/app";
import { useJuryLogin } from "@/lib/queries";

/** One tap into Holy Molly's account for the jury. */
export function useJuryEntry() {
  const router = useRouter();
  const toast = useToast();
  const jury = useJuryLogin();
  const enter = () => {
    if (jury.isPending) return;
    jury.mutate(undefined, {
      onSuccess: (res) => router.push(res.redirectTo),
      onError: (err) => toast({ text: err.message }),
    });
  };
  return { enter, busy: jury.isPending };
}
