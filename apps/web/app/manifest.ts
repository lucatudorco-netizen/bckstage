import type { MetadataRoute } from "next";

// PWA manifest (D7). Icons: the speaker mascot, white on black (plan/07 §5).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Backstage",
    short_name: "Backstage",
    description: "Managerul tău de marketing AI, în buzunar.",
    lang: "ro",
    start_url: "/home",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
