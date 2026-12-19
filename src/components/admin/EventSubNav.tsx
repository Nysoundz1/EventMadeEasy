"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Database,
  ExternalLink,
  MessageSquareHeart,
  QrCode,
  Tablet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database";

export function EventSubNav({
  eventId,
  eventTitle,
  eventSlug,
  role,
}: {
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  role: UserRole;
}) {
  const pathname = usePathname();
  const isStaffOrAdmin = role === "admin" || role === "staff";

  const tabs = [
    {
      label: "Participant Database",
      href: `/admin/events/${eventId}/participants`,
      icon: Database,
      show: true,
    },
    {
      label: "Event Report",
      href: `/admin/events/${eventId}/report`,
      icon: BarChart3,
      show: true,
    },
    {
      label: "Print QR Poster",
      href: `/admin/events/${eventId}/qr`,
      icon: QrCode,
      show: true,
    },
    {
      label: "Thank You SMS",
      href: `/admin/events/${eventId}/messaging`,
      icon: MessageSquareHeart,
      show: isStaffOrAdmin,
    },
  ].filter((t) => t.show);

  return (
    <div className="no-print mb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/admin/events"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Events
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-indigo-950">
            {eventTitle}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/events/${eventSlug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Public Page
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          {isStaffOrAdmin && (
            <Link
              href={`/kiosk/${eventId}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-500"
            >
              <Tablet className="h-3.5 w-3.5" />
              Launch Tablet Kiosk
            </Link>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition",
                active
                  ? "bg-indigo-950 text-white shadow-xs"
                  : "bg-white text-slate-600 hover:bg-slate-100"
              )}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
