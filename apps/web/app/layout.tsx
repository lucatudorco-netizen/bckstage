import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "./providers";

// P0 keeps this bare on purpose: theme, fonts and the phone shell come from
// Track A's design system (plan/07-track-a.md).
export const metadata: Metadata = {
  title: "Backstage",
  description: "Your AI marketing manager, in your pocket.",
  applicationName: "Backstage",
};

export const viewport: Viewport = {
  themeColor: "#1E1D21",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
