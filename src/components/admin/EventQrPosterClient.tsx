"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  AlertTriangle,
  Calendar,
  Check,
  Copy,
  Download,
  FileCode2,
  Image as ImageIcon,
  MapPin,
  Printer,
  QrCode,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/BrandLogo";
import type { EventQrPosterMode } from "@/lib/event-qr-pdf";
import { formatEventDateRange } from "@/lib/utils";
import type { EventRecord } from "@/types/database";

const DEFAULT_CTA_BY_MODE: Record<EventQrPosterMode, string> = {
  register: "Scan to Register & Get Your Check-In Pass",
  onsite_checkin: "Scan at Entrance to Register & Check In",
};

export function EventQrPosterClient({
  event,
  registrationUrl,
  onsiteCheckInUrl,
  initialMode = "register",
  supportPhone,
  supportEmail,
}: {
  event: EventRecord;
  registrationUrl: string;
  onsiteCheckInUrl: string;
  initialMode?: EventQrPosterMode;
  supportPhone: string;
  supportEmail: string;
}) {
  const [posterMode, setPosterMode] = useState<EventQrPosterMode>(initialMode);
  const [customCta, setCustomCta] = useState<string | null>(null);
  const [showSteps, setShowSteps] = useState(true);
  const [copied, setCopied] = useState(false);

  const [qrSvgDataUri, setQrSvgDataUri] = useState<string | null>(null);
  const [rawQrSvg, setRawQrSvg] = useState<string | null>(null);
  const [qrPngDataUrl, setQrPngDataUrl] = useState<string | null>(null);

  const isOnsiteMode = posterMode === "onsite_checkin";
  const activeUrl = isOnsiteMode ? onsiteCheckInUrl : registrationUrl;
  const defaultCta = DEFAULT_CTA_BY_MODE[posterMode];
  const ctaInputValue = customCta ?? defaultCta;
  const displayHeadline = ctaInputValue.trim() || defaultCta;
  const filePrefix = isOnsiteMode
    ? `${event.slug}-onsite-checkin`
    : event.slug;

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      QRCode.toString(activeUrl, {
        type: "svg",
        errorCorrectionLevel: "H",
        margin: 4,
        color: { dark: "#0f172a", light: "#ffffff" },
      }),
      QRCode.toDataURL(activeUrl, {
        errorCorrectionLevel: "H",
        width: 2000,
        margin: 4,
        color: { dark: "#000000", light: "#ffffff" },
      }),
    ])
      .then(([svg, pngUrl]) => {
        if (cancelled) return;
        setRawQrSvg(svg);
        setQrSvgDataUri(
          `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
        );
        setQrPngDataUrl(pngUrl);
      })
      .catch(() => {
        if (cancelled) return;
        setRawQrSvg(null);
        setQrSvgDataUri(null);
        setQrPngDataUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [activeUrl]);

  const pdfDownloadUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (isOnsiteMode) {
      params.set("mode", "checkin");
    }
    const trimmedCta = ctaInputValue.trim();
    if (trimmedCta && trimmedCta !== defaultCta) {
      params.set("cta", trimmedCta);
    }
    if (!showSteps) {
      params.set("steps", "0");
    }
    const qs = params.toString();
    return `/api/admin/events/${event.id}/qr-pdf${qs ? `?${qs}` : ""}`;
  }, [ctaInputValue, defaultCta, event.id, isOnsiteMode, showSteps]);

  function handleSelectMode(nextMode: EventQrPosterMode) {
    setPosterMode(nextMode);
    setCustomCta(null);
  }

  function handleDownloadPng() {
    if (!qrPngDataUrl) return;
    const link = document.createElement("a");
    link.href = qrPngDataUrl;
    link.download = `${filePrefix}-qr-only.png`;
    link.click();
  }

  function handleDownloadSvg() {
    if (!rawQrSvg) return;
    const blob = new Blob([rawQrSvg], { type: "image/svg+xml;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${filePrefix}-qr-only.svg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(activeUrl);
      setCopied(true);
      toast.success(
        isOnsiteMode
          ? "Onsite Register & Check-In URL copied."
          : "Pre-Registration URL copied."
      );
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy URL.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Status advisories (screen only) */}
      {(!event.is_published || event.status === "completed") && (
        <div className="no-print flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">
              {!event.is_published
                ? "This event is currently a Draft (Unpublished)."
                : "This event is marked Completed."}
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              {!event.is_published
                ? "Guests scanning this QR code will see a 404 page until you publish the event in Events Manager."
                : "Online registration and onsite check-in are closed while status is Completed. Update status to Upcoming or Live to keep check-in open."}
            </p>
          </div>
        </div>
      )}

      {/* Print & Export Toolbar (screen only) */}
      <div className="no-print space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        {/* QR Mode Selector */}
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleSelectMode("register")}
            className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
              !isOnsiteMode
                ? "border-indigo-950 bg-indigo-50/60 ring-1 ring-indigo-950"
                : "border-slate-200 bg-slate-50/60 hover:bg-slate-50"
            }`}
          >
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                !isOnsiteMode
                  ? "bg-indigo-950 text-white"
                  : "bg-white text-slate-500 border border-slate-200"
              }`}
            >
              <QrCode className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-indigo-950">
                Pre-Registration QR
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                For flyers, WhatsApp &amp; promo before the event. Registers
                guests and texts their ticket pass (not checked in yet).
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectMode("onsite_checkin")}
            className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
              isOnsiteMode
                ? "border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600"
                : "border-slate-200 bg-slate-50/60 hover:bg-slate-50"
            }`}
          >
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                isOnsiteMode
                  ? "bg-emerald-600 text-white"
                  : "bg-white text-slate-500 border border-slate-200"
              }`}
            >
              <UserCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-indigo-950">
                Onsite Register &amp; Check-In QR
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                For venue doors &amp; check-in desks. Registers walk-ins AND
                marks guests checked in immediately with a green gate pass.
              </p>
            </div>
          </button>
        </div>

        <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-indigo-950">
              {isOnsiteMode
                ? "Printable Onsite Register & Check-In Poster"
                : "Printable Event Pre-Registration Poster"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Prints cleanly on A4 paper for gate signage, registration desks,
              and standees, or export standalone QR files for designers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-900"
            >
              <Printer className="h-4 w-4 text-emerald-400" />
              Print Poster
            </button>

            <a
              href={pdfDownloadUrl}
              download={`${filePrefix}-qr-poster.pdf`}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-500"
            >
              <Download className="h-4 w-4" />
              Download A4 PDF
            </a>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!qrPngDataUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <ImageIcon className="h-3.5 w-3.5 text-indigo-600" />
              QR PNG (2000px)
            </button>

            <button
              type="button"
              onClick={handleDownloadSvg}
              disabled={!rawQrSvg}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <FileCode2 className="h-3.5 w-3.5 text-indigo-600" />
              QR SVG
            </button>

            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-slate-500" />
              )}
              {copied ? "Copied" : "Copy Link"}
            </button>
          </div>
        </div>

        {/* Customization Controls */}
        <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-8">
            <label
              htmlFor="qr-cta-headline"
              className="block text-xs font-semibold text-slate-700"
            >
              Poster Call-to-Action Headline
            </label>
            <input
              id="qr-cta-headline"
              type="text"
              maxLength={90}
              value={ctaInputValue}
              onChange={(e) => setCustomCta(e.target.value)}
              placeholder={defaultCta}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 sm:col-span-4">
            <input
              type="checkbox"
              checked={showSteps}
              onChange={(e) => setShowSteps(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Include 3-step scan guide
          </label>
        </div>
      </div>

      {/* Printable A4 Poster Sheet */}
      <div className="mx-auto max-w-[794px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md print:max-w-none print:rounded-none print:border-0 print:shadow-none">
        {/* Brand Header */}
        <div className="border-b-4 border-emerald-500 bg-indigo-950 px-7 py-5 text-white sm:px-10 sm:py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <BrandLogo
              variant="dark"
              subtitle="Digital Registration & Gate Check-In"
            />
            <span className="rounded-full bg-emerald-400 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-950">
              {isOnsiteMode ? "Onsite Check-In" : "Scan to Register"}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-7 text-center sm:px-10 sm:py-8">
          <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-700">
            {event.category} &bull;{" "}
            {isOnsiteMode
              ? "Onsite Register & Check-In"
              : "Event Pass Registration"}
          </span>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-indigo-950 sm:text-3xl">
            {event.title}
          </h1>

          {/* Date & Venue Card */}
          <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left sm:grid-cols-12">
            <div className="flex items-start gap-2.5 sm:col-span-5 sm:border-r sm:border-slate-200 sm:pr-4">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Date &amp; Time
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {formatEventDateRange(event.start_date, event.end_date)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 sm:col-span-7 sm:pl-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Venue
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {event.venue}
                </p>
              </div>
            </div>
          </div>

          {/* Framed Vector QR Code */}
          <div className="mx-auto mt-7 w-full max-w-[360px] rounded-3xl border border-slate-200 bg-white p-4 shadow-xs print:shadow-none">
            <div className="relative flex aspect-square items-center justify-center rounded-2xl bg-white p-5">
              {/* Viewfinder corner accents (outside >=4-module quiet zone) */}
              <span className="pointer-events-none absolute top-1.5 left-1.5 h-6 w-6 rounded-tl-lg border-t-[3px] border-l-[3px] border-[#3B5BFD]" />
              <span className="pointer-events-none absolute top-1.5 right-1.5 h-6 w-6 rounded-tr-lg border-t-[3px] border-r-[3px] border-[#3B5BFD]" />
              <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-6 w-6 rounded-bl-lg border-b-[3px] border-l-[3px] border-[#3B5BFD]" />
              <span className="pointer-events-none absolute right-1.5 bottom-1.5 h-6 w-6 rounded-br-lg border-r-[3px] border-b-[3px] border-[#3B5BFD]" />

              {qrSvgDataUri ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={qrSvgDataUri}
                  alt={`QR code for ${event.title}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-64 w-64 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400">
                  Generating QR code...
                </div>
              )}
            </div>
          </div>

          {/* Instructions */}
          <h2 className="mt-6 text-lg font-extrabold text-indigo-950 sm:text-xl">
            {displayHeadline}
          </h2>

          {showSteps && (
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3B5BFD]">
                  {isOnsiteMode ? "1. Scan at Entrance" : "1. Scan QR Code"}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Open your phone camera
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3B5BFD]">
                  2. Enter Details
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {isOnsiteMode
                    ? "New guest or phone lookup"
                    : "Fill name & phone number"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#3B5BFD]">
                  {isOnsiteMode ? "3. Show Green Pass" : "3. Show Pass"}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {isOnsiteMode
                    ? "Show checked-in screen at gate"
                    : "Fast QR check-in at gate"}
                </p>
              </div>
            </div>
          )}

          {/* Direct Link */}
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5">
            <p className="break-all font-mono text-xs font-bold text-indigo-950 sm:text-sm">
              {activeUrl}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-7 py-4 text-xs text-slate-500 sm:px-10">
          <span>Powered by EventsMadeEasy &bull; eventsmeasy.com</span>
          <span>
            Support: {supportPhone} &bull; {supportEmail}
          </span>
        </div>
      </div>
    </div>
  );
}
