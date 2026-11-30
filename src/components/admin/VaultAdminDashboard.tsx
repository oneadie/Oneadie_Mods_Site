"use client";

import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  BarChart3,
  CalendarClock,
  Check,
  Clock,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileArchive,
  Hash,
  Heart,
  ImagePlus,
  Layers,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Search,
  Shield,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import {
  computeFileSha256,
  formatBytes,
  formatExactNumber,
  slugify,
  toDatetimeLocalValue,
} from "@/lib/utils";
import {
  MC_VERSION_PRESETS,
  MOD_TAGS,
  type ModItem,
  type SiteStats,
  type SupportSettings,
} from "@/types/mod";

interface VaultAdminDashboardProps {
  adminEmail: string;
  initialMods: ModItem[];
  initialStats: SiteStats;
  initialSupport: SupportSettings;
  onSignedOut: () => void;
}

type ReleaseMode = "published" | "draft" | "scheduled";

interface ModFormState {
  id: string | null;
  title: string;
  slug: string;
  short_description: string;
  mc_version: string;
  tags: string[];
  preview_url: string;
  hover_preview_url: string;
  youtube_url: string;
  download_url: string;
  no_ads_url: string;
  virustotal_url: string;
  sha256: string;
  file_size: string;
  release_mode: ReleaseMode;
  publish_at_local: string;
  show_teaser: boolean;
}

const PRESET_TAGS = MOD_TAGS.filter((t) => t !== "All");

function createEmptyForm(): ModFormState {
  return {
    id: null,
    title: "",
    slug: "",
    short_description: "",
    mc_version: "Fabric 26.2",
    tags: ["Destruction"],
    preview_url: "",
    hover_preview_url: "",
    youtube_url: "",
    download_url: "",
    no_ads_url: "",
    virustotal_url: "",
    sha256: "",
    file_size: "",
    release_mode: "published",
    publish_at_local: "",
    show_teaser: true,
  };
}

