import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: { default: "oneVone FC Mobile", template: "%s · oneVone FC Mobile" },
  description:
    "Play ranked FC Mobile 1v1 every day. Top players win cash daily, and the best of the month win the grand prize.",
  metadataBase: new URL("https://mobile.onevonestudios.com"),
  icons: {
    icon: [{ url: "/onevone-icon.svg", type: "image/svg+xml" }],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground antialiased selection:bg-primary/30">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
