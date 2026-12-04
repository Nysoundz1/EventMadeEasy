import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { isKioskAuthenticated } from "@/lib/kiosk-auth";
import { renderSmsTemplate, sendSms } from "@/lib/sms";
import { kioskCheckInSchema } from "@/lib/validators";

function extractTicketCode(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/EME-[A-Z0-9]{4,8}/i);
  return match ? match[0].toUpperCase() : trimmed.toUpperCase();
}

export async function POST(
  request: Request,
  context: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await context.params;

  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const authed = await isKioskAuthenticated(eventId);
  if (!authed) {
    return NextResponse.json({ error: "Kiosk session expired or locked." }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = kioskCheckInSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid check-in request." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: event, error: eventErr } = await admin
    .from("events")
    .select("id, title, status, welcome_sms_template")
    .eq("id", eventId)
    .maybeSingle();

  if (eventErr || !event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  if (event.status === "completed") {
    return NextResponse.json(
      { error: "Check-in is closed because this event has completed." },
      { status: 409 }
    );
  }

  let query = admin
    .from("participants")
    .select(
      "id, full_name, phone, email, organization, ticket_code, registration_source, checked_in, checked_in_at, welcome_sms_sent"
    )
    .eq("event_id", event.id);

  if (parsed.data.participantId) {
    query = query.eq("id", parsed.data.participantId);
  } else if (parsed.data.ticketCode) {
    query = query.eq("ticket_code", extractTicketCode(parsed.data.ticketCode));
  }

  const { data: participant } = await query.maybeSingle();

  if (!participant) {
    return NextResponse.json(
      { error: "No matching ticket or attendee found for this event." },
      { status: 404 }
    );
  }

  if (participant.checked_in) {
    return NextResponse.json({
      alreadyCheckedIn: true,
      participant,
      smsResult: null,
    });
  }

  const nowIso = new Date().toISOString();
  const { data: updated, error: updateErr } = await admin
    .from("participants")
    .update({
      checked_in: true,
      checked_in_at: nowIso,
    })
    .eq("id", participant.id)
    .select(
      "id, full_name, phone, email, organization, ticket_code, registration_source, checked_in, checked_in_at, welcome_sms_sent"
    )
    .single();

  if (updateErr || !updated) {
    return NextResponse.json(
      { error: "Failed to check in participant. Please try again." },
      { status: 500 }
    );
  }

  let smsResult: { status: string; provider: string } | null = null;
  let welcomeSent = updated.welcome_sms_sent;

  if (!updated.welcome_sms_sent) {
    const smsBody = renderSmsTemplate(event.welcome_sms_template, {
      name: updated.full_name,
      event_name: event.title,
      ticket_code: updated.ticket_code,
    });

    const sent = await sendSms({
      to: updated.phone,
      body: smsBody,
      eventId: event.id,
      participantId: updated.id,
      messageType: "welcome",
    });

    smsResult = { status: sent.status, provider: sent.provider };
    welcomeSent = sent.status === "sent" || sent.status === "mocked";

    if (welcomeSent) {
      await admin
        .from("participants")
        .update({ welcome_sms_sent: true })
        .eq("id", updated.id);
    }

    await admin.from("sms_logs").insert({
      event_id: event.id,
      participant_id: updated.id,
      recipient_phone: updated.phone,
      message_type: "welcome",
      message_body: smsBody,
      provider: sent.provider,
      status: sent.status,
      provider_response: sent.response,
    });
  }

  return NextResponse.json({
    alreadyCheckedIn: false,
    participant: {
      ...updated,
      welcome_sms_sent: welcomeSent,
    },
    smsResult,
  });
}
