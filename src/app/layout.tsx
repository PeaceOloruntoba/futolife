import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SplashScreen } from "@/components/splash-screen";
import "./globals.css";
import "@/features/community/community.css";
import "@/features/editorial/editorial.css";
import "@/features/admin/admin.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://futolife.app"),
  title: { default: "FUTO Life", template: "%s | FUTO Life" },
  description: "Explore campus, study together, and connect with FUTO Life.",
  applicationName: "FUTO Life",
  openGraph: { type: "website", siteName: "FUTO Life", locale: "en_NG" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f0b548",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{document.documentElement.dataset.theme=localStorage.getItem('futolife:theme')==='dark'?'dark':'light'}catch{};try{if(!sessionStorage.getItem('futolife:splash-seen'))document.documentElement.setAttribute('data-show-splash','')}catch{}`,
          }}
        />
      </head>
      <body>
        <SplashScreen />
        {children}
      </body>
    </html>
  );
}
