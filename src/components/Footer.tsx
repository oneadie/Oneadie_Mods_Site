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

        <div className="flex items-center gap-5 text-xs font-medium text-slate-400">
          <a
            href={SITE_CONFIG.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="transition hover:text-white"
          >
            YouTube
          </a>
          <a
            href={SITE_CONFIG.discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="transition hover:text-white"
          >
            Discord
          </a>
        </div>
      </div>
    </footer>
  );
}
