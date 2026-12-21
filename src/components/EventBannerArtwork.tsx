import {
  Building2,
  CalendarDays,
  Church,
  Compass,
  Mic2,
} from "lucide-react";
import { cn, getCategoryTheme } from "@/lib/utils";
import type { EventCategory } from "@/types/database";

export function EventBannerArtwork({
  title,
  category,
  bannerUrl,
  fit = "cover",
  className,
}: {
  title: string;
  category: EventCategory | string;
  bannerUrl?: string | null;
  fit?: "cover" | "contain-backdrop";
  className?: string;
}) {
  const Icon =
    category === "Corporate"
      ? Building2
      : category === "Congregational"
        ? Church
        : category === "Conference"
          ? Mic2
          : category === "Workshop"
            ? Compass
            : CalendarDays;

  if (bannerUrl) {
    if (fit === "contain-backdrop") {
      return (
        <div
          className={cn(
            "relative flex items-center justify-center overflow-hidden bg-slate-950",
            className
          )}
        >
          {/* Ambient blurred backdrop so portrait/square event flyers show completely uncropped */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={bannerUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-xl"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-slate-950/30" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={bannerUrl}
            alt={title}
            className="relative z-10 h-full w-full object-contain p-2 sm:p-4"
          />
          <div className="absolute bottom-3 left-4 z-20 flex items-center gap-2 rounded-full bg-slate-950/70 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
            <Icon className="h-3.5 w-3.5 text-emerald-300" />
            <span>{category}</span>
          </div>
        </div>
      );
    }

    return (
      <div className={cn("relative overflow-hidden bg-slate-900", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={bannerUrl}
          alt={title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/10 to-transparent" />
        <div className="absolute bottom-3 left-4 z-10 flex items-center gap-2 rounded-full bg-slate-950/65 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
          <Icon className="h-3.5 w-3.5 text-emerald-300" />
          <span>{category}</span>
        </div>
      </div>
    );
  }

  const theme = getCategoryTheme(category);

  return (
    <div
      className={cn(
        "relative flex items-end overflow-hidden p-5",
        theme.gradient,
        className
      )}
    >
      <div className="pointer-events-none absolute top-0 right-0 h-full w-1.5 bg-[#3B5BFD]/60" />
      <Icon className="pointer-events-none absolute top-4 right-5 h-14 w-14 text-white/10" />
      <div className="relative z-10 flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
        <Icon className="h-3.5 w-3.5 text-emerald-300" />
        <span>{category}</span>
      </div>
    </div>
  );
}
