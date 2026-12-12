import { after, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { isKioskAuthenticated, isValidUuid } from "@/lib/kiosk-auth";
import { normalizePhone } from "@/lib/phone";
import {
  getClientIp,
  rateLimitAction,
  tooManyRequestsResponse,
} from "@/lib/rate-limit";
import { renderSmsTemplate, resolveSmsProvider } from "@/lib/sms";
import { sendAndLogParticipantSms } from "@/lib/sms-dispatch";
import { generateTicketCode } from "@/lib/utils";
import { kioskWalkInSchema } from "@/lib/validators";

export async function POST(
  request: Request,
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
  const [
    walkinLimit,
    { data: event, error: eventErr },
    { data: existing },
    { count: registeredCount },
  ] = await Promise.all([
    rateLimitAction({
      key: `kiosk-walkin:${getClientIp(request)}:${eventId}`,
      action: "consume",
      maxAttempts: 40,
      windowSeconds: 60,
    }),
    admin
      .from("events")
      .select("id, title, capacity, status, welcome_sms_template")
      .eq("id", eventId)
      .maybeSingle(),
    admin
      .from("participants")
      .select("id, full_name, checked_in, checked_in_at")
      .eq("event_id", eventId)
      .eq("phone", phoneNorm.e164)
      .maybeSingle(),
    admin
      .from("participants")
      .select("id", { count: "exact", head: true })
      .eq("event_id", eventId),
  ]);

  if (!walkinLimit.allowed) {
    return tooManyRequestsResponse(
      "Too many walk-in submissions in a short time. Please pause briefly.",
      walkinLimit.retryAfterSeconds
    );
  }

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
  if (existing) {
    return NextResponse.json(
      {
        code: "PRE_REGISTERED_EXISTS",
        error: existing.checked_in
          ? `${existing.full_name} is already registered and checked in.`
          : `${existing.full_name} is already pre-registered. Tap below to check them in immediately.`,
        participant: existing,
      },
      { status: 409 }
    );
  }

  // Enforce capacity unless staff explicitly enables override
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

  const provider = resolveSmsProvider();
  const initialStatus = provider === "mock" ? "mocked" : "queued";
  const smsBody = renderSmsTemplate(event.welcome_sms_template, {
    name: participant.full_name,
    event_name: event.title,
    ticket_code: participant.ticket_code,
  });

  const smsTask = sendAndLogParticipantSms({
    to: participant.phone,
    body: smsBody,
    eventId: event.id,
    participantId: participant.id,
    messageType: "welcome",
    markWelcomeSentOnSuccess: true,
  });
  after(() => smsTask);

  return NextResponse.json(
    {
      participant,
      smsResult: {
        status: initialStatus,
        provider,
      },
    },
    { status: 201 }
  );
}
