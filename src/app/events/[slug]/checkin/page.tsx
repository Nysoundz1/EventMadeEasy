import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { OnsiteCheckInForm } from "@/components/OnsiteCheckInForm";
import { getPublicEventBySlug } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { event } = await getPublicEventBySlug(slug);
  if (!event) {
    return { title: "Onsite Check-In — EventsMadeEasy" };
  }
  return {
    title: `Onsite Check-In — ${event.title}`,
    description: `Register and check in onsite for ${event.title} at ${event.venue}.`,
  };
}

export default async function EventOnsiteCheckInPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { event, isSamplePreview } = await getPublicEventBySlug(slug);

  if (!event) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-xl px-4 sm:px-6">
          <Link
            href={`/events/${event.slug}`}
            className="mb-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Event Details
          </Link>

          <OnsiteCheckInForm
            eventId={event.id}
            eventTitle={event.title}
            venue={event.venue}
            startDate={event.start_date}
            endDate={event.end_date}
            status={event.status}
            capacity={event.capacity}
            registeredCount={event.registered_count ?? 0}
            isSamplePreview={isSamplePreview}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
}
