import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { renderSmsTemplate, sendSms } from "@/lib/sms";

const patchSchema = z.object({
  checkedIn: z.boolean().optional(),
  sendWelcomeSms: z.boolean().optional().default(true),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; participantId: string }> }
) {
  const { id: eventId, participantId } = await context.params;
  const auth = await requireApiRole(["admin", "staff"]);
  if (!auth.ok) return auth.response;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("participants")
    .select("*")
    .eq("id", participantId)
    .eq("event_id", eventId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Participant not found." }, { status: 404 });
  }

  const nextCheckedIn =
    typeof parsed.data.checkedIn === "boolean"
      ? parsed.data.checkedIn
      : !existing.checked_in;

  const { data: updated, error } = await supabase
    .from("participants")
    .update({
      checked_in: nextCheckedIn,
      checked_in_at: nextCheckedIn
        ? existing.checked_in_at || new Date().toISOString()
        : null,
    })
    .eq("id", participantId)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { error: "Failed to update check-in status." },
      { status: 500 }
    );
  }

  let smsResult: { status: string; provider: string } | null = null;
  let finalParticipant = updated;

  if (
    nextCheckedIn &&
    parsed.data.sendWelcomeSms &&
    !updated.welcome_sms_sent
  ) {
    const { data: event } = await supabase
      .from("events")
      .select("id, title, welcome_sms_template")
      .eq("id", eventId)
      .maybeSingle();

    if (event) {
      const body = renderSmsTemplate(event.welcome_sms_template, {
        name: updated.full_name,
        event_name: event.title,
        ticket_code: updated.ticket_code,
      });

      const sent = await sendSms({
        to: updated.phone,
        body,
        eventId: event.id,
        participantId: updated.id,
        messageType: "welcome",
      });

      smsResult = { status: sent.status, provider: sent.provider };

      await supabase.from("sms_logs").insert({
        event_id: event.id,
        participant_id: updated.id,
        recipient_phone: updated.phone,
        message_type: "welcome",
        message_body: body,
        provider: sent.provider,
        status: sent.status,
        provider_response: sent.response,
      });

      if (sent.status === "sent" || sent.status === "mocked") {
        const { data: withSms } = await supabase
          .from("participants")
          .update({ welcome_sms_sent: true })
          .eq("id", updated.id)
          .select("*")
          .single();
        if (withSms) finalParticipant = withSms;
      }
    }
  }

  return NextResponse.json({ participant: finalParticipant, smsResult });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; participantId: string }> }
) {
  const { id: eventId, participantId } = await context.params;
  const auth = await requireApiRole(["admin", "staff"]);
  if (!auth.ok) return auth.response;

  const supabase = await createClient();
  const { error } = await supabase
    .from("participants")
    .delete()
    .eq("id", participantId)
    .eq("event_id", eventId);

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to delete participant." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
