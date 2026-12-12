import type { HttpBindings } from "@hono/node-server";
import type { Viewer } from "@bckstage/core/services";

export type AppEnv = {
  Bindings: HttpBindings;
  Variables: { viewer: Viewer | null };
};
