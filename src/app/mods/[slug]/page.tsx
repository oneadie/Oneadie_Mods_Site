import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { ModDetailStandalone } from "@/components/ModDetailStandalone";
import { Navbar } from "@/components/Navbar";
import { getAllPublishedSlugs, getModBySlug } from "@/lib/mods-data";

export async function generateStaticParams() {
  const slugs = await getAllPublishedSlugs();
  if (slugs.length === 0) {
    return [{ slug: "__placeholder__" }];
  }
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (slug === "__placeholder__") {
    return { title: "Mod Not Found" };
  }

  const { mod, upcomingMod } = await getModBySlug(slug);
  const item = mod ?? upcomingMod;
  if (!item) {
    return { title: "Mod Not Found" };
  }

  return {
    title: item.title,
    description: item.short_description,
    openGraph: {
      title: `${item.title} — ONEADIE MODS`,
      description: item.short_description,
      images: item.preview_url ? [item.preview_url] : undefined,
    },
  };
}

async function ModPageBody({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "__placeholder__") {
    notFound();
  }

  const { mod, upcomingMod } = await getModBySlug(slug);
  if (!mod && !upcomingMod) {
    notFound();
  }

  return (
    <ModDetailStandalone
      initialMod={mod}
      initialUpcomingMod={upcomingMod}
    />
  );
}

export default function ModDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
              <div className="glass-panel h-[520px] animate-pulse rounded-3xl" />
            </div>
          }
        >
          <ModPageBody params={params} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
