import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Images,
  MapPin,
  Sparkles,
  Video,
} from "lucide-react";
import { EventBannerArtwork } from "@/components/EventBannerArtwork";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PortfolioGallery } from "@/components/PortfolioGallery";
import { getPublicPortfolioItemBySlug } from "@/lib/data";
import { formatPortfolioDate, parseVideoEmbed } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await getPublicPortfolioItemBySlug(slug);
  if (!item) {
    return { title: "Portfolio Entry Not Found" };
  }
  return {
    title: item.title,
    description:
      item.summary ||
      `${item.title} — delivered by EventWithNexGenDS${item.venue ? ` at ${item.venue}` : ""}.`,
  };
}

export default async function PortfolioDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getPublicPortfolioItemBySlug(slug);

  if (!item) {
    notFound();
  }

  const video = parseVideoEmbed(item.video_url);
  const formattedDate = formatPortfolioDate(item.event_date);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="flex-1 bg-slate-50 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/portfolio"
            className="no-print mb-6 inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Portfolio
          </Link>

          <div className="grid gap-8 lg:grid-cols-12">
            {/* Main Story & Media */}
            <div className="space-y-6 lg:col-span-8">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <EventBannerArtwork
                  title={item.title}
                  category={item.category}
                  bannerUrl={item.cover_image_url}
                  fit="contain-backdrop"
                  className="h-72 sm:h-96"
                />

                <div className="p-6 sm:p-8">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">
                      {item.entry_type === "event"
                        ? "Event We've Been Part Of"
                        : "Portfolio Project"}
                    </span>
                    <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600">
                      {item.category}
                    </span>
                  </div>

                  <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    {item.title}
                  </h1>

                  {item.summary && (
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                      {item.summary}
                    </p>
                  )}

                  {(item.client_name || item.venue || formattedDate) && (
                    <div className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
                      {item.client_name && (
                        <div className="flex items-start gap-2.5">
                          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" />
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              Client / Organizer
                            </p>
                            <p className="text-xs font-semibold text-slate-800">
                              {item.client_name}
                            </p>
                          </div>
                        </div>
                      )}

                      {item.venue && (
                        <div className="flex items-start gap-2.5">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              Venue / Location
                            </p>
                            <p className="text-xs font-semibold text-slate-800">
                              {item.venue}
                            </p>
                          </div>
                        </div>
                      )}

                      {formattedDate && (
                        <div className="flex items-start gap-2.5">
                          <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                              Date
                            </p>
                            <p className="text-xs font-semibold text-slate-800">
                              {formattedDate}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Impact Highlights */}
                  {item.impact_highlights &&
                    item.impact_highlights.length > 0 && (
                      <div className="mt-6">
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Key Outcomes &amp; Impact
                        </h2>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          {item.impact_highlights.map((highlight) => (
                            <span
                              key={highlight}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900"
                            >
                              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                              {highlight}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Full Story */}
                  {item.story && (
                    <div className="mt-6 border-t border-slate-100 pt-6">
                      <h2 className="text-base font-bold text-indigo-950">
                        {item.entry_type === "event"
                          ? "Event Recap & Execution"
                          : "Project Overview & Delivery"}
                      </h2>
                      <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                        {item.story}
                      </p>
                    </div>
                  )}

                  {/* Photo Gallery */}
                  {item.gallery_urls && item.gallery_urls.length > 0 && (
                    <div className="mt-8 border-t border-slate-100 pt-6">
                      <div className="mb-3 flex items-center gap-2">
                        <Images className="h-4 w-4 text-indigo-700" />
                        <h2 className="text-base font-bold text-indigo-950">
                          Event &amp; Setup Gallery ({item.gallery_urls.length})
                        </h2>
                      </div>
                      <PortfolioGallery
                        title={item.title}
                        photos={item.gallery_urls}
                      />
                    </div>
                  )}

                  {/* Video Highlight */}
                  {video && (
                    <div className="mt-8 border-t border-slate-100 pt-6">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Video className="h-4 w-4 text-indigo-700" />
                          <h2 className="text-base font-bold text-indigo-950">
                            Video Highlight
                          </h2>
                        </div>
                        <a
                          href={video.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2568A8] hover:text-indigo-950"
                        >
                          Open Video Link
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>

                      {video.kind === "external" ? (
                        <a
                          href={video.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-4 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm font-semibold text-indigo-950 transition hover:bg-indigo-100"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <Video className="h-5 w-5 text-indigo-700" />
                            Watch Event Highlight Reel
                          </span>
                          <ExternalLink className="h-4 w-4 shrink-0" />
                        </a>
                      ) : (
                        <div className="aspect-video overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                          <iframe
                            src={video.embedUrl}
                            title={`${item.title} highlight video`}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            referrerPolicy="strict-origin-when-cross-origin"
                            className="h-full w-full"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Sidebar: Services & Booking CTA */}
            <aside className="space-y-6 lg:col-span-4">
              {item.services_delivered &&
                item.services_delivered.length > 0 && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <h2 className="text-sm font-bold text-indigo-950">
                      Services &amp; Hardware Deployed
                    </h2>
                    <ul className="mt-4 space-y-2.5">
                      {item.services_delivered.map((service) => (
                        <li
                          key={service}
                          className="flex items-center gap-2.5 text-sm text-slate-700"
                        >
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                          <span>{service}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              <div className="rounded-2xl bg-indigo-950 p-6 text-white">
                <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                  Deploy for Your Next Event
                </p>
                <h2 className="mt-2 text-xl font-bold tracking-tight">
                  Want a setup like this?
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">
                  Tell us your expected guest count and date. We&apos;ll
                  recommend the ideal tablet stands, check-in workflow, and SMS
                  capacity.
                </p>

                <div className="mt-5 space-y-2.5">
                  <Link
                    href="/book"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-950 transition hover:bg-slate-100"
                  >
                    Book Similar Setup
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/portfolio"
                    className="inline-flex w-full items-center justify-center rounded-xl border border-white/20 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
                  >
                    Browse All Portfolio
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
