import { and, eq } from "drizzle-orm";
import { isLive } from "../config";
import { db } from "../db/client";
import { publishJobs, socialAccounts } from "../db/schema";
import { getPostingProvider } from "../integrations";
import { ServiceError } from "./errors";

type ZernioEvent = {
  event?: string;
  type?: string;
  account?: { _id?: string; id?: string; platform?: string };
  post?: { platforms?: { platform?: string; status?: string; platformPostId?: string; platformPostUrl?: string; errorMessage?: string }[] };
};

export async function handleZernioWebhook(rawBody: string, signature: string | null) {
  if (!isLive("zernio")) throw new ServiceError(404, "not_found", "Nu există.");
  const provider = getPostingProvider();
  if (!(await provider.verifyWebhook(rawBody, signature))) throw new ServiceError(401, "bad_signature", "Semnătură webhook greșită.");
  let payload: ZernioEvent;
  try {
    payload = JSON.parse(rawBody) as ZernioEvent;
  } catch {
    throw new ServiceError(400, "bad_payload", "Corpul webhook-ului nu e JSON.");
  }
  const kind = payload.event ?? payload.type ?? "unknown";

  if (kind.startsWith("account.") && kind.includes("disconnect")) {
    const accountId = payload.account?._id ?? payload.account?.id;
    if (accountId) await db.update(socialAccounts).set({ status: "error" }).where(eq(socialAccounts.providerAccountId, accountId));
  }

  for (const p of payload.post?.platforms ?? []) {
    if (!p.platformPostId || !p.status) continue;
    const status = p.status === "published" ? "posted" : p.status === "failed" ? "failed" : null;
    if (!status) continue;
    await db
      .update(publishJobs)
      .set({ status, url: p.platformPostUrl ?? null, error: p.errorMessage ?? null })
      .where(and(eq(publishJobs.externalPostId, p.platformPostId), eq(publishJobs.provider, "zernio")));
  }
  return { ok: true as const, event: kind };
}
