import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { getPublicContactInfo } from "@/lib/env";
import { buildWhatsAppUrl } from "@/lib/utils";

export function Footer() {
  const contact = getPublicContactInfo();
  const whatsappHref = buildWhatsAppUrl(
    contact.whatsappNumber,
    "Hello EventsMadeEasy! I would like to learn more about your onsite event management package."
  );

  return (
    <footer
      id="contact"
      className="no-print border-t border-slate-200 bg-indigo-950 text-slate-300"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center">
              <BrandLogo variant="dark" />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-slate-300">
              End-to-end onsite guest registration, tablet check-in kiosks,
              automated SMS notifications, and executive reporting.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/#features" className="hover:text-white">
                  Key Features
                </Link>
              </li>
              <li>
                <Link href="/#why-choose" className="hover:text-white">
                  Why Choose Us
                </Link>
              </li>
              <li>
                <Link href="/events" className="hover:text-white">
                  Upcoming Events
                </Link>
              </li>
              <li>
                <Link href="/portfolio" className="hover:text-white">
                  Portfolio &amp; Past Events
                </Link>
              </li>
              <li>
                <Link href="/book" className="hover:text-white">
                  Book Hardware &amp; Team
                </Link>
              </li>
              <li>
                <Link href="/policy" className="hover:text-white">
                  Service &amp; Booking Policy
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Contact
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-slate-400" />
                <a href={`mailto:${contact.email}`} className="hover:text-white">
                  {contact.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                <a
                  href={`tel:${contact.phone.replace(/\s+/g, "")}`}
                  className="hover:text-white"
                >
                  {contact.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-slate-400" />
                <span>{contact.location}</span>
              </li>
              <li className="pt-2">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} EventsMadeEasy. Powered by{" "}
            <span className="font-semibold text-slate-200">
              NextGen Digital Solutions
            </span>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/policy" className="hover:text-white">
              Service Policy
            </Link>
            <Link href="/privacy" className="hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white">
              Terms of Service
            </Link>
            <span className="hidden text-slate-600 sm:inline">•</span>
            <span>{contact.location}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
