"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Download, Music2, Sparkles } from "lucide-react";
import { RefreshResult as RefreshResultSchema, type Job, type Media } from "@bckstage/core/contracts";
import { Button, EmptyState, buttonClass, useToast } from "@/components/app";
import { useTargetPost } from "@/components/refresh/RefreshClips";
import { api } from "@/lib/api-client";
import { useAttachMedia, useMedia } from "@/lib/queries";
import { cn } from "@/lib/utils";

export function parseRefreshResult(job: Job) {
  const parsed = RefreshResultSchema.safeParse(job.result ?? {});
  return parsed.success ? parsed.data : null;
}

/** What the AI understood (chosen clips, moments with why) and the 2–3 vertical variants to pick from. */
export function RefreshResultView({ job, postId }: { job: Job; postId: string | null }) {
  const result = parseRefreshResult(job);
  const media = useMedia();
  const target = useTargetPost(postId);
  const byId = new Map((media.data ?? []).map((m) => [m.id, m]));

  if (!result?.variants?.length) {
    return <EmptyState pose="off" title="Niciun clip de data asta" body="N-am găsit momente destul de bune. Alege alte clipuri." />;
  }
  const name = (id: string) => byId.get(id)?.title ?? "clipul tău";

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="understood" className="flex flex-col gap-3">
        <h2 id="understood" className="flex items-center gap-2 text-title3 font-semibold tracking-sub">
          <Sparkles className="size-5" strokeWidth={1.8} aria-hidden="true" />
          Ce a înțeles AI-ul
        </h2>
        {result.sources?.length ? (
          <ul className="flex flex-col gap-2">
            {result.sources.map((s) => (
              <li key={s.mediaId} className="rounded-card bg-card px-4 py-3">
                <p className="text-footnote font-semibold text-dim">A ales „{name(s.mediaId)}”</p>
                <p className="text-subhead text-pretty">{s.reason}</p>
              </li>
            ))}
          </ul>
        ) : null}
        <ol className="overflow-hidden rounded-card bg-card [&>*+*]:border-t [&>*+*]:border-raised">
          {(result.moments ?? []).map((m, i) => (
            <li key={`${m.mediaId}-${m.start}-${i}`} className="flex flex-col gap-0.5 px-4 py-3">
              <p className="text-subhead text-pretty">{m.reason}</p>
              <p className="text-footnote text-dim">din „{name(m.mediaId)}”</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="variants" className="flex flex-col gap-3">
        <h2 id="variants" className="text-title3 font-semibold tracking-sub">
          {result.variants.length === 1 ? "O variantă" : `${result.variants.length} variante`}
        </h2>
        <ul className="flex flex-col gap-3">
          {result.variants.map((v, i) => (
            <VariantCard key={v.mediaId} index={i} variant={v} media={byId.get(v.mediaId)} target={target} />
          ))}
        </ul>
      </section>
    </div>
  );
}

type Variant = NonNullable<NonNullable<ReturnType<typeof parseRefreshResult>>["variants"]>[number];

function VariantCard({ variant, index, media, target }: { variant: Variant; index: number; media: Media | undefined; target: ReturnType<typeof useTargetPost> }) {
  const router = useRouter();
  const toast = useToast();
  const attach = useAttachMedia();
  const src = api.mediaUrl(variant.mediaId);
  const attached = Boolean(target && target.post.media.some((m) => m.id === variant.mediaId));
  const use = () => {
    if (!target) return;
    attach.mutate(
      { postId: target.post.id, mediaId: variant.mediaId },
      {
        onSuccess: (post) => {
          toast({ text: "Adăugat în postare." });
          router.push(`/post/${post.id}`);
        },
        onError: (e) => toast({ text: e.message }),
      },
    );
  };
  return (
    <li className="flex flex-col gap-3 rounded-card bg-card p-3">
      <div className="flex gap-3">
        <video src={src} playsInline controls preload="metadata" aria-label={`Varianta ${index + 1}`} className="aspect-[9/16] w-32 shrink-0 rounded-inner bg-raised object-cover" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-1">
          <p className="text-body font-semibold text-pretty">{variant.title}</p>
          <p className="text-footnote text-muted text-pretty">{variant.why}</p>
          <p className="mt-auto flex items-center gap-1.5 text-footnote text-dim tabular-nums">
            {variant.sound.mode === "song" ? <Music2 className="size-3.5 shrink-0" aria-hidden="true" /> : null}
            {Math.round(media?.durationSec ?? variant.durationSec)}s · {variant.sound.mode === "song" ? `«${variant.sound.song}»` : "sunet original"}
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        {target ? (
          <Button size="md" className="flex-1" onClick={use} disabled={attach.isPending || attached}>
            {attached ? (
              <>
                <Check className="size-4" strokeWidth={2.6} aria-hidden="true" />
                În postare
              </>
            ) : attach.isPending ? (
              "Se adaugă…"
            ) : (
              "Alege-o"
            )}
          </Button>
        ) : null}
        <Link href={`/tools/editor/${variant.mediaId}${target ? `?post=${target.post.id}` : ""}`} className={buttonClass("secondary", "md", cn(!target && "flex-1"))}>
          Editează
        </Link>
        <a href={src} download aria-label={`Descarcă varianta ${index + 1}`} className={buttonClass("secondary", "md", "w-11 shrink-0 px-0")}>
          <Download className="size-5" strokeWidth={2} aria-hidden="true" />
        </a>
      </div>
    </li>
  );
}
