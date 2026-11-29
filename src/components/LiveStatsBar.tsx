"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Users } from "lucide-react";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import { formatCompactNumber, formatExactNumber } from "@/lib/utils";
import type { SiteStats } from "@/types/mod";

const VISITOR_STORAGE_KEY = "oneadie_visited_v1";
const PRESENCE_KEY_STORAGE = "oneadie_presence_id_v1";

interface LiveStatsBarProps {
  stats: SiteStats;
  onStatsUpdate?: (next: SiteStats) => void;
}

export function LiveStatsBar({ stats, onStatsUpdate }: LiveStatsBarProps) {
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const visitorTrackedRef = useRef<boolean>(false);

  // Track unique visitor once per browser via localStorage + SECURITY DEFINER RPC
  useEffect(() => {
    if (visitorTrackedRef.current) return;
    visitorTrackedRef.current = true;

    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    let cancelled = false;

    async function syncStatsAndVisitor() {
      if (!supabase) return;

      let alreadyVisited = false;
      try {
        alreadyVisited = window.localStorage.getItem(VISITOR_STORAGE_KEY) === "1";
      } catch {
        alreadyVisited = false;
      }

      if (!alreadyVisited) {
        const { data: updatedVisitors, error: rpcError } = await supabase.rpc(
          "increment_visitor"
        );
        if (!rpcError && typeof updatedVisitors === "number") {
          try {
            window.localStorage.setItem(VISITOR_STORAGE_KEY, "1");
          } catch {
            // Ignore storage errors in restricted browsing modes
          }
          if (!cancelled) {
            onStatsUpdate?.({
              total_visitors: updatedVisitors,
              total_downloads: stats.total_downloads,
            });
          }
        }
      }

      const { data: freshStats } = await supabase
        .from("site_stats")
        .select("total_visitors, total_downloads")
        .eq("id", 1)
        .maybeSingle();

      if (!cancelled && freshStats) {
        onStatsUpdate?.({
          total_visitors: Number(freshStats.total_visitors ?? stats.total_visitors),
          total_downloads: Number(
            freshStats.total_downloads ?? stats.total_downloads
          ),
        });
      }
    }

    void syncStatsAndVisitor();

    return () => {
      cancelled = true;
    };
    // Run once on mount; parent sync updates stats after initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Supabase Realtime Presence for "Online Now"
  useEffect(() => {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      return;
    }

    let presenceKey = "";
    try {
      presenceKey =
        window.sessionStorage.getItem(PRESENCE_KEY_STORAGE) ||
        crypto.randomUUID();
      window.sessionStorage.setItem(PRESENCE_KEY_STORAGE, presenceKey);
    } catch {
      presenceKey = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }

    const channel = supabase.channel("oneadie:online-presence", {
      config: {
        presence: {
          key: presenceKey,
        },
      },
    });

    const syncCount = () => {
      const state = channel.presenceState();
      const count = Object.keys(state).length;
      setOnlineCount(Math.max(1, count));
    };

    channel
      .on("presence", { event: "sync" }, syncCount)
      .on("presence", { event: "join" }, syncCount)
      .on("presence", { event: "leave" }, syncCount)
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="mx-auto mt-8 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
      {/* Online Now */}
      <div className="glass-panel flex items-center justify-between rounded-2xl px-4 py-3.5 sm:flex-col sm:items-start sm:justify-center sm:px-5 sm:py-4">
        <div className="flex items-center gap-2.5 text-xs font-medium uppercase tracking-wider text-slate-400">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
          </span>
          <span>Online Now</span>
        </div>
        <div className="font-mono text-xl font-bold tabular-nums text-white sm:mt-1.5 sm:text-2xl">
          {formatExactNumber(onlineCount)}
        </div>
      </div>

      {/* Total Visitors */}
      <div className="glass-panel flex items-center justify-between rounded-2xl px-4 py-3.5 sm:flex-col sm:items-start sm:justify-center sm:px-5 sm:py-4">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400">
          <Users className="h-3.5 w-3.5 text-[#00F0FF]" />
          <span>Total Visitors</span>
        </div>
        <div
          className="font-mono text-xl font-bold tabular-nums text-white sm:mt-1.5 sm:text-2xl"
          title={formatExactNumber(stats.total_visitors)}
        >
          {formatCompactNumber(stats.total_visitors)}
        </div>
      </div>

      {/* Total Downloads */}
      <div className="glass-panel flex items-center justify-between rounded-2xl px-4 py-3.5 sm:flex-col sm:items-start sm:justify-center sm:px-5 sm:py-4">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-400">
          <Download className="h-3.5 w-3.5 text-[#A78BFA]" />
          <span>Total Downloads</span>
        </div>
        <div
          className="font-mono text-xl font-bold tabular-nums text-white sm:mt-1.5 sm:text-2xl"
          title={formatExactNumber(stats.total_downloads)}
        >
          {formatCompactNumber(stats.total_downloads)}
        </div>
      </div>
    </div>
  );
}
