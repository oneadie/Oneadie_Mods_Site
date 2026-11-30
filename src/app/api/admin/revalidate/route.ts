import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Unable to initialize server auth client." },
      { status: 500 }
    );
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  revalidateTag("mods", "max");
  revalidateTag("site-stats", "max");
  revalidateTag("support-settings", "max");
  revalidatePath("/");
  revalidatePath("/support");
  revalidatePath("/mods/[slug]", "page");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ revalidated: true });
}
