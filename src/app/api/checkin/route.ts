import { after, NextResponse } from "next/server";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { normalizePhone } from "@/lib/phone";
import {
  getClientIp,
  rateLimitAction,
  tooManyRequestsResponse,
} from "@/lib/rate-limit";
import { renderSmsTemplate, resolveSmsProvider } from "@/lib/sms";
import { sendAndLogParticipantSms } from "@/lib/sms-dispatch";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateTicketCode } from "@/lib/utils";
import { publicOnsiteCheckInSchema } from "@/lib/validators";

interface CheckInEventRow {
  id: string;
  title: string;
  venue: string;
  start_date: string;
  end_date: string;
  capacity: number;
  is_published: boolean;
  status: string;
  welcome_sms_template: string;
}

interface ExistingParticipantRow {
  id: string;
  full_name: string;
  phone: string;
  ticket_code: string;
  organization: string | null;
  checked_in: boolean;
  checked_in_at: string | null;
  welcome_sms_sent: boolean;
}

function extractTicketCode(raw: string): string | null {
  const match = raw.trim().match(/^EME-[A-Z0-9]{4,8}$/i);
  return match ? match[0].toUpperCase() : null;
}

/**
 * Marks an existing participant checked in atomically and dispatches their
 * Welcome SMS if it has not yet been sent.
 */
async function checkInExistingParticipant(options: {
  admin: ReturnType<typeof createAdminClient>;
  event: CheckInEventRow;
  existing: ExistingParticipantRow;
  revealTicketDetails: boolean;
}) {
  const { admin, event, existing, revealTicketDetails } = options;

  if (existing.checked_in) {
    return NextResponse.json({
      ok: true,
      action: "checked_in",
      alreadyCheckedIn: true,
      matchedExisting: true,
      checkedInAt: existing.checked_in_at,
      eventTitle: event.title,
      venue: event.venue,
      startDate: event.start_date,
      endDate: event.end_date,
      smsStatus: null,
      participant: revealTicketDetails
        ? {
            id: existing.id,
            full_name: existing.full_name,
            ticket_code: existing.ticket_code,
            organization: existing.organization,
            checked_in_at: existing.checked_in_at,
            event_title: event.title,
            venue: event.venue,
            start_date: event.start_date,
            end_date: event.end_date,
          }
        : null,
    });
  }

  const nowIso = new Date().toISOString();
  const { data: updated, error: updateErr } = await admin
    .from("participants")
    .update({
      checked_in: true,
      checked_in_at: nowIso,
    })
    .eq("id", existing.id)
    .eq("checked_in", false)
    .select(
      "id, full_name, phone, ticket_code, organization, checked_in, checked_in_at, welcome_sms_sent"
    )
    .maybeSingle();

  if (updateErr) {
    return NextResponse.json(
      { error: "Unable to complete check-in right now. Please retry." },
      { status: 500 }
    );
  }

  if (!updated) {
    return NextResponse.json({
      ok: true,
      action: "checked_in",
      alreadyCheckedIn: true,
      matchedExisting: true,
      checkedInAt: existing.checked_in_at || nowIso,
      eventTitle: event.title,
      venue: event.venue,
      startDate: event.start_date,
      endDate: event.end_date,
      smsStatus: null,
      participant: revealTicketDetails
        ? {
            id: existing.id,
            full_name: existing.full_name,
            ticket_code: existing.ticket_code,
            organization: existing.organization,
            checked_in_at: existing.checked_in_at || nowIso,
            event_title: event.title,
            venue: event.venue,
            start_date: event.start_date,
            end_date: event.end_date,
          }
        : null,
    });
  }

  let smsStatus: string | null = null;
  if (!updated.welcome_sms_sent) {
    const provider = resolveSmsProvider();
    smsStatus = provider === "mock" ? "mocked" : "queued";
    const smsBody = renderSmsTemplate(event.welcome_sms_template, {
      name: updated.full_name,
      event_name: event.title,
      ticket_code: updated.ticket_code,
    });

    const smsTask = sendAndLogParticipantSms({
      to: updated.phone,
      body: smsBody,
      eventId: event.id,
      participantId: updated.id,
      messageType: "welcome",
      markWelcomeSentOnSuccess: true,
    });
    after(() => smsTask);
  }

  return NextResponse.json({
    ok: true,
    action: "checked_in",
    alreadyCheckedIn: false,
    matchedExisting: true,
    checkedInAt: updated.checked_in_at,
    eventTitle: event.title,
    venue: event.venue,
    startDate: event.start_date,
    endDate: event.end_date,
    smsStatus,
    participant: revealTicketDetails
      ? {
          id: updated.id,
          full_name: updated.full_name,
          ticket_code: updated.ticket_code,
          organization: updated.organization,
          checked_in_at: updated.checked_in_at,
          event_title: event.title,
          venue: event.venue,
          start_date: event.start_date,
          end_date: event.end_date,
        }
      : null,
  });
}

