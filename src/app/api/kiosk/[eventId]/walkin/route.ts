import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { isKioskAuthenticated } from "@/lib/kiosk-auth";
import { normalizePhone } from "@/lib/phone";
import { renderSmsTemplate, sendSms } from "@/lib/sms";
import { generateTicketCode } from "@/lib/utils";
import { kioskWalkInSchema } from "@/lib/validators";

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

  const parsed = kioskWalkInSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid walk-in details." },
      { status: 400 }
    );
  }

  const phoneNorm = normalizePhone(parsed.data.phone);
  if (!phoneNorm.valid) {
    return NextResponse.json({ error: phoneNorm.error }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: event, error: eventErr } = await admin
    .from("events")
    .select("id, title, capacity, status, welcome_sms_template")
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

  // Detect pre-registered attendee so staff can check them in with 1 tap
  const { data: existing } = await admin
    .from("participants")
    .select("id, full_name, phone, organization, ticket_code, checked_in, checked_in_at")
    .eq("event_id", event.id)
    .eq("phone", phoneNorm.e164)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      {
        code: "PRE_REGISTERED_EXISTS",
        error: existing.checked_in
          ? `${existing.full_name} is already registered and checked in (${existing.ticket_code}).`
          : `${existing.full_name} is already pre-registered (${existing.ticket_code}). Tap below to check them in immediately.`,
        participant: existing,
      },
      { status: 409 }
    );
  }

  // Enforce capacity unless staff explicitly enables override
  const { count: registeredCount } = await admin
    .from("participants")
    .select("id", { count: "exact", head: true })
    .eq("event_id", event.id);

  if (
    typeof registeredCount === "number" &&
    registeredCount >= event.capacity &&
    !parsed.data.overrideCapacity
  ) {
    return NextResponse.json(
      {
        code: "CAPACITY_REACHED",
        error: `Event capacity (${event.capacity}) is reached. Enable Staff Override to admit walk-in.`,
      },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  const ticketCode = generateTicketCode();

  const { data: participant, error: insertErr } = await admin
    .from("participants")
    .insert({
      event_id: event.id,
      full_name: parsed.data.fullName,
      phone: phoneNorm.e164,
      email: parsed.data.email || null,
      organization: parsed.data.organization || null,
      ticket_code: ticketCode,
      registration_source: "onsite_kiosk",
      checked_in: true,
      checked_in_at: nowIso,
      welcome_sms_sent: false,
      thank_you_sms_sent: false,
    })
    .select(
      "id, full_name, phone, email, organization, ticket_code, registration_source, checked_in, checked_in_at, welcome_sms_sent"
    )
    .single();

  if (insertErr || !participant) {
    return NextResponse.json(
      { error: "Unable to complete walk-in check-in. Please retry." },
      { status: 500 }
    );
  }

  const smsBody = renderSmsTemplate(event.welcome_sms_template, {
    name: participant.full_name,
    event_name: event.title,
    ticket_code: participant.ticket_code,
  });

  const smsResult = await sendSms({
    to: participant.phone,
    body: smsBody,
    eventId: event.id,
    participantId: participant.id,
    messageType: "welcome",
  });

  const welcomeSent = smsResult.status === "sent" || smsResult.status === "mocked";

  if (welcomeSent) {
    await admin
      .from("participants")
      .update({ welcome_sms_sent: true })
      .eq("id", participant.id);
  }

  await admin.from("sms_logs").insert({
    event_id: event.id,
    participant_id: participant.id,
    recipient_phone: participant.phone,
    message_type: "welcome",
    message_body: smsBody,
    provider: smsResult.provider,
    status: smsResult.status,
    provider_response: smsResult.response,
  });

  return NextResponse.json(
    {
      participant: {
        ...participant,
        welcome_sms_sent: welcomeSent,
      },
      smsResult: {
        status: smsResult.status,
        provider: smsResult.provider,
      },
    },
    { status: 201 }
  );
}
