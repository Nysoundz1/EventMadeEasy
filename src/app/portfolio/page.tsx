import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { PortfolioExplorer } from "@/components/PortfolioExplorer";
import { getPublicPortfolioItems } from "@/lib/data";
import type { PortfolioEntryType } from "@/types/database";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portfolio & Events We've Been Part Of",
  description:
    "Explore conferences, convocations, corporate summits, and turnkey kiosk deployments powered by EventWithNexGenDS.",
};

export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const params = await searchParams;
  const initialType: "all" | PortfolioEntryType =
    params.type === "event" || params.type === "portfolio"
      ? params.type
      : "all";

  const { items } = await getPublicPortfolioItems();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="flex-1 bg-slate-50 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                Showcase &amp; Case Studies
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Events We&apos;ve Been Part Of &amp; Portfolio
              </h1>
              <p className="mt-2 text-sm text-slate-600 sm:text-base">
                Browse conferences, conventions, corporate gatherings, and
                custom event technology deployments delivered by our team.
              </p>
            </div>

            <Link
              href="/book"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-900"
            >
              Book Us for Your Event
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <PortfolioExplorer items={items} initialType={initialType} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
