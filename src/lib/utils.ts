export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "0";
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (value >= 10_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatExactNumber(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "0";
  return new Intl.NumberFormat("en-US").format(value);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function isAnimatedOrVectorUrl(url: string): boolean {
  const lower = url.toLowerCase().split("?")[0] ?? "";
  return (
    lower.endsWith(".gif") ||
    lower.endsWith(".svg") ||
    lower.startsWith("data:image/svg")
  );
}

export interface ParsedYouTubeVideo {
  videoId: string;
  embedUrl: string;
  isShort: boolean;
}

export function parseYouTubeEmbedUrl(
  rawUrl: string | null | undefined
): ParsedYouTubeVideo | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (!id) return null;
      return {
        videoId: id,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
        isShort: false,
      };
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (parts[0] === "shorts" && parts[1]) {
        return {
          videoId: parts[1],
          embedUrl: `https://www.youtube-nocookie.com/embed/${parts[1]}?rel=0&modestbranding=1`,
          isShort: true,
        };
      }
      if (parts[0] === "embed" && parts[1]) {
        return {
          videoId: parts[1],
          embedUrl: `https://www.youtube-nocookie.com/embed/${parts[1]}?rel=0&modestbranding=1`,
          isShort: false,
        };
      }
      const v = parsed.searchParams.get("v");
      if (v) {
        return {
          videoId: v,
          embedUrl: `https://www.youtube-nocookie.com/embed/${v}?rel=0&modestbranding=1`,
          isShort: false,
        };
      }
    }
  } catch {
    return null;
  }

  return null;
}

export async function computeFileSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  if (url.startsWith("/")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export interface ReleaseCountdown {
  remainingMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  compact: string;
  isReady: boolean;
}

export function getReleaseCountdown(
  publishAtIso: string,
  nowMs: number
): ReleaseCountdown {
  const targetMs = new Date(publishAtIso).getTime();
  if (!Number.isFinite(targetMs) || targetMs <= nowMs) {
    return {
      remainingMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      compact: "00m 00s",
      isReady: true,
    };
  }

  const remainingMs = targetMs - nowMs;
  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, "0");
  const compact =
    days > 0
      ? `${days}d ${pad(hours)}h ${pad(minutes)}m`
      : hours > 0
        ? `${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`
        : `${pad(minutes)}m ${pad(seconds)}s`;

  return {
    remainingMs,
    days,
    hours,
    minutes,
    seconds,
    compact,
    isReady: false,
  };
}

export function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
