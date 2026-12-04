import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { normalizePhone } from "@/lib/phone";
import { renderSmsTemplate, sendSms } from "@/lib/sms";
import { generateTicketCode } from "@/lib/utils";
import { adminParticipantCreateSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await context.params;
  const auth = await requireApiRole(["admin", "staff"]);
  if (!auth.ok) return auth.response;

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

  const supabase = await createClient();
  const { data: event, error: eventErr } = await supabase
    .from("events")
    .select("id, title, registration_sms_template, welcome_sms_template")
    .eq("id", eventId)
    .maybeSingle();

  if (eventErr || !event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const ticketCode = generateTicketCode();
  const nowIso = new Date().toISOString();

  const { data: participant, error: insertErr } = await supabase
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

  let finalParticipant = participant;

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
    const smsRes = await sendSms({
      to: participant.phone,
      body,
      eventId: event.id,
      participantId: participant.id,
      messageType: isWelcome ? "welcome" : "registration",
    });

    await supabase.from("sms_logs").insert({
      event_id: event.id,
      participant_id: participant.id,
      recipient_phone: participant.phone,
      message_type: isWelcome ? "welcome" : "registration",
      message_body: body,
      provider: smsRes.provider,
      status: smsRes.status,
      provider_response: smsRes.response,
    });

    if (isWelcome && (smsRes.status === "sent" || smsRes.status === "mocked")) {
      const { data: updated } = await supabase
        .from("participants")
        .update({ welcome_sms_sent: true })
        .eq("id", participant.id)
        .select("*")
        .single();
      if (updated) finalParticipant = updated;
    }
  }

  return NextResponse.json({ participant: finalParticipant }, { status: 201 });
}
