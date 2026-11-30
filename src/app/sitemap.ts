import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/env";
import { getPublishedMods } from "@/lib/mods-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_CONFIG.siteUrl.replace(/\/+$/, "");
  const { mods } = await getPublishedMods();

  const modEntries: MetadataRoute.Sitemap = mods.map((mod) => ({
    url: `${baseUrl}/mods/${mod.slug}`,
    lastModified: new Date(mod.updated_at || mod.created_at),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/support`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...modEntries,
  ];
}
