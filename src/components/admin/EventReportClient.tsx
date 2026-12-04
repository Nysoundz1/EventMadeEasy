"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Building2,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  MapPin,
  MessageSquareText,
  Printer,
  RefreshCw,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import { formatEventDateRange, formatTimeOnly } from "@/lib/utils";
import type { EventRecord, Participant } from "@/types/database";

interface HourlyPoint {
  hour: string;
  checkIns: number;
}

interface SourcePoint {
  name: string;
  value: number;
  color: string;
}

interface SmsSummary {
  total: number;
  delivered: number;
  failed: number;
  deliveryRate: number;
  byType: {
    registration: number;
    welcome: number;
    thank_you: number;
    custom: number;
  };
}

export function EventReportClient({
  event,
  participants,
  hourlyData,
  sourceData,
  topOrganizations,
  smsSummary,
}: {
  event: EventRecord;
  participants: Participant[];
  hourlyData: HourlyPoint[];
  sourceData: SourcePoint[];
  topOrganizations: Array<{ name: string; count: number }>;
  smsSummary: SmsSummary;
}) {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [includeRosterInPrint, setIncludeRosterInPrint] = useState(false);

  const totalRegistered = participants.length;
  const checkedInAttendees = participants.filter((p) => p.checked_in);
  const totalAttended = checkedInAttendees.length;
  const noShows = Math.max(0, totalRegistered - totalAttended);
  const attendanceRate =
    totalRegistered > 0
      ? Math.round((totalAttended / totalRegistered) * 100)
      : 0;

  const onsiteWalkIns = participants.filter(
    (p) => p.registration_source === "onsite_kiosk"
  ).length;
  const preRegistered = totalRegistered - onsiteWalkIns;

  function handleRefresh() {
    setRefreshing(true);
    router.refresh();
    setTimeout(() => setRefreshing(false), 600);
  }

  return (
    <div className="space-y-6">
      {/* Print-Only Branded Client Header */}
      <div className="print-only mb-6 border-b-2 border-indigo-950 pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-950 text-white">
              <CalendarCheck2 className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-base font-extrabold text-indigo-950">
                EventMadeEasy
              </p>
              <p className="text-xs text-slate-500">
                Post-Event Attendance &amp; Execution Report
              </p>
            </div>
          </div>
          <div className="text-right text-xs text-slate-500">
            <p className="font-semibold text-slate-800">
              Generated {new Date().toLocaleDateString("en-GH")}
            </p>
            <p>Status: {event.status.toUpperCase()}</p>
          </div>
        </div>

        <h2 className="mt-4 text-2xl font-bold text-indigo-950">
          {event.title}
        </h2>
        <div className="mt-1 flex flex-wrap gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            {formatEventDateRange(event.start_date, event.end_date)}
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {event.venue}
          </span>
        </div>
      </div>

      {/* Action Controls (hidden on print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={includeRosterInPrint}
            onChange={(e) => setIncludeRosterInPrint(e.target.checked)}
            className="h-4 w-4 rounded accent-indigo-700"
          />
          Include Checked-In Attendee Roster in Printed PDF
        </label>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh Live Data
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-900"
          >
            <Printer className="h-4 w-4" />
            Download / Print Event Report
          </button>
        </div>
      </div>

      {/* Executive KPI Cards */}
      <div className="print-break-inside-avoid grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="print-shadow-none rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Registered</span>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-indigo-950">
            {totalRegistered}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            of {event.capacity} capacity
          </p>
        </div>

        <div className="print-shadow-none rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Attended</span>
            <UserCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {totalAttended}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">Checked in at gate</p>
        </div>

        <div className="print-shadow-none rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>No-Shows</span>
            <UserX className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-700">{noShows}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Registered not checked in
          </p>
        </div>

        <div className="print-shadow-none rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Attendance Rate</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-indigo-950">
            {attendanceRate}%
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">Check-in conversion</p>
        </div>

        <div className="print-shadow-none rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Walk-Ins vs Pre-Reg</span>
            <Users className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-xl font-bold text-indigo-950">
            {onsiteWalkIns} / {preRegistered}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Onsite kiosk vs advance
          </p>
        </div>

        <div className="print-shadow-none rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>SMS Delivery Rate</span>
            <MessageSquareText className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {smsSummary.deliveryRate}%
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {smsSummary.delivered} / {smsSummary.total} messages
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Hourly Check-In Timeline */}
        <div className="print-break-inside-avoid print-shadow-none rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <h3 className="text-base font-bold text-indigo-950">
            Hourly Check-In Timeline
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Arrival volume grouped by check-in hour
          </p>

          <div className="mt-5 h-72 w-full">
            {hourlyData.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                No check-in timestamps recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
                <AreaChart data={hourlyData}>
                  <defs>
                    <linearGradient id="checkInFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="hour"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#64748b" }}
                  />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="checkIns"
                    name="Check-Ins"
                    stroke="#059669"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#checkInFill)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Registration Source Donut */}
        <div className="print-break-inside-avoid print-shadow-none rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <h3 className="text-base font-bold text-indigo-950">
            Registration Source Mix
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Online Pre-Reg vs Onsite Tablet Kiosk vs Admin Import
          </p>

          <div className="mt-4 h-60 w-full">
            {totalRegistered === 0 ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                No registered participants yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
                <PieChart>
                  <Pie
                    data={sourceData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    isAnimationActive={false}
                  >
                    {sourceData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
            {sourceData.map((s) => (
              <div
                key={s.name}
                className="rounded-xl border border-slate-100 bg-slate-50 p-2"
              >
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                <p className="mt-1 font-semibold text-slate-700">{s.name}</p>
                <p className="font-bold text-indigo-950">{s.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Breakdown Row */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Top Participating Organizations */}
        <div className="print-break-inside-avoid print-shadow-none rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="flex items-center gap-2 text-base font-bold text-indigo-950">
            <Building2 className="h-4 w-4 text-indigo-600" />
            Top Represented Organizations
          </h3>
          {topOrganizations.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              No organization tags recorded for attendees yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {topOrganizations.map((org) => (
                <div
                  key={org.name}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="font-medium text-slate-700">{org.name}</span>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-950">
                    {org.count} guests
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SMS Breakdown */}
        <div className="print-break-inside-avoid print-shadow-none rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="flex items-center gap-2 text-base font-bold text-indigo-950">
            <MessageSquareText className="h-4 w-4 text-emerald-600" />
            SMS Campaign &amp; Notification Breakdown
          </h3>
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-slate-500">Registration Alerts</p>
              <p className="mt-1 text-lg font-bold text-indigo-950">
                {smsSummary.byType.registration}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 p-3">
              <p className="text-emerald-800">Check-In Welcomes</p>
              <p className="mt-1 text-lg font-bold text-emerald-700">
                {smsSummary.byType.welcome}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50/70 p-3">
              <p className="text-amber-800">Thank You Messages</p>
              <p className="mt-1 text-lg font-bold text-amber-700">
                {smsSummary.byType.thank_you}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-slate-500">Failed Attempts</p>
              <p className="mt-1 text-lg font-bold text-rose-700">
                {smsSummary.failed}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Optional Checked-In Attendee Appendix */}
      {includeRosterInPrint && (
        <div className="print-shadow-none rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-base font-bold text-indigo-950">
            Checked-In Attendee Roster ({checkedInAttendees.length})
          </h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                <tr>
                  <th className="px-3 py-2">Ticket</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Organization</th>
                  <th className="px-3 py-2">Source</th>
                  <th className="px-3 py-2">Check-In Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {checkedInAttendees.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2 font-mono">{p.ticket_code}</td>
                    <td className="px-3 py-2 font-semibold text-slate-900">
                      {p.full_name}
                    </td>
                    <td className="px-3 py-2 text-slate-600">
                      {p.organization || "—"}
                    </td>
                    <td className="px-3 py-2 capitalize text-slate-500">
                      {p.registration_source.replace("_", " ")}
                    </td>
                    <td className="px-3 py-2 text-slate-500">
                      {p.checked_in_at ? formatTimeOnly(p.checked_in_at) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Print-Only Footer */}
      <div className="print-only mt-8 border-t border-slate-200 pt-3 text-center text-[11px] text-slate-400">
        Report powered by EventMadeEasy &bull; Smart Onsite Event Execution &amp;
        Attendance Intelligence
      </div>
    </div>
  );
}
