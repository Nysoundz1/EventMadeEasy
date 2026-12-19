"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  CheckCircle2,
  Loader2,
  QrCode,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { formatEventDateRange, formatTimeOnly } from "@/lib/utils";
import type { EventStatus } from "@/types/database";

interface CheckInSuccess {
  action: "registered_and_checked_in" | "checked_in";
  alreadyCheckedIn: boolean;
  checkedInAt: string | null;
  eventTitle: string;
  venue: string;
  startDate: string;
  endDate: string;
  smsStatus: string | null;
  participant: {
    id: string;
    full_name: string;
    ticket_code: string;
    organization: string | null;
  } | null;
}

export function OnsiteCheckInForm({
  eventId,
  eventTitle,
  venue,
  startDate,
  endDate,
  status,
  capacity,
  registeredCount,
  isSamplePreview,
}: {
  eventId: string;
  eventTitle: string;
  venue: string;
  startDate: string;
  endDate: string;
  status: EventStatus;
  capacity: number;
  registeredCount: number;
  isSamplePreview: boolean;
}) {
  const [tab, setTab] = useState<"register" | "express">("register");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<CheckInSuccess | null>(null);
  const [qrPass, setQrPass] = useState<{ code: string; url: string } | null>(
    null
  );

  const isCompleted = status === "completed";
  const isFull = registeredCount >= capacity;
  const ticketCode = result?.participant?.ticket_code;
  const qrDataUrl =
    ticketCode && qrPass?.code === ticketCode ? qrPass.url : null;

  useEffect(() => {
    if (!ticketCode) return;

    let cancelled = false;
    QRCode.toDataURL(ticketCode, {
      width: 240,
      margin: 2,
      color: { dark: "#1e1b4b", light: "#ffffff" },
    })
      .then((url) => {
        if (!cancelled) setQrPass({ code: ticketCode, url });
      })
      .catch(() => {
        if (!cancelled) setQrPass(null);
      });

    return () => {
      cancelled = true;
    };
  }, [ticketCode]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const payload =
        tab === "register"
          ? {
              mode: "register" as const,
              eventId,
              fullName,
              phone,
              email,
              organization,
            }
          : {
              mode: "express" as const,
              eventId,
              identifier,
            };

      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        const message = data.error || "Unable to complete onsite check-in.";
        setErrorMsg(message);
        toast.error(message);
        return;
      }

      setResult(data as CheckInSuccess);
      toast.success(
        data.alreadyCheckedIn
          ? "You are already checked in!"
          : "Welcome! You are checked in."
      );
    } catch {
      setErrorMsg("Network error while checking in. Please retry.");
      toast.error("Network error. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setResult(null);
    setQrPass(null);
    setErrorMsg(null);
    setFullName("");
    setPhone("");
    setEmail("");
    setOrganization("");
    setIdentifier("");
  }

  if (result) {
    const checkInTime = result.checkedInAt
      ? formatTimeOnly(result.checkedInAt)
      : "";

    return (
      <div className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-sm">
        <div className="bg-emerald-600 px-6 py-6 text-center text-white">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
            <CheckCircle2 className="h-8 w-8 text-white" />
          </div>
          <p className="mt-3 text-xs font-extrabold uppercase tracking-widest text-emerald-100">
            {result.alreadyCheckedIn
              ? "Verified Gate Pass"
              : "Onsite Check-In Confirmed"}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold">
            {result.alreadyCheckedIn
              ? "Already Checked In"
              : "You're Checked In!"}
          </h2>
          {checkInTime && (
            <p className="mt-1 text-xs font-medium text-emerald-100">
              Checked in at {checkInTime}
            </p>
          )}
        </div>

        <div className="space-y-5 p-6 text-center">
          {result.participant ? (
            <>
              <div>
                <p className="text-lg font-bold text-indigo-950">
                  {result.participant.full_name}
                </p>
                {result.participant.organization && (
                  <p className="text-xs font-medium text-slate-500">
                    {result.participant.organization}
                  </p>
                )}
              </div>

              {qrDataUrl && (
                <div className="mx-auto inline-flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrDataUrl}
                    alt={`Check-in pass ${result.participant.ticket_code}`}
                    className="h-40 w-40 rounded-lg bg-white p-1.5"
                  />
                  <span className="mt-2 font-mono text-sm font-extrabold tracking-widest text-indigo-950">
                    {result.participant.ticket_code}
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">
              Your registration is confirmed and marked checked in for{" "}
              <span className="font-bold">{result.eventTitle}</span>.
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left text-xs text-slate-600">
            <p className="font-bold text-indigo-950">{result.eventTitle}</p>
            <p className="mt-1">
              {formatEventDateRange(result.startDate, result.endDate)}
            </p>
            <p className="mt-0.5 text-slate-500">{result.venue}</p>
          </div>

          <div className="flex items-center justify-center gap-2 rounded-xl bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-900">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Show this green screen to an usher at the entrance
          </div>

          {result.smsStatus && (
            <p className="text-[11px] text-slate-500">
              {result.smsStatus === "mocked"
                ? "Welcome SMS simulated in dev mode."
                : "Your welcome SMS confirmation is on the way."}
            </p>
          )}

          <button
            type="button"
            onClick={handleReset}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Register or Check In Another Guest
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      {/* Header Banner */}
      <div className="border-b border-slate-100 bg-indigo-950 px-6 py-5 text-white">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            <QrCode className="h-3.5 w-3.5" />
            Onsite Gate Check-In
          </span>
          <span className="text-xs font-medium text-indigo-200">
            {registeredCount}/{capacity} registered
          </span>
        </div>
        <h2 className="mt-3 text-xl font-extrabold tracking-tight">
          {eventTitle}
        </h2>
        <p className="mt-1 text-xs text-indigo-200">
          {formatEventDateRange(startDate, endDate)} &bull; {venue}
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-2 border-b border-slate-100 bg-slate-50 p-3">
        <button
          type="button"
          onClick={() => {
            setTab("register");
            setErrorMsg(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
            tab === "register"
              ? "bg-indigo-950 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" />
          New Guest
        </button>

        <button
          type="button"
          onClick={() => {
            setTab("express");
            setErrorMsg(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
            tab === "express"
              ? "bg-indigo-950 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          <UserCheck className="h-3.5 w-3.5" />
          Already Registered
        </button>
      </div>

      <div className="p-6">
        {isCompleted ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-600">
            Onsite check-in is closed because this event has ended.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === "register" ? (
              <>
                <p className="text-xs text-slate-500">
                  Enter your details to register and check in immediately. If
                  you already pre-registered with your phone number, we&apos;ll
                  check you in right away.
                </p>

                {isFull && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
                    Online capacity ({capacity}) is full. If you already
                    pre-registered, switch to{" "}
                    <span className="font-bold">Already Registered</span> to
                    check in.
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Kwame Mensah"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 024 123 4567"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Church / Organization
                    </label>
                    <input
                      type="text"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Optional"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-slate-500">
                  Already registered online or received an SMS ticket? Enter
                  your phone number or ticket code to check in instantly.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Phone Number or Ticket Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. 024 123 4567 or EME-4X9K2P"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || isSamplePreview}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Checking In...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  {tab === "register"
                    ? "Register & Check In Now"
                    : "Check In Now"}
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
