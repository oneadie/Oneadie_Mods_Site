"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Clock, KeyRound, Lock, Mail } from "lucide-react";

interface VaultAdminLoginProps {
  supabaseConfigured: boolean;
  onSuccess: () => void;
}

/**
 * Hidden admin authentication gate backed by /api/admin/login rate limiting.
 * IMPORTANT: Disable "Enable Sign Ups" in Supabase Auth settings and create
 * your single admin user manually in the Supabase Dashboard.
 */
export function VaultAdminLogin({
  supabaseConfigured,
  onSuccess,
}: VaultAdminLoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lockSeconds, setLockSeconds] = useState<number>(0);

  useEffect(() => {
    if (lockSeconds <= 0) return;

    const timer = window.setInterval(() => {
      setLockSeconds((prev) => {
        if (prev <= 1) {
          setErrorMsg(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [lockSeconds]);

  const isLocked = lockSeconds > 0;
  const lockMinutesPart = String(Math.floor(lockSeconds / 60)).padStart(2, "0");
  const lockSecondsPart = String(lockSeconds % 60).padStart(2, "0");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (isLocked) return;

    setErrorMsg(null);

    if (!supabaseConfigured) {
      setErrorMsg(
        "Supabase environment variables are not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY first."
      );
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        locked?: boolean;
        retryAfterSeconds?: number;
      };

      if (!response.ok) {
        if (
          response.status === 429 ||
          (data.locked && typeof data.retryAfterSeconds === "number")
        ) {
          setLockSeconds(Math.max(1, Number(data.retryAfterSeconds ?? 600)));
        }
        setErrorMsg(data.error || "Invalid credentials.");
        setLoading(false);
        return;
      }

      setLoading(false);
      onSuccess();
    } catch {
      setLoading(false);
      setErrorMsg("Network error while signing in. Please try again.");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="glass-panel w-full max-w-md rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-400/10 text-[#00F0FF]">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-white">
              ONEADIE Vault Access
            </h1>
            <p className="text-xs text-slate-400">
              Authorized administrator authentication only
            </p>
          </div>
        </div>

        {!supabaseConfigured ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Supabase is not configured yet. Add{" "}
              <code className="font-mono text-amber-100">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              and{" "}
              <code className="font-mono text-amber-100">
                NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
              </code>{" "}
              to enable Vault Admin authentication.
            </span>
          </div>
        ) : null}

        {isLocked ? (
          <div className="mt-5 rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-red-100">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-300">
              <Clock className="h-4 w-4" />
              <span>Temporarily Locked (10m Cooldown)</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-red-200">
              Too many failed login attempts from this network. You can try again in{" "}
              <span className="font-mono font-bold text-white tabular-nums">
                {lockMinutesPart}:{lockSecondsPart}
              </span>
              .
            </p>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="vault-email"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Admin Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="vault-email"
                type="email"
                required
                disabled={isLocked}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@oneadie.gg"
                className="h-11 w-full rounded-xl border border-white/10 bg-[#07080D]/80 pr-4 pl-10 text-sm text-white placeholder:text-slate-600 focus:border-[#00F0FF]/60 focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="vault-password"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400"
            >
              Password
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="vault-password"
                type="password"
                required
                disabled={isLocked}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="h-11 w-full rounded-xl border border-white/10 bg-[#07080D]/80 pr-4 pl-10 text-sm text-white placeholder:text-slate-600 focus:border-[#00F0FF]/60 focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          {errorMsg && !isLocked ? (
            <div className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading || !supabaseConfigured || isLocked}
            className="flex h-11 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#3B82F6] text-sm font-bold text-[#05070C] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLocked
              ? `Locked (${lockMinutesPart}:${lockSecondsPart})`
              : loading
                ? "Signing In..."
                : "Sign In to Vault"}
          </button>
        </form>
      </div>
    </div>
  );
}
