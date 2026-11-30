import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { SupportContent } from "@/components/SupportContent";
import { getSupportSettings } from "@/lib/mods-data";

export const metadata: Metadata = {
  title: "Support the Channel",
  description:
    "Support ONEADIE to help fund custom Minecraft Fabric mods, servers, and faster YouTube Shorts drops.",
};

export default async function SupportPage() {
  const settings = await getSupportSettings();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <SupportContent settings={settings} />
      </main>
      <Footer />
    </div>
  );
}
