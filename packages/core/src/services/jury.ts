import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { user } from "../db/auth-schema";
import { ServiceError } from "./errors";

/** The account the jury opens with one tap: a real artist analysed from public data (Holy Molly). */
export const JURY_EMAIL = () => (process.env.JURY_EMAIL || "holymolly@jury.bckstage.ro").trim().toLowerCase();

export async function juryTarget(): Promise<{ userId: string; redirectTo: string }> {
  const [row] = await db.select({ id: user.id }).from(user).where(eq(user.email, JURY_EMAIL()));
  if (!row) throw new ServiceError(404, "jury_not_ready", "Contul pentru juriu nu e gata încă. Revino în câteva minute.");
  return { userId: row.id, redirectTo: "/home?welcome=1" };
}
