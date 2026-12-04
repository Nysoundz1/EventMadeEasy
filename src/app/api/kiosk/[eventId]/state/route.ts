import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { isKioskAuthenticated } from "@/lib/kiosk-auth";

export async function GET(
  request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await context.params;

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

  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();

  const admin = createAdminClient();
  const { data: event, error: eventErr } = await admin
    .from("events")
    .select("id, slug, title, category, venue, start_date, end_date, capacity, status")
    .eq("id", eventId)
    .maybeSingle();

  if (eventErr || !event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const { data: allStats } = await admin
    .from("participants")
    .select("checked_in")
    .eq("event_id", eventId);

  const registeredCount = allStats?.length ?? 0;
  const checkedInCount = allStats?.filter((p) => p.checked_in).length ?? 0;

  let participantQuery = admin
    .from("participants")
    .select(
      "id, full_name, phone, email, organization, ticket_code, registration_source, checked_in, checked_in_at, welcome_sms_sent"
    )
    .eq("event_id", eventId)
    .order("checked_in", { ascending: true })
    .order("full_name", { ascending: true })
    .limit(100);

  if (query) {
    const safeQ = query.replace(/[,%()]/g, "");
    participantQuery = participantQuery.or(
      `full_name.ilike.%${safeQ}%,phone.ilike.%${safeQ}%,ticket_code.ilike.%${safeQ}%,organization.ilike.%${safeQ}%`
    );
  }

  const { data: participants, error: partErr } = await participantQuery;

  if (partErr) {
    return NextResponse.json(
      { error: "Failed to load attendees." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    event,
    stats: {
      registeredCount,
      checkedInCount,
      capacity: event.capacity,
    },
    participants: participants ?? [],
  });
}
