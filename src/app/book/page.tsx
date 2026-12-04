import type { Metadata } from "next";
import { BookingForm } from "@/components/BookingForm";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Book Us",
  description:
    "Book EventWithNexGenDS onsite registration, tablets & stands, instant SMS notifications, participant database access, and post-event reporting.",
};

export default function BookPage() {
  const configured = isSupabaseConfigured();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="flex-1 bg-slate-50 py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
              Event Deployment Request
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Book Tablets &amp; Onsite Check-In
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 sm:text-base">
              Share your event details and guest count to get a tailored
              hardware, kiosk, and SMS plan.
            </p>
          </div>

          <BookingForm isSamplePreview={!configured} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
