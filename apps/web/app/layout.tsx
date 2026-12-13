import type { Metadata, Viewport } from "next";
import { Backdrop } from "@/components/app/Backdrop";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Backstage",
  description: "Managerul tău de marketing AI, în buzunar.",
  applicationName: "Backstage",
  appleWebApp: { capable: true, title: "Backstage", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#070707",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ro">
      <body className="min-h-dvh text-fg antialiased">
        <Backdrop />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
