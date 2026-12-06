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

export function formatEventDateRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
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

  const startDate = dateFmt.format(start);
  const startTime = timeFmt.format(start);

  if (Number.isNaN(end.getTime()) || start.getTime() === end.getTime()) {
    return `${startDate} • ${startTime}`;
  }

  const endDate = dateFmt.format(end);
  const endTime = timeFmt.format(end);

  if (startDate === endDate) {
    return `${startDate} • ${startTime} – ${endTime}`;
  }

  return `${startDate}, ${startTime} – ${endDate}, ${endTime}`;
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
    case "Social":
    default:
      return {
        gradient: "from-indigo-900 via-rose-900 to-amber-900",
        badge: "bg-rose-50 text-rose-700 border-rose-200",
        accent: "text-rose-700",
      };
  }
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleanDigits = phoneDigits.replace(/[^0-9]/g, "");
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}
