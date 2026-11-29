"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  HardDrive,
  ImageIcon,
  Play,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { SITE_CONFIG } from "@/lib/env";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import {
  formatExactNumber,
  isAnimatedOrVectorUrl,
  isSafeHttpUrl,
  parseYouTubeEmbedUrl,
} from "@/lib/utils";
import type { ModItem } from "@/types/mod";

interface ModDetailContentProps {
  mod: ModItem;
  onClose?: () => void;
  onDownloadIncremented?: (
    modId: string,
    newModDownloads?: number,
    newTotalDownloads?: number
  ) => void;
}

const INSTALL_STEPS = [
  {
    step: "01",
    title: "Install Fabric Loader + API",
    description:
      "Make sure you have Fabric Loader and Fabric API installed for the mod's Minecraft version.",
  },
  {
    step: "02",
    title: "Drop the .jar into /mods",
    description:
      "Move the downloaded .jar file directly into your .minecraft/mods folder.",
  },
  {
    step: "03",
    title: "Launch & Play",
    description:
      "Select the Fabric profile in the Minecraft Launcher and load into your world.",
  },
] as const;

export function ModDetailContent({
  mod,
  onClose,
  onDownloadIncremented,
}: ModDetailContentProps) {
  const youtube = parseYouTubeEmbedUrl(mod.youtube_url);
  const [mediaMode, setMediaMode] = useState<"video" | "image">("image");
  const [copiedHash, setCopiedHash] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const previewSrc = mod.hover_preview_url || mod.preview_url;
  const previewUnoptimized = isAnimatedOrVectorUrl(previewSrc);

  async function handleCopySha256() {
    try {
      await navigator.clipboard.writeText(mod.sha256);
      setCopiedHash(true);
      window.setTimeout(() => setCopiedHash(false), 2000);
    } catch {
      // Fallback ignored if clipboard permissions are blocked
    }
  }

  async function handleCopyShareLink() {
    try {
      const shareUrl = `${SITE_CONFIG.siteUrl.replace(/\/+$/, "")}/mods/${mod.slug}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback ignored
    }
  }

  function trackDownload() {
    // Optimistically update UI right away so clicks remain instant and unblocked
    onDownloadIncremented?.(mod.id);

    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    void supabase
      .rpc("increment_download", { mod_id: mod.id })
      .then(({ data, error }) => {
        if (error || !Array.isArray(data) || data.length === 0) return;
        const row = data[0] as {
          mod_downloads?: number;
          total_downloads?: number;
        };
        if (
          typeof row.mod_downloads === "number" ||
          typeof row.total_downloads === "number"
        ) {
          onDownloadIncremented?.(
            mod.id,
            row.mod_downloads,
            row.total_downloads
          );
        }
      });
  }

  const safeFreeUrl = isSafeHttpUrl(mod.download_url) ? mod.download_url : "#";
  const safeNoAdsUrl =
    mod.no_ads_url && isSafeHttpUrl(mod.no_ads_url) ? mod.no_ads_url : null;

  return (
    <div className="flex flex-col">
      {/* Top Header Bar */}
      <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-4 sm:px-7 sm:py-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-lg border border-cyan-400/35 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#00F0FF]">
              {mod.mc_version}
            </span>
            {mod.file_size ? (
              <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-xs text-slate-300">
                <HardDrive className="h-3 w-3 text-slate-400" />
                {mod.file_size}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-xs text-slate-300 tabular-nums">
              <Download className="h-3 w-3 text-[#A78BFA]" />
              {formatExactNumber(mod.downloads)} downloads
            </span>
          </div>

          <h2 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {mod.title}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-slate-300 transition hover:border-cyan-400/40 hover:text-white"
            title="Copy direct mod link"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-300">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Share</span>
              </>
            )}
          </button>

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close mod details"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-white/25 hover:bg-white/[0.09] hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-12">
        {/* Left Column: Video / Preview & Description */}
        <div className="space-y-5 lg:col-span-7">
          {youtube ? (
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
                <button
                  type="button"
                  onClick={() => setMediaMode("image")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    mediaMode === "image"
                      ? "bg-[#7C3AED]/20 text-violet-200 shadow-[inset_0_0_0_1px_rgba(124,58,237,0.45)]"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMediaMode("video")}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    mediaMode === "video"
                      ? "bg-[#00F0FF]/15 text-[#00F0FF] shadow-[inset_0_0_0_1px_rgba(0,240,255,0.35)]"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>{youtube.isShort ? "YouTube Short" : "Video"}</span>
                </button>
              </div>
              <a
                href={mod.youtube_url ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition hover:text-[#00F0FF]"
              >
                <span>Open on YouTube</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ) : null}

          <div className="relative isolate overflow-hidden rounded-2xl border border-white/10 bg-[#07080D]">
            {mediaMode === "video" && youtube ? (
              youtube.isShort ? (
                <div className="flex justify-center bg-[#07080D] py-3">
                  <div className="aspect-[9/16] w-full max-w-[260px] overflow-hidden rounded-xl border border-white/10 bg-black">
                    <iframe
                      src={youtube.embedUrl}
                      title={`${mod.title} YouTube Short`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="block h-full w-full border-0"
                    />
                  </div>
                </div>
              ) : (
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={youtube.embedUrl}
                    title={`${mod.title} YouTube Video`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="block h-full w-full border-0"
                  />
                </div>
              )
            ) : (
              <div className="relative aspect-video w-full">
                <Image
                  src={previewSrc}
                  alt={`${mod.title} full preview`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  unoptimized={previewUnoptimized}
                  className="object-cover"
                />
                {youtube ? (
                  <button
                    type="button"
                    onClick={() => setMediaMode("video")}
                    className="absolute right-3 bottom-3 inline-flex items-center gap-2 rounded-xl border border-white/20 bg-[#07080D]/85 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:border-[#00F0FF]/50 hover:text-[#00F0FF]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current text-red-500" />
                    <span>
                      {youtube.isShort ? "Watch Short" : "Watch Showcase"}
                    </span>
                  </button>
                ) : null}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 sm:p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Overview
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-200 sm:text-base">
              {mod.short_description}
            </p>
            {mod.tags.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {mod.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-slate-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {/* Right Column: Downloads, SHA-256, VirusTotal & 3-Step Install */}
        <div className="space-y-4 lg:col-span-5">
          {/* Download Actions Card */}
          <div className="rounded-2xl border border-cyan-400/25 bg-gradient-to-b from-cyan-500/[0.09] via-[#0D111E]/90 to-[#0B0D18] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#00F0FF]">
                Ready to Play
              </span>
              {mod.virustotal_url ? (
                <a
                  href={mod.virustotal_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>VirusTotal Clean</span>
                </a>
              ) : null}
            </div>

            <div className="mt-4 space-y-2.5">
              <a
                href={safeFreeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={trackDownload}
                className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#3B82F6] px-5 text-sm font-bold text-[#05070C] shadow-[0_0_28px_-6px_rgba(0,240,255,0.65)] transition hover:brightness-110 active:scale-[0.99]"
              >
                <Download className="h-4 w-4 stroke-[2.5]" />
                <span>Free Download</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>

              {safeNoAdsUrl ? (
                <a
                  href={safeNoAdsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={trackDownload}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-violet-400/40 bg-violet-500/15 px-5 text-sm font-semibold text-violet-100 transition hover:border-violet-400/70 hover:bg-violet-500/25 active:scale-[0.99]"
                >
                  <Sparkles className="h-4 w-4 text-[#A78BFA]" />
                  <span>Instant Download (No Ads)</span>
                </a>
              ) : null}
            </div>

            {/* SHA-256 Copy Box */}
            <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#07080D]/80 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  SHA-256 Checksum
                </span>
                <button
                  type="button"
                  onClick={handleCopySha256}
                  className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.05] px-2 py-1 font-mono text-[11px] font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-[#00F0FF]"
                >
                  {copiedHash ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      <span className="text-emerald-300">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className="mt-1.5 break-all font-mono text-[11px] leading-relaxed text-slate-300 select-all">
                {mod.sha256}
              </p>
            </div>
          </div>

          {/* 3-Step Installation Guide */}
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 sm:p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              3-Step Installation
            </h3>
            <ol className="mt-3.5 space-y-3">
              {INSTALL_STEPS.map((item) => (
                <li key={item.step} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-cyan-400/30 bg-cyan-400/10 font-mono text-[11px] font-bold text-[#00F0FF]">
                    {item.step}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
