import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { isKioskAuthenticated } from "@/lib/kiosk-auth";
import { buildPhoneOrFilter, sanitizeSearchTerm } from "@/lib/phone";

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
  const nameFilter = sanitizeSearchTerm(searchParams.get("name") || "");
  const phoneFilter = (searchParams.get("phone") || "").trim();

  const admin = createAdminClient();
  let participantQuery = admin
    .from("participants")
    .select(
      "id, full_name, phone, email, organization, ticket_code, registration_source, checked_in, checked_in_at, welcome_sms_sent"
    )
    .eq("event_id", eventId)
    .order("checked_in", { ascending: true })
    .order("full_name", { ascending: true })
    .limit(100);

  if (nameFilter) {
    participantQuery = participantQuery.ilike("full_name", `%${nameFilter}%`);
  }

  if (phoneFilter) {
    const phoneOr = buildPhoneOrFilter(phoneFilter);
    if (phoneOr) {
      participantQuery = participantQuery.or(phoneOr);
    }
  }

  if (!nameFilter && !phoneFilter && query) {
    const safeQ = sanitizeSearchTerm(query);
    const phoneOr = buildPhoneOrFilter(query);
    const clauses = [
      `full_name.ilike.%${safeQ}%`,
      `ticket_code.ilike.%${safeQ}%`,
      `organization.ilike.%${safeQ}%`,
    ];
    if (phoneOr) clauses.push(phoneOr);
    participantQuery = participantQuery.or(clauses.join(","));
  }

  const [
    { data: event, error: eventErr },
    { data: allStats },
    { data: participants, error: partErr },
  ] = await Promise.all([
    admin
      .from("events")
      .select("id, slug, title, category, venue, start_date, end_date, capacity, status")
      .eq("id", eventId)
      .maybeSingle(),
    admin.from("participants").select("checked_in").eq("event_id", eventId),
    participantQuery,
  ]);

  if (eventErr || !event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const registeredCount = allStats?.length ?? 0;
  const checkedInCount = allStats?.filter((p) => p.checked_in).length ?? 0;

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
