import { serve } from "@hono/node-server";
import { app } from "./app";

const port = Number(process.env.API_PORT ?? 4000);

serve({ fetch: app.fetch, port, serverOptions: { requestTimeout: 0 } }, (info) => {
  console.log(`[api] listening on http://localhost:${info.port}/api`);
});
