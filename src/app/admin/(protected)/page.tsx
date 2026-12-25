import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  Database,
  MessageSquareHeart,
  MessageSquareText,
  Plus,
  QrCode,
  Tablet,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import { redirect } from "next/navigation";
import { QuickBroadcastSmsCard } from "@/components/admin/QuickBroadcastSmsCard";
import { SmsBalanceCard } from "@/components/admin/SmsBalanceCard";
import { getAdminEventsList } from "@/lib/admin-events";
import { getCurrentUserProfile } from "@/lib/auth";
import { getSmsSenderId } from "@/lib/sms";
import { getAdminSmsBalance } from "@/lib/sms-balance";
import { createClient } from "@/lib/supabase/server";
import { formatEventDateRange } from "@/lib/utils";
import type { BookingInquiry } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ restricted?: string }>;
}) {
  const params = await searchParams;
  const { profile } = await getCurrentUserProfile();
  if (!profile) redirect("/admin/login");
  const supabase = await createClient();

  const isStaffOrAdmin =
    profile.role === "admin" || profile.role === "staff";
  const isAdmin = profile.role === "admin";

  const events = await getAdminEventsList(profile);
  const eventIds = events.map((e) => e.id);

  const [{ data: participantStats }, smsBalance] = await Promise.all([
    eventIds.length > 0
      ? supabase
          .from("participants")
          .select("event_id, checked_in, phone")
          .in("event_id", eventIds)
      : Promise.resolve({
          data: [] as Array<{
            event_id: string;
            checked_in: boolean;
            phone: string;
          }>,
        }),
    isAdmin ? getAdminSmsBalance() : Promise.resolve(null),
  ]);

  const totalRegistered = participantStats?.length ?? 0;
  const totalCheckedIn =
    participantStats?.filter((p) => p.checked_in).length ?? 0;
  const avgAttendanceRate =
    totalRegistered > 0
      ? Math.round((totalCheckedIn / totalRegistered) * 100)
      : 0;

  let pendingBookingsCount = 0;
  let recentBookings: BookingInquiry[] = [];
  if (isAdmin) {
    const { data: bookings } = await supabase
      .from("booking_inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5);
    recentBookings = (bookings || []) as BookingInquiry[];

    const { count } = await supabase
      .from("booking_inquiries")
      .select("id", { count: "exact", head: true })
      .eq("status", "new");
    pendingBookingsCount = count ?? 0;
  }

  let totalSmsSent = 0;
  if (isStaffOrAdmin) {
    const { count } = await supabase
      .from("sms_logs")
      .select("id", { count: "exact", head: true })
      .in("status", ["sent", "mocked"]);
    totalSmsSent = count ?? 0;
  }

  const eventCountMap = new Map<
    string,
    { registered: number; checkedIn: number }
  >();
  const uniqueAllPhones = new Set<string>();
  const uniqueCheckedInPhones = new Set<string>();
  const uniqueNotCheckedInPhones = new Set<string>();

  for (const row of participantStats || []) {
    const cur = eventCountMap.get(row.event_id) || {
      registered: 0,
      checkedIn: 0,
    };
    cur.registered += 1;
    if (row.checked_in) cur.checkedIn += 1;
    eventCountMap.set(row.event_id, cur);

    const cleanPhone = row.phone?.trim();
    if (cleanPhone) {
      uniqueAllPhones.add(cleanPhone);
      if (row.checked_in) {
        uniqueCheckedInPhones.add(cleanPhone);
      } else {
        uniqueNotCheckedInPhones.add(cleanPhone);
      }
    }
  }

  const broadcastEvents = events.map((ev) => {
    const stats = eventCountMap.get(ev.id) || {
      registered: 0,
      checkedIn: 0,
    };
    return {
      id: ev.id,
      title: ev.title,
      status: ev.status,
      registeredCount: stats.registered,
      checkedInCount: stats.checkedIn,
      notCheckedInCount: Math.max(0, stats.registered - stats.checkedIn),
    };
  });

  const allEventsUniqueCounts = {
    all: uniqueAllPhones.size,
    checkedIn: uniqueCheckedInPhones.size,
    notCheckedIn: uniqueNotCheckedInPhones.size,
  };

  const smsSenderId = getSmsSenderId();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-indigo-950 sm:text-3xl">
            Operations Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time attendance, hardware deployments, SMS delivery, and client
            bookings.
          </p>
        </div>

        {isStaffOrAdmin && (
          <Link
            href="/admin/events?create=1"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-900"
          >
            <Plus className="h-4 w-4" />
            Quick Create Event
          </Link>
        )}
      </div>

      {params.restricted && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
          Your role ({profile?.role}) has scoped access. Only Admins can access
          Booking Inquiries &amp; Team Role settings.
        </div>
      )}

      {/* KPI Summary Cards */}
      <div
        className={`grid gap-4 sm:grid-cols-2 ${
          isAdmin
            ? "lg:grid-cols-3"
            : isStaffOrAdmin
              ? "xl:grid-cols-4"
              : "lg:grid-cols-3"
        }`}
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Total Events
            </span>
            <CalendarDays className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-indigo-950">
            {events.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {events.filter((e) => e.status === "live").length} live right now
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Registered Guests
            </span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-indigo-950">
            {totalRegistered.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totalCheckedIn.toLocaleString()} checked in
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Avg Attendance Rate
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-emerald-700">
            {avgAttendanceRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Across tracked events</p>
        </div>

        {isAdmin && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Pending Inquiries
              </span>
              <BookOpenCheck className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-3xl font-bold text-amber-700">
              {pendingBookingsCount}
            </p>
            <Link
              href="/admin/bookings"
              className="mt-1 inline-block text-xs font-semibold text-indigo-700 hover:underline"
            >
              Review Leads &rarr;
            </Link>
          </div>
        )}

        {isStaffOrAdmin && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Total SMS Sent
              </span>
              <MessageSquareText className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-3xl font-bold text-indigo-950">
              {totalSmsSent.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Welcome, Reg, Thank You &amp; Broadcasts
            </p>
          </div>
        )}

        {isAdmin && smsBalance && (
          <SmsBalanceCard initialBalance={smsBalance} variant="kpi" />
        )}
      </div>

      {/* Quick Broadcast SMS Blast (Admin & Staff) */}
      {isStaffOrAdmin && (
        <QuickBroadcastSmsCard
          events={broadcastEvents}
          allEventsCounts={allEventsUniqueCounts}
          senderId={smsSenderId}
          smsBalance={smsBalance}
        />
      )}

      {/* Events Quick Control Table */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-indigo-950">
            Active &amp; Upcoming Events
          </h2>
          <Link
            href="/admin/events"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-950"
          >
            Manage All Events
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {events.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No events yet.{" "}
            {isStaffOrAdmin && (
              <Link
                href="/admin/events?create=1"
                className="font-semibold text-indigo-700 underline"
              >
                Create your first event
              </Link>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {events.slice(0, 6).map((event) => {
              const stats = eventCountMap.get(event.id) || {
                registered: 0,
                checkedIn: 0,
              };
              return (
                <div
                  key={event.id}
                  className="flex flex-col justify-between gap-4 px-6 py-4 md:flex-row md:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          event.status === "live"
                            ? "bg-emerald-50 text-emerald-700"
                            : event.status === "upcoming"
                              ? "bg-indigo-50 text-indigo-700"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {event.status.toUpperCase()}
                      </span>
                      <span className="text-xs text-slate-400">
                        {formatEventDateRange(event.start_date, event.end_date)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-indigo-950">
                      {event.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {event.venue} &bull; {stats.checkedIn}/{stats.registered}{" "}
                      checked in (Cap: {event.capacity})
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {isStaffOrAdmin && (
                      <Link
                        href={`/kiosk/${event.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <Tablet className="h-3.5 w-3.5" />
                        Kiosk
                      </Link>
                    )}
                    <Link
                      href={`/admin/events/${event.id}/participants`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Database className="h-3.5 w-3.5" />
                      Participants
                    </Link>
                    <Link
                      href={`/admin/events/${event.id}/report`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      Report
                    </Link>
                    <Link
                      href={`/admin/events/${event.id}/qr`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <QrCode className="h-3.5 w-3.5 text-indigo-600" />
                      Print QR
                    </Link>
                    <Link
                      href={`/admin/events/${event.id}/qr?mode=checkin`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                      Onsite QR
                    </Link>
                    {isStaffOrAdmin && (
                      <Link
                        href={`/admin/events/${event.id}/messaging`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <MessageSquareHeart className="h-3.5 w-3.5" />
                        Thank You SMS
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Booking Inquiries (Admin Only) */}
      {isAdmin && (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-bold text-indigo-950">
              Recent &ldquo;Book Us&rdquo; Inquiries
            </h2>
            <Link
              href="/admin/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-950"
            >
              View Pipeline
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentBookings.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No booking inquiries recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Ref</th>
                    <th className="px-6 py-3">Client &amp; Organization</th>
                    <th className="px-6 py-3">Event Date</th>
                    <th className="px-6 py-3">Guests / Tablets</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3 font-mono text-xs font-bold text-indigo-950">
                        {b.reference_code}
                      </td>
                      <td className="px-6 py-3">
                        <p className="font-semibold text-slate-900">
                          {b.client_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {b.organization || b.event_type}
                        </p>
                      </td>
                      <td className="px-6 py-3 text-xs text-slate-600">
                        {b.event_date}
                      </td>
                      <td className="px-6 py-3 text-xs text-slate-700">
                        {b.expected_guests.toLocaleString()} guests &bull;{" "}
                        <strong>{b.tablets_needed} tablets</strong>
                      </td>
                      <td className="px-6 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                            b.status === "new"
                              ? "bg-amber-50 text-amber-800"
                              : b.status === "confirmed"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