/**
 * Handles public onsite QR self-registration + immediate gate check-in,
 * as well as express self-check-in for already pre-registered attendees.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return NextResponse.json(
      {
        error:
          "Onsite check-in is temporarily unavailable. Please see an usher at the desk.",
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

  const parsed = publicOnsiteCheckInSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message || "Invalid check-in details.",
      },
      { status: 400 }
    );
  }

  const clientIp = getClientIp(request);
  const ipLimit = await rateLimitAction({
    key: `onsite-checkin:ip:${clientIp}`,
    action: "consume",
    maxAttempts: 25,
    windowSeconds: 600,
    blockSeconds: 600,
  });

  if (!ipLimit.allowed) {
    return tooManyRequestsResponse(
      "Too many check-in attempts from this network. Please wait briefly or see an usher.",
      ipLimit.retryAfterSeconds
    );
  }

  const admin = createAdminClient();
  const { data: eventData, error: eventErr } = await admin
    .from("events")
    .select(
      "id, title, venue, start_date, end_date, capacity, is_published, status, welcome_sms_template"
    )
    .eq("id", parsed.data.eventId)
    .maybeSingle();

  const event = eventData as CheckInEventRow | null;
  if (eventErr || !event || !event.is_published) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  if (event.status === "completed") {
    return NextResponse.json(
      { error: "Check-in is closed because this event has ended." },
      { status: 409 }
    );
  }

  // Express check-in by phone or ticket code
  if (parsed.data.mode === "express") {
    const ticketCode = extractTicketCode(parsed.data.identifier);
    let lookupColumn: "ticket_code" | "phone" = "phone";
    let lookupValue = "";

    if (ticketCode) {
      lookupColumn = "ticket_code";
      lookupValue = ticketCode;
    } else {
      const phoneNorm = normalizePhone(parsed.data.identifier);
      if (!phoneNorm.valid) {
        return NextResponse.json(
          {
            error:
              "Enter a valid phone number (e.g. 024 123 4567) or ticket code (e.g. EME-XXXXXX).",
          },
          { status: 400 }
        );
      }
      lookupColumn = "phone";
      lookupValue = phoneNorm.e164;
    }

    const idLimit = await rateLimitAction({
      key: `onsite-express:${event.id}:${lookupValue}`,
      action: "consume",
      maxAttempts: 8,
      windowSeconds: 3600,
      blockSeconds: 1800,
    });

    if (!idLimit.allowed) {
      return tooManyRequestsResponse(
        "Too many check-in attempts for this entry. Please see an usher at the desk.",
        idLimit.retryAfterSeconds
      );
    }

    const { data: existing } = await admin
      .from("participants")
      .select(
        "id, full_name, phone, ticket_code, organization, checked_in, checked_in_at, welcome_sms_sent"
      )
      .eq("event_id", event.id)
      .eq(lookupColumn, lookupValue)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json(
        {
          code: "NOT_FOUND",
          error:
            "No existing registration found for those details. Switch to New Guest Registration to register and check in now.",
        },
        { status: 404 }
      );
    }

    return checkInExistingParticipant({
      admin,
      event,
      existing: existing as ExistingParticipantRow,
      // Only reveal stored PII when verified with the secret ticket code
      revealTicketDetails: lookupColumn === "ticket_code",
    });
  }

  // Register + check-in mode
  const phoneNorm = normalizePhone(parsed.data.phone);
  if (!phoneNorm.valid) {
    return NextResponse.json({ error: phoneNorm.error }, { status: 400 });
  }

  const [phoneLimit, { data: existing }, { count: registeredCount }] =
    await Promise.all([
      rateLimitAction({
        key: `onsite-reg-phone:${event.id}:${phoneNorm.e164}`,
        action: "consume",
        maxAttempts: 8,
        windowSeconds: 3600,
        blockSeconds: 1800,
      }),
      admin
        .from("participants")
        .select(
          "id, full_name, phone, ticket_code, organization, checked_in, checked_in_at, welcome_sms_sent"
        )
        .eq("event_id", event.id)
        .eq("phone", phoneNorm.e164)
        .maybeSingle(),
      admin
        .from("participants")
        .select("id", { count: "exact", head: true })
        .eq("event_id", event.id),
    ]);

  if (!phoneLimit.allowed) {
    return tooManyRequestsResponse(
      "Too many attempts for this phone number. Please see an usher at the desk.",
      phoneLimit.retryAfterSeconds
    );
  }

  // If guest already pre-registered, check them in smoothly without leaking stored PII
  if (existing) {
    return checkInExistingParticipant({
      admin,
      event,
      existing: existing as ExistingParticipantRow,
      revealTicketDetails: false,
    });
  }

  if (typeof registeredCount === "number" && registeredCount >= event.capacity) {
    return NextResponse.json(
      {
        code: "CAPACITY_REACHED",
        error:
          "This event has reached full capacity. Please speak with an organizer at the registration desk.",
      },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  const ticketCode = generateTicketCode();

  const { data: created, error: insertErr } = await admin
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
      "id, full_name, phone, ticket_code, organization, checked_in_at"
    )
    .single();

  if (insertErr || !created) {
    if (insertErr?.code === "23505") {
      const { data: concurrentRow } = await admin
        .from("participants")
        .select(
          "id, full_name, phone, ticket_code, organization, checked_in, checked_in_at, welcome_sms_sent"
        )
        .eq("event_id", event.id)
        .eq("phone", phoneNorm.e164)
        .maybeSingle();

      if (concurrentRow) {
        return checkInExistingParticipant({
          admin,
          event,
          existing: concurrentRow as ExistingParticipantRow,
          revealTicketDetails: false,
        });
      }
    }

    return NextResponse.json(
      { error: "Unable to complete onsite check-in. Please retry." },
      { status: 500 }
    );
  }

  const provider = resolveSmsProvider();
  const smsStatus = provider === "mock" ? "mocked" : "queued";
  const smsBody = renderSmsTemplate(event.welcome_sms_template, {
    name: created.full_name,
    event_name: event.title,
    ticket_code: created.ticket_code,
  });

  const smsTask = sendAndLogParticipantSms({
    to: created.phone,
    body: smsBody,
    eventId: event.id,
    participantId: created.id,
    messageType: "welcome",
    markWelcomeSentOnSuccess: true,
  });
  after(() => smsTask);

  return NextResponse.json(
    {
      ok: true,
      action: "registered_and_checked_in",
      alreadyCheckedIn: false,
      matchedExisting: false,
      checkedInAt: created.checked_in_at,
      eventTitle: event.title,
      venue: event.venue,
      startDate: event.start_date,
      endDate: event.end_date,
      smsStatus,
      participant: {
        id: created.id,
        full_name: created.full_name,
        ticket_code: created.ticket_code,
        organization: created.organization,
        checked_in_at: created.checked_in_at,
        event_title: event.title,
        venue: event.venue,
        start_date: event.start_date,
        end_date: event.end_date,
      },
    },
    { status: 201 }
  );
}
