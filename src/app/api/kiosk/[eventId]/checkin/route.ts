import { after, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { isKioskAuthenticated } from "@/lib/kiosk-auth";
import { renderSmsTemplate, resolveSmsProvider } from "@/lib/sms";
import { sendAndLogParticipantSms } from "@/lib/sms-dispatch";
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
  let participantQuery = admin
    .from("participants")
    .select(
      "id, full_name, phone, email, organization, ticket_code, registration_source, checked_in, checked_in_at, welcome_sms_sent"
    )
    .eq("event_id", eventId);

  if (parsed.data.participantId) {
    participantQuery = participantQuery.eq("id", parsed.data.participantId);
  } else if (parsed.data.ticketCode) {
    participantQuery = participantQuery.eq(
      "ticket_code",
      extractTicketCode(parsed.data.ticketCode)
    );
  }

  const [{ data: event, error: eventErr }, { data: participant }] =
    await Promise.all([
      admin
        .from("events")
        .select("id, title, status, welcome_sms_template")
        .eq("id", eventId)
        .maybeSingle(),
      participantQuery.maybeSingle(),
    ]);

  if (eventErr || !event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  if (event.status === "completed") {
    return NextResponse.json(
      { error: "Check-in is closed because this event has completed." },
      { status: 409 }
    );
  }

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
    .eq("checked_in", false)
    .select(
      "id, full_name, phone, email, organization, ticket_code, registration_source, checked_in, checked_in_at, welcome_sms_sent"
    )
    .maybeSingle();

  if (updateErr) {
    return NextResponse.json(
      { error: "Failed to check in participant. Please try again." },
      { status: 500 }
    );
  }

  if (!updated) {
    return NextResponse.json({
      alreadyCheckedIn: true,
      participant: { ...participant, checked_in: true },
      smsResult: null,
    });
  }

  let smsResult: { status: string; provider: string } | null = null;

  if (!updated.welcome_sms_sent) {
    const provider = resolveSmsProvider();
    const initialStatus = provider === "mock" ? "mocked" : "queued";
    smsResult = { status: initialStatus, provider };

    const smsBody = renderSmsTemplate(event.welcome_sms_template, {
      name: updated.full_name,
      event_name: event.title,
      ticket_code: updated.ticket_code,
    });

    after(() =>
      sendAndLogParticipantSms({
        to: updated.phone,
        body: smsBody,
        eventId: event.id,
        participantId: updated.id,
        messageType: "welcome",
        markWelcomeSentOnSuccess: true,
      })
    );
  }

  return NextResponse.json({
    alreadyCheckedIn: false,
    participant: updated,
    smsResult,
  });
}
