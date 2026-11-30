import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 10 * 60 * 1000;
const LOCK_DURATION_MS = 10 * 60 * 1000;

interface MemoryAttemptEntry {
  attempts: number;
  firstAttemptAt: number;
  lockedUntil: number | null;
}

// Fallback limiter if DB migration hasn't been executed yet
const memoryStore = new Map<string, MemoryAttemptEntry>();

function getClientIpHash(request: NextRequest, salt: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const rawIp =
    forwarded?.split(",")[0]?.trim() || realIp?.trim() || "unknown-client";

  return createHash("sha256").update(`${salt}:${rawIp}`).digest("hex");
}

function checkMemoryLock(ipHash: string): {
  isLocked: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const entry = memoryStore.get(ipHash);
  if (!entry) return { isLocked: false, retryAfterSeconds: 0 };

  if (entry.lockedUntil && entry.lockedUntil > now) {
    return {
      isLocked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.lockedUntil - now) / 1000)),
    };
  }

  if (
    (entry.lockedUntil && entry.lockedUntil <= now) ||
    now - entry.firstAttemptAt > WINDOW_MS
  ) {
    memoryStore.delete(ipHash);
  }

  return { isLocked: false, retryAfterSeconds: 0 };
}

function recordMemoryFailure(ipHash: string): {
  isLocked: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
} {
  const now = Date.now();
  const prev = memoryStore.get(ipHash);

  if (
    !prev ||
    (prev.lockedUntil && prev.lockedUntil <= now) ||
    now - prev.firstAttemptAt > WINDOW_MS
  ) {
    memoryStore.set(ipHash, {
      attempts: 1,
      firstAttemptAt: now,
      lockedUntil: null,
    });
    return {
      isLocked: false,
      retryAfterSeconds: 0,
      remainingAttempts: MAX_ATTEMPTS - 1,
    };
  }

  if (prev.lockedUntil && prev.lockedUntil > now) {
    return {
      isLocked: true,
      retryAfterSeconds: Math.max(1, Math.ceil((prev.lockedUntil - now) / 1000)),
      remainingAttempts: 0,
    };
  }

  const nextAttempts = prev.attempts + 1;
  const lockedUntil =
    nextAttempts >= MAX_ATTEMPTS ? now + LOCK_DURATION_MS : null;

  memoryStore.set(ipHash, {
    attempts: nextAttempts,
    firstAttemptAt: prev.firstAttemptAt,
    lockedUntil,
  });

  if (lockedUntil) {
    return {
      isLocked: true,
      retryAfterSeconds: Math.ceil(LOCK_DURATION_MS / 1000),
      remainingAttempts: 0,
    };
  }

  return {
    isLocked: false,
    retryAfterSeconds: 0,
    remainingAttempts: Math.max(0, MAX_ATTEMPTS - nextAttempts),
  };
}

export async function POST(request: NextRequest) {
  const { url, configured } = getSupabaseConfig();
  if (!configured) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 400 }
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Unable to initialize server auth client." },
      { status: 500 }
    );
  }

  const ipHash = getClientIpHash(request, url);

  // 1. Check in-memory lock + DB persisted lock before attempting auth
  const memLock = checkMemoryLock(ipHash);
  if (memLock.isLocked) {
    return NextResponse.json(
      {
        error: "Too many failed login attempts. Try again later.",
        locked: true,
        retryAfterSeconds: memLock.retryAfterSeconds,
      },
      { status: 429 }
    );
  }

  const { data: dbStatus, error: statusErr } = await supabase.rpc(
    "get_admin_login_status",
    { p_ip_hash: ipHash }
  );

  if (!statusErr && Array.isArray(dbStatus) && dbStatus.length > 0) {
    const row = dbStatus[0] as {
      is_locked?: boolean;
      retry_after_seconds?: number;
    };
    if (row.is_locked) {
      const retry = Number(row.retry_after_seconds ?? 600);
      return NextResponse.json(
        {
          error: "Too many failed login attempts. Try again later.",
          locked: true,
          retryAfterSeconds: retry,
        },
        { status: 429 }
      );
    }
  }

  // 2. Verify credentials with Supabase Auth
  const { error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError) {
    const memRes = recordMemoryFailure(ipHash);

    const { data: dbFail, error: failErr } = await supabase.rpc(
      "record_admin_login_failure",
      { p_ip_hash: ipHash }
    );

    let locked = memRes.isLocked;
    let retryAfterSeconds = memRes.retryAfterSeconds;
    let remainingAttempts = memRes.remainingAttempts;

    if (!failErr && Array.isArray(dbFail) && dbFail.length > 0) {
      const row = dbFail[0] as {
        is_locked?: boolean;
        retry_after_seconds?: number;
        remaining_attempts?: number;
      };
      locked = Boolean(row.is_locked);
      retryAfterSeconds = Number(row.retry_after_seconds ?? 0);
      remainingAttempts = Number(row.remaining_attempts ?? 0);
    }

    if (locked) {
      return NextResponse.json(
        {
          error: "Too many failed login attempts. Locked for 10 minutes.",
          locked: true,
          retryAfterSeconds: Math.max(1, retryAfterSeconds),
          remainingAttempts: 0,
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        error: `Invalid credentials. ${remainingAttempts} ${
          remainingAttempts === 1 ? "attempt" : "attempts"
        } remaining before 10-minute ban.`,
        locked: false,
        remainingAttempts,
      },
      { status: 401 }
    );
  }

  // 3. Clear failed attempt counters on successful sign-in
  memoryStore.delete(ipHash);
  await supabase.rpc("clear_admin_login_attempts", { p_ip_hash: ipHash });

  return NextResponse.json({ ok: true });
}
