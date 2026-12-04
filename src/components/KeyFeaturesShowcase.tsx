"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Database,
  MessageSquareHeart,
  MessageSquareText,
  Pause,
  Play,
  QrCode,
  Tablet,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface KeyFeatureItem {
  id: string;
  title: string;
  summary: string;
  stage: "Before Event" | "During Event" | "After Event";
  trigger: string;
  automation: string;
  outcome: string;
  highlights: string[];
  ctaLabel: string;
  ctaHref: string;
  icon: typeof ClipboardCheck;
}

const KEY_FEATURES: KeyFeatureItem[] = [
  {
    id: "registration",
    title: "Seamless Event Registration & Check-In",
    summary: "Quick, paperless pre-registration and fast walk-in capture.",
    stage: "Before Event",
    trigger: "Guest submits online form or arrives at venue gate",
    automation:
      "Validates phone number format, checks duplicate records, and assigns seat capacity automatically.",
    outcome: "Confirmed registration in under 20 seconds with zero paper lists.",
    highlights: ["Online pre-registration", "Walk-in duplicate check", "Live capacity guard"],
    ctaLabel: "Browse Upcoming Events",
    ctaHref: "/events",
    icon: ClipboardCheck,
  },
  {
    id: "badges",
    title: "Digital QR Pass & Credential Management",
    summary: "Issue secure, scannable QR ticket codes automatically.",
    stage: "Before Event",
    trigger: "Participant registration is saved",
    automation:
      "Generates a unique EME ticket code and downloadable/printable QR pass immediately.",
    outcome: "Every attendee holds a verifiable pass ready for gate scanning.",
    highlights: ["Unique EME ticket code", "Downloadable QR PNG", "Print-ready pass view"],
    ctaLabel: "See Event Registration",
    ctaHref: "/events",
    icon: QrCode,
  },
  {
    id: "welcome-sms",
    title: "Automated Welcome & Confirmation SMS",
    summary: "Dispatch personalized SMS alerts the moment guests register or check in.",
    stage: "During Event",
    trigger: "Online signup or onsite kiosk check-in completed",
    automation:
      "Renders your custom event SMS template with guest name and ticket code and dispatches via SMS.",
    outcome: "Guests receive immediate confirmation and feel welcomed at arrival.",
    highlights: ["Personalized guest fields", "Ghana +233 E.164 normalization", "Delivery status logging"],
    ctaLabel: "Book SMS & Check-In",
    ctaHref: "/book",
    icon: MessageSquareText,
  },
  {
    id: "kiosk",
    title: "PIN-Locked Tablet Kiosk Automation",
    summary: "Mounted stands running camera QR scan and 15-second live sync.",
    stage: "During Event",
    trigger: "Staff unlocks tablet gate kiosk with event PIN",
    automation:
      "Syncs participant lists automatically, scans QR tickets by camera, and resets walk-in confirmation screens.",
    outcome: "Smooth gate throughput at 1 stand per 150 guests with zero manual refresh.",
    highlights: ["Camera QR verification", "3-second auto screen reset", "PIN-protected exit lock"],
    ctaLabel: "Request Tablet Stands",
    ctaHref: "/book",
    icon: Tablet,
  },
  {
    id: "database",
    title: "Real-Time Attendee Database & CSV Sync",
    summary: "Searchable participant directory with bulk import and export.",
    stage: "During Event",
    trigger: "Guest registers online, via CSV upload, or at kiosk",
    automation:
      "Updates attendance status across admin and kiosk views in real time with status filters.",
    outcome: "Organizers export clean attendee rosters in one click at any moment.",
    highlights: ["Bulk CSV import & export", "Online vs walk-in tags", "Instant search filtering"],
    ctaLabel: "Book Our Platform",
    ctaHref: "/book",
    icon: Database,
  },
  {
    id: "analytics",
    title: "Live Analytics & Executive Event Reports",
    summary: "Monitor hourly arrival flow, turnout rate, and print clean summaries.",
    stage: "After Event",
    trigger: "Participants check in at event entrances",
    automation:
      "Computes turnout percentages, registration source breakdown, and hourly arrival timelines automatically.",
    outcome: "Share a structured, print-ready executive report immediately after closing.",
    highlights: ["Turnout percentage KPIs", "Hourly arrival breakdown", "Print-ready A4 summary"],
    ctaLabel: "Request Deployment",
    ctaHref: "/book",
    icon: BarChart3,
  },
  {
    id: "thank-you",
    title: "Automated Post-Event Thank-You SMS",
    summary: "Send personalized batch follow-up messages with duplicate protection.",
    stage: "After Event",
    trigger: "Admin launches Thank-You blast to checked-in or all attendees",
    automation:
      "Personalizes every message and automatically skips guests who have already received a Thank-You SMS.",
    outcome: "Reliable post-event follow-up without accidental double-sends.",
    highlights: ["Checked-in audience filter", "Anti-duplicate send guard", "Single-recipient test SMS"],
    ctaLabel: "Book Complete Suite",
    ctaHref: "/book",
    icon: MessageSquareHeart,
  },
];

