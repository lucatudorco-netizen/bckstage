import type { DemoPersona } from "../contracts";
import { demoLabel, demoUserFor } from "../fixtures";
import { config } from "../config";
import { ServiceError } from "./errors";

/** Which seeded user a demo persona signs in as, and where the UI goes next. */
export function demoTarget(persona: DemoPersona) {
  if (!config.demoEnabled) throw new ServiceError(403, "demo_disabled", "The demo is turned off here.");
  return persona === "label"
    ? { userId: demoLabel.admin.id, redirectTo: "/label" }
    : { userId: demoUserFor(persona).id, redirectTo: "/home" };
}
