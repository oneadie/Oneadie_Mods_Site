function isValidHttpUrl(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("your-project-ref") || trimmed.includes("your-supabase")) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function getSupabaseConfig(): {
  url: string;
  anonKey: string;
  configured: boolean;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  const configured =
    isValidHttpUrl(url) &&
    anonKey.length > 20 &&
    !anonKey.includes("your-supabase");

  return { url, anonKey, configured };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig().configured;
}

export const SITE_CONFIG = {
  brand: "ONEADIE MODS",
  tagline: "Official Custom Mods Featured in YouTube Shorts & Videos",
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://oneadiemods.vercel.app",
  youtubeUrl:
    process.env.NEXT_PUBLIC_YOUTUBE_URL?.trim() || "https://www.youtube.com/@ONEADIE",
  discordUrl:
    process.env.NEXT_PUBLIC_DISCORD_URL?.trim() || "https://discord.gg/oneadie",
};
