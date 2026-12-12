import type { MetadataRoute } from "next";

// PWA manifest (D7). Icons are P0 placeholders; Track A replaces them in A10.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Backstage",
    short_name: "Backstage",
    description: "Your AI marketing manager, in your pocket.",
    start_url: "/home",
    display: "standalone",
    background_color: "#1E1D21",
    theme_color: "#1E1D21",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
