import Link from "next/link";
import { DiscordIcon, YouTubeIcon } from "@/components/icons/BrandIcons";
import { SITE_CONFIG } from "@/lib/env";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#07080D]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-3 focus:outline-none"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/40 bg-gradient-to-br from-cyan-400/20 via-violet-500/20 to-transparent shadow-[0_0_20px_-4px_rgba(0,240,255,0.45)] transition-transform duration-200 group-hover:scale-105">
            <span className="h-3.5 w-3.5 rotate-45 rounded-[3px] border-2 border-[#00F0FF] bg-[#7C3AED]/50 shadow-[0_0_12px_#00F0FF]" />
          </span>
          <div className="flex flex-col">
            <span className="font-display text-base font-bold tracking-wider text-white sm:text-lg">
              ONEADIE{" "}
              <span className="bg-gradient-to-r from-[#00F0FF] to-[#A78BFA] bg-clip-text text-transparent">
                MODS
              </span>
            </span>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400 sm:block">
              Official Fabric Vault
            </span>
          </div>
        </Link>

        <nav
          aria-label="Community links"
          className="flex items-center gap-2 sm:gap-3"
        >
          <a
            href={SITE_CONFIG.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-xs font-medium text-slate-200 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-white sm:text-sm"
          >
            <YouTubeIcon className="h-4 w-4 text-red-500" />
            <span>YouTube</span>
          </a>
          <a
            href={SITE_CONFIG.discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3.5 text-xs font-medium text-violet-200 transition hover:border-violet-400/60 hover:bg-violet-500/20 hover:text-white sm:text-sm"
          >
            <DiscordIcon className="h-4 w-4 text-[#A78BFA]" />
            <span>Discord</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
