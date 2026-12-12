import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";

// Design system v2: plan/07-track-a.md. One dark theme, SF Pro (system font).
export const metadata: Metadata = {
  title: "Backstage",
  description: "Your AI marketing manager, in your pocket.",
  applicationName: "Backstage",
  appleWebApp: { capable: true, title: "Backstage", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-bg text-fg antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
