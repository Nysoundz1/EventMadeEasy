import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calendar,
  Images,
  MapPin,
  Sparkles,
  Video,
} from "lucide-react";
import { EventBannerArtwork } from "@/components/EventBannerArtwork";
import { formatPortfolioDate } from "@/lib/utils";
import type { PublicPortfolioItem } from "@/types/database";

export function PortfolioCard({
  item,
  compact = false,
}: {
  item: PublicPortfolioItem;
  compact?: boolean;
}) {
  const galleryCount = item.gallery_urls?.length ?? 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-sm">
      <Link href={`/portfolio/${item.slug}`} className="relative block">
        <EventBannerArtwork
          title={item.title}
          category={item.category}
          bannerUrl={item.cover_image_url}
          className={compact ? "h-44" : "h-48"}
        />

        <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-xs">
            {item.entry_type === "event"
              ? "Event Part Of"
              : "Portfolio Project"}
          </span>
        </div>

        {(galleryCount > 0 || item.video_url) && (
          <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
            {galleryCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-slate-800 backdrop-blur-xs">
                <Images className="h-3 w-3 text-indigo-700" />
                {galleryCount}
              </span>
            )}
            {item.video_url && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-indigo-950 backdrop-blur-xs">
                <Video className="h-3 w-3 text-indigo-700" />
                Video
              </span>
            )}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="text-base font-bold leading-snug text-indigo-950 transition group-hover:text-[#2568A8]">
            <Link href={`/portfolio/${item.slug}`}>{item.title}</Link>
          </h3>

          <div className="mt-2.5 space-y-1 text-xs text-slate-500">
            {item.client_name && (
              <p className="flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                <span className="line-clamp-1">{item.client_name}</span>
              </p>
            )}
            {item.venue && (
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span className="line-clamp-1">{item.venue}</span>
              </p>
            )}
            {item.event_date && (
              <p className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                <span>{formatPortfolioDate(item.event_date)}</span>
              </p>
            )}
          </div>

          {item.summary && (
            <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
              {item.summary}
            </p>
          )}

          {item.impact_highlights && item.impact_highlights.length > 0 && (
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {item.impact_highlights
                .slice(0, compact ? 2 : 3)
                .map((highlight) => (
                  <span
                    key={highlight}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800"
                  >
                    <Sparkles className="h-2.5 w-2.5 shrink-0" />
                    {highlight}
                  </span>
                ))}
            </div>
          )}
        </div>

        <div className="mt-5 border-t border-slate-100 pt-3.5">
          <Link
            href={`/portfolio/${item.slug}`}
            className="inline-flex w-full items-center justify-between text-xs font-semibold text-[#2568A8] transition hover:text-indigo-950"
          >
            <span>
              {item.entry_type === "event"
                ? "View Event Highlights"
                : "View Portfolio Case Study"}
            </span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
