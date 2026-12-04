import Link from "next/link";
import { CalendarCheck2, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getPublicContactInfo } from "@/lib/env";
import { buildWhatsAppUrl } from "@/lib/utils";

export function Footer() {
  const contact = getPublicContactInfo();
  const whatsappHref = buildWhatsAppUrl(
    contact.whatsappNumber,
    "Hello EventMadeEasy! I would like to learn more about your onsite event management package."
  );

  return (
    <footer
      id="contact"
      className="no-print border-t border-slate-200 bg-indigo-950 text-slate-300"
    >
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white">
                <CalendarCheck2 className="h-5 w-5 text-emerald-400" />
              </div>
              <span className="text-lg font-bold tracking-tight text-white">
                EventMadeEasy
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-300/90">
              End-to-end onsite guest registration, tablet check-in hardware,
              automated Ghana-ready SMS notifications, and executive attendance
              reporting.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/#package" className="hover:text-white">
                  Complete 6-in-1 Package
                </Link>
              </li>
              <li>
                <Link href="/events" className="hover:text-white">
                  Upcoming Events
                </Link>
              </li>
              <li>
                <Link href="/book" className="hover:text-white">
                  Book Hardware & Team
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Core Deliverables
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-300/90">
              <li>Onsite Walk-In Registration</li>
              <li>Welcome & Thank-You SMS</li>
              <li>Tablets & Stands Hardware</li>
              <li>Attendee Database & CSV</li>
              <li>Client-Ready PDF Reports</li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Contact & Bookings
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-emerald-400" />
                <a href={`mailto:${contact.email}`} className="hover:text-white">
                  {contact.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-emerald-400" />
                <a href={`tel:${contact.phone.replace(/\s+/g, "")}`} className="hover:text-white">
                  {contact.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>{contact.location}</span>
              </li>
              <li className="pt-1">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} EventMadeEasy. All rights reserved.{" "}
            <span className="text-slate-500">&bull;</span> Powered by{" "}
            <span className="font-semibold text-slate-200">
              NextGen Digital Solutions
            </span>
          </p>
          <p>Corporate, Social &amp; Congregational Attendance Management</p>
        </div>
      </div>
    </footer>
  );
}