const ROTATION_INTERVAL_MS = 4500;

function HexagonBadge({
  icon: Icon,
  active,
}: {
  icon: typeof ClipboardCheck;
  active: boolean;
}) {
  return (
    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
      <svg
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-11 w-11"
      >
        <path
          d="M22 2.5L39 12.25V31.75L22 41.5L5 31.75V12.25L22 2.5Z"
          className={cn(
            "transition-colors",
            active ? "fill-[#2568A8]" : "fill-white"
          )}
          stroke="#2568A8"
          strokeWidth="2"
        />
      </svg>
      <Icon
        className={cn(
          "relative z-10 h-4.5 w-4.5 transition-colors",
          active ? "text-white" : "text-[#2568A8]"
        )}
        strokeWidth={1.9}
      />
    </div>
  );
}

export function KeyFeaturesShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (!autoPlay || isHovered) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % KEY_FEATURES.length);
    }, ROTATION_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [autoPlay, isHovered]);

  const activeFeature = KEY_FEATURES[activeIndex];
  const ActiveIcon = activeFeature.icon;

  return (
    <section
      id="features"
      className="border-b border-slate-200 bg-slate-50/70 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Key Features That Power Your Events
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            EventWithNexGenDS is built to give you full control and automated
            execution—before, during, and after your event.
          </p>
        </div>

        <div
          className="mt-10 grid items-start gap-8 lg:grid-cols-12"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {/* Left: Clean EventPady-inspired 7-feature interactive list */}
          <div className="space-y-1.5 lg:col-span-6">
            {KEY_FEATURES.map((feature, index) => {
              const active = index === activeIndex;
              return (
                <button
                  key={feature.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(index);
                    setAutoPlay(false);
                  }}
                  className={cn(
                    "flex w-full items-start gap-4 rounded-xl border px-3.5 py-3 text-left transition",
                    active
                      ? "border-slate-200 bg-white"
                      : "border-transparent hover:bg-white/70"
                  )}
                >
                  <HexagonBadge icon={feature.icon} active={active} />
                  <div className="min-w-0 pt-0.5">
                    <h3 className="text-sm font-bold text-[#2568A8] sm:text-base">
                      {feature.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500 sm:text-sm">
                      {feature.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Automated Workflow Detail Panel */}
          <div className="lg:sticky lg:top-24 lg:col-span-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    <Zap className="h-3.5 w-3.5 text-[#2568A8]" />
                    {activeFeature.stage}
                  </span>
                  <span className="text-xs font-medium text-slate-400">
                    {activeIndex + 1} / {KEY_FEATURES.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setAutoPlay((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  {autoPlay ? (
                    <>
                      <Pause className="h-3 w-3" />
                      Auto-cycling
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3" />
                      Resume auto
                    </>
                  )}
                </button>
              </div>

              <div className="mt-6 flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#2568A8]/10 text-[#2568A8]">
                  <ActiveIcon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {activeFeature.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {activeFeature.summary}
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    1. Trigger
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {activeFeature.trigger}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2568A8]">
                    2. Automated Action
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    {activeFeature.automation}
                  </p>
                </div>

                <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                    3. Result
                  </p>
                  <p className="mt-1 text-sm font-medium text-slate-900">
                    {activeFeature.outcome}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {activeFeature.highlights.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    {item}
                  </span>
                ))}
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
                <div className="flex gap-1.5">
                  {KEY_FEATURES.map((f, i) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-label={`View ${f.title}`}
                      onClick={() => {
                        setActiveIndex(i);
                        setAutoPlay(false);
                      }}
                      className={cn(
                        "h-1.5 rounded-full transition-all",
                        i === activeIndex
                          ? "w-6 bg-[#2568A8]"
                          : "w-1.5 bg-slate-200 hover:bg-slate-300"
                      )}
                    />
                  ))}
                </div>

                <Link
                  href={activeFeature.ctaHref}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-950 hover:text-[#2568A8]"
                >
                  {activeFeature.ctaLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
