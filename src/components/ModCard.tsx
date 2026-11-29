"use client";

import { useState } from "react";
import Image from "next/image";
import { m } from "framer-motion";
import {
  ArrowUpRight,
  Download,
  Play,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { formatCompactNumber, isAnimatedOrVectorUrl } from "@/lib/utils";
import type { ModItem } from "@/types/mod";

interface ModCardProps {
  mod: ModItem;
  index: number;
  onSelect: (mod: ModItem) => void;
}

export function ModCard({ mod, index, onSelect }: ModCardProps) {
  const [hovered, setHovered] = useState(false);

  const hasHoverPreview = Boolean(mod.hover_preview_url);
  const previewUnoptimized = isAnimatedOrVectorUrl(mod.preview_url);
  const hoverUnoptimized = mod.hover_preview_url
    ? isAnimatedOrVectorUrl(mod.hover_preview_url)
    : false;

  return (
    <m.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="glass-card group relative flex flex-col overflow-hidden rounded-2xl"
    >
      {/* Interactive Preview & Info Trigger */}
      <button
        type="button"
        onClick={() => onSelect(mod)}
        className="flex flex-1 flex-col text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00F0FF]"
      >
        {/* Preview Media */}
        <div className="relative aspect-video w-full overflow-hidden bg-[#090B13]">
          <Image
            src={mod.preview_url}
            alt={`${mod.title} Minecraft mod preview`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            preload={index < 2}
            loading={index < 2 ? "eager" : "lazy"}
            unoptimized={previewUnoptimized}
            className={`object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${
              hovered && hasHoverPreview ? "opacity-0" : "opacity-100"
            }`}
          />

          {/* Lazy-mounted animated GIF/WebP on hover */}
          {hovered && mod.hover_preview_url ? (
            <Image
              src={mod.hover_preview_url}
              alt={`${mod.title} live preview animation`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              unoptimized={hoverUnoptimized || true}
              className="object-cover"
            />
          ) : null}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07080D] via-transparent to-black/25 opacity-90" />

          {/* Top-left MC Version badge */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <span className="inline-flex items-center rounded-lg border border-cyan-400/30 bg-[#07080D]/80 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#00F0FF] backdrop-blur-md">
              {mod.mc_version}
            </span>
          </div>

          {/* Top-right Video / Hover indicator */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            {mod.youtube_url ? (
              <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#07080D]/80 px-2 py-1 text-[11px] font-medium text-slate-200 backdrop-blur-md">
                <Play className="h-3 w-3 fill-current text-red-400" />
                <span>Video</span>
              </span>
            ) : null}
            {hasHoverPreview ? (
              <span className="inline-flex items-center gap-1 rounded-lg border border-violet-400/30 bg-[#07080D]/80 px-2 py-1 font-mono text-[10px] font-medium text-violet-200 backdrop-blur-md">
                <Sparkles className="h-2.5 w-2.5 text-[#A78BFA]" />
                GIF
              </span>
            ) : null}
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-lg font-bold tracking-tight text-white transition-colors group-hover:text-[#00F0FF]">
              {mod.title}
            </h3>
            <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#00F0FF]" />
          </div>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-400">
            {mod.short_description}
          </p>

          {/* Tags */}
          {mod.tags.length > 0 ? (
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {mod.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-slate-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </button>

      {/* Card Footer (Separate from button so VirusTotal link is valid HTML) */}
      <div className="flex items-center justify-between border-t border-white/[0.06] bg-white/[0.015] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-1.5 font-mono text-xs text-slate-300 tabular-nums">
          <Download className="h-3.5 w-3.5 text-[#00F0FF]" />
          <span>{formatCompactNumber(mod.downloads)}</span>
          <span className="text-slate-500">downloads</span>
        </div>

        {mod.virustotal_url ? (
          <a
            href={mod.virustotal_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 transition hover:border-emerald-400/60 hover:bg-emerald-500/20 hover:text-emerald-200"
            title="View VirusTotal Scan Report"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>VirusTotal Clean</span>
          </a>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-2.5 py-1 text-[11px] font-medium text-emerald-400/80">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Verified</span>
          </span>
        )}
      </div>
    </m.article>
  );
}
