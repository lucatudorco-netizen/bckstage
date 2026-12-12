import type { NextConfig } from "next";

// apps/web is frontend only. In dev, /api/* is proxied to apps/api (Hono) so
// the session cookie stays same-origin. In production the reverse proxy does it.
const API_URL = process.env.API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  // The shared Zod contracts are TypeScript source in the workspace.
  transpilePackages: ["@bckstage/core"],
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  // Dev only: music videos go through the /api rewrite (prod uses Caddy, 500 MB).
  experimental: { proxyClientMaxBodySize: "500mb" },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
