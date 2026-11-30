import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { CatalogExperience } from "@/components/CatalogExperience";
import { getInitialSiteStats, getPublishedMods } from "@/lib/mods-data";

export default async function HomePage() {
  const [{ mods, upcomingMods, isDemoMode }, stats] = await Promise.all([
    getPublishedMods(),
    getInitialSiteStats(),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <CatalogExperience
          initialMods={mods}
          initialUpcomingMods={upcomingMods}
          initialStats={stats}
          isDemoMode={isDemoMode}
        />
      </main>
      <Footer />
    </div>
  );
}
