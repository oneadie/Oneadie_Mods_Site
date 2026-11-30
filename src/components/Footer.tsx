import Link from "next/link";
import { Heart, Mail } from "lucide-react";
import { YouTubeIcon } from "@/components/icons/BrandIcons";
import { SITE_CONFIG } from "@/lib/env";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.06] bg-[#06070B] py-8">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
        <div>
          <p className="font-display text-sm font-semibold text-white">
            ONEADIE MODS
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Official Fabric Mod Vault. Not affiliated with Mojang AB or Microsoft.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-slate-300">
          <Link
            href="/support"
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3.5 py-2 text-xs font-medium text-violet-200 transition hover:border-violet-400/60 hover:bg-violet-500/20 hover:text-white"
          >
            <Heart className="h-3.5 w-3.5 text-[#A78BFA]" />
            <span>Support Channel</span>
          </Link>

          <a
            href={`mailto:${SITE_CONFIG.adsEmail}`}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/25 bg-cyan-400/[0.06] px-3.5 py-2 text-xs font-medium text-cyan-200 transition hover:border-cyan-400/50 hover:bg-cyan-400/15 hover:text-white"
          >
            <Mail className="h-3.5 w-3.5 text-[#00F0FF]" />
            <span>
              Business &amp; Ads:{" "}
              <span className="font-mono text-white">{SITE_CONFIG.adsEmail}</span>
            </span>
          </a>

          <a
            href={SITE_CONFIG.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-white"
          >
            <YouTubeIcon className="h-3.5 w-3.5 text-red-500" />
            <span>YouTube</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
