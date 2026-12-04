import type { Metadata } from "next";
import { EventsExplorer } from "@/components/EventsExplorer";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PreviewBanner } from "@/components/PreviewBanner";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { getPublicEvents } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Events Directory",
  description:
    "Browse upcoming conferences, corporate summits, workshops, and congregational gatherings powered by EventWithNexGenDS.",
};

export default async function EventsPage() {
  const { events, isSamplePreview } = await getPublicEvents();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      {isSamplePreview && <PreviewBanner />}

      <main className="flex-1 bg-slate-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
              Discover &amp; Pre-Register
            </span>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-indigo-950 sm:text-4xl">
              Upcoming &amp; Live Events
            </h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Select an event to reserve your spot, receive an instant SMS
              confirmation, and download your scannable QR ticket pass.
            </p>
          </div>

          <EventsExplorer events={events} />
        </div>
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
