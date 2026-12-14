"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CheckCircle2,
  Loader2,
  MessageCircle,
  Tablet,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { recommendTablets } from "@/lib/utils";

const EVENT_TYPES = [
  "Corporate",
  "Conference",
  "Congregational",
  "Social",
  "Workshop",
];

const GUEST_PRESETS = [150, 300, 600, 1200];

interface BookingConfirmation {
  reference_code: string;
  client_name: string;
  organization: string | null;
  event_type: string;
  event_date: string;
  expected_guests: number;
  tablets_needed: number;
  whatsappUrl: string;
}

export function BookingForm({ isSamplePreview }: { isSamplePreview: boolean }) {
  const [clientName, setClientName] = useState("");
  const [organization, setOrganization] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [eventType, setEventType] = useState("Corporate");
  const [eventDate, setEventDate] = useState("");
  const [expectedGuests, setExpectedGuests] = useState<number>(300);
  const [tabletsNeeded, setTabletsNeeded] = useState<number>(2);
  const [tabletsManualOverride, setTabletsManualOverride] = useState(false);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(
    null
  );

  function handleGuestsChange(val: number) {
    const safeGuests = Number.isFinite(val) ? Math.max(10, val) : 100;
    setExpectedGuests(safeGuests);
    if (!tabletsManualOverride) {
      setTabletsNeeded(recommendTablets(safeGuests));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName,
          organization,
          email,
          phone,
          eventType,
          eventDate,
          expectedGuests,
          tabletsNeeded,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not submit inquiry.");
        return;
      }

      setConfirmation({
        ...data.inquiry,
        whatsappUrl: data.whatsappUrl,
      });
      toast.success(`Inquiry received! Reference: ${data.inquiry.reference_code}`);
    } catch {
      toast.error("Network error while submitting booking inquiry.");
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Booking Inquiry Logged
            </p>
            <h2 className="text-2xl font-bold text-indigo-950">
              Reference: {confirmation.reference_code}
            </h2>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-600">
          Thank you, <strong>{confirmation.client_name}</strong>! Our events
          deployment team has received your hardware &amp; software request and
          will prepare a tailored quote.
        </p>

        <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm sm:grid-cols-2">
          <div>
            <span className="text-xs text-slate-400">Event Type</span>
            <p className="font-semibold text-indigo-950">
              {confirmation.event_type}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-400">Preferred Date</span>
            <p className="font-semibold text-indigo-950">
              {confirmation.event_date}
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-400">Expected Guests</span>
            <p className="font-semibold text-indigo-950">
              {confirmation.expected_guests.toLocaleString()} attendees
            </p>
          </div>
          <div>
            <span className="text-xs text-slate-400">Tablets &amp; Stands</span>
            <p className="font-semibold text-emerald-700">
              {confirmation.tablets_needed} Check-In Stations
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={confirmation.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500"
          >
            <MessageCircle className="h-4 w-4" />
            Continue on WhatsApp
          </a>
          <Link
            href="/policy"
            target="_blank"
            className="inline-flex items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-3.5 text-sm font-semibold text-indigo-950 hover:bg-indigo-100"
          >
            View Service Policy
          </Link>
          <button
            type="button"
            onClick={() => setConfirmation(null)}
            className="rounded-xl border border-slate-200 px-5 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Submit Another Request
          </button>
        </div>
      </div>
    );
  }

  const suggestedTablets = recommendTablets(expectedGuests);

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          Event &amp; Hardware Details
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Our team will reserve your check-in stations and follow up with a
          proposal.
        </p>
      </div>

      {isSamplePreview && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          Online inquiry submission is temporarily unavailable. Please reach out
          via WhatsApp or email in the footer.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="book-name"
            className="block text-xs font-semibold text-slate-700"
          >
            Full Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="book-name"
            type="text"
            required
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Ama Darko"
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="book-org"
            className="block text-xs font-semibold text-slate-700"
          >
            Organization / Church / Brand
          </label>
          <input
            id="book-org"
            type="text"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="e.g. Harvest Chapel / Fidelity Bank"
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="book-email"
            className="block text-xs font-semibold text-slate-700"
          >
            Email Address <span className="text-rose-500">*</span>
          </label>
          <input
            id="book-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ama@organization.com"
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="book-phone"
            className="block text-xs font-semibold text-slate-700"
          >
            Phone / WhatsApp Number <span className="text-rose-500">*</span>
          </label>
          <input
            id="book-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="024 123 4567"
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="book-type"
            className="block text-xs font-semibold text-slate-700"
          >
            Event Type <span className="text-rose-500">*</span>
          </label>
          <select
            id="book-type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
          >
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="book-date"
            className="block text-xs font-semibold text-slate-700"
          >
            Event Date <span className="text-rose-500">*</span>
          </label>
          <input
            id="book-date"
            type="date"
            required
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Interactive Hardware & Guest Sizing Box */}
      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="book-guests"
              className="flex items-center gap-1.5 text-xs font-semibold text-indigo-950"
            >
              <Users className="h-3.5 w-3.5 text-indigo-600" />
              Expected Attendee Count
            </label>
            <input
              id="book-guests"
              type="number"
              min={10}
              max={100000}
              required
              value={expectedGuests}
              onChange={(e) => handleGuestsChange(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm font-semibold text-indigo-950 focus:border-indigo-500 focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {GUEST_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setTabletsManualOverride(false);
                    handleGuestsChange(preset);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    expectedGuests === preset
                      ? "bg-indigo-950 text-white"
                      : "bg-white text-indigo-900 hover:bg-indigo-100"
                  }`}
                >
                  {preset.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="book-tablets"
              className="flex items-center justify-between text-xs font-semibold text-indigo-950"
            >
              <span className="flex items-center gap-1.5">
                <Tablet className="h-3.5 w-3.5 text-emerald-600" />
                Tablets &amp; Stands Needed
              </span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                Recommended: {suggestedTablets}
              </span>
            </label>
            <input
              id="book-tablets"
              type="number"
              min={1}
              max={100}
              required
              value={tabletsNeeded}
              onChange={(e) => {
                setTabletsManualOverride(true);
                setTabletsNeeded(Math.max(1, Number(e.target.value) || 1));
              }}
              className="mt-1.5 w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm font-semibold text-indigo-950 focus:border-indigo-500 focus:outline-none"
            />
            <p className="mt-2 text-[11px] text-slate-600">
              Sized at 1 tablet stand per 150 guests for sub-30-second gate flow.
            </p>
          </div>
        </div>
      </div>

      <div>
        <label
          htmlFor="book-notes"
          className="block text-xs font-semibold text-slate-700"
        >
          Venue &amp; Execution Notes
        </label>
        <textarea
          id="book-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Tell us your venue location, number of entry gates, custom SMS sender ID needs, or VIP import requirements..."
          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600">
        Confirmed bookings require a <strong>50% deposit</strong> (50% balance
        due before/on event day) and include one free reschedule with{" "}
        <strong>7+ days notice</strong>. By submitting, you acknowledge our{" "}
        <Link
          href="/policy"
          className="font-semibold text-indigo-900 underline underline-offset-2 hover:text-indigo-700"
        >
          Service &amp; Booking Policy
        </Link>
        ,{" "}
        <Link
          href="/privacy"
          className="font-semibold text-indigo-900 underline underline-offset-2 hover:text-indigo-700"
        >
          Privacy Policy
        </Link>
        , and{" "}
        <Link
          href="/terms"
          className="font-semibold text-indigo-900 underline underline-offset-2 hover:text-indigo-700"
        >
          Terms
        </Link>
        .
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-950 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-900 disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Submitting Inquiry...
          </>
        ) : (
          "Submit Booking Request & Get Reference"
        )}
      </button>
    </form>
  );
}
