"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Check,
  ClipboardCheck,
  Database,
  MessageSquareHeart,
  MessageSquareText,
  QrCode,
  Tablet,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface FeatureItem {
  id: string;
  stage: "Before Event" | "During Event" | "After Event";
  title: string;
  summary: string;
  description: string;
  specs: string[];
  ctaLabel: string;
  ctaHref: string;
  icon: typeof ClipboardCheck;
}

const FEATURES: FeatureItem[] = [
  {
    id: "registration",
    stage: "Before Event",
    title: "Online & Onsite Registration",
    summary: "Paperless pre-registration and instant walk-in capture.",
    description:
      "Guests reserve seats from any phone before the event or check themselves in at the door without duplicate entries.",
    specs: [
      "Duplicate phone check per event",
      "Ghana +233 & international E.164 normalization",
      "Live seat capacity enforcement",
    ],
    ctaLabel: "Browse Upcoming Events",
    ctaHref: "/events",
    icon: ClipboardCheck,
  },
  {
    id: "qr-posters",
    stage: "Before Event",
    title: "Printable QR Posters & Passes",
    summary: "A4 gate signage and scannable attendee ticket codes.",
    description:
      "Download print-ready A4 PDFs for pre-registration or onsite gate check-in, and issue unique EME ticket passes to guests.",
    specs: [
      "Pre-registration & onsite check-in QR modes",
      "Print-ready A4 vector PDF, SVG & 2000px PNG",
      "Unique EME ticket code per guest",
    ],
    ctaLabel: "Book Setup & Signage",
    ctaHref: "/book",
    icon: QrCode,
  },
  {
    id: "welcome-sms",
    stage: "During Event",
    title: "Confirmation & Welcome SMS",
    summary: "Personalized SMS delivered when guests register or arrive.",
    description:
      "Send custom branded messages with each guest's name and ticket code right after registration and gate check-in.",
    specs: [
      "Custom event SMS templates with {name} & {ticket_code}",
      "Custom alphanumeric Sender ID support",
      "Per-message delivery status logging",
    ],
    ctaLabel: "Book SMS & Check-In",
    ctaHref: "/book",
    icon: MessageSquareText,
  },
  {
    id: "kiosk",
    stage: "During Event",
    title: "PIN-Locked Tablet Kiosk",
    summary: "Mounted check-in stands with camera QR scanning.",
    description:
      "Ushers unlock each tablet with an event PIN to scan ticket passes, look up guests by name or phone, and admit walk-ins.",
    specs: [
      "15-second live attendance sync",
      "Built-in camera QR ticket scanner",
      "PIN-protected staff exit lock",
    ],
    ctaLabel: "Request Tablet Stands",
    ctaHref: "/book",
    icon: Tablet,
  },
  {
    id: "database",
    stage: "During Event",
    title: "Attendee Directory & CSV Sync",
    summary: "Searchable participant roster with bulk import and export.",
    description:
      "Upload invited guest lists from CSV, filter arrivals by check-in status or registration source, and export clean spreadsheets.",
    specs: [
      "Bulk CSV attendee import & one-click export",
      "Online, onsite kiosk & imported source tags",
      "Instant search by name, phone, or ticket code",
    ],
    ctaLabel: "Book Our Platform",
    ctaHref: "/book",
    icon: Database,
  },
  {
    id: "analytics",
    stage: "After Event",
    title: "Turnout Analytics & Event Reports",
    summary: "Hourly arrival flow and print-ready summary sheets.",
    description:
      "Track check-in progress as doors open, inspect peak arrival hours, and print a clean summary report for stakeholders.",
    specs: [
      "Registered vs. checked-in turnout percentage",
      "Hourly arrival timeline & top organizations",
      "Print-ready A4 summary layout",
    ],
    ctaLabel: "Request Deployment",
    ctaHref: "/book",
    icon: BarChart3,
  },
  {
    id: "thank-you",
    stage: "After Event",
    title: "Post-Event Thank-You SMS",
    summary: "Follow-up batch messaging with duplicate send protection.",
    description:
      "Preview your thank-you message, send a test SMS to your own number, and reach checked-in or all attendees in one batch.",
    specs: [
      "Filter by checked-in guests or full roster",
      "Skips recipients who already received follow-up",
      "Single-number test send before blasting",
    ],
    ctaLabel: "Book Complete Suite",
    ctaHref: "/book",
    icon: MessageSquareHeart,
  },
];

