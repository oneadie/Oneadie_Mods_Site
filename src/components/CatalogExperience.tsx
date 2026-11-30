"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  ArrowDown,
  Check,
  ChevronDown,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { YouTubeIcon } from "@/components/icons/BrandIcons";
import { LiveStatsBar } from "@/components/LiveStatsBar";
import { ModCard, type CatalogCardEntry } from "@/components/ModCard";
import type { ModDetailTarget } from "@/components/ModDetailContent";
import { ModDetailModal } from "@/components/ModDetailModal";
import { TrustBar } from "@/components/TrustBar";
import { SITE_CONFIG } from "@/lib/env";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import {
  MOD_TAGS,
  type ModFilterTag,
  type ModItem,
  type SiteStats,
  type UpcomingModTeaser,
} from "@/types/mod";

interface CatalogExperienceProps {
  initialMods: ModItem[];
  initialUpcomingMods: UpcomingModTeaser[];
  initialStats: SiteStats;
  isDemoMode: boolean;
}

const URL_SYNC_EVENT = "oneadie:url-change";

function subscribeToModQuery(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener(URL_SYNC_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(URL_SYNC_EVENT, callback);
  };
}

function getModQuerySnapshot(): string | null {
  return new URLSearchParams(window.location.search).get("mod");
}

function getServerModQuerySnapshot(): string | null {
  return null;
}

