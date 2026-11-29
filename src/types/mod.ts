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
  "Fabric 1.21+",
  "Fabric 1.21.4",
  "Fabric 1.21.1",
  "Fabric 1.20.4",
  "Fabric 1.20.1",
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
  created_at: string;
  updated_at: string;
}

export interface SiteStats {
  total_visitors: number;
  total_downloads: number;
}