export function VaultAdminDashboard({
  adminEmail,
  initialMods,
  initialStats,
  initialSupport,
  onSignedOut,
}: VaultAdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"mods" | "support">("mods");
  const [mods, setMods] = useState<ModItem[]>(initialMods);
  const [stats, setStats] = useState<SiteStats>(initialStats);
  const [form, setForm] = useState<ModFormState>(createEmptyForm);
  const [slugLocked, setSlugLocked] = useState(false);
  const [customTag, setCustomTag] = useState("");
  const [adminSearch, setAdminSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [supportForm, setSupportForm] = useState<SupportSettings>(initialSupport);
  const [savingSupport, setSavingSupport] = useState(false);
  const [supportFeedback, setSupportFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingHover, setUploadingHover] = useState(false);
  const [uploadingJar, setUploadingJar] = useState(false);
  const [hashingJar, setHashingJar] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const formRef = useRef<HTMLFormElement>(null);

  const publishedCount = useMemo(
    () => mods.filter((m) => m.is_published).length,
    [mods]
  );
  const scheduledCount = useMemo(
    () => mods.filter((m) => !m.is_published && Boolean(m.publish_at)).length,
    [mods]
  );
  const draftCount = mods.length - publishedCount - scheduledCount;

  const filteredMods = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return mods;
    return mods.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.slug.toLowerCase().includes(q) ||
        m.mc_version.toLowerCase().includes(q)
    );
  }, [mods, adminSearch]);

  const topMods = useMemo(
    () => [...mods].sort((a, b) => b.downloads - a.downloads).slice(0, 6),
    [mods]
  );
  const maxModDownloads = Math.max(
    1,
    ...topMods.map((m) => m.downloads || 0)
  );

  async function revalidatePublicCache() {
    try {
      await fetch("/api/admin/revalidate", { method: "POST" });
    } catch {
      // Non-blocking cache invalidation
    }
  }

  async function refreshFromDb() {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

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

    if (modsData) {
      setMods(
        (modsData as ModItem[]).map((m) => ({
          ...m,
          publish_at: m.publish_at ?? null,
          show_teaser:
            typeof m.show_teaser === "boolean" ? m.show_teaser : true,
        }))
      );
    }
    if (statsData) {
      setStats({
        total_visitors: Number(statsData.total_visitors ?? 0),
        total_downloads: Number(statsData.total_downloads ?? 0),
      });
    }
  }

  function startCreateNew() {
    setForm(createEmptyForm());
    setSlugLocked(false);
    setFeedback(null);
  }

  function startEditMod(mod: ModItem) {
    const releaseMode: ReleaseMode = mod.is_published
      ? "published"
      : mod.publish_at
        ? "scheduled"
        : "draft";

    setForm({
      id: mod.id,
      title: mod.title,
      slug: mod.slug,
      short_description: mod.short_description,
      mc_version: mod.mc_version,
      tags: mod.tags ?? [],
      preview_url: mod.preview_url,
      hover_preview_url: mod.hover_preview_url ?? "",
      youtube_url: mod.youtube_url ?? "",
      download_url: mod.download_url,
      no_ads_url: mod.no_ads_url ?? "",
      virustotal_url: mod.virustotal_url ?? "",
      sha256: mod.sha256,
      file_size: mod.file_size ?? "",
      release_mode: releaseMode,
      publish_at_local: toDatetimeLocalValue(mod.publish_at),
      show_teaser: typeof mod.show_teaser === "boolean" ? mod.show_teaser : true,
    });
    setSlugLocked(true);
    setFeedback(null);
    setActiveTab("mods");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function toggleTag(tag: string) {
    setForm((prev) => {
      const exists = prev.tags.includes(tag);
      return {
        ...prev,
        tags: exists
          ? prev.tags.filter((t) => t !== tag)
          : [...prev.tags, tag],
      };
    });
  }

  function addCustomTag() {
    const cleaned = customTag.trim();
    if (!cleaned) return;
    if (!form.tags.includes(cleaned)) {
      setForm((prev) => ({ ...prev, tags: [...prev.tags, cleaned] }));
    }
    setCustomTag("");
  }

  async function uploadToStorage(
    file: File,
    folder: "covers" | "previews" | "jars"
  ) {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) throw new Error("Supabase is not configured.");

    const safeExt = file.name.split(".").pop()?.toLowerCase() || "bin";
    const baseName = slugify(file.name.replace(/\.[^/.]+$/, "")) || "asset";
    const filePath = `${folder}/${Date.now()}-${baseName}.${safeExt}`;

    const { error } = await supabase.storage
      .from("mod-assets")
      .upload(filePath, file, {
        cacheControl: "31536000",
        upsert: false,
      });

    if (error) {
      throw new Error(error.message);
    }

    const { data } = supabase.storage.from("mod-assets").getPublicUrl(filePath);
    return data.publicUrl;
  }

  async function handleImageUpload(
    e: ChangeEvent<HTMLInputElement>,
    target: "preview_url" | "hover_preview_url"
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const setBusy =
      target === "preview_url" ? setUploadingCover : setUploadingHover;
    setBusy(true);
    setFeedback(null);

    try {
      const url = await uploadToStorage(
        file,
        target === "preview_url" ? "covers" : "previews"
      );
      setForm((prev) => ({ ...prev, [target]: url }));
      setFeedback({
        type: "success",
        text: "Media uploaded to Supabase Storage.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleJarUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadingJar(true);
    setFeedback(null);

    try {
      const [hash, url] = await Promise.all([
        computeFileSha256(file),
        uploadToStorage(file, "jars"),
      ]);

      setForm((prev) => ({
        ...prev,
        download_url: url,
        sha256: hash,
        file_size: formatBytes(file.size),
      }));
      setFeedback({
        type: "success",
        text: "Mod file uploaded to Storage with SHA-256 and size auto-filled.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "File upload failed.",
      });
    } finally {
      setUploadingJar(false);
    }
  }

  async function handleComputeLocalHash(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setHashingJar(true);
    try {
      const hash = await computeFileSha256(file);
      setForm((prev) => ({
        ...prev,
        sha256: hash,
        file_size: prev.file_size || formatBytes(file.size),
      }));
      setFeedback({
        type: "success",
        text: "SHA-256 checksum computed locally from file.",
      });
    } finally {
      setHashingJar(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);

    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    const finalSlug = slugify(form.slug || form.title);
    if (!finalSlug) {
      setFeedback({ type: "error", text: "Please provide a valid title/slug." });
      return;
    }

    let publishAtIso: string | null = null;
    let isPublished = form.release_mode === "published";

    if (form.release_mode === "scheduled") {
      if (!form.publish_at_local) {
        setFeedback({
          type: "error",
          text: "Pick a release date and time for Scheduled Release.",
        });
        return;
      }
      const parsedDate = new Date(form.publish_at_local);
      if (Number.isNaN(parsedDate.getTime())) {
        setFeedback({ type: "error", text: "Invalid release date/time." });
        return;
      }
      publishAtIso = parsedDate.toISOString();
      if (parsedDate.getTime() <= Date.now()) {
        isPublished = true;
      }
    }

    const payload = {
      title: form.title.trim(),
      slug: finalSlug,
      short_description: form.short_description.trim(),
      mc_version: form.mc_version.trim() || "Fabric 1.21+",
      tags: form.tags,
      preview_url: form.preview_url.trim(),
      hover_preview_url: form.hover_preview_url.trim() || null,
      youtube_url: form.youtube_url.trim() || null,
      download_url: form.download_url.trim(),
      no_ads_url: form.no_ads_url.trim() || null,
      virustotal_url: form.virustotal_url.trim() || null,
      sha256: form.sha256.trim(),
      file_size: form.file_size.trim() || null,
      is_published: isPublished,
      publish_at: publishAtIso,
      show_teaser: form.show_teaser,
    };

    setSaving(true);
    const { error } = form.id
      ? await supabase.from("mods").update(payload).eq("id", form.id)
      : await supabase.from("mods").insert(payload);

    if (error) {
      setSaving(false);
      setFeedback({ type: "error", text: error.message });
      return;
    }

    await Promise.all([refreshFromDb(), revalidatePublicCache()]);
    setSaving(false);

    if (!form.id) {
      setForm(createEmptyForm());
      setSlugLocked(false);
      setFeedback({
        type: "success",
        text:
          form.release_mode === "scheduled" && !isPublished
            ? "Mod scheduled! It will unlock automatically at the selected time."
            : "New mod created and synced.",
      });
    } else {
      setFeedback({ type: "success", text: "Mod changes saved and synced." });
    }
  }

  async function handleSaveSupport(e: FormEvent) {
    e.preventDefault();
    setSupportFeedback(null);

    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    setSavingSupport(true);
    const { error } = await supabase.from("support_settings").upsert(
      {
        id: 1,
        headline: supportForm.headline.trim() || "Support the ONEADIE Channel",
        subtitle:
          supportForm.subtitle.trim() ||
          "Every contribution funds custom Minecraft mod development.",
        primary_tip_label:
          supportForm.primary_tip_label.trim() || "Support via Card / Tip",
        primary_tip_url: supportForm.primary_tip_url?.trim() || null,
        youtube_membership_url:
          supportForm.youtube_membership_url?.trim() || null,
        boosty_url: supportForm.boosty_url?.trim() || null,
        usdt_trc20: supportForm.usdt_trc20?.trim() || null,
        ton_address: supportForm.ton_address?.trim() || null,
        btc_address: supportForm.btc_address?.trim() || null,
        eth_address: supportForm.eth_address?.trim() || null,
      },
      { onConflict: "id" }
    );

    if (error) {
      setSavingSupport(false);
      setSupportFeedback({ type: "error", text: error.message });
      return;
    }

    await revalidatePublicCache();
    setSavingSupport(false);
    setSupportFeedback({
      type: "success",
      text: "Support & donation page settings updated.",
    });
  }

  async function handleQuickTogglePublish(mod: ModItem) {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    const nextState = !mod.is_published;
    const { error } = await supabase
      .from("mods")
      .update({
        is_published: nextState,
        publish_at: nextState ? null : mod.publish_at,
      })
      .eq("id", mod.id);

    if (error) {
      setFeedback({ type: "error", text: error.message });
      return;
    }

    setMods((prev) =>
      prev.map((m) =>
        m.id === mod.id
          ? {
              ...m,
              is_published: nextState,
              publish_at: nextState ? null : m.publish_at,
            }
          : m
      )
    );
    void revalidatePublicCache();
  }

  async function handleDeleteMod(modId: string) {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase.from("mods").delete().eq("id", modId);
    if (error) {
      setFeedback({ type: "error", text: error.message });
      return;
    }

    setMods((prev) => prev.filter((m) => m.id !== modId));
    setConfirmDeleteId(null);
    if (form.id === modId) {
      startCreateNew();
    }
    setFeedback({ type: "success", text: "Mod deleted." });
    void revalidatePublicCache();
  }

  async function handleSignOut() {
    const supabase = getBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    onSignedOut();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-0.5 font-mono text-[11px] font-semibold text-[#00F0FF]">
            <Shield className="h-3.5 w-3.5" />
            <span>VAULT ADMIN</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
            ONEADIE Command Center
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Signed in as{" "}
            <span className="font-mono text-slate-200">{adminEmail}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            target="_blank"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>View Public Catalog</span>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 text-xs font-semibold text-red-200 transition hover:bg-red-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Stats Dashboard */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Total Visitors</span>
            <Users className="h-4 w-4 text-[#00F0FF]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
            {formatExactNumber(stats.total_visitors)}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Total Downloads</span>
            <Download className="h-4 w-4 text-[#A78BFA]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
            {formatExactNumber(stats.total_downloads)}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Published Mods</span>
            <Eye className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
            {publishedCount}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
            <span>Scheduled / Drafts</span>
            <CalendarClock className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-white">
            {scheduledCount} / {draftCount}
          </p>
        </div>
      </div>

      {/* Admin Tab Switcher */}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("mods")}
          className={`inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition sm:text-sm ${
            activeTab === "mods"
              ? "border-[#00F0FF]/50 bg-[#00F0FF]/15 text-[#00F0FF]"
              : "border-white/10 bg-white/[0.03] text-slate-300 hover:text-white"
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>Mods &amp; Schedule ({mods.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("support")}
          className={`inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition sm:text-sm ${
            activeTab === "support"
              ? "border-violet-400/50 bg-violet-500/20 text-violet-100"
              : "border-white/10 bg-white/[0.03] text-slate-300 hover:text-white"
          }`}
        >
          <Heart className="h-4 w-4 text-[#A78BFA]" />
          <span>Support &amp; Donations</span>
        </button>
      </div>

      {activeTab === "support" ? (
        <form
          onSubmit={handleSaveSupport}
          className="glass-panel mt-6 space-y-5 rounded-3xl p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Channel Support &amp; Tip Wallets
              </h2>
              <p className="text-xs text-slate-400">
                Leave any field blank to hide that payment method on the public{" "}
                <code className="font-mono text-slate-200">/support</code> page.
              </p>
            </div>
            <Link
              href="/support"
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-slate-200 hover:border-violet-400/40 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Preview /support</span>
            </Link>
          </div>

          {supportFeedback ? (
            <div
              className={`rounded-xl border p-3 text-xs font-medium ${
                supportFeedback.type === "success"
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                  : "border-red-500/35 bg-red-500/10 text-red-200"
              }`}
            >
              {supportFeedback.text}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Page Headline
              </label>
              <input
                type="text"
                value={supportForm.headline}
                onChange={(e) =>
                  setSupportForm((prev) => ({
                    ...prev,
                    headline: e.target.value,
                  }))
                }
                className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 text-sm text-white focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Primary Tip Button Label
              </label>
              <input
                type="text"
                value={supportForm.primary_tip_label}
                onChange={(e) =>
                  setSupportForm((prev) => ({
                    ...prev,
                    primary_tip_label: e.target.value,
                  }))
                }
                placeholder="Support via Card / Tip"
                className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 text-sm text-white focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-400">
              Page Subtitle
            </label>
            <textarea
              rows={2}
              value={supportForm.subtitle}
              onChange={(e) =>
                setSupportForm((prev) => ({
                  ...prev,
                  subtitle: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-white/10 bg-[#07080D]/80 p-3 text-sm text-white focus:border-[#00F0FF]/60 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Primary Tip URL (DonationAlerts / Tribute / Ko-fi)
              </label>
              <input
                type="url"
                value={supportForm.primary_tip_url ?? ""}
                onChange={(e) =>
                  setSupportForm((prev) => ({
                    ...prev,
                    primary_tip_url: e.target.value,
                  }))
                }
                placeholder="https://t.me/tribute/app?startapp=..."
                className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Early Access / Membership URL (Boosty / Patreon)
              </label>
              <input
                type="url"
                value={supportForm.boosty_url ?? ""}
                onChange={(e) =>
                  setSupportForm((prev) => ({
                    ...prev,
                    boosty_url: e.target.value,
                  }))
                }
                placeholder="https://boosty.to/..."
                className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                YouTube Membership URL
              </label>
              <input
                type="url"
                value={supportForm.youtube_membership_url ?? ""}
                onChange={(e) =>
                  setSupportForm((prev) => ({
                    ...prev,
                    youtube_membership_url: e.target.value,
                  }))
                }
                placeholder="https://www.youtube.com/@ONEADIE/join"
                className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                USDT (TRC-20) Address
              </label>
              <input
                type="text"
                value={supportForm.usdt_trc20 ?? ""}
                onChange={(e) =>
                  setSupportForm((prev) => ({
                    ...prev,
                    usdt_trc20: e.target.value,
                  }))
                }
                placeholder="T..."
                className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                TON Wallet Address
              </label>
              <input
                type="text"
                value={supportForm.ton_address ?? ""}
                onChange={(e) =>
                  setSupportForm((prev) => ({
                    ...prev,
                    ton_address: e.target.value,
                  }))
                }
                placeholder="UQ..."
                className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Bitcoin (BTC) Address
              </label>
              <input
                type="text"
                value={supportForm.btc_address ?? ""}
                onChange={(e) =>
                  setSupportForm((prev) => ({
                    ...prev,
                    btc_address: e.target.value,
                  }))
                }
                placeholder="bc1..."
                className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-400">
                Ethereum / USDT (ERC-20) Address
              </label>
              <input
                type="text"
                value={supportForm.eth_address ?? ""}
                onChange={(e) =>
                  setSupportForm((prev) => ({
                    ...prev,
                    eth_address: e.target.value,
                  }))
                }
                placeholder="0x..."
                className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-white/[0.08] pt-4">
            <button
              type="submit"
              disabled={savingSupport}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#3B82F6] px-6 text-sm font-bold text-[#05070C] transition hover:brightness-110 disabled:opacity-50"
            >
              {savingSupport ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              <span>Save Support Settings</span>
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* Per-Mod Download Breakdown */}
          {topMods.length > 0 ? (
            <div className="glass-panel mt-6 rounded-2xl p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <BarChart3 className="h-4 w-4 text-[#00F0FF]" />
                <span>Downloads by Mod</span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {topMods.map((mod) => {
                  const pct = Math.max(
                    4,
                    Math.round(((mod.downloads || 0) / maxModDownloads) * 100)
                  );
                  return (
                    <div key={mod.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-medium text-slate-200">
                          {mod.title}
                        </span>
                        <span className="font-mono text-slate-400 tabular-nums">
                          {formatExactNumber(mod.downloads)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#00F0FF] to-[#7C3AED]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Main Split: Editor Form + Mods List */}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Form */}
            <form
              ref={formRef}
              onSubmit={handleSubmit}
              className="glass-panel space-y-5 rounded-3xl p-5 sm:p-6 lg:col-span-6"
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
                <h2 className="font-display text-lg font-bold text-white">
                  {form.id ? "Edit Mod" : "Add New Mod"}
                </h2>
                {form.id ? (
                  <button
                    type="button"
                    onClick={startCreateNew}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>New Mod</span>
                  </button>
                ) : null}
              </div>

              {feedback ? (
                <div
                  className={`rounded-xl border p-3 text-xs font-medium ${
                    feedback.type === "success"
                      ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
                      : "border-red-500/35 bg-red-500/10 text-red-200"
                  }`}
                >
                  {feedback.text}
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-400">
                    Mod Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        title,
                        slug: slugLocked ? prev.slug : slugify(title),
                      }));
                    }}
                    placeholder="Mega Sponge"
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 text-sm text-white focus:border-[#00F0FF]/60 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-400">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) => {
                      setSlugLocked(true);
                      setForm((prev) => ({
                        ...prev,
                        slug: slugify(e.target.value),
                      }));
                    }}
                    placeholder="mega-sponge"
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-400">
                  Short Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.short_description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      short_description: e.target.value,
                    }))
                  }
                  placeholder="Brief punchy description shown on the mod card and details modal..."
                  className="w-full rounded-xl border border-white/10 bg-[#07080D]/80 p-3 text-sm text-white focus:border-[#00F0FF]/60 focus:outline-none"
                />
              </div>

              {/* MC Version */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-400">
                  Minecraft Version *
                </label>
                <input
                  type="text"
                  required
                  value={form.mc_version}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, mc_version: e.target.value }))
                  }
                  placeholder="Fabric 26.2"
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-white focus:border-[#00F0FF]/60 focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {MC_VERSION_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, mc_version: preset }))
                      }
                      className={`rounded-lg border px-2 py-1 font-mono text-[11px] transition ${
                        form.mc_version === preset
                          ? "border-[#00F0FF]/50 bg-[#00F0FF]/15 text-[#00F0FF]"
                          : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-400">
                  Tags
                </label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_TAGS.map((tag) => {
                    const selected = form.tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`rounded-lg border px-3 py-1 text-xs font-medium transition ${
                          selected
                            ? "border-[#00F0FF]/50 bg-[#00F0FF]/15 text-[#00F0FF]"
                            : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                  {form.tags
                    .filter(
                      (t) =>
                        !PRESET_TAGS.includes(
                          t as (typeof PRESET_TAGS)[number]
                        )
                    )
                    .map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className="rounded-lg border border-violet-400/50 bg-violet-500/20 px-3 py-1 text-xs font-medium text-violet-200"
                      >
                        {tag} x
                      </button>
                    ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={customTag}
                    onChange={(e) => setCustomTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomTag();
                      }
                    }}
                    placeholder="Add custom tag..."
                    className="h-9 flex-1 rounded-xl border border-white/10 bg-[#07080D]/80 px-3 text-xs text-white focus:border-[#00F0FF]/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addCustomTag}
                    className="h-9 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-slate-200 hover:text-white"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Cover Image Upload or URL */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-400">
                    Cover Image / GIF URL *
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-semibold text-[#00F0FF] hover:bg-cyan-400/20">
                    {uploadingCover ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3 w-3" />
                    )}
                    <span>
                      {uploadingCover ? "Uploading..." : "Upload to Storage"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleImageUpload(e, "preview_url")}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  required
                  value={form.preview_url}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      preview_url: e.target.value,
                    }))
                  }
                  placeholder="https://... or /images/mods/..."
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
                />
              </div>

              {/* Optional Hover GIF/WebP */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-400">
                    Hover Auto-Play GIF / WebP (Optional)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-semibold text-violet-200 hover:bg-violet-500/20">
                    {uploadingHover ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Upload className="h-3 w-3" />
                    )}
                    <span>
                      {uploadingHover ? "Uploading..." : "Upload GIF/WebP"}
                    </span>
                    <input
                      type="file"
                      accept="image/gif,image/webp"
                      onChange={(e) =>
                        void handleImageUpload(e, "hover_preview_url")
                      }
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={form.hover_preview_url}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      hover_preview_url: e.target.value,
                    }))
                  }
                  placeholder="Optional animated GIF/WebP shown on card hover"
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
                />
              </div>

              {/* YouTube & Download URLs */}
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-400">
                  YouTube Video / Shorts URL (Optional)
                </label>
                <input
                  type="url"
                  value={form.youtube_url}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      youtube_url: e.target.value,
                    }))
                  }
                  placeholder="https://www.youtube.com/shorts/..."
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-400">
                    Free Download URL (LootLabs / GitHub / Storage) *
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-semibold text-[#00F0FF] hover:bg-cyan-400/20">
                    {uploadingJar ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <FileArchive className="h-3 w-3" />
                    )}
                    <span>
                      {uploadingJar
                        ? "Uploading .jar..."
                        : "Upload .jar to Storage"}
                    </span>
                    <input
                      type="file"
                      accept=".jar,.zip"
                      onChange={(e) => void handleJarUpload(e)}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="url"
                  required
                  value={form.download_url}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      download_url: e.target.value,
                    }))
                  }
                  placeholder="https://lootlabs.gg/..."
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-400">
                    Instant Download (No Ads) URL
                  </label>
                  <input
                    type="url"
                    value={form.no_ads_url}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        no_ads_url: e.target.value,
                      }))
                    }
                    placeholder="https://boosty.to/..."
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-400">
                    VirusTotal Report URL
                  </label>
                  <input
                    type="url"
                    value={form.virustotal_url}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        virustotal_url: e.target.value,
                      }))
                    }
                    placeholder="https://www.virustotal.com/gui/file/..."
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
                  />
                </div>
              </div>

              {/* SHA-256 & File Size */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-400">
                      SHA-256 Checksum *
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#00F0FF] hover:underline">
                      {hashingJar ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Hash className="h-3 w-3" />
                      )}
                      <span>Compute from .jar</span>
                      <input
                        type="file"
                        accept=".jar,.zip"
                        onChange={(e) => void handleComputeLocalHash(e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    required
                    value={form.sha256}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, sha256: e.target.value }))
                    }
                    placeholder="64-character SHA-256 hex digest"
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-400">
                    File Size
                  </label>
                  <input
                    type="text"
                    value={form.file_size}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        file_size: e.target.value,
                      }))
                    }
                    placeholder="29 KB"
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#07080D]/80 px-3 font-mono text-xs text-slate-200 focus:border-[#00F0FF]/60 focus:outline-none"
                  />
                </div>
              </div>

              {/* Release Mode & Auto-Publish Schedule */}
              <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#07080D]/60 p-4">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Release Visibility &amp; Auto-Schedule
                </label>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, release_mode: "published" }))
                    }
                    className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition ${
                      form.release_mode === "published"
                        ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-200"
                        : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Publish Now</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, release_mode: "scheduled" }))
                    }
                    className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition ${
                      form.release_mode === "scheduled"
                        ? "border-violet-400/50 bg-violet-500/20 text-violet-100"
                        : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                    }`}
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    <span>Schedule</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, release_mode: "draft" }))
                    }
                    className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition ${
                      form.release_mode === "draft"
                        ? "border-amber-500/45 bg-amber-500/15 text-amber-200"
                        : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                    }`}
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Draft</span>
                  </button>
                </div>

                {form.release_mode === "scheduled" ? (
                  <div className="space-y-3 pt-1">
                    <div>
                      <label className="mb-1.5 block text-xs text-slate-400">
                        Auto-Publish Date &amp; Time (Your Local Timezone)
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={form.publish_at_local}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            publish_at_local: e.target.value,
                          }))
                        }
                        className="h-10 w-full rounded-xl border border-violet-400/35 bg-[#0A0D18] px-3 font-mono text-xs text-white focus:border-[#00F0FF]/60 focus:outline-none"
                      />
                    </div>

                    <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-300">
                      <input
                        type="checkbox"
                        checked={form.show_teaser}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            show_teaser: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded border-white/20 bg-[#07080D] accent-[#7C3AED]"
                      />
                      <span>
                        Show &quot;Coming Soon&quot; countdown card on the site before release (download stays locked until release)
                      </span>
                    </label>
                  </div>
                ) : null}
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#3B82F6] px-6 text-sm font-bold text-[#05070C] transition hover:brightness-110 disabled:opacity-50 sm:w-auto"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  <span>{form.id ? "Save Changes" : "Create Mod"}</span>
                </button>
              </div>
            </form>

            {/* Mod List */}
            <div className="glass-panel flex flex-col rounded-3xl p-5 sm:p-6 lg:col-span-6">
              <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
                <h2 className="font-display text-lg font-bold text-white">
                  Catalog ({mods.length})
                </h2>
                <div className="relative sm:w-60">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="search"
                    value={adminSearch}
                    onChange={(e) => setAdminSearch(e.target.value)}
                    placeholder="Filter mods..."
                    className="h-9 w-full rounded-xl border border-white/10 bg-[#07080D]/80 pr-3 pl-9 text-xs text-white focus:border-[#00F0FF]/60 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4 space-y-3 overflow-y-auto pr-1">
                {filteredMods.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-400">
                    No mods found. Use the form to publish your first mod.
                  </p>
                ) : (
                  filteredMods.map((mod) => {
                    const isScheduled =
                      !mod.is_published && Boolean(mod.publish_at);
                    const scheduledLabel = mod.publish_at
                      ? toDatetimeLocalValue(mod.publish_at).replace("T", " ")
                      : "";

                    return (
                      <div
                        key={mod.id}
                        className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 transition hover:border-white/15"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="truncate font-display text-sm font-bold text-white">
                                {mod.title}
                              </h3>
                              <span className="rounded border border-cyan-400/25 bg-cyan-400/10 px-2 py-0.5 font-mono text-[10px] text-[#00F0FF]">
                                {mod.mc_version}
                              </span>
                            </div>
                            <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                              /mods/{mod.slug} · {formatExactNumber(mod.downloads)}{" "}
                              downloads
                            </p>
                            {isScheduled ? (
                              <p className="mt-1 flex items-center gap-1 font-mono text-[11px] text-violet-300">
                                <Clock className="h-3 w-3" />
                                <span>Auto-publishes: {scheduledLabel}</span>
                              </p>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleQuickTogglePublish(mod)}
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                                mod.is_published
                                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                                  : isScheduled
                                    ? "border-violet-400/40 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25"
                                    : "border-amber-500/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
                              }`}
                            >
                              {mod.is_published
                                ? "Published"
                                : isScheduled
                                  ? "Scheduled"
                                  : "Draft"}
                            </button>

                            <button
                              type="button"
                              onClick={() => startEditMod(mod)}
                              aria-label={`Edit ${mod.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 hover:border-cyan-400/40 hover:text-[#00F0FF]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>

                            {confirmDeleteId === mod.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteMod(mod.id)}
                                  className="rounded-lg border border-red-500/50 bg-red-500/25 px-2.5 py-1 text-[11px] font-semibold text-red-100 hover:bg-red-500/40"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="rounded-lg border border-white/10 px-2 py-1 text-[11px] text-slate-400 hover:text-white"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(mod.id)}
                                aria-label={`Delete ${mod.title}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-400 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
