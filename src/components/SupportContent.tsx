"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Heart,
  Mail,
  MessageSquareHeart,
  Share2,
  Sparkles,
  ThumbsUp,
  Wallet,
  Zap,
} from "lucide-react";
import { YouTubeIcon } from "@/components/icons/BrandIcons";
import { SITE_CONFIG } from "@/lib/env";
import { isSafeHttpUrl } from "@/lib/utils";
import type { SupportSettings } from "@/types/mod";

interface SupportContentProps {
  settings: SupportSettings;
}

export function SupportContent({ settings }: SupportContentProps) {
  const [copiedWallet, setCopiedWallet] = useState<string | null>(null);

  const cryptoWallets = [
    {
      id: "usdt",
      label: "USDT (TRC-20)",
      network: "TRON Network · Low Fee",
      address: settings.usdt_trc20?.trim() || "",
    },
    {
      id: "ton",
      label: "TON",
      network: "The Open Network",
      address: settings.ton_address?.trim() || "",
    },
    {
      id: "btc",
      label: "Bitcoin (BTC)",
      network: "Bitcoin Network",
      address: settings.btc_address?.trim() || "",
    },
    {
      id: "eth",
      label: "Ethereum / USDT (ERC-20)",
      network: "Ethereum Mainnet",
      address: settings.eth_address?.trim() || "",
    },
  ].filter((item) => item.address.length > 0);

  const hasTipUrl =
    settings.primary_tip_url && isSafeHttpUrl(settings.primary_tip_url);
  const hasBoostyUrl =
    settings.boosty_url && isSafeHttpUrl(settings.boosty_url);
  const hasMembershipUrl =
    settings.youtube_membership_url &&
    isSafeHttpUrl(settings.youtube_membership_url);

  const hasAnyDirectOption =
    Boolean(hasTipUrl) ||
    Boolean(hasBoostyUrl) ||
    Boolean(hasMembershipUrl) ||
    cryptoWallets.length > 0;

  async function copyAddress(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedWallet(id);
      window.setTimeout(() => setCopiedWallet(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="relative overflow-hidden">
      <div className="cyber-grid-bg pointer-events-none absolute inset-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[340px] w-[680px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#7C3AED]/22 via-[#00F0FF]/18 to-[#7C3AED]/15 blur-[110px]"
      />

      <div className="relative mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:border-cyan-400/40 hover:text-white sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Mods Vault</span>
          </Link>
        </div>

        {/* Hero */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/12 px-3.5 py-1 text-xs font-medium text-violet-200">
            <Heart className="h-3.5 w-3.5 text-[#A78BFA]" />
            <span>Creator Support Hub</span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            {settings.headline}
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {settings.subtitle}
          </p>
        </div>

        {/* Direct Support Cards */}
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
          {hasTipUrl ? (
            <div className="glass-panel flex flex-col justify-between rounded-3xl border-cyan-400/25 p-6">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-400/10 text-[#00F0FF]">
                  <CreditCard className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-white">
                  {settings.primary_tip_label}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Send a one-time tip with your card or digital wallet to support upcoming custom Minecraft physics &amp; boss mods.
                </p>
              </div>
              <a
                href={settings.primary_tip_url!}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#3B82F6] px-5 text-sm font-bold text-[#05070C] shadow-[0_0_24px_-6px_rgba(0,240,255,0.6)] transition hover:brightness-110"
              >
                <span>{settings.primary_tip_label}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          ) : null}

          {hasBoostyUrl ? (
            <div className="glass-panel flex flex-col justify-between rounded-3xl border-violet-400/30 p-6">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-violet-400/35 bg-violet-500/15 text-[#A78BFA]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-white">
                  Early Access &amp; No-Ads Pass
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Get scheduled mods early before the public timer unlocks, plus instant ad-free downloads for every release.
                </p>
              </div>
              <a
                href={settings.boosty_url!}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-violet-400/45 bg-violet-500/20 px-5 text-sm font-bold text-white transition hover:bg-violet-500/35"
              >
                <Zap className="h-4 w-4 text-[#A78BFA]" />
                <span>Unlock Early Access</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          ) : null}

          {hasMembershipUrl ? (
            <div className="glass-panel flex flex-col justify-between rounded-3xl p-6">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 text-red-400">
                  <YouTubeIcon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 font-display text-xl font-bold text-white">
                  YouTube Channel Member
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Support directly through YouTube Memberships to get loyalty badges, comment priority, and mod idea polls.
                </p>
              </div>
              <a
                href={settings.youtube_membership_url!}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-5 text-sm font-semibold text-white transition hover:border-red-500/45 hover:bg-red-500/15"
              >
                <YouTubeIcon className="h-4 w-4 text-red-500" />
                <span>Join on YouTube</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          ) : null}

          {!hasAnyDirectOption ? (
            <div className="glass-panel rounded-3xl p-6 md:col-span-2">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Direct Tip Links Setup Pending
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Creator donation links and crypto tip wallets can be enabled anytime from the Vault Admin panel.
                  </p>
                </div>
                <a
                  href={SITE_CONFIG.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#07080D] transition hover:bg-cyan-50"
                >
                  <YouTubeIcon className="h-4 w-4 text-red-600" />
                  <span>Watch ONEADIE</span>
                </a>
              </div>
            </div>
          ) : null}
        </div>

        {/* Crypto Wallets */}
        {cryptoWallets.length > 0 ? (
          <div className="glass-panel mt-6 rounded-3xl p-6">
            <div className="flex items-center gap-2.5">
              <Wallet className="h-5 w-5 text-[#00F0FF]" />
              <h2 className="font-display text-lg font-bold text-white">
                Crypto Tips (Global · Zero Fees)
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Works worldwide without card or regional restrictions. Always verify the exact network before sending.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {cryptoWallets.map((wallet) => (
                <div
                  key={wallet.id}
                  className="rounded-2xl border border-white/[0.08] bg-[#07080D]/80 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-white">
                        {wallet.label}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {wallet.network}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyAddress(wallet.id, wallet.address)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 font-mono text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-[#00F0FF]"
                    >
                      {copiedWallet === wallet.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="text-emerald-300">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-2.5 break-all font-mono text-xs text-slate-300 select-all">
                    {wallet.address}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Free Ways to Support + Business Sponsors */}
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="glass-panel rounded-3xl p-6 lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-white">
              Free Ways to Support (0 Cost)
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                <ThumbsUp className="h-4 w-4 text-[#00F0FF]" />
                <p className="mt-2 text-sm font-semibold text-white">
                  Watch &amp; Like
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Watch the full Short and drop a like to boost reach.
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                <MessageSquareHeart className="h-4 w-4 text-[#A78BFA]" />
                <p className="mt-2 text-sm font-semibold text-white">
                  Suggest Ideas
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Comment what crazy Minecraft mod I should code next.
                </p>
              </div>
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                <Share2 className="h-4 w-4 text-emerald-400" />
                <p className="mt-2 text-sm font-semibold text-white">
                  Share Mods
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Send mod pages to friends instead of re-uploading files.
                </p>
              </div>
            </div>
          </div>

          <div className="glass-panel flex flex-col justify-between rounded-3xl p-6 lg:col-span-5">
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-400/10 text-[#00F0FF]">
                <Mail className="h-4 w-4" />
              </div>
              <h2 className="mt-3 font-display text-lg font-bold text-white">
                Sponsorships &amp; Ads
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Interested in sponsoring an upcoming ONEADIE YouTube Short, dedicated integration, or mod release?
              </p>
            </div>
            <a
              href={`mailto:${SITE_CONFIG.adsEmail}`}
              className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-4 font-mono text-xs font-semibold text-[#00F0FF] transition hover:bg-cyan-400/20"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>{SITE_CONFIG.adsEmail}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
