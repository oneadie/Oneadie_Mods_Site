import { cacheLife, cacheTag } from "next/cache";
import {
  DEFAULT_SUPPORT_SETTINGS,
  DEMO_MODS,
  DEMO_SITE_STATS,
} from "@/lib/demo-data";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicSupabaseClient } from "@/lib/supabase/server";
import type {
  ModItem,
  SiteStats,
  SupportSettings,
  UpcomingModTeaser,
} from "@/types/mod";

const MOD_SELECT_COLUMNS_V2 =
  "id, slug, title, short_description, mc_version, tags, preview_url, hover_preview_url, youtube_url, download_url, no_ads_url, virustotal_url, sha256, file_size, downloads, is_published, publish_at, show_teaser, created_at, updated_at";

const MOD_SELECT_COLUMNS_V1 =
  "id, slug, title, short_description, mc_version, tags, preview_url, hover_preview_url, youtube_url, download_url, no_ads_url, virustotal_url, sha256, file_size, downloads, is_published, created_at, updated_at";

function normalizeModRow(row: Record<string, unknown>): ModItem {
  return {
    ...(row as unknown as ModItem),
    publish_at: (row.publish_at as string | null) ?? null,
    show_teaser:
      typeof row.show_teaser === "boolean" ? row.show_teaser : true,
  };
}

export async function getPublishedMods(): Promise<{
  mods: ModItem[];
  upcomingMods: UpcomingModTeaser[];
  isDemoMode: boolean;
}> {
  "use cache";
  cacheTag("mods");
  cacheLife("minutes");

  if (!isSupabaseConfigured()) {
    return { mods: DEMO_MODS, upcomingMods: [], isDemoMode: true };
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return { mods: [], upcomingMods: [], isDemoMode: false };
  }

  // Flip any due scheduled drafts automatically in PostgreSQL
  try {
    await supabase.rpc("sync_scheduled_mods");
  } catch {
    // Ignore if migration hasn't been executed yet
  }

  let { data, error } = await supabase
    .from("mods")
    .select(MOD_SELECT_COLUMNS_V2)
    .order("created_at", { ascending: false });

  // Graceful fallback if DB still runs v1 schema without publish_at / show_teaser
  if (error && error.message.includes("publish_at")) {
    const fallback = await supabase
      .from("mods")
      .select(MOD_SELECT_COLUMNS_V1)
      .eq("is_published", true)
      .order("created_at", { ascending: false });
    data = fallback.data as typeof data;
    error = fallback.error;
  }

  if (error) {
    console.error("Failed to fetch published mods:", error.message);
    return { mods: [], upcomingMods: [], isDemoMode: false };
  }

  const nowMs = Date.now();
  const mods = (data ?? [])
    .map((row) => normalizeModRow(row as unknown as Record<string, unknown>))
    .filter(
      (mod) =>
        mod.is_published ||
        (mod.publish_at !== null &&
          new Date(mod.publish_at).getTime() <= nowMs)
    );

  let upcomingMods: UpcomingModTeaser[] = [];
  const { data: upcomingData, error: upcomingError } = await supabase.rpc(
    "get_upcoming_mods"
  );
  if (!upcomingError && Array.isArray(upcomingData)) {
    upcomingMods = upcomingData as UpcomingModTeaser[];
  }

  return {
    mods,
    upcomingMods,
    isDemoMode: false,
  };
}

export async function getModBySlug(slug: string): Promise<{
  mod: ModItem | null;
  upcomingMod: UpcomingModTeaser | null;
  isDemoMode: boolean;
}> {
  "use cache";
  cacheTag("mods");
  cacheTag(`mod:${slug}`);
  cacheLife("minutes");

  if (!isSupabaseConfigured()) {
    const match = DEMO_MODS.find((item) => item.slug === slug) ?? null;
    return { mod: match, upcomingMod: null, isDemoMode: true };
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return { mod: null, upcomingMod: null, isDemoMode: false };
  }

  try {
    await supabase.rpc("sync_scheduled_mods");
  } catch {
    // Ignore if migration hasn't been executed yet
  }

  let { data, error } = await supabase
    .from("mods")
    .select(MOD_SELECT_COLUMNS_V2)
    .eq("slug", slug)
    .maybeSingle();

  if (error && error.message.includes("publish_at")) {
    const fallback = await supabase
      .from("mods")
      .select(MOD_SELECT_COLUMNS_V1)
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    data = fallback.data as typeof data;
    error = fallback.error;
  }

  if (!error && data) {
    const mod = normalizeModRow(data as unknown as Record<string, unknown>);
    const isDue =
      mod.is_published ||
      (mod.publish_at !== null &&
        new Date(mod.publish_at).getTime() <= Date.now());
    if (isDue) {
      return { mod, upcomingMod: null, isDemoMode: false };
    }
  }

  const { data: upcomingData } = await supabase.rpc("get_upcoming_mods");
  if (Array.isArray(upcomingData)) {
    const match = (upcomingData as UpcomingModTeaser[]).find(
      (item) => item.slug === slug
    );
    if (match) {
      return { mod: null, upcomingMod: match, isDemoMode: false };
    }
  }

  return { mod: null, upcomingMod: null, isDemoMode: false };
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

export async function getSupportSettings(): Promise<SupportSettings> {
  "use cache";
  cacheTag("support-settings");
  cacheLife("minutes");

  if (!isSupabaseConfigured()) {
    return DEFAULT_SUPPORT_SETTINGS;
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return DEFAULT_SUPPORT_SETTINGS;
  }

  const { data, error } = await supabase
    .from("support_settings")
    .select(
      "headline, subtitle, primary_tip_label, primary_tip_url, youtube_membership_url, boosty_url, usdt_trc20, ton_address, btc_address, eth_address"
    )
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) {
    return DEFAULT_SUPPORT_SETTINGS;
  }

  return {
    headline: data.headline || DEFAULT_SUPPORT_SETTINGS.headline,
    subtitle: data.subtitle || DEFAULT_SUPPORT_SETTINGS.subtitle,
    primary_tip_label:
      data.primary_tip_label || DEFAULT_SUPPORT_SETTINGS.primary_tip_label,
    primary_tip_url: data.primary_tip_url ?? null,
    youtube_membership_url: data.youtube_membership_url ?? null,
    boosty_url: data.boosty_url ?? null,
    usdt_trc20: data.usdt_trc20 ?? null,
    ton_address: data.ton_address ?? null,
    btc_address: data.btc_address ?? null,
    eth_address: data.eth_address ?? null,
  };
}
