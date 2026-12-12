"use client";
import { useEffect, useRef, useState } from "react";
import { Copy, Share } from "lucide-react";
import { Button, useToast } from "@/components/app";
import { useInvite } from "@/lib/queries";
import { useCopyLink } from "./useCopyLink";
import { cn } from "@/lib/utils";

export const INVITE_FORM_ID = "invite-form";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Email field (optional) + the link that comes back. The submit button lives
 * in the screen's bottom action and targets this form by id.
 */
export function InviteForm({ labelName, onPendingChange }: { labelName: string; onPendingChange?: (pending: boolean) => void }) {
  const invite = useInvite();
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => onPendingChange?.(invite.isPending), [invite.isPending, onPendingChange]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (trimmed && !EMAIL.test(trimmed)) {
      setFieldError("Scrie un email întreg, ca nume@exemplu.ro, sau lasă gol.");
      return;
    }
    setFieldError(null);
    invite.mutate(trimmed || undefined, {
      onSuccess: (res) => {
        setUrl(res.url);
        setEmail("");
      },
    });
  }

  return (
    <section aria-labelledby="invite-title" className="flex flex-col gap-4 rounded-card bg-card p-4">
      <div className="flex flex-col gap-1">
        <h2 id="invite-title" className="text-title3 font-semibold tracking-sub">
          Invită un artist
        </h2>
        <p className="text-subhead text-muted text-pretty">Când se înscrie cu linkul, intră la {labelName} și ocupă un loc.</p>
      </div>
      <form id={INVITE_FORM_ID} onSubmit={submit} noValidate className="flex flex-col gap-1.5">
        <label htmlFor="invite-email" className="px-1 text-footnote text-dim">
          Emailul artistului (opțional)
        </label>
        <input
          id="invite-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="go"
          placeholder="nume@exemplu.ro"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldError) setFieldError(null);
          }}
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={fieldError ? "invite-email-error" : "invite-email-hint"}
          className={cn(
            "h-12 w-full rounded-inner bg-raised px-4 text-body text-fg placeholder:text-dim outline-none focus-visible:outline-2 focus-visible:outline-fg",
            fieldError && "outline-2 outline-bad",
          )}
        />
        {fieldError ? (
          <p id="invite-email-error" role="alert" className="px-1 text-footnote text-bad">
            {fieldError}
          </p>
        ) : (
          <p id="invite-email-hint" className="px-1 text-footnote text-dim">
            Doar ca să știi a cui e invitația.
          </p>
        )}
      </form>
      {invite.isError ? (
        <p role="alert" className="px-1 text-footnote text-bad">
          Linkul nu s-a creat. {invite.error.message} Încearcă din nou.
        </p>
      ) : null}
      {url ? <InviteLink url={url} /> : null}
    </section>
  );
}

function InviteLink({ url }: { url: string }) {
  const input = useRef<HTMLInputElement>(null);
  const copy = useCopyLink();
  const toast = useToast();
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function"), []);

  async function share() {
    try {
      await navigator.share({ title: "Intră la casa de discuri pe Backstage", url });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      toast({ text: "Nu s-a deschis distribuirea. Copiază linkul." });
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-inner bg-raised p-3" aria-live="polite">
      <p className="px-1 text-footnote font-semibold">Linkul de invitație e gata</p>
      <input
        ref={input}
        readOnly
        value={url}
        aria-label="Link de invitație"
        onFocus={(e) => e.currentTarget.select()}
        className="h-11 w-full truncate rounded-[10px] bg-bg px-3 text-subhead text-muted outline-none"
      />
      <div className="flex gap-2">
        <Button variant="secondary" size="md" onClick={() => copy(url, input.current)} className="flex-1 bg-line">
          <Copy aria-hidden="true" className="size-4" strokeWidth={2.2} />
          Copiază linkul
        </Button>
        {canShare ? (
          <Button variant="secondary" size="md" onClick={share} className="flex-1 bg-line">
            <Share aria-hidden="true" className="size-4" strokeWidth={2.2} />
            Trimite
          </Button>
        ) : null}
      </div>
    </div>
  );
}
