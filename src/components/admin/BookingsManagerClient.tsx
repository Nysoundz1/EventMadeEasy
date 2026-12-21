"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  Check,
  Copy,
  Download,
  Mail,
  MessageCircle,
  Search,
  Tablet,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { formatPhoneDisplay } from "@/lib/phone";
import { buildWhatsAppUrl } from "@/lib/utils";
import type { BookingInquiry, BookingStatus } from "@/types/database";

const BOOKING_STATUSES: BookingStatus[] = [
  "new",
  "contacted",
  "confirmed",
  "completed",
  "cancelled",
];

export function BookingsManagerClient({
  initialBookings,
  policyUrl = "https://eventsmeasy.com/policy",
}: {
  initialBookings: BookingInquiry[];
  policyUrl?: string;
}) {
  const [bookings, setBookings] = useState<BookingInquiry[]>(initialBookings);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [copiedPolicy, setCopiedPolicy] = useState(false);

  async function handleCopyPolicyLink() {
    try {
      await navigator.clipboard.writeText(policyUrl);
      setCopiedPolicy(true);
      toast.success("Service Policy link copied! Ready to share with inquiring clients.");
      setTimeout(() => setCopiedPolicy(false), 2000);
    } catch {
      toast.error("Could not copy Service Policy link.");
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.reference_code.toLowerCase().includes(q) ||
        b.client_name.toLowerCase().includes(q) ||
        (b.organization || "").toLowerCase().includes(q) ||
        b.email.toLowerCase().includes(q)
      );
    });
  }, [bookings, statusFilter, search]);

  async function handleStatusChange(id: string, nextStatus: BookingStatus) {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not update booking status.");
        return;
      }

      setBookings((prev) =>
        prev.map((b) => (b.id === id ? data.booking : b))
      );
      toast.success(`Updated inquiry to "${nextStatus}".`);
    } catch {
      toast.error("Network error updating status.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-indigo-950">
            Booking Inquiries (&ldquo;Book Us&rdquo; Leads)
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track incoming hardware &amp; event package requests and follow up
            via WhatsApp or Email.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <a
            href="/api/policy/pdf?doc=policy"
            download="EventsMadeEasy-Service-Policy.pdf"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-950 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-900"
          >
            <Download className="h-3.5 w-3.5" />
            Download Policy PDF
          </a>
          <button
            type="button"
            onClick={handleCopyPolicyLink}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-950 shadow-xs transition hover:bg-indigo-50"
          >
            {copiedPolicy ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-indigo-700" />
            )}
            {copiedPolicy ? "Policy Link Copied" : "Copy Client Policy Link"}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {["all", ...BOOKING_STATUSES].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === s
                  ? "bg-indigo-950 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref, client, org..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center text-sm text-slate-500">
          No booking inquiries match this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => {
            const waUrl = buildWhatsAppUrl(
              b.phone,
              `Hello ${b.client_name}, thank you for contacting EventsMadeEasy regarding your ${b.event_type} inquiry (Ref: ${b.reference_code}) for ${b.event_date}. Here is our Service & Booking Policy for your review: ${policyUrl}`
            );
            const emailBody = [
              `Hello ${b.client_name},`,
              "",
              `Thank you for contacting EventsMadeEasy regarding your ${b.event_type} inquiry (Ref: ${b.reference_code}) scheduled for ${b.event_date}.`,
              "",
              `Before we finalize your quotation, you can review our Service & Booking Policy (50% deposit, 7+ days free rescheduling, hardware care, and Ghana Act 843 privacy terms) here: ${policyUrl}`,
              "",
              "Best regards,",
              "EventsMadeEasy Deployment Team",
            ].join("\n");

            return (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-indigo-950 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                        {b.reference_code}
                      </span>
                      <span className="rounded-full border border-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {b.event_type}
                      </span>
                      <span className="text-xs text-slate-400">
                        Received {new Date(b.created_at).toLocaleDateString("en-GH")}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-indigo-950">
                      {b.client_name}
                      {b.organization ? ` (${b.organization})` : ""}
                    </h2>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                      <span>{formatPhoneDisplay(b.phone)}</span>
                      <span>{b.email}</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-indigo-600" />
                        Event Date: <strong>{b.event_date}</strong>
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-emerald-600" />
                        {b.expected_guests.toLocaleString()} guests
                      </span>
                      <span className="flex items-center gap-1">
                        <Tablet className="h-3.5 w-3.5 text-amber-600" />
                        {b.tablets_needed} tablets &amp; stands
                      </span>
                    </div>

                    {b.notes && (
                      <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                        {b.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
                    <select
                      aria-label={`Status for ${b.reference_code}`}
                      value={b.status}
                      disabled={updatingId === b.id}
                      onChange={(e) =>
                        handleStatusChange(
                          b.id,
                          e.target.value as BookingStatus
                        )
                      }
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold capitalize text-indigo-950 focus:border-indigo-500 focus:outline-none"
                    >
                      {BOOKING_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>

                    <a
                      href={`mailto:${b.email}?subject=${encodeURIComponent(
                        `EventsMadeEasy Quote (${b.reference_code})`
                      )}&body=${encodeURIComponent(emailBody)}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Email
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
