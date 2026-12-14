"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  CheckCircle2,
  Download,
  Loader2,
  Printer,
  QrCode,
  Ticket,
} from "lucide-react";
import { toast } from "sonner";
import { formatEventDateRange } from "@/lib/utils";
import type { EventStatus } from "@/types/database";

interface RegistrationSuccess {
  id: string;
  full_name: string;
  ticket_code: string;
  organization: string | null;
  event_title: string;
  venue: string;
  start_date: string;
  end_date?: string;
  smsStatus: string;
}

export function PublicRegistrationForm({
  eventId,
  eventTitle,
  status,
  capacity,
  registeredCount,
  isSamplePreview,
}: {
  eventId: string;
  eventTitle: string;
  status: EventStatus;
  capacity: number;
  registeredCount: number;
  isSamplePreview: boolean;
}) {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [ticket, setTicket] = useState<RegistrationSuccess | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const isCompleted = status === "completed";
  const isFull = registeredCount >= capacity;

  useEffect(() => {
    if (!ticket) return;
    QRCode.toDataURL(ticket.ticket_code, {
      width: 280,
      margin: 2,
      color: {
        dark: "#1e1b4b",
        light: "#ffffff",
      },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null));
  }, [ticket]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          fullName,
          phone,
          email,
          organization,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const message = data.error || "Unable to complete registration.";
        setErrorMsg(message);
        toast.error(message);
        return;
      }

      setTicket({
        ...data.participant,
        smsStatus: data.smsStatus || "sent",
      });
      toast.success("Registration confirmed! Your QR ticket pass is ready.");
    } catch {
      setErrorMsg("Network error while submitting registration.");
      toast.error("Network error. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleDownloadQr() {
    if (!qrDataUrl || !ticket) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `${ticket.ticket_code}-pass.png`;
    link.click();
  }

  if (ticket) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-indigo-950">
              You&apos;re Registered!
            </h3>
            <p className="text-xs text-slate-500">
              SMS confirmation{" "}
              {ticket.smsStatus === "mocked"
                ? "logged (Dev Mock mode)"
                : ticket.smsStatus === "sent"
                  ? "sent to your phone"
                  : "queued for delivery"}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Digital Event Pass
          </p>
          <p className="mt-1 text-base font-bold text-indigo-950">
            {ticket.full_name}
          </p>
          {ticket.organization && (
            <p className="text-xs text-slate-600">{ticket.organization}</p>
          )}

          <div className="mx-auto my-4 flex h-44 w-44 items-center justify-center rounded-2xl border border-slate-200 bg-white p-2 shadow-xs">
            {qrDataUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={qrDataUrl}
                alt={`QR Ticket ${ticket.ticket_code}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <QrCode className="h-16 w-16 text-slate-300" />
            )}
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-4 py-2 font-mono text-base font-bold tracking-wider text-white">
            <Ticket className="h-4 w-4 text-emerald-400" />
            {ticket.ticket_code}
          </div>

          <div className="mt-4 space-y-1 text-xs text-slate-500">
            <p className="font-semibold text-slate-700">{ticket.event_title}</p>
            <p>{ticket.venue}</p>
            <p>
              {formatEventDateRange(
                ticket.start_date,
                ticket.end_date || ticket.start_date
              )}
            </p>
          </div>
        </div>

        <div className="no-print mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleDownloadQr}
            disabled={!qrDataUrl}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-900 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Download QR
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Print Pass
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-lg font-bold text-slate-900">
          Online Pre-Registration
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Reserve your seat for {eventTitle} and receive your QR ticket code via
          SMS.
        </p>
      </div>

      {isSamplePreview && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          Online registration is temporarily unavailable. Please try again
          shortly.
        </div>
      )}

      {isCompleted ? (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center">
          <p className="text-sm font-semibold text-slate-800">
            Registration Closed
          </p>
          <p className="mt-1 text-xs text-slate-500">
            This event has already concluded and is no longer accepting online
            registrations.
          </p>
        </div>
      ) : isFull ? (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center">
          <p className="text-sm font-semibold text-amber-900">
            Event at Full Capacity ({capacity} / {capacity})
          </p>
          <p className="mt-1 text-xs text-amber-800">
            Online spots are currently filled. Please contact the organizer or
            visit the onsite help desk.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="reg-fullName"
              className="block text-xs font-semibold text-slate-700"
            >
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              id="reg-fullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Kwame Mensah"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="reg-phone"
              className="block text-xs font-semibold text-slate-700"
            >
              Phone Number (SMS Ticket) <span className="text-rose-500">*</span>
            </label>
            <input
              id="reg-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="024 123 4567 or +233241234567"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="block text-xs font-semibold text-slate-700"
            >
              Email Address <span className="text-slate-400">(optional)</span>
            </label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="kwame@company.com"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="reg-org"
              className="block text-xs font-semibold text-slate-700"
            >
              Organization / Ministry{" "}
              <span className="text-slate-400">(optional)</span>
            </label>
            <input
              id="reg-org"
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="e.g. Ecobank Ghana"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-950 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-900 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Confirming Registration...
              </>
            ) : (
              "Complete Registration"
            )}
          </button>

          <p className="text-center text-[11px] leading-relaxed text-slate-500">
            By registering, you consent to receive your QR pass and event alerts
            via SMS per our{" "}
            <Link
              href="/privacy"
              className="font-semibold text-indigo-900 underline underline-offset-2 hover:text-indigo-700"
            >
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link
              href="/terms"
              className="font-semibold text-indigo-900 underline underline-offset-2 hover:text-indigo-700"
            >
              Terms
            </Link>
            .
          </p>
        </form>
      )}
    </div>
  );
}
