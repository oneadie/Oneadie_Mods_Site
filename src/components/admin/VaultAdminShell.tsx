"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { VaultAdminDashboard } from "@/components/admin/VaultAdminDashboard";
import { VaultAdminLogin } from "@/components/admin/VaultAdminLogin";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import type { ModItem, SiteStats } from "@/types/mod";

interface VaultAdminShellProps {
  supabaseConfigured: boolean;
  initialUserEmail: string | null;
  initialMods: ModItem[];
  initialStats: SiteStats;
}

export function VaultAdminShell({
  supabaseConfigured,
  initialUserEmail,
  initialMods,
  initialStats,
}: VaultAdminShellProps) {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(initialUserEmail);
  const [mods, setMods] = useState<ModItem[]>(initialMods);
  const [stats, setStats] = useState<SiteStats>(initialStats);

  async function handleLoginSuccess() {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    const [{ data: userRes }, { data: modsRes }, { data: statsRes }] =
      await Promise.all([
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
      ]);

    if (modsRes) setMods(modsRes as ModItem[]);
    if (statsRes) {
      setStats({
        total_visitors: Number(statsRes.total_visitors ?? 0),
        total_downloads: Number(statsRes.total_downloads ?? 0),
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
      onSignedOut={handleSignedOut}
    />
  );
}
