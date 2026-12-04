import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  MapPin,
} from "lucide-react";
import { EventBannerArtwork } from "@/components/EventBannerArtwork";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PreviewBanner } from "@/components/PreviewBanner";
import { PublicRegistrationForm } from "@/components/PublicRegistrationForm";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { getPublicEventBySlug } from "@/lib/data";
import { formatEventDateRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { event, isSamplePreview } = await getPublicEventBySlug(slug);

  if (!event) {
    notFound();
  }

  const registered = event.registered_count ?? 0;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      {isSamplePreview && <PreviewBanner />}

      <main className="flex-1 bg-slate-50 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/events"
            className="no-print mb-6 inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-indigo-950"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to All Events
          </Link>

          <div className="grid gap-8 lg:grid-cols-12">
            {/* Event Info */}
            <div className="no-print space-y-6 lg:col-span-7">
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <EventBannerArtwork
                  title={event.title}
                  category={event.category}
                  bannerUrl={event.banner_url}
                  fit="contain-backdrop"
                  className="h-72 sm:h-96"
                />
                <div className="p-6 sm:p-8">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                        event.status === "live"
                          ? "bg-emerald-50 text-emerald-700"
                          : event.status === "upcoming"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {event.status === "live" && (
                        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                      )}
                      {event.status === "live"
                        ? "Live Event — Check-In Active"
                        : event.status === "upcoming"
                          ? "Upcoming Event"
                          : "Completed"}
                    </span>
                    <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600">
                      {event.category}
                    </span>
                  </div>

                  <h1 className="mt-4 text-2xl font-bold tracking-tight text-indigo-950 sm:text-3xl">
                    {event.title}
                  </h1>

                  <div className="mt-5 grid gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Date &amp; Time
                        </p>
                        <p className="text-xs font-medium text-slate-800">
                          {formatEventDateRange(event.start_date, event.end_date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Venue
                        </p>
                        <p className="text-xs font-medium text-slate-800">
                          {event.venue}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                      About This Event
                    </h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600 sm:text-base">
                      {event.description ||
                        "Join us for an organized, high-impact gathering powered by EventWithNexGenDS digital check-in."}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Online Pre-Registration Form / Ticket Pass */}
            <div className="lg:col-span-5">
              <div className="sticky top-24">
                <PublicRegistrationForm
                  eventId={event.id}
                  eventTitle={event.title}
                  status={event.status}
                  capacity={event.capacity}
                  registeredCount={registered}
                  isSamplePreview={isSamplePreview}
                />
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
