import { after, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { normalizePhone } from "@/lib/phone";
import {
  getClientIp,
  rateLimitAction,
  tooManyRequestsResponse,
} from "@/lib/rate-limit";
import {
  renderSmsTemplate,
  resolveSmsProvider,
} from "@/lib/sms";
import { sendAndLogParticipantSms } from "@/lib/sms-dispatch";
import { generateTicketCode } from "@/lib/utils";
import { publicRegistrationSchema } from "@/lib/validators";

export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return NextResponse.json(
      {
        error: "Online registration is temporarily unavailable. Please try again shortly.",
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
  const [
    ipLimit,
    phoneLimit,
    { data: event, error: eventErr },
    { data: existing },
    { count: registeredCount },
  ] = await Promise.all([
    rateLimitAction({
      key: `reg:ip:${getClientIp(request)}`,
      action: "consume",
      maxAttempts: 12,
      windowSeconds: 600,
      blockSeconds: 600,
    }),
    rateLimitAction({
      key: `reg:phone:${phoneNorm.e164}`,
      action: "consume",
      maxAttempts: 5,
      windowSeconds: 3600,
      blockSeconds: 1800,
    }),
    admin
      .from("events")
      .select(
        "id, title, venue, start_date, end_date, capacity, is_published, status, registration_sms_template"
      )
      .eq("id", parsed.data.eventId)
      .maybeSingle(),
    admin
      .from("participants")
      .select("id")
      .eq("event_id", parsed.data.eventId)
      .eq("phone", phoneNorm.e164)
      .maybeSingle(),
    admin
      .from("participants")
      .select("id", { count: "exact", head: true })
      .eq("event_id", parsed.data.eventId),
  ]);

  if (!ipLimit.allowed) {
    return tooManyRequestsResponse(
      "Too many registration attempts. Please wait a few minutes and try again.",
      ipLimit.retryAfterSeconds
    );
  }

  if (!phoneLimit.allowed) {
    return tooManyRequestsResponse(
      "Too many registration requests for this phone number. Please try again later.",
      phoneLimit.retryAfterSeconds
    );
  }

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

  // Dispatch registration confirmation SMS immediately after returning ticket pass
  const provider = resolveSmsProvider();
  const smsStatus = provider === "mock" ? "mocked" : "queued";
  const smsBody = renderSmsTemplate(event.registration_sms_template, {
    name: participant.full_name,
    event_name: event.title,
    ticket_code: participant.ticket_code,
  });

  const smsTask = sendAndLogParticipantSms({
    to: participant.phone,
    body: smsBody,
    eventId: event.id,
    participantId: participant.id,
    messageType: "registration",
  });
  after(() => smsTask);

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
        end_date: event.end_date,
      },
      smsStatus,
    },
    { status: 201 }
  );
}
