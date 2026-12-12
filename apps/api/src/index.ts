import { serve } from "@hono/node-server";
import { app } from "./app";

const port = Number(process.env.API_PORT ?? 4000);

// requestTimeout 0: uploads up to 500 MB can take longer than Node's default 300 s.
serve({ fetch: app.fetch, port, serverOptions: { requestTimeout: 0 } }, (info) => {
  console.log(`[api] listening on http://localhost:${info.port}/api`);
});
