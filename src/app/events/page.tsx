import type { Metadata } from "next";
import { EventsExplorer } from "@/components/EventsExplorer";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getPublicEvents } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Events Directory",
  description:
    "Browse upcoming conferences, corporate summits, workshops, and congregational gatherings powered by EventWithNexGenDS.",
};

export default async function EventsPage() {
  const { events } = await getPublicEvents();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="flex-1 bg-slate-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
              Events Directory
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Upcoming &amp; Live Events
            </h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Select an event to register online and receive your scannable QR
              ticket pass via SMS.
            </p>
          </div>

          <EventsExplorer events={events} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
