"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  ModDetailContent,
  type ModDetailTarget,
} from "@/components/ModDetailContent";
import type { ModItem, UpcomingModTeaser } from "@/types/mod";

interface ModDetailStandaloneProps {
  initialMod: ModItem | null;
  initialUpcomingMod: UpcomingModTeaser | null;
}

export function ModDetailStandalone({
  initialMod,
  initialUpcomingMod,
}: ModDetailStandaloneProps) {
  const [mod, setMod] = useState<ModItem | null>(initialMod);
  const [upcomingMod, setUpcomingMod] = useState<UpcomingModTeaser | null>(
    initialUpcomingMod
  );
  const [nowMs, setNowMs] = useState<number | null>(null);
  const releasingRef = useRef(false);

  useEffect(() => {
    if (!upcomingMod) return;

    const initTimer = window.setTimeout(() => setNowMs(Date.now()), 0);
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);

    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [upcomingMod]);

  // Auto-unlock the exact second `publish_at` is reached
  useEffect(() => {
    if (!upcomingMod || nowMs === null) return;
    if (nowMs < new Date(upcomingMod.publish_at).getTime()) return;
    if (releasingRef.current) return;

    releasingRef.current = true;

    void fetch("/api/mods/release", { method: "POST" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { mods?: ModItem[] } | null) => {
        if (!data?.mods) return;
        const unlocked = data.mods.find((m) => m.slug === upcomingMod.slug);
        if (unlocked) {
          setMod(unlocked);
          setUpcomingMod(null);
        }
      })
      .finally(() => {
        releasingRef.current = false;
      });
  }, [upcomingMod, nowMs]);

  const handleDownloadIncremented = useCallback(
    (_modId: string, newModDownloads?: number) => {
      setMod((prev) =>
        prev
          ? {
              ...prev,
              downloads:
                typeof newModDownloads === "number"
                  ? newModDownloads
                  : prev.downloads + 1,
            }
          : null
      );
    },
    []
  );

  const target: ModDetailTarget | null = mod
    ? { kind: "published", mod }
    : upcomingMod
      ? { kind: "upcoming", mod: upcomingMod }
      : null;

  if (!target) return null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="mb-5">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:border-cyan-400/40 hover:text-white sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Mods</span>
        </Link>
      </div>

      <div className="glass-panel overflow-hidden rounded-3xl">
        <ModDetailContent
          target={target}
          nowMs={nowMs}
          onDownloadIncremented={handleDownloadIncremented}
        />
      </div>
    </div>
  );
}
