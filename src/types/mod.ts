export const MOD_TAGS = [
  "All",
  "Destruction",
  "Bosses",
  "Visuals",
  "Challenges",
] as const;

export type ModFilterTag = (typeof MOD_TAGS)[number];
export type ModTag = Exclude<ModFilterTag, "All">;

export const MC_VERSION_PRESETS = [
  "Fabric 26.2",
  "Fabric 1.21+",
  "Fabric 1.21.4",
  "Fabric 1.21.1",
  "Fabric 1.20.4",
] as const;

export interface ModItem {
  id: string;
  slug: string;
  title: string;
  short_description: string;
  mc_version: string;
  tags: string[];
  preview_url: string;
  hover_preview_url: string | null;
  youtube_url: string | null;
  download_url: string;
  no_ads_url: string | null;
  virustotal_url: string | null;
  sha256: string;
  file_size: string | null;
  downloads: number;
  is_published: boolean;
  publish_at: string | null;
  show_teaser: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Public teaser representation for scheduled mods before `publish_at`.
 * Intentionally excludes download_url, no_ads_url, and sha256.
 */
export interface UpcomingModTeaser {
  id: string;
  slug: string;
  title: string;
  short_description: string;
  mc_version: string;
  tags: string[];
  preview_url: string;
  hover_preview_url: string | null;
  youtube_url: string | null;
  publish_at: string;
  created_at: string;
}

export interface SiteStats {
  total_visitors: number;
  total_downloads: number;
}

export interface SupportSettings {
  headline: string;
  subtitle: string;
  primary_tip_label: string;
  primary_tip_url: string | null;
  youtube_membership_url: string | null;
  boosty_url: string | null;
  usdt_trc20: string | null;
  ton_address: string | null;
  btc_address: string | null;
  eth_address: string | null;
}
