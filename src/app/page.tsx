import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Check,
  MapPin,
  MessageSquareText,
  QrCode,
  ShieldCheck,
  Tablet,
  Users,
} from "lucide-react";
import { EventBannerArtwork } from "@/components/EventBannerArtwork";
import { Footer } from "@/components/Footer";
import { KeyFeaturesShowcase } from "@/components/KeyFeaturesShowcase";
import { Navbar } from "@/components/Navbar";
import { PortfolioCard } from "@/components/PortfolioCard";
import { getFeaturedPortfolioItems, getPublicEvents } from "@/lib/data";
import { formatEventDateRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const OPERATIONAL_PILLARS = [
  {
    title: "Built for First-Time Ushers",
    description:
      "Clear tablet buttons and instant QR scanning mean gate teams can run check-in smoothly after a five-minute briefing.",
    icon: Users,
  },
  {
    title: "Sized to Your Venue",
    description:
      "We calculate tablet stands at one station per 150 expected guests and deliver hardware pre-loaded for your event.",
    icon: Tablet,
  },
  {
    title: "Ghana Phone & SMS Ready",
    description:
      "Automatic +233 phone normalization, branded Sender ID support, and delivery tracking for every confirmation and welcome SMS.",
    icon: MessageSquareText,
  },
  {
    title: "Onsite Setup & Support",
    description:
      "Our technical team supports setup, gate check-in, and post-event attendance exports from start to finish.",
    icon: ShieldCheck,
  },
];

const WORKFLOW_STAGES = [
  {
    step: "01",
    label: "Pre-Registration & Print QR",
    detail: "Share registration links or print A4 QR posters for flyers.",
  },
  {
    step: "02",
    label: "Gate Kiosk & Onsite Scan",
    detail: "Admit pre-registered guests and walk-ins in seconds.",
  },
  {
    step: "03",
    label: "Welcome & Thank-You SMS",
    detail: "Send personalized SMS confirmations with delivery logs.",
  },
  {
    step: "04",
    label: "Turnout Report & CSV Export",
    detail: "Inspect arrival timelines and export clean attendee rosters.",
  },
];

export default async function HomePage() {
  const [featuredPortfolio, { events: publicEvents }] = await Promise.all([
    getFeaturedPortfolioItems(4),
    getPublicEvents(),
  ]);

  const upcomingEvents = publicEvents
    .filter((event) => event.status !== "completed")
    .slice(0, 3);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-slate-200 bg-slate-50">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#3B5BFD]">
                Event Registration, Tablet Kiosks &amp; SMS
              </p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.1]">
                Fast gate check-in, QR passes, and SMS for live events.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Replace paper guest lists with mounted check-in stands,
                printable QR gate posters, instant SMS confirmations, and
                accurate post-event attendance reports.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/book"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-900"
                >
                  Book Tablets &amp; Setup
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/events"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
                >
                  Browse Events
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-200 pt-6 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-600" />
                  1 tablet stand per 150 guests
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-600" />
                  Printable A4 gate QR posters
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-600" />
                  Same-day CSV &amp; turnout reports
                </span>
              </div>
            </div>

            {/* Right: Clean Operational Workflow Overview */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-950 text-white">
                      <QrCode className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Onsite Operations Flow
                      </p>
                      <p className="text-[11px] text-slate-500">
                        End-to-end attendance workflow
                      </p>
                    </div>
                  </div>
                  <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    Ready for Doors
                  </span>
                </div>

                <div className="mt-4 divide-y divide-slate-100">
                  {WORKFLOW_STAGES.map((stage) => (
                    <div
                      key={stage.step}
                      className="flex items-start gap-3.5 py-3.5 first:pt-1 last:pb-1"
                    >
                      <span className="mt-0.5 font-mono text-xs font-bold text-[#3B5BFD]">
                        {stage.step}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {stage.label}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {stage.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Key Features Showcase */}
        <KeyFeaturesShowcase />

        {/* Why Organizers Work With Us */}
        <section
          id="why-choose"
          className="border-b border-slate-200 bg-slate-50/70 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#3B5BFD]">
                Reliable Execution
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Why Organizers Work With Us
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Built for conferences, church programs, workshops, and
                corporate gatherings across Ghana that need quick entry lines and
                dependable attendance records.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {OPERATIONAL_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-indigo-950">
                      <Icon className="h-5 w-5" strokeWidth={1.85} />
                    </div>
                    <h3 className="mt-5 text-base font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Upcoming Events Directory Preview */}
        <section className="border-b border-slate-200 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#3B5BFD]">
                  Public Registration
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Upcoming &amp; Live Events
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Register online for an upcoming program to receive your SMS
                  ticket code and QR pass.
                </p>
              </div>

              <Link
                href="/events"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-indigo-950 transition hover:bg-slate-50"
              >
                All Events
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {upcomingEvents.length > 0 ? (
              <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {upcomingEvents.map((event) => (
                  <article
                    key={event.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-300"
                  >
                    <EventBannerArtwork
                      title={event.title}
                      category={event.category}
                      bannerUrl={event.banner_url}
                      className="h-44"
                    />
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            event.status === "live"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          {event.status === "live" ? "Live" : "Upcoming"}
                        </span>
                        <h3 className="mt-2.5 text-lg font-bold text-indigo-950">
                          {event.title}
                        </h3>
                        <div className="mt-3 space-y-1.5 text-xs text-slate-500">
                          <p className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                            <span>
                              {formatEventDateRange(
                                event.start_date,
                                event.end_date
                              )}
                            </span>
                          </p>
                          <p className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span className="line-clamp-1">{event.venue}</span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 border-t border-slate-100 pt-4">
                        <Link
                          href={`/events/${event.slug}`}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-900"
                        >
                          Register Now
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    No public events open right now
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Organizers can publish an upcoming event or request hardware
                    deployment for an upcoming date.
                  </p>
                </div>
                <Link
                  href="/book"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-950 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-900"
                >
                  Request Deployment
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Events Been Part Of & Portfolio Showcase */}
        <section
          id="portfolio"
          className="border-b border-slate-200 bg-slate-50/60 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#3B5BFD]">
                  Our Track Record
                </p>
                <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Events We&apos;ve Been Part Of &amp; Portfolio
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                  See how organizers deploy EventsMadeEasy kiosks, live
                  registration, and SMS check-in across real events.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/portfolio?type=event"
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Events Part Of
                </Link>
                <Link
                  href="/portfolio?type=portfolio"
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Portfolio Projects
                </Link>
                <Link
                  href="/portfolio"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-900"
                >
                  View Full Portfolio
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {featuredPortfolio.length > 0 ? (
              <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {featuredPortfolio.map((item) => (
                  <PortfolioCard key={item.id} item={item} compact />
                ))}
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  Portfolio highlights coming soon
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Featured past events and client deployments will appear here.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="bg-white py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 rounded-2xl bg-indigo-950 px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 className="text-2xl font-bold tracking-tight">
                  Planning an upcoming event?
                </h2>
                <p className="mt-2 text-sm text-slate-300">
                  Estimate the tablets, stands, and SMS capacity you need and
                  book our onsite team in minutes.
                </p>
              </div>
              <Link
                href="/book"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-indigo-950 transition hover:bg-slate-100"
              >
                Book Hardware &amp; Software
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
