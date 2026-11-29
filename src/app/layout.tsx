import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { MotionProvider } from "@/components/providers/MotionProvider";
import { SITE_CONFIG } from "@/lib/env";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.siteUrl),
  title: {
    default: "ONEADIE MODS — Official Minecraft Mods Catalog",
    template: "%s | ONEADIE MODS",
  },
  description:
    "Official custom Fabric Minecraft mods featured in ONEADIE YouTube Shorts & Videos. VirusTotal scanned, open & verified, zero account required.",
  openGraph: {
    title: "ONEADIE MODS — Official Minecraft Mods Catalog",
    description:
      "Download custom Fabric Minecraft mods featured in ONEADIE YouTube Shorts & Videos. Instant 1-click access, VirusTotal clean.",
    type: "website",
    siteName: "ONEADIE MODS",
  },
  twitter: {
    card: "summary_large_image",
    title: "ONEADIE MODS — Official Minecraft Mods Catalog",
    description:
      "Official custom Fabric Minecraft mods featured in ONEADIE YouTube Shorts & Videos.",
  },
};

export const viewport: Viewport = {
  themeColor: "#07080D",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} dark h-full`}
    >
      <body className="min-h-full bg-[#07080D] font-sans text-slate-50 antialiased">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
