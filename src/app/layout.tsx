import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SonnerProvider } from "@/components/sonner-provider";
import "./globals.css";

const description =
  "Explore FUTO, find the places that matter, and meet the people who make campus feel like home.";

export const metadata: Metadata = {
  metadataBase: new URL("https://futolife.app"),
  title: {
    default: "FUTO Life — Explore your campus",
    template: "%s | FUTO Life",
  },
  description,
  applicationName: "FUTO Life",
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: "FUTO Life",
    title: "FUTO Life — Explore your campus",
    description,
    url: "https://futolife.app",
    locale: "en_NG",
  },
  twitter: {
    card: "summary",
    title: "FUTO Life — Explore your campus",
    description,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
  themeColor: "#f7f6f2",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <SonnerProvider />
      </body>
    </html>
  );
}
