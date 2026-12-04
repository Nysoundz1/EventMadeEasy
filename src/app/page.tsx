import Link from "next/link";
import {
  ArrowRight,
  AudioLines,
  BarChart3,
  ClipboardList,
  Database,
  Globe,
  Headset,
  MessageSquareHeart,
  MessageSquareText,
  Speech,
  Tablet,
} from "lucide-react";
import { EventBannerArtwork } from "@/components/EventBannerArtwork";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getPublicEvents } from "@/lib/data";
import { formatEventDateRange } from "@/lib/utils";

export const dynamic = "force-dynamic";

const CORE_PACKAGE = [
  {
    title: "Onsite Registration",
    description:
      "Fast walk-in capture at venue entrances with duplicate checks and instant ticket codes.",
    icon: ClipboardList,
  },
  {
    title: "Instant SMS Notifications",
    description:
      "Automatic personalized welcome messages sent the moment a guest registers or checks in.",
    icon: MessageSquareText,
  },
  {
    title: "Tablets & Stands Hardware",
    description:
      "Commercial stands and pre-configured check-in kiosks with camera QR scanning.",
    icon: Tablet,
  },
  {
    title: "Participant Database",
    description:
      "Real-time searchable attendee directory with status filters and one-click CSV export.",
    icon: Database,
  },
  {
    title: "Executive Event Report",
    description:
      "Turnout metrics, hourly arrival flow charts, and printable client-ready summaries.",
    icon: BarChart3,
  },
  {
    title: "Post-Event Thank You SMS",
    description:
      "Targeted bulk appreciation messages with personalization and delivery tracking.",
    icon: MessageSquareHeart,
  },
];

const WHY_CHOOSE_ITEMS = [
  {
    title: "User-Friendly",
    description:
      "Designed for organizers, ushers, and attendees of all technical skill levels.",
    icon: Globe,
  },
  {
    title: "Flexible Solutions",
    description:
      "Perfect for events of all sizes, from executive workshops to large conferences.",
    icon: Speech,
  },
  {
    title: "Scalable Features",
    description:
      "Grow seamlessly as your events, tablet stands, and audience attendance expand.",
    icon: AudioLines,
  },
  {
    title: "Reliable Support",
    description:
      "Our dedicated onsite team is here to ensure smooth check-in every step of the way.",
    icon: Headset,
  },
];

export default async function HomePage() {
  const { events } = await getPublicEvents();
  const featuredEvents = events.slice(0, 3);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
              Event Execution Hardware &amp; Software
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
              Smart Check-In, SMS &amp; Reporting for Every Event
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Replace paper queues with mounted registration kiosks, instant
              welcome SMS alerts, live attendance tracking, and clear
              post-event reports.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/book"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-900"
              >
                Book Our Package
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/events"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                Browse Events
              </Link>
            </div>
          </div>
        </section>

        {/* Core Package */}
        <section id="package" className="border-b border-slate-200 bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                Complete Package
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Everything Needed on Event Day
              </h2>
              <p className="mt-2 text-sm text-slate-600 sm:text-base">
                Six integrated deliverables included with every deployment for
                conferences, corporate summits, and gatherings.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {CORE_PACKAGE.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-slate-200 bg-white p-6"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-indigo-950">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Why Choose EventWithNexGenDS */}
        <section className="border-b border-slate-200 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <h2 className="text-2xl font-bold tracking-tight text-[#2568A8] sm:text-3xl">
                Why Choose EventWithNexGenDS
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                From planning to execution, EventWithNexGenDS empowers organizers
                to create unforgettable experiences. Whether it&apos;s a
                corporate conference, church convocation, or networking summit,
                our tools make your events more successful than ever.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {WHY_CHOOSE_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-slate-200 bg-white p-6"
                  >
                    <Icon
                      className="h-7 w-7 text-sky-500"
                      strokeWidth={1.75}
                    />
                    <h3 className="mt-5 text-base font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-500">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Upcoming & Live Events */}
        <section className="bg-slate-50 py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                  Events Directory
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Upcoming &amp; Live Events
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Pre-register online to receive your QR ticket pass and SMS
                  confirmation.
                </p>
              </div>
              <Link
                href="/events"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                All Events
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {featuredEvents.length === 0 ? (
              <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                <p className="text-base font-semibold text-slate-800">
                  No published events right now
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Check back soon for upcoming events or request our team for
                  your own event.
                </p>
                <Link
                  href="/book"
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-900"
                >
                  Book Our Package
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {featuredEvents.map((event) => {
                  const registered = event.registered_count ?? 0;
                  const fillPct =
                    event.capacity > 0
                      ? Math.min(
                          100,
                          Math.round((registered / event.capacity) * 100)
                        )
                      : 0;

                  return (
                    <article
                      key={event.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-300"
                    >
                      <EventBannerArtwork
                        title={event.title}
                        category={event.category}
                        bannerUrl={event.banner_url}
                        className="h-48"
                      />
                      <div className="flex flex-1 flex-col justify-between p-6">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                event.status === "live"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : event.status === "upcoming"
                                    ? "bg-indigo-50 text-indigo-700"
                                    : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {event.status === "live"
                                ? "Live"
                                : event.status === "upcoming"
                                  ? "Upcoming"
                                  : "Completed"}
                            </span>
                            <span className="text-xs text-slate-500">
                              {registered} / {event.capacity} seats
                            </span>
                          </div>

                          <h3 className="mt-3 line-clamp-2 text-lg font-bold text-slate-900">
                            {event.title}
                          </h3>
                          <p className="mt-2 text-xs font-medium text-slate-500">
                            {formatEventDateRange(
                              event.start_date,
                              event.end_date
                            )}
                          </p>
                          <p className="mt-1 line-clamp-1 text-xs text-slate-600">
                            {event.venue}
                          </p>
                        </div>

                        <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-indigo-950"
                              style={{ width: `${fillPct}%` }}
                            />
                          </div>
                          <Link
                            href={`/events/${event.slug}`}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-900"
                          >
                            {event.status === "completed"
                              ? "View Details"
                              : "Register & Get QR Pass"}
                            <ArrowRight className="h-4 w-4" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="border-t border-slate-200 bg-white py-14">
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
