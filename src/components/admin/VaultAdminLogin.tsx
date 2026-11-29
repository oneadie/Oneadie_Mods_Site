"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, KeyRound, Lock, Mail } from "lucide-react";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";

interface VaultAdminLoginProps {
  supabaseConfigured: boolean;
  onSuccess: () => void;
}

/**
 * Hidden admin authentication gate.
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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!supabaseConfigured) {
      setErrorMsg(
        "Supabase environment variables are not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY first."
      );
      return;
    }

    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setErrorMsg("Unable to initialize Supabase client.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);

    if (error) {
      setErrorMsg(error.message || "Invalid credentials.");
      return;
    }

    onSuccess();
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
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              to enable Vault Admin authentication.
            </span>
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
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@oneadie.gg"
                className="h-11 w-full rounded-xl border border-white/10 bg-[#07080D]/80 pr-4 pl-10 text-sm text-white placeholder:text-slate-600 focus:border-[#00F0FF]/60 focus:outline-none"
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
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="h-11 w-full rounded-xl border border-white/10 bg-[#07080D]/80 pr-4 pl-10 text-sm text-white placeholder:text-slate-600 focus:border-[#00F0FF]/60 focus:outline-none"
              />
            </div>
          </div>

          {errorMsg ? (
            <div className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading || !supabaseConfigured}
            className="flex h-11 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#3B82F6] text-sm font-bold text-[#05070C] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Signing In..." : "Sign In to Vault"}
          </button>
        </form>
      </div>
    </div>
  );
}
