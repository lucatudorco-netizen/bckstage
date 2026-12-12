import { APP_NAME } from "@bckstage/core";

// pg-boss queues and the simulated pipeline are added in a later P0 chunk.
console.log(`[worker] ${APP_NAME} worker started (no queues yet)`);

// Keep the process alive so `pnpm dev` shows it running.
setInterval(() => {}, 1 << 30);