export function CatalogExperience({
  initialMods,
  initialUpcomingMods,
  initialStats,
  isDemoMode,
}: CatalogExperienceProps) {
  const [mods, setMods] = useState<ModItem[]>(initialMods);
  const [upcomingMods, setUpcomingMods] =
    useState<UpcomingModTeaser[]>(initialUpcomingMods);
  const [stats, setStats] = useState<SiteStats>(initialStats);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<ModFilterTag>("All");
  const [selectedVersion, setSelectedVersion] = useState<string>("All Versions");
  const [versionMenuOpen, setVersionMenuOpen] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number | null>(null);

  const activeModSlug = useSyncExternalStore(
    subscribeToModQuery,
    getModQuerySnapshot,
    getServerModQuerySnapshot
  );
  const searchInputRef = useRef<HTMLInputElement>(null);
  const versionMenuRef = useRef<HTMLDivElement>(null);
  const releasingRef = useRef<boolean>(false);

  // Live 1-second clock while upcoming scheduled mods are shown
  useEffect(() => {
    if (upcomingMods.length === 0) return;

    const initTimer = window.setTimeout(() => setNowMs(Date.now()), 0);
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);

    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [upcomingMods.length]);

  // Automatically unlock scheduled mods when their publish_at time arrives
  useEffect(() => {
    if (upcomingMods.length === 0 || nowMs === null) return;
    const hasDueMod = upcomingMods.some(
      (item) => new Date(item.publish_at).getTime() <= nowMs
    );
    if (!hasDueMod || releasingRef.current) return;

    releasingRef.current = true;
    void fetch("/api/mods/release", { method: "POST" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            mods?: ModItem[];
            upcomingMods?: UpcomingModTeaser[];
          } | null
        ) => {
          if (!data) return;
          if (Array.isArray(data.mods)) setMods(data.mods);
          if (Array.isArray(data.upcomingMods)) {
            setUpcomingMods(data.upcomingMods);
          }
        }
      )
      .finally(() => {
        releasingRef.current = false;
      });
  }, [upcomingMods, nowMs]);

  useEffect(() => {
    if (!versionMenuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        versionMenuRef.current &&
        !versionMenuRef.current.contains(event.target as Node)
      ) {
        setVersionMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setVersionMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [versionMenuOpen]);

  // Keyboard shortcut `/` focuses search on desktop
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Refresh live per-mod download counts quietly on mount so cached SSR stays real-time
  useEffect(() => {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    let cancelled = false;
    void supabase
      .from("mods")
      .select("id, downloads")
      .eq("is_published", true)
      .then(({ data }) => {
        if (cancelled || !data) return;
        const map = new Map<string, number>();
        for (const row of data) {
          map.set(String(row.id), Number(row.downloads ?? 0));
        }
        setMods((prev) =>
          prev.map((m) =>
            map.has(m.id) ? { ...m, downloads: map.get(m.id)! } : m
          )
        );
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const allEntries: CatalogCardEntry[] = useMemo(() => {
    const upcomingEntries: CatalogCardEntry[] = upcomingMods.map((mod) => ({
      kind: "upcoming",
      mod,
    }));
    const publishedEntries: CatalogCardEntry[] = mods.map((mod) => ({
      kind: "published",
      mod,
    }));
    return [...upcomingEntries, ...publishedEntries];
  }, [upcomingMods, mods]);

  const versionOptions = useMemo(() => {
    const set = new Set<string>();
    for (const entry of allEntries) {
      if (entry.mod.mc_version) set.add(entry.mod.mc_version);
    }
    return ["All Versions", ...Array.from(set)];
  }, [allEntries]);

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return allEntries.filter(({ mod }) => {
      if (
        selectedTag !== "All" &&
        !mod.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase())
      ) {
        return false;
      }

      if (
        selectedVersion !== "All Versions" &&
        mod.mc_version !== selectedVersion
      ) {
        return false;
      }

      if (!query) return true;

      return (
        mod.title.toLowerCase().includes(query) ||
        mod.short_description.toLowerCase().includes(query) ||
        mod.mc_version.toLowerCase().includes(query) ||
        mod.tags.some((t) => t.toLowerCase().includes(query))
      );
    });
  }, [allEntries, searchQuery, selectedTag, selectedVersion]);

  const activeTarget: ModDetailTarget | null = useMemo(() => {
    if (!activeModSlug) return null;
    const published = mods.find((m) => m.slug === activeModSlug);
    if (published) return { kind: "published", mod: published };
    const upcoming = upcomingMods.find((m) => m.slug === activeModSlug);
    if (upcoming) return { kind: "upcoming", mod: upcoming };
    return null;
  }, [mods, upcomingMods, activeModSlug]);

  const openModModal = useCallback((entry: CatalogCardEntry) => {
    const url = new URL(window.location.href);
    url.searchParams.set("mod", entry.mod.slug);
    window.history.pushState(null, "", url.toString());
    window.dispatchEvent(new Event(URL_SYNC_EVENT));
  }, []);

  const closeModModal = useCallback(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("mod")) {
      url.searchParams.delete("mod");
      window.history.replaceState(null, "", url.toString());
      window.dispatchEvent(new Event(URL_SYNC_EVENT));
    }
  }, []);

  const handleDownloadIncremented = useCallback(
    (modId: string, newModDownloads?: number, newTotalDownloads?: number) => {
      setMods((prev) =>
        prev.map((m) =>
          m.id === modId
            ? {
                ...m,
                downloads:
                  typeof newModDownloads === "number"
                    ? newModDownloads
                    : m.downloads + 1,
              }
            : m
        )
      );

      setStats((prev) => ({
        ...prev,
        total_downloads:
          typeof newTotalDownloads === "number"
            ? newTotalDownloads
            : prev.total_downloads + 1,
      }));
    },
    []
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedTag !== "All" ||
    selectedVersion !== "All Versions";

  return (
    <>
      {/* Hero Section */}
      <section className="relative overflow-hidden pb-12 pt-10 sm:pb-16 sm:pt-16">
        <div className="cyber-grid-bg pointer-events-none absolute inset-0" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 left-1/2 h-[380px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#00F0FF]/18 via-[#7C3AED]/20 to-[#00F0FF]/12 blur-[110px]"
        />

        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/[0.07] px-3.5 py-1 text-xs font-medium text-cyan-200 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[#00F0FF]" />
            <span>YouTube Shorts &amp; Video Mod Archive</span>
          </div>

          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-7xl">
            ONEADIE{" "}
            <span className="bg-gradient-to-r from-[#00F0FF] via-cyan-200 to-[#A78BFA] bg-clip-text text-transparent">
              MODS
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {SITE_CONFIG.tagline}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a
              href={SITE_CONFIG.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-white px-6 text-sm font-bold text-[#07080D] shadow-[0_0_28px_-8px_rgba(255,255,255,0.65)] transition hover:bg-cyan-50 active:scale-[0.99]"
            >
              <YouTubeIcon className="h-5 w-5 text-red-600" />
              <span>Watch on YouTube</span>
            </a>
            <a
              href="#catalog"
              className="inline-flex h-12 items-center gap-2.5 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-6 text-sm font-semibold text-white backdrop-blur-md transition hover:border-cyan-400/70 hover:bg-cyan-400/20 active:scale-[0.99]"
            >
              <span>Browse Mods</span>
              <ArrowDown className="h-4 w-4 text-[#00F0FF]" />
            </a>
          </div>

          {/* Live Stats Panel */}
          <LiveStatsBar stats={stats} onStatsUpdate={setStats} />

          {isDemoMode ? (
            <p className="mt-4 font-mono text-[11px] text-slate-500">
              Preview catalog active — connect Supabase environment variables for live database sync.
            </p>
          ) : null}
        </div>
      </section>

      {/* Trust Bar */}
      <TrustBar />

      {/* Catalog Controls & Mod Grid */}
      <section
        id="catalog"
        aria-label="Mods catalog"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
      >
        <div className="glass-panel rounded-2xl p-3.5 sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search Input */}
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search mods by name, feature, or version..."
                aria-label="Search mods"
                className="h-11 w-full rounded-xl border border-white/10 bg-[#07080D]/80 pr-16 pl-10 text-sm text-white placeholder:text-slate-500 focus:border-[#00F0FF]/60 focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <span className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-slate-500 sm:inline">
                  /
                </span>
              )}
            </div>

            {/* Version Dropdown */}
            <div ref={versionMenuRef} className="relative w-full lg:w-52 lg:shrink-0">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={versionMenuOpen}
                aria-label="Filter by Minecraft version"
                onClick={() => setVersionMenuOpen((prev) => !prev)}
                className="flex h-11 w-full items-center justify-between rounded-xl border border-white/10 bg-[#07080D]/80 px-3.5 text-sm font-medium text-slate-200 transition hover:border-white/20 focus:border-[#00F0FF]/60 focus:outline-none"
              >
                <span className="truncate">{selectedVersion}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
                    versionMenuOpen ? "rotate-180 text-[#00F0FF]" : ""
                  }`}
                />
              </button>

              {versionMenuOpen ? (
                <div
                  role="listbox"
                  aria-label="Minecraft versions"
                  className="absolute right-0 z-30 mt-2 w-full overflow-hidden rounded-xl border border-white/15 bg-[#0B0E1A]/95 p-1 shadow-[0_16px_40px_-10px_rgba(0,0,0,0.9)] backdrop-blur-xl"
                >
                  {versionOptions.map((ver) => {
                    const active = selectedVersion === ver;
                    return (
                      <button
                        key={ver}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          setSelectedVersion(ver);
                          setVersionMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition sm:text-sm ${
                          active
                            ? "bg-[#00F0FF]/15 text-[#00F0FF]"
                            : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                        }`}
                      >
                        <span className="truncate">{ver}</span>
                        {active ? <Check className="h-3.5 w-3.5 shrink-0" /> : null}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>

          {/* Tag Pills */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
            <div
              role="tablist"
              aria-label="Filter by mod category"
              className="flex flex-wrap gap-1.5 sm:gap-2"
            >
              {MOD_TAGS.map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedTag(tag)}
                    className={`h-9 rounded-xl px-3.5 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? "border border-[#00F0FF]/50 bg-[#00F0FF]/15 text-[#00F0FF] shadow-[0_0_20px_-6px_rgba(0,240,255,0.5)]"
                        : "border border-white/[0.07] bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="font-mono tabular-nums">
                {filteredEntries.length}{" "}
                {filteredEntries.length === 1 ? "mod" : "mods"}
              </span>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedTag("All");
                    setSelectedVersion("All Versions");
                  }}
                  className="text-xs font-medium text-[#00F0FF] hover:underline"
                >
                  Reset
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Mod Grid */}
        {filteredEntries.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEntries.map((entry, index) => (
              <ModCard
                key={entry.mod.id}
                entry={entry}
                index={index}
                nowMs={nowMs}
                onSelect={openModModal}
              />
            ))}
          </div>
        ) : (
          <div className="glass-panel mt-8 flex flex-col items-center justify-center rounded-2xl px-6 py-16 text-center">
            <p className="font-display text-lg font-semibold text-white">
              No mods match your current filter
            </p>
            <p className="mt-1.5 max-w-md text-sm text-slate-400">
              Try clearing your search query or switching back to all versions and categories.
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedTag("All");
                  setSelectedVersion("All Versions");
                }}
                className="mt-5 rounded-xl border border-cyan-400/40 bg-cyan-400/10 px-4 py-2 text-sm font-semibold text-[#00F0FF] transition hover:bg-cyan-400/20"
              >
                Show All Mods
              </button>
            ) : null}
          </div>
        )}
      </section>

      {/* Mod Modal */}
      <ModDetailModal
        target={activeTarget}
        nowMs={nowMs}
        onClose={closeModModal}
        onDownloadIncremented={handleDownloadIncremented}
      />
    </>
  );
}