function FeaturePreviewSurface({ featureId }: { featureId: string }) {
  switch (featureId) {
    case "registration":
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Guest Registration &amp; Gate Check-In
              </p>
              <p className="text-[11px] text-slate-500">
                Validates phone format &amp; assigns pass immediately
              </p>
            </div>
            <span className="rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">
              Capacity: 142 / 300
            </span>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Attendee
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-900">
                Abena Boateng
              </p>
              <p className="text-[11px] text-slate-500">+233 24 412 8901</p>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-white p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                Status
              </p>
              <p className="mt-1 text-xs font-semibold text-emerald-700">
                Registered &amp; Checked In
              </p>
              <p className="font-mono text-[11px] text-slate-600">
                Ticket: EME-8K4M2P
              </p>
            </div>
          </div>
        </div>
      );

    case "qr-posters":
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-indigo-950">
                <QrCode className="h-7 w-7" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  A4 Gate Check-In Poster
                </p>
                <p className="font-mono text-[11px] text-slate-500">
                  /events/your-event/checkin
                </p>
              </div>
            </div>
            <div className="flex gap-1.5 text-[11px] font-semibold">
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-slate-700">
                PDF
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-slate-700">
                PNG
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-slate-700">
                SVG
              </span>
            </div>
          </div>
        </div>
      );

    case "welcome-sms":
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="rounded-lg bg-slate-900 p-4 text-white">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Sender ID: EventsMEasy</span>
              <span>Delivered</span>
            </div>
            <p className="mt-2 rounded-lg bg-emerald-600/90 px-3.5 py-2.5 text-xs leading-relaxed text-white">
              Welcome Kwame! You are checked in for Annual Leadership Summit.
              Show ticket EME-8K4M2P if needed at seating.
            </p>
          </div>
        </div>
      );

    case "kiosk":
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="rounded-lg border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900">
                Gate A Tablet Stand
              </span>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                Live sync: 15s
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-md bg-slate-50 p-2">
                <p className="text-[10px] text-slate-500">Registered</p>
                <p className="text-sm font-bold text-slate-900">284</p>
              </div>
              <div className="rounded-md bg-slate-50 p-2">
                <p className="text-[10px] text-slate-500">Checked In</p>
                <p className="text-sm font-bold text-emerald-700">241</p>
              </div>
              <div className="rounded-md bg-slate-50 p-2">
                <p className="text-[10px] text-slate-500">PIN Lock</p>
                <p className="text-sm font-bold text-indigo-950">Active</p>
              </div>
            </div>
          </div>
        </div>
      );

    case "database":
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white text-xs">
            <div className="grid grid-cols-3 border-b border-slate-100 bg-slate-50 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Guest</span>
              <span>Source</span>
              <span className="text-right">Status</span>
            </div>
            <div className="grid grid-cols-3 items-center border-b border-slate-100 px-3 py-2">
              <span className="font-medium text-slate-900">Samuel Mensah</span>
              <span className="text-slate-500">Online</span>
              <span className="text-right font-semibold text-emerald-700">
                Checked In
              </span>
            </div>
            <div className="grid grid-cols-3 items-center px-3 py-2">
              <span className="font-medium text-slate-900">Grace Osei</span>
              <span className="text-slate-500">Onsite Walk-In</span>
              <span className="text-right font-semibold text-emerald-700">
                Checked In
              </span>
            </div>
          </div>
        </div>
      );

    case "analytics":
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="rounded-lg border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900">
                Event Turnout Summary
              </span>
              <span className="font-bold text-emerald-700">84.8% turnout</span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-[85%] rounded-full bg-[#3B5BFD]" />
            </div>
            <div className="mt-2.5 flex justify-between text-[11px] text-slate-500">
              <span>Pre-Registered: 198</span>
              <span>Onsite Walk-In: 43</span>
            </div>
          </div>
        </div>
      );

    case "thank-you":
    default:
      return (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="rounded-lg border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900">
                Audience: Checked-In Guests
              </span>
              <span className="font-semibold text-indigo-950">
                241 eligible
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Thank you {"{name}"} for attending {"{event_name}"}! We
              appreciate your presence.
            </p>
            <p className="mt-2 text-[11px] font-medium text-emerald-700">
              Duplicate-send protection active
            </p>
          </div>
        </div>
      );
  }
}

export function KeyFeaturesShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeFeature = FEATURES[activeIndex];
  const ActiveIcon = activeFeature.icon;

  return (
    <section
      id="features"
      className="border-b border-slate-200 bg-white py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3B5BFD]">
            Platform Capabilities
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            How EventsMadeEasy Works On Site
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
            Every tool your team needs to register attendees, manage gate
            check-in, send SMS updates, and export event attendance reports.
          </p>
        </div>

        <div className="mt-10 grid items-start gap-8 lg:grid-cols-12">
          {/* Left: Clean interactive feature selector */}
          <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white lg:col-span-5">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              const active = index === activeIndex;
              return (
                <button
                  key={feature.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  className={cn(
                    "flex w-full items-start gap-3.5 px-4 py-3.5 text-left transition first:rounded-t-2xl last:rounded-b-2xl",
                    active ? "bg-slate-50" : "hover:bg-slate-50/60"
                  )}
                >
                  <div
                    className={cn(
                      "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
                      active
                        ? "border-indigo-950 bg-indigo-950 text-white"
                        : "border-slate-200 bg-white text-slate-600"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3
                        className={cn(
                          "text-sm font-bold",
                          active ? "text-indigo-950" : "text-slate-900"
                        )}
                      >
                        {feature.title}
                      </h3>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                      {feature.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Concrete product preview & specifications */}
          <div className="lg:sticky lg:top-24 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#3B5BFD]">
                  {activeFeature.stage}
                </span>
                <span className="text-xs font-medium text-slate-400">
                  0{activeIndex + 1} / 0{FEATURES.length}
                </span>
              </div>

              <div className="mt-5 flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-950">
                  <ActiveIcon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    {activeFeature.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {activeFeature.description}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <FeaturePreviewSurface featureId={activeFeature.id} />
              </div>

              <ul className="mt-6 space-y-2.5 border-t border-slate-100 pt-5">
                {activeFeature.specs.map((spec) => (
                  <li
                    key={spec}
                    className="flex items-center gap-2.5 text-sm text-slate-700"
                  >
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex items-center justify-end border-t border-slate-100 pt-5">
                <Link
                  href={activeFeature.ctaHref}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-900"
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
