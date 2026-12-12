export type IntegrationName =
  | "anthropic"
  | "zernio"
  | "scrapecreators"
  | "apify"
  | "youtube"
  | "higgsfield"
  | "fal"
  | "webpush";

const KEY_ENV: Record<IntegrationName, string> = {
  anthropic: "ANTHROPIC_API_KEY",
  zernio: "ZERNIO_API_KEY",
  scrapecreators: "SCRAPECREATORS_API_KEY",
  apify: "APIFY_TOKEN",
  youtube: "YOUTUBE_API_KEY",
  higgsfield: "HIGGSFIELD_API_KEY",
  fal: "FAL_KEY",
  webpush: "VAPID_PRIVATE_KEY",
};

const env = (name: string) => process.env[name]?.trim() ?? "";

export function isLive(name: IntegrationName): boolean {
  if (env("BCKSTAGE_FORCE_DEMO") === "1") return false;
  const live = env("LIVE_INTEGRATIONS")
    .split(",")
    .map((s) => s.trim().toLowerCase());
  return live.includes(name) && env(KEY_ENV[name]) !== "";
}

export const config = {
  appUrl: env("APP_URL") || "http://localhost:3000",
  authUrl: env("BETTER_AUTH_URL") || env("APP_URL") || "http://localhost:3000",
  uploadDir: env("UPLOAD_DIR") || "./.data/uploads",
  demoEnabled: env("DEMO_MODE") !== "false",
  isProduction: env("NODE_ENV") === "production",
};
