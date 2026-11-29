import { Suspense } from "react";
import type { Metadata } from "next";
import { VaultAdminShell } from "@/components/admin/VaultAdminShell";
import { isSupabaseConfigured } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ModItem, SiteStats } from "@/types/mod";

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
      />
    );
  }

  const [{ data: modsData }, { data: statsData }] = await Promise.all([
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

  const initialMods = (modsData ?? []) as ModItem[];
  const initialStats: SiteStats = {
    total_visitors: Number(statsData?.total_visitors ?? 0),
    total_downloads: Number(statsData?.total_downloads ?? 0),
  };

  return (
    <VaultAdminShell
      supabaseConfigured={true}
      initialUserEmail={user.email ?? "Admin"}
      initialMods={initialMods}
      initialStats={initialStats}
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
