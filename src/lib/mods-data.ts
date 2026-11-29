import { cacheLife, cacheTag } from "next/cache";
import { DEMO_MODS, DEMO_SITE_STATS } from "@/lib/demo-data";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicSupabaseClient } from "@/lib/supabase/server";
import type { ModItem, SiteStats } from "@/types/mod";

const MOD_SELECT_COLUMNS =
  "id, slug, title, short_description, mc_version, tags, preview_url, hover_preview_url, youtube_url, download_url, no_ads_url, virustotal_url, sha256, file_size, downloads, is_published, created_at, updated_at";

export async function getPublishedMods(): Promise<{
  mods: ModItem[];
  isDemoMode: boolean;
}> {
  "use cache";
  cacheTag("mods");
  cacheLife("minutes");

  if (!isSupabaseConfigured()) {
    return { mods: DEMO_MODS, isDemoMode: true };
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return { mods: [], isDemoMode: false };
  }

  const { data, error } = await supabase
    .from("mods")
    .select(MOD_SELECT_COLUMNS)
    .eq("is_published", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch published mods:", error.message);
    return { mods: [], isDemoMode: false };
  }

  return {
    mods: (data ?? []) as ModItem[],
    isDemoMode: false,
  };
}

export async function getModBySlug(slug: string): Promise<{
  mod: ModItem | null;
  isDemoMode: boolean;
}> {
  "use cache";
  cacheTag("mods");
  cacheTag(`mod:${slug}`);
  cacheLife("minutes");

  if (!isSupabaseConfigured()) {
    const match = DEMO_MODS.find((item) => item.slug === slug) ?? null;
    return { mod: match, isDemoMode: true };
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return { mod: null, isDemoMode: false };
  }

  const { data, error } = await supabase
    .from("mods")
    .select(MOD_SELECT_COLUMNS)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error) {
    console.error("Failed to fetch mod by slug:", error.message);
    return { mod: null, isDemoMode: false };
  }

  return { mod: (data as ModItem | null) ?? null, isDemoMode: false };
}

export async function getAllPublishedSlugs(): Promise<string[]> {
  "use cache";
  cacheTag("mods");
  cacheLife("hours");

  if (!isSupabaseConfigured()) {
    return DEMO_MODS.map((m) => m.slug);
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("mods")
    .select("slug")
    .eq("is_published", true);

  if (error || !data) return [];
  return data.map((row) => String(row.slug));
}

export async function getInitialSiteStats(): Promise<SiteStats> {
  "use cache";
  cacheTag("site-stats");
  cacheLife("minutes");

  if (!isSupabaseConfigured()) {
    return DEMO_SITE_STATS;
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return { total_visitors: 0, total_downloads: 0 };
  }

  const { data, error } = await supabase
    .from("site_stats")
    .select("total_visitors, total_downloads")
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) {
    return { total_visitors: 0, total_downloads: 0 };
  }

  return {
    total_visitors: Number(data.total_visitors ?? 0),
    total_downloads: Number(data.total_downloads ?? 0),
  };
}
