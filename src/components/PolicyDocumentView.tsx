import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  FileCheck2,
  Mail,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PolicyActionBar } from "@/components/PolicyActionBar";
import { getPublicContactInfo, getSiteUrl } from "@/lib/env";
import { type PolicyDocSlug, getPolicyDocuments } from "@/lib/policy";
import { buildWhatsAppUrl, cn } from "@/lib/utils";

const DOC_TABS: Array<{ slug: PolicyDocSlug; path: string; label: string }> = [
  { slug: "policy", path: "/policy", label: "Service & Booking Policy" },
  { slug: "privacy", path: "/privacy", label: "Privacy Policy" },
  { slug: "terms", path: "/terms", label: "Terms of Service" },
];

/**
 * Shared legal & client-engagement policy layout used by /policy, /privacy, and /terms.
 */
export function PolicyDocumentView({
  activeSlug,
}: {
  activeSlug: PolicyDocSlug;
}) {
  const docs = getPolicyDocuments();
  const doc = docs[activeSlug];
  const contact = getPublicContactInfo();
  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}${doc.path}`;
  const whatsappUrl = buildWhatsAppUrl(
    contact.whatsappNumber,
    `Hello EventsMadeEasy! I would like to clarify details in your ${doc.title} (${canonicalUrl}) or request an event quote.`
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1">
        {/* Print-only executive header for clean PDF exports */}
        <div className="print-only mx-auto max-w-5xl border-b-2 border-indigo-950 px-4 pt-4 pb-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                EventsMadeEasy • Powered by NextGen Digital Solutions
              </p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                {doc.title}
              </h1>
              <p className="mt-1 text-xs text-slate-600">{canonicalUrl}</p>
            </div>
            <div className="text-right text-xs text-slate-600">
              <p className="font-semibold text-slate-900">
                Effective: {doc.lastUpdated}
              </p>
              <p>{contact.location}</p>
              <p>{contact.email}</p>
            </div>
          </div>
        </div>

        {/* Hero / Header */}
        <section className="no-print border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-2">
              {DOC_TABS.map((tab) => {
                const active = tab.slug === activeSlug;
                return (
                  <Link
                    key={tab.slug}
                    href={tab.path}
                    className={cn(
                      "rounded-full px-4 py-1.5 text-xs font-semibold transition",
                      active
                        ? "bg-indigo-950 text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-indigo-950"
                    )}
                  >
                    {tab.label}
                  </Link>
                );
              })}
            </div>

            <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-700">
                  <ShieldCheck className="h-4 w-4" />
                  {doc.eyebrow}
                </p>
                <h1 className="mt-2 text-3xl font-bold tracking-tight text-indigo-950 sm:text-4xl">
                  {doc.title}
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {doc.subtitle}
                </p>
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                  Effective &amp; Last Updated: {doc.lastUpdated}
                </p>
              </div>

              <PolicyActionBar docSlug={doc.slug} />
            </div>

            {/* Key Policy Highlights */}
            <div className="mt-8 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {doc.highlights.map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {item.label}
                  </p>
                  <p className="mt-1 text-base font-bold text-indigo-950">
                    {item.value}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Body */}
        <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
            {/* Sticky TOC on Desktop */}
            <aside className="no-print hidden lg:block">
              <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  On This Page
                </p>
                <nav className="mt-3 space-y-1.5">
                  {doc.sections.map((section) => (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      className="block rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-950"
                    >
                      {section.title}
                    </a>
                  ))}
                </nav>
              </div>
            </aside>

            {/* Numbered Policy Sections */}
            <div className="space-y-5">
              {doc.sections.map((section) => (
                <article
                  key={section.id}
                  id={section.id}
                  className="print-break-inside-avoid print-shadow-none scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7"
                >
                  <h2 className="text-lg font-bold text-indigo-950 sm:text-xl">
                    {section.title}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {section.summary}
                  </p>

                  <ul className="mt-4 space-y-3">
                    {section.clauses.map((clause, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
                      >
                        <FileCheck2 className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{clause}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}

              {/* Support / Engagement CTA */}
              <div className="no-print rounded-2xl border border-indigo-200 bg-indigo-950 p-6 text-white sm:p-7">
                <h2 className="text-lg font-bold">
                  Ready to Book EventsMadeEasy for Your Event?
                </h2>
                <p className="mt-1.5 max-w-xl text-sm text-indigo-200">
                  Submit your attendee count and venue details for an itemized
                  hardware, kiosk, and SMS quotation, or chat directly with our
                  deployment desk.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    href="/book"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-indigo-950 transition hover:bg-sky-50"
                  >
                    Request a Booking Quote
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Ask via WhatsApp
                  </a>
                  <a
                    href={`mailto:${contact.email}?subject=${encodeURIComponent(
                      `EventsMadeEasy — ${doc.title} Inquiry`
                    )}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/15"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {contact.email}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
