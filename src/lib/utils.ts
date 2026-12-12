import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { EventCategory } from "@/types/database";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function generateTicketCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "EME-";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function generateBookingReference(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const suffix =
    letters[Math.floor(Math.random() * letters.length)] +
    letters[Math.floor(Math.random() * letters.length)];
  return `BK-${digits}${suffix}`;
}

export function recommendTablets(expectedGuests: number): number {
  if (!Number.isFinite(expectedGuests) || expectedGuests <= 0) return 2;
  return Math.max(1, Math.ceil(expectedGuests / 150));
}

const EVENT_TIME_ZONE = "Africa/Accra";

export function formatEventDateRange(
  startIso: string,
  _endIso?: string
): string {
  void _endIso;
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return "Date TBA";

  const dateFmt = new Intl.DateTimeFormat("en-GH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: EVENT_TIME_ZONE,
  });
  const timeFmt = new Intl.DateTimeFormat("en-GH", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: EVENT_TIME_ZONE,
  });

  return `${dateFmt.format(start)} • ${timeFmt.format(start)}`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: EVENT_TIME_ZONE,
  }).format(d);
}

export function formatTimeOnly(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GH", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: EVENT_TIME_ZONE,
  }).format(d);
}

export function formatDateTimeInputValue(iso?: string): string {
  if (!iso) return "";
  const normalized = iso.trim().replace(/([+-]\d{2})$/, "$1:00");
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(
    d.getUTCDate()
  )}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export function parseEventDateTimeIso(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  // HTML datetime-local has no offset; treat Ghana events consistently as GMT/UTC+0
  const hasOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  const candidate =
    !hasOffset && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed)
      ? `${trimmed.length === 16 ? `${trimmed}:00` : trimmed}Z`
      : trimmed;
  const parsed = new Date(candidate);
  return Number.isNaN(parsed.getTime()) ? trimmed : parsed.toISOString();
}

export function getCategoryTheme(category: EventCategory | string): {
  gradient: string;
  badge: string;
  accent: string;
} {
  switch (category) {
    case "Conference":
      return {
        gradient: "from-indigo-950 via-indigo-800 to-slate-900",
        badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
        accent: "text-indigo-600",
      };
    case "Corporate":
      return {
        gradient: "from-slate-900 via-indigo-900 to-emerald-900",
        badge: "bg-slate-100 text-slate-800 border-slate-200",
        accent: "text-slate-700",
      };
    case "Congregational":
      return {
        gradient: "from-indigo-900 via-purple-900 to-amber-800",
        badge: "bg-amber-50 text-amber-800 border-amber-200",
        accent: "text-amber-700",
      };
    case "Workshop":
      return {
        gradient: "from-emerald-950 via-teal-800 to-slate-900",
        badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
        accent: "text-emerald-700",
      };
    case "Digital Solutions":
      return {
        gradient: "from-sky-950 via-blue-900 to-indigo-950",
        badge: "bg-sky-50 text-sky-800 border-sky-200",
        accent: "text-sky-700",
      };
    case "Hardware & Kiosks":
      return {
        gradient: "from-slate-950 via-blue-950 to-cyan-900",
        badge: "bg-cyan-50 text-cyan-800 border-cyan-200",
        accent: "text-cyan-700",
      };
    case "Social":
    default:
      return {
        gradient: "from-indigo-900 via-rose-900 to-amber-900",
        badge: "bg-rose-50 text-rose-700 border-rose-200",
        accent: "text-rose-700",
      };
  }
}

export function formatPortfolioDate(dateStr?: string | null): string {
  if (!dateStr) return "";
  const isoDay = dateStr.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDay)) {
    return formatShortDate(dateStr);
  }
  const d = new Date(`${isoDay}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat("en-GH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: EVENT_TIME_ZONE,
  }).format(d);
}

export type ParsedVideoEmbed =
  | { kind: "youtube"; embedUrl: string; href: string }
  | { kind: "vimeo"; embedUrl: string; href: string }
  | { kind: "external"; href: string };

export function parseVideoEmbed(
  rawUrl?: string | null
): ParsedVideoEmbed | null {
  if (!rawUrl || !rawUrl.trim()) return null;

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const segments = parsed.pathname.split("/").filter(Boolean);

  if (host === "youtu.be" && segments[0]) {
    const id = segments[0].replace(/[^a-zA-Z0-9_-]/g, "");
    if (id.length >= 6) {
      return {
        kind: "youtube",
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        href: parsed.toString(),
      };
    }
  }

  if (host === "youtube.com" || host === "m.youtube.com") {
    let id = parsed.searchParams.get("v") || "";
    if (!id && (segments[0] === "shorts" || segments[0] === "embed" || segments[0] === "live") && segments[1]) {
      id = segments[1];
    }
    id = id.replace(/[^a-zA-Z0-9_-]/g, "");
    if (id.length >= 6) {
      return {
        kind: "youtube",
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
        href: parsed.toString(),
      };
    }
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const numericSegment = [...segments].reverse().find((seg) => /^\d+$/.test(seg));
    if (numericSegment) {
      return {
        kind: "vimeo",
        embedUrl: `https://player.vimeo.com/video/${numericSegment}`,
        href: parsed.toString(),
      };
    }
  }

  return { kind: "external", href: parsed.toString() };
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleanDigits = phoneDigits.replace(/[^0-9]/g, "");
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value?: string | null): boolean {
  return Boolean(value && UUID_REGEX.test(value.trim()));
}

/**
 * Ensures post-login redirect paths remain strictly same-origin relative routes,
 * blocking protocol-relative (`//evil.com`) or external URL redirects.
 */
export function sanitizeRedirectPath(
  rawPath?: string | null,
  fallback = "/admin"
): string {
  const trimmed = rawPath?.trim();
  if (!trimmed || !trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;

  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
