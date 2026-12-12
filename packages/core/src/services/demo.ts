import type { DemoPersona } from "../contracts";
import { demoLabel, demoUserFor } from "../fixtures";
import { config } from "../config";
import { ServiceError } from "./errors";

export function demoTarget(persona: DemoPersona) {
  if (!config.demoEnabled) throw new ServiceError(403, "demo_disabled", "Demo-ul e oprit aici.");
  return persona === "label"
    ? { userId: demoLabel.admin.id, redirectTo: "/label" }
    : { userId: demoUserFor(persona).id, redirectTo: "/home" };
}
