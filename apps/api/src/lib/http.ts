import { zValidator } from "@hono/zod-validator";
import type { Context } from "hono";
import type { ValidationTargets } from "hono";
import { z } from "zod";
import { ServiceError } from "@bckstage/core/services";

// Validation messages the user may see come out in Romanian (plan/20).
z.config(z.locales.ro());

/**
 * Request validation with the shared contract. Failures answer 400 with the
 * standard error shape and the first readable issue.
 */
export const validate = <T extends z.ZodType, Target extends keyof ValidationTargets>(target: Target, schema: T) =>
  zValidator(target, schema, (result, c) => {
    if (!result.success) {
      const issue = result.error.issues[0];
      const where = issue?.path.length ? `${issue.path.join(".")}: ` : "";
      return c.json({ error: { code: "invalid_request", message: `${where}${issue?.message ?? "Cerere greșită."}` } }, 400);
    }
  });

/**
 * Response validation: every answer is parsed with its contract schema, so a
 * shape drift fails here (500) instead of breaking the UI silently.
 */
export function reply<T extends z.ZodType>(c: Context, schema: T, data: z.input<T>, status: 200 | 201 | 202 = 200) {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    console.error("[api] response does not match contract", c.req.path, parsed.error.issues.slice(0, 3));
    throw new ServiceError(500, "contract_mismatch", "Ceva n-a mers la noi. Încearcă din nou.");
  }
  return c.json(parsed.data as never, status);
}
