import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { isKioskAuthenticated, isValidUuid } from "@/lib/kiosk-auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await context.params;

  if (!isValidUuid(eventId)) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const authed = await isKioskAuthenticated(eventId);
  if (!authed) {
    return NextResponse.json(
      { error: "Kiosk locked. Enter staff PIN to access." },
      { status: 401 }
    );
  }

  const admin = createAdminClient();
  const [
    { data: event, error: eventErr },
    { count: registeredCount },
    { count: checkedInCount },
  ] = await Promise.all([
    admin
      .from("events")
      .select("id, slug, title, category, venue, start_date, end_date, capacity, status")
      .eq("id", eventId)
      .maybeSingle(),
    admin
      .from("participants")
      .select("id", { count: "exact", head: true })
      .eq("event_id", eventId),
    admin
      .from("participants")
      .select("id", { count: "exact", head: true })
      .eq("event_id", eventId)
      .eq("checked_in", true),
  ]);

  if (eventErr || !event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  return NextResponse.json({
    event,
    stats: {
      registeredCount: registeredCount ?? 0,
      checkedInCount: checkedInCount ?? 0,
      capacity: event.capacity,
    },
  });
}
