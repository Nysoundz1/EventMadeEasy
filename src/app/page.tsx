import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Database,
  Headset,
  Layers,
  MessageSquareHeart,
  MessageSquareText,
  Radio,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Users,
  Zap,
} from "lucide-react";
import { EventBannerArtwork } from "@/components/EventBannerArtwork";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PreviewBanner } from "@/components/PreviewBanner";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { getPublicEvents } from "@/lib/data";
import { formatEventDateRange } from "@/lib/utils";

const SUPPORTED_FORMATS = [
  "Corporate Summits",
  "Congregational Gatherings",
  "Conferences & Expos",
  "Executive Workshops",
  "Galas & Socials",
];

export const dynamic = "force-dynamic";

const CORE_PACKAGE = [
  {
    number: "01",
    title: "Onsite Registration",
    description:
      "Fast 20-second walk-in registration at the venue entrance with duplicate detection and instant ticket code assignment.",
    highlight: "Zero paper clipboards",
    icon: ClipboardList,
    color: "bg-indigo-50 text-indigo-700 border-indigo-100",
  },
  {
    number: "02",
    title: "Registration with SMS Notification",
    description:
      "Automatic personalized Welcome SMS dispatched the moment a guest registers or checks in, built for Ghana +233 networks.",
    highlight: "Arkesel & Hubtel ready",
    icon: MessageSquareText,
    color: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  {
    number: "03",
    title: "Tablets & Stands Software",
    description:
      "Commercial floor stands and pre-configured tablets running our locked full-screen Kiosk interface with camera QR scanning.",
    highlight: "1 tablet per 150 guests",
    icon: Tablet,
    color: "bg-amber-50 text-amber-700 border-amber-100",
  },
  {
    number: "04",
    title: "Access to Participant Database",
    description:
      "Real-time searchable attendee directory filtered by check-in status and registration source, with one-click CSV export.",
    highlight: "Live search & CSV export",
    icon: Database,
    color: "bg-indigo-50 text-indigo-700 border-indigo-100",
  },
  {
    number: "05",
    title: "Executive Event Report",
    description:
      "Live attendance rate metrics, hourly check-in flow charts, registration mix, and a client-ready printable PDF summary.",
    highlight: "Print-ready PDF analytics",
    icon: BarChart3,
    color: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  {
    number: "06",
    title: "Post-Event Thank You Message",
    description:
      "Targeted bulk Thank You SMS composer with dynamic attendee personalization, delivery logs, and duplicate-send protection.",
    highlight: "Anti-duplicate batch blast",
    icon: MessageSquareHeart,
    color: "bg-amber-50 text-amber-700 border-amber-100",
  },
];

const WHY_CHOOSE_US = [
  {
    title: "User-Friendly Experience",
    description:
      "Intuitive tablet kiosk screens and mobile pre-registration forms designed so guests and ushers succeed with zero training.",
    icon: Sparkles,
  },
  {
    title: "Flexible Solutions",
    description:
      "Adaptable SMS templates, walk-in or pre-registered check-in workflows, and custom intake fields tailored to your event.",
    icon: Layers,
  },
  {
    title: "Scalable Hardware & Software",
    description:
      "From 80-seat executive workshops to 5,000-guest convocations, deploy as many synchronized tablet stands as your gates need.",
    icon: Zap,
  },
  {
    title: "Dedicated Onsite Support",
    description:
      "Our deployment specialists configure your event database, mount the stands, and stay connected from first arrival to final report.",
    icon: Headset,
  },
];

export default async function HomePage() {
  const { events, isSamplePreview } = await getPublicEvents();
  const featuredEvents = events.slice(0, 3);
  const liveEvent = events.find((e) => e.status === "live") || events[0];

  const liveRegistered = liveEvent?.registered_count ?? 0;
  const liveCheckedIn = liveEvent?.checked_in_count ?? 0;
  const liveCapacity = liveEvent?.capacity ?? 0;
  const liveRate =
    liveRegistered > 0 ? Math.round((liveCheckedIn / liveRegistered) * 100) : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      {isSamplePreview && <PreviewBanner />}

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-100/70 via-white to-emerald-50/40" />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-22">
            <div className="space-y-7 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1.5 text-xs font-semibold text-indigo-900">
                <Radio className="h-3.5 w-3.5 text-emerald-600" />
                Complete Hardware + Software Event Execution
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-indigo-950 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                Smart Tools for Every Event — Corporate, Social &amp;
                Congregational Gatherings
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Eliminate paper queues and manual headcounts. EventWithNexGenDS
                provides mounted registration tablets, instant Ghana-ready SMS
                welcomes, real-time attendee tracking, and executive post-event
                reports in one seamless package.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/book"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/15 transition hover:bg-indigo-900"
                >
                  Book Our Package
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/events"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-indigo-300 hover:bg-slate-50"
                >
                  Explore Events
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Pre-registration + Walk-in Kiosk
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  QR Pass &amp; Instant SMS Alerts
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  CSV Export &amp; PDF Analytics
                </span>
              </div>
            </div>

            {/* Live Check-In Stats Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xl shadow-indigo-950/10">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Live Kiosk Telemetry
                    </p>
                    <h2 className="mt-0.5 text-sm font-bold text-indigo-950 line-clamp-1">
                      {liveEvent?.title || "No Published Events Yet"}
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                    {liveEvent?.status === "live"
                      ? "Live Gate"
                      : liveEvent
                        ? "Upcoming"
                        : "Standby"}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-slate-50 p-3.5">
                    <p className="text-[11px] font-medium text-slate-500">
                      Registered
                    </p>
                    <p className="mt-1 text-2xl font-bold text-indigo-950">
                      {liveRegistered}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-emerald-50/70 p-3.5">
                    <p className="text-[11px] font-medium text-emerald-800">
                      Checked In
                    </p>
                    <p className="mt-1 text-2xl font-bold text-emerald-700">
                      {liveCheckedIn}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-amber-50/80 p-3.5">
                    <p className="text-[11px] font-medium text-amber-800">
                      Turnout
                    </p>
                    <p className="mt-1 text-2xl font-bold text-amber-700">
                      {liveRate}%
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Gate Arrival Progress</span>
                    <span className="font-semibold text-indigo-950">
                      {liveCheckedIn} / {liveCapacity} capacity
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500"
                      style={{ width: `${Math.min(100, liveRate)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-5 space-y-2.5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-700">
                      <Smartphone className="h-3.5 w-3.5 text-emerald-600" />
                      Welcome SMS Automation
                    </span>
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                      Instant Dispatch
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-700">
                      <Tablet className="h-3.5 w-3.5 text-indigo-600" />
                      Tablet Kiosk Mode
                    </span>
                    <span className="font-semibold text-indigo-950">
                      PIN-Protected
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-700">
                      <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                      Duplicate Check Active
                    </span>
                    <span className="font-semibold text-slate-700">
                      E.164 +233 Verified
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Supported Event Formats Strip */}
        <section className="overflow-hidden border-b border-slate-200 bg-slate-50 py-7">
          <div className="mx-auto mb-4 max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
              Built for Conferences, Churches, Galas &amp; Corporate Summits
            </p>
          </div>
          <div className="relative overflow-hidden">
            <div className="animate-marquee gap-6 px-4">
              {[...SUPPORTED_FORMATS, ...SUPPORTED_FORMATS].map((format, idx) => (
                <div
                  key={`${format}-${idx}`}
                  className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-xs"
                >
                  <Users className="h-4 w-4 text-indigo-600" />
                  <span className="whitespace-nowrap">{format}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* The Complete 6-Deliverable Package */}
        <section id="package" className="bg-white py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-block rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-800">
                The Complete EventWithNexGenDS Package
              </span>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-indigo-950 sm:text-4xl">
                Six Essential Deliverables in One Unified System
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Every booking includes our complete hardware, attendee software,
                SMS messaging engine, and post-event intelligence suite.
              </p>
            </div>

            <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {CORE_PACKAGE.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.number}
                    className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-950/5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div
                          className={`flex h-12 w-12 items-center justify-center rounded-xl border ${item.color}`}
                        >
                          <Icon className="h-6 w-6" />
                        </div>
                        <span className="font-mono text-xs font-bold text-slate-300">
                          {item.number}
                        </span>
                      </div>
                      <h3 className="mt-5 text-lg font-bold text-indigo-950">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{item.highlight}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Why Choose EventWithNexGenDS */}
        <section className="border-y border-slate-200 bg-slate-50 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Built for High-Stakes Event Days
                </span>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-indigo-950">
                  Why Organizations Choose EventWithNexGenDS
                </h2>
              </div>
              <Link
                href="/book"
                className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-950"
              >
                Request Hardware &amp; Team Quote
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {WHY_CHOOSE_US.map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-950 text-amber-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-indigo-950">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {card.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Upcoming & Live Events */}
        <section className="bg-white py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                  Event Directory
                </span>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-indigo-950">
                  Upcoming &amp; Live Events
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Pre-register online to receive your scannable QR ticket and
                  SMS confirmation immediately.
                </p>
              </div>
              <Link
                href="/events"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-indigo-950 hover:bg-slate-50"
              >
                Browse All Events
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {featuredEvents.length === 0 ? (
              <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center">
                <p className="text-base font-semibold text-slate-800">
                  No published events right now
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Check back soon for upcoming events or book our team for your
                  own gathering.
                </p>
                <Link
                  href="/book"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-900"
                >
                  Book Our Package
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredEvents.map((event) => {
                const registered = event.registered_count ?? 0;
                const fillPct = Math.min(
                  100,
                  Math.round((registered / event.capacity) * 100)
                );

                return (
                  <article
                    key={event.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <EventBannerArtwork
                      title={event.title}
                      category={event.category}
                      bannerUrl={event.banner_url}
                      className="h-52 sm:h-56"
                    />
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              event.status === "live"
                                ? "bg-emerald-50 text-emerald-700"
                                : event.status === "upcoming"
                                  ? "bg-indigo-50 text-indigo-700"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {event.status === "live" && (
                              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                            )}
                            {event.status === "live"
                              ? "Live Now"
                              : event.status === "upcoming"
                                ? "Upcoming"
                                : "Completed"}
                          </span>
                          <span className="text-xs text-slate-500">
                            {registered} / {event.capacity} seats
                          </span>
                        </div>

                        <h3 className="mt-3 text-lg font-bold text-indigo-950 line-clamp-2">
                          {event.title}
                        </h3>
                        <p className="mt-2 text-xs font-medium text-slate-500">
                          {formatEventDateRange(event.start_date, event.end_date)}
                        </p>
                        <p className="mt-1 text-xs text-slate-600 line-clamp-1">
                          {event.venue}
                        </p>
                      </div>

                      <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-indigo-600"
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                        <Link
                          href={`/events/${event.slug}`}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-900"
                        >
                          {event.status === "completed"
                            ? "View Event Details"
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

        {/* Bottom CTA Banner */}
        <section className="bg-slate-50 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-indigo-950 px-6 py-12 text-white shadow-xl sm:px-12 lg:flex lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Planning a Conference, Church Convocation, or Corporate Gala?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Use our interactive hardware estimator to calculate the exact
                  number of tablets, stands, and SMS capacity for your guest
                  count and confirm your booking in under two minutes.
                </p>
              </div>
              <div className="mt-8 flex flex-wrap gap-3 lg:mt-0 lg:shrink-0">
                <Link
                  href="/book"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-indigo-950 transition hover:bg-emerald-400"
                >
                  Book Tablets &amp; Software
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
