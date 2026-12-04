import type { Metadata } from "next";
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Database,
  MessageSquareHeart,
  MessageSquareText,
  Tablet,
} from "lucide-react";
import { BookingForm } from "@/components/BookingForm";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Book Us",
  description:
    "Book EventWithNexGenDS onsite registration, tablets & stands, instant SMS notifications, participant database access, and post-event reporting.",
};

const INCLUDED_ITEMS = [
  {
    icon: ClipboardList,
    title: "Onsite Walk-In Registration",
    text: "Rapid digital capture at venue entrances.",
  },
  {
    icon: MessageSquareText,
    title: "Instant Welcome SMS",
    text: "Automatic personalized greeting on check-in.",
  },
  {
    icon: Tablet,
    title: "Tablets & Stands Hardware",
    text: "Mounted kiosks sized at 1 stand per 150 guests.",
  },
  {
    icon: Database,
    title: "Attendee Database & CSV",
    text: "Searchable live directory + instant exports.",
  },
  {
    icon: BarChart3,
    title: "Executive Event Report",
    text: "Real-time turnout charts + printable PDF summary.",
  },
  {
    icon: MessageSquareHeart,
    title: "Post-Event Thank You Blast",
    text: "Targeted SMS appreciation with delivery tracking.",
  },
];

export default function BookPage() {
  const configured = isSupabaseConfigured();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1 bg-slate-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-900">
                Book Our Complete Service Package
              </span>
              <h1 className="text-3xl font-bold tracking-tight text-indigo-950 sm:text-4xl">
                Bring Seamless Digital Check-In to Your Next Event
              </h1>
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                Whether you are hosting 150 executives or 3,000 congregation
                members, we deploy the hardware, software, and SMS automation so
                your guests feel welcomed from second one.
              </p>

              <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Every Package Includes
                </h2>
                <div className="space-y-3 pt-1">
                  {INCLUDED_ITEMS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-indigo-950">
                            {item.title}
                          </p>
                          <p className="text-xs text-slate-500">{item.text}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-900">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                <span>
                  Custom quotes tailored to your guest count, gate layout, and
                  SMS volume. Instant WhatsApp follow-up included.
                </span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <BookingForm isSamplePreview={!configured} />
            </div>
          </div>
        </div>
      </main>

      <Footer />
      <WhatsAppButton />
    </div>
  );
}
