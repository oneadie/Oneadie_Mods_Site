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
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY?.trim() ||
    "";
  const configured =
    isValidHttpUrl(url) &&
    anonKey.length > 20 &&
    !anonKey.includes("your-supabase");

  return { url, anonKey, configured };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig().configured;
}

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit;

  const vercelProd =
    process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) return `https://${vercelProd}`;

  const vercelUrl =
    process.env.NEXT_PUBLIC_VERCEL_URL?.trim() ||
    process.env.VERCEL_URL?.trim();
  if (vercelUrl) return `https://${vercelUrl}`;

  return "http://localhost:3000";
}

export const SITE_CONFIG = {
  brand: "ONEADIE MODS",
  tagline: "Official Custom Mods Featured in YouTube Shorts & Videos",
  siteUrl: resolveSiteUrl(),
  youtubeUrl:
    process.env.NEXT_PUBLIC_YOUTUBE_URL?.trim() || "https://www.youtube.com/@ONEADIE",
  adsEmail:
    process.env.NEXT_PUBLIC_ADS_EMAIL?.trim() || "oneadie.ads@gmail.com",
};
