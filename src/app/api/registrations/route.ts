import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { normalizePhone } from "@/lib/phone";
import { renderSmsTemplate, sendSms } from "@/lib/sms";
import { generateTicketCode } from "@/lib/utils";
import { publicRegistrationSchema } from "@/lib/validators";

export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return NextResponse.json(
      {
        error:
          "Database is in preview mode. Configure Supabase credentials in .env.local to accept live registrations.",
      },
      { status: 503 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = publicRegistrationSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid registration details.",
        issues: parsed.error.flatten().fieldErrors,
      },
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
    .select(
      "id, title, venue, start_date, capacity, is_published, status, registration_sms_template"
    )
    .eq("id", parsed.data.eventId)
    .maybeSingle();

  if (eventErr || !event || !event.is_published) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  if (event.status === "completed") {
    return NextResponse.json(
      { error: "Online registration is closed because this event has ended." },
      { status: 409 }
    );
  }

  // Check duplicate phone first (returning zero PII about the existing record)
  const { data: existing } = await admin
    .from("participants")
    .select("id")
    .eq("event_id", event.id)
    .eq("phone", phoneNorm.e164)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      {
        code: "DUPLICATE_REGISTRATION",
        error:
          "This phone number is already registered for this event. Present your ticket code at the venue Express Check-In desk.",
      },
      { status: 409 }
    );
  }

  // Check event capacity
  const { count: registeredCount } = await admin
    .from("participants")
    .select("id", { count: "exact", head: true })
    .eq("event_id", event.id);

  if (typeof registeredCount === "number" && registeredCount >= event.capacity) {
    return NextResponse.json(
      {
        code: "CAPACITY_REACHED",
        error:
          "This event has reached full online capacity. Please contact the organizer or inquire onsite.",
      },
      { status: 409 }
    );
  }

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
      registration_source: "online",
      checked_in: false,
      welcome_sms_sent: false,
      thank_you_sms_sent: false,
    })
    .select("id, full_name, phone, ticket_code, organization, created_at")
    .single();

  if (insertErr || !participant) {
    if (insertErr?.code === "23505") {
      return NextResponse.json(
        {
          code: "DUPLICATE_REGISTRATION",
          error: "This phone number is already registered for this event.",
        },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Unable to complete registration. Please try again." },
      { status: 500 }
    );
  }

  // Send two-stage Registration Confirmation SMS (Welcome SMS triggers on check-in)
  const smsBody = renderSmsTemplate(event.registration_sms_template, {
    name: participant.full_name,
    event_name: event.title,
    ticket_code: participant.ticket_code,
  });

  const smsResult = await sendSms({
    to: participant.phone,
    body: smsBody,
    eventId: event.id,
    participantId: participant.id,
    messageType: "registration",
  });

  await admin.from("sms_logs").insert({
    event_id: event.id,
    participant_id: participant.id,
    recipient_phone: participant.phone,
    message_type: "registration",
    message_body: smsBody,
    provider: smsResult.provider,
    status: smsResult.status,
    provider_response: smsResult.response,
  });

  return NextResponse.json(
    {
      participant: {
        id: participant.id,
        full_name: participant.full_name,
        ticket_code: participant.ticket_code,
        organization: participant.organization,
        event_title: event.title,
        venue: event.venue,
        start_date: event.start_date,
      },
      smsStatus: smsResult.status,
    },
    { status: 201 }
  );
}
