import { after, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { hasServiceRoleKey } from "@/lib/env";
import { normalizePhone } from "@/lib/phone";
import { renderSmsTemplate } from "@/lib/sms";
import { sendAndLogParticipantSms } from "@/lib/sms-dispatch";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateTicketCode, isUuid } from "@/lib/utils";
import { adminParticipantCreateSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await context.params;
  const auth = await requireApiRole(["admin", "staff"]);
  if (!auth.ok) return auth.response;

  if (!isUuid(eventId)) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  if (!hasServiceRoleKey()) {
    return NextResponse.json(
      { error: "Server configuration incomplete." },
      { status: 503 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = adminParticipantCreateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid participant data." },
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
    .select("id, title, registration_sms_template, welcome_sms_template")
    .eq("id", eventId)
    .maybeSingle();

  if (eventErr || !event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const ticketCode = generateTicketCode();
  const nowIso = new Date().toISOString();

  const { data: participant, error: insertErr } = await admin
    .from("participants")
    .insert({
      event_id: event.id,
      full_name: parsed.data.fullName,
      phone: phoneNorm.e164,
      email: parsed.data.email || null,
      organization: parsed.data.organization || null,
      ticket_code: ticketCode,
      registration_source: "admin_import",
      checked_in: parsed.data.checkedIn,
      checked_in_at: parsed.data.checkedIn ? nowIso : null,
      welcome_sms_sent: false,
      thank_you_sms_sent: false,
    })
    .select("*")
    .single();

  if (insertErr || !participant) {
    if (insertErr?.code === "23505") {
      return NextResponse.json(
        { error: "A participant with this phone number already exists in this event." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: insertErr?.message || "Failed to add participant." },
      { status: 500 }
    );
  }

  if (parsed.data.sendConfirmationSms) {
    const isWelcome = parsed.data.checkedIn;
    const template = isWelcome
      ? event.welcome_sms_template
      : event.registration_sms_template;
    const body = renderSmsTemplate(template, {
      name: participant.full_name,
      event_name: event.title,
      ticket_code: participant.ticket_code,
    });

    const smsTask = sendAndLogParticipantSms({
      to: participant.phone,
      body,
      eventId: event.id,
      participantId: participant.id,
      messageType: isWelcome ? "welcome" : "registration",
      markWelcomeSentOnSuccess: isWelcome,
    });
    after(() => smsTask);
  }

  return NextResponse.json({ participant }, { status: 201 });
}
