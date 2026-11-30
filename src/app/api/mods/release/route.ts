import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createPublicSupabaseClient } from "@/lib/supabase/server";

/**
 * Automatically promotes scheduled mods whose `publish_at` timestamp has passed
 * and invalidates cached pages so visitors unlock them instantly without cron jobs.
 */
export async function POST() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ updated: 0, mods: [], upcomingMods: [] });
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ updated: 0, mods: [], upcomingMods: [] });
  }

  const { data: updatedCount } = await supabase.rpc("sync_scheduled_mods");

  if (typeof updatedCount === "number" && updatedCount > 0) {
    revalidateTag("mods", "max");
    revalidatePath("/");
    revalidatePath("/mods/[slug]", "page");
    revalidatePath("/sitemap.xml");
  }

  const [{ data: mods }, { data: upcomingMods }] = await Promise.all([
    supabase
      .from("mods")
      .select(
        "id, slug, title, short_description, mc_version, tags, preview_url, hover_preview_url, youtube_url, download_url, no_ads_url, virustotal_url, sha256, file_size, downloads, is_published, publish_at, show_teaser, created_at, updated_at"
      )
      .eq("is_published", true)
      .order("created_at", { ascending: false }),
    supabase.rpc("get_upcoming_mods"),
  ]);

  return NextResponse.json({
    updated: Number(updatedCount ?? 0),
    mods: mods ?? [],
    upcomingMods: Array.isArray(upcomingMods) ? upcomingMods : [],
  });
}
