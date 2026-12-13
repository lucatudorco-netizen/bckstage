"use client";

import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button, useToast } from "@/components/app";
import { useMakeClip } from "@/lib/queries";

/** "Fă clipul": the AI picks clips from the gallery for the idea and cuts variants; opens the progress screen. */
export function MakeClipButton({ postId, label = "Fă clipul", variant = "primary" }: { postId: string; label?: string; variant?: "primary" | "secondary" }) {
  const router = useRouter();
  const toast = useToast();
  const make = useMakeClip();
  return (
    <Button
      variant={variant}
      disabled={make.isPending}
      onClick={() =>
        make.mutate(postId, {
          onSuccess: ({ jobId }) => router.push(`/tools/refresh?post=${postId}&job=${jobId}`),
          onError: (e) => toast({ text: e.message }),
        })
      }
    >
      <Sparkles className="size-4" strokeWidth={2} aria-hidden="true" />
      {make.isPending ? "Pornim…" : label}
    </Button>
  );
}
