"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ModDetailContent } from "@/components/ModDetailContent";
import type { ModItem } from "@/types/mod";

export function ModDetailStandalone({ initialMod }: { initialMod: ModItem }) {
  const [mod, setMod] = useState<ModItem>(initialMod);

  const handleDownloadIncremented = useCallback(
    (_modId: string, newModDownloads?: number) => {
      setMod((prev) => ({
        ...prev,
        downloads:
          typeof newModDownloads === "number"
            ? newModDownloads
            : prev.downloads + 1,
      }));
    },
    []
  );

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
          mod={mod}
          onDownloadIncremented={handleDownloadIncremented}
        />
      </div>
    </div>
  );
}
