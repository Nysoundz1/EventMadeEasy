import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { KioskShell } from "@/components/kiosk/KioskShell";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { isKioskAuthenticated, isValidUuid } from "@/lib/kiosk-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function KioskPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const { eventId } = await params;

  if (!isValidUuid(eventId)) {
    notFound();
  }

  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-indigo-950 p-4 text-white">
        <div className="max-w-md rounded-2xl border border-white/10 bg-slate-900 p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-400" />
          <h1 className="mt-4 text-xl font-bold">Tablet Kiosk Unavailable</h1>
          <p className="mt-2 text-sm text-slate-300">
            Database configuration is incomplete for this environment. Please
            contact your administrator.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-indigo-950"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const admin = createAdminClient();
  const { data: event, error } = await admin
    .from("events")
    .select(
      "id, slug, title, category, venue, start_date, end_date, capacity, status"
    )
    .eq("id", eventId)
    .maybeSingle();

  if (error || !event) {
    notFound();
  }

  const unlocked = await isKioskAuthenticated(event.id);

  return <KioskShell event={event} initialUnlocked={unlocked} />;
}
