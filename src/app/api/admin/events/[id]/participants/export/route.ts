import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { serializeCsv } from "@/lib/csv";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/utils";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await context.params;
  const auth = await requireApiRole(["admin", "staff", "organizer"]);
  if (!auth.ok) return auth.response;

  if (!isUuid(eventId)) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: event, error: eventErr } = await supabase
    .from("events")
    .select("id, slug, title, created_by")
    .eq("id", eventId)
    .maybeSingle();

  if (eventErr || !event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  if (
    auth.profile.role === "organizer" &&
    event.created_by !== auth.profile.id
  ) {
    return NextResponse.json(
      { error: "You can only export participants for events you own." },
      { status: 403 }
    );
  }

  const { data: participants, error } = await supabase
    .from("participants")
    .select(
      "ticket_code, full_name, phone, email, organization, registration_source, checked_in, checked_in_at, welcome_sms_sent, thank_you_sms_sent, created_at"
    )
    .eq("event_id", eventId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Failed to export participants." },
      { status: 500 }
    );
  }

  const headers = [
    "Ticket Code",
    "Full Name",
    "Phone",
    "Email",
    "Organization",
    "Source",
    "Checked In",
    "Checked In At",
    "Welcome SMS Sent",
    "Thank You SMS Sent",
    "Registered At",
  ];

  const rows = (participants || []).map((p) => [
    p.ticket_code,
    p.full_name,
    p.phone,
    p.email || "",
    p.organization || "",
    p.registration_source,
    p.checked_in ? "Yes" : "No",
    p.checked_in_at || "",
    p.welcome_sms_sent ? "Yes" : "No",
    p.thank_you_sms_sent ? "Yes" : "No",
    p.created_at,
  ]);

  const csv = serializeCsv(headers, rows);
  const safeFilenameSlug =
    event.slug.replace(/[^a-z0-9_-]/gi, "-").slice(0, 80) || "event";

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeFilenameSlug}-participants.csv"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
