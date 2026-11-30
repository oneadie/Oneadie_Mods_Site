"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { VaultAdminDashboard } from "@/components/admin/VaultAdminDashboard";
import { VaultAdminLogin } from "@/components/admin/VaultAdminLogin";
import { DEFAULT_SUPPORT_SETTINGS } from "@/lib/demo-data";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import type { ModItem, SiteStats, SupportSettings } from "@/types/mod";

interface VaultAdminShellProps {
  supabaseConfigured: boolean;
  initialUserEmail: string | null;
  initialMods: ModItem[];
  initialStats: SiteStats;
  initialSupport: SupportSettings;
}

export function VaultAdminShell({
  supabaseConfigured,
  initialUserEmail,
  initialMods,
  initialStats,
  initialSupport,
}: VaultAdminShellProps) {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(initialUserEmail);
  const [mods, setMods] = useState<ModItem[]>(initialMods);
  const [stats, setStats] = useState<SiteStats>(initialStats);
  const [support, setSupport] = useState<SupportSettings>(initialSupport);

  async function handleLoginSuccess() {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    const [
      { data: userRes },
      { data: modsRes },
      { data: statsRes },
      { data: supportRes },
    ] = await Promise.all([
      supabase.auth.getUser(),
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

    if (modsRes) {
      setMods(
        (modsRes as ModItem[]).map((m) => ({
          ...m,
          publish_at: m.publish_at ?? null,
          show_teaser:
            typeof m.show_teaser === "boolean" ? m.show_teaser : true,
        }))
      );
    }
    if (statsRes) {
      setStats({
        total_visitors: Number(statsRes.total_visitors ?? 0),
        total_downloads: Number(statsRes.total_downloads ?? 0),
      });
    }
    if (supportRes) {
      setSupport({
        ...DEFAULT_SUPPORT_SETTINGS,
        ...(supportRes as Partial<SupportSettings>),
      });
    }
    setUserEmail(userRes.user?.email ?? "Admin");
    router.refresh();
  }

  function handleSignedOut() {
    setUserEmail(null);
    setMods([]);
    router.refresh();
  }

  if (!userEmail) {
    return (
      <VaultAdminLogin
        supabaseConfigured={supabaseConfigured}
        onSuccess={() => void handleLoginSuccess()}
      />
    );
  }

  return (
    <VaultAdminDashboard
      adminEmail={userEmail}
      initialMods={mods}
      initialStats={stats}
      initialSupport={support}
      onSignedOut={handleSignedOut}
    />
  );
}
