import { Suspense } from "react";
import type { Metadata } from "next";
import { VaultAdminShell } from "@/components/admin/VaultAdminShell";
import { DEFAULT_SUPPORT_SETTINGS } from "@/lib/demo-data";
import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ModItem, SiteStats, SupportSettings } from "@/types/mod";

export const metadata: Metadata = {
  title: "Vault Access",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

async function VaultAdminSessionGate() {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return (
      <VaultAdminShell
        supabaseConfigured={false}
        initialUserEmail={null}
        initialMods={[]}
        initialStats={{ total_visitors: 0, total_downloads: 0 }}
        initialSupport={DEFAULT_SUPPORT_SETTINGS}
      />
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return (
      <VaultAdminShell
        supabaseConfigured={false}
        initialUserEmail={null}
        initialMods={[]}
        initialStats={{ total_visitors: 0, total_downloads: 0 }}
        initialSupport={DEFAULT_SUPPORT_SETTINGS}
      />
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <VaultAdminShell
        supabaseConfigured={true}
        initialUserEmail={null}
        initialMods={[]}
        initialStats={{ total_visitors: 0, total_downloads: 0 }}
        initialSupport={DEFAULT_SUPPORT_SETTINGS}
      />
    );
  }

  // Flip any due scheduled mods on admin load too
  try {
    await supabase.rpc("sync_scheduled_mods");
  } catch {
    // Ignore if migration hasn't been executed yet
  }

  const [{ data: modsData }, { data: statsData }, { data: supportData }] =
    await Promise.all([
      supabase
        .from("mods")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("site_stats")
        .select("total_visitors, total_downloads")
        .eq("id", 1)
        .maybeSingle(),
      supabase
        .from("support_settings")
        .select(
          "headline, subtitle, primary_tip_label, primary_tip_url, youtube_membership_url, boosty_url, usdt_trc20, ton_address, btc_address, eth_address"
        )
        .eq("id", 1)
        .maybeSingle(),
    ]);

  const initialMods = ((modsData ?? []) as ModItem[]).map((m) => ({
    ...m,
    publish_at: m.publish_at ?? null,
    show_teaser: typeof m.show_teaser === "boolean" ? m.show_teaser : true,
  }));

  const initialStats: SiteStats = {
    total_visitors: Number(statsData?.total_visitors ?? 0),
    total_downloads: Number(statsData?.total_downloads ?? 0),
  };

  const initialSupport: SupportSettings = supportData
    ? {
        headline: supportData.headline || DEFAULT_SUPPORT_SETTINGS.headline,
        subtitle: supportData.subtitle || DEFAULT_SUPPORT_SETTINGS.subtitle,
        primary_tip_label:
          supportData.primary_tip_label ||
          DEFAULT_SUPPORT_SETTINGS.primary_tip_label,
        primary_tip_url: supportData.primary_tip_url ?? null,
        youtube_membership_url: supportData.youtube_membership_url ?? null,
        boosty_url: supportData.boosty_url ?? null,
        usdt_trc20: supportData.usdt_trc20 ?? null,
        ton_address: supportData.ton_address ?? null,
        btc_address: supportData.btc_address ?? null,
        eth_address: supportData.eth_address ?? null,
      }
    : DEFAULT_SUPPORT_SETTINGS;

  return (
    <VaultAdminShell
      supabaseConfigured={true}
      initialUserEmail={user.email ?? "Admin"}
      initialMods={initialMods}
      initialStats={initialStats}
      initialSupport={initialSupport}
    />
  );
}

export default function VaultAdminPage() {
  return (
    <main className="min-h-screen bg-[#07080D]">
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#00F0FF] border-t-transparent" />
          </div>
        }
      >
        <VaultAdminSessionGate />
      </Suspense>
    </main>
  );
}
