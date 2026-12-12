import { after, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiRole } from "@/lib/auth";
import { hasServiceRoleKey } from "@/lib/env";
import { renderSmsTemplate, resolveSmsProvider } from "@/lib/sms";
import { sendAndLogParticipantSms } from "@/lib/sms-dispatch";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUuid } from "@/lib/utils";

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

  if (!isUuid(eventId) || !isUuid(participantId)) {
    return NextResponse.json({ error: "Invalid identifier." }, { status: 400 });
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

  const parsed = patchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const admin = createAdminClient();
  const [{ data: existing }, { data: event }] = await Promise.all([
    admin
      .from("participants")
      .select("*")
      .eq("id", participantId)
      .eq("event_id", eventId)
      .maybeSingle(),
    parsed.data.sendWelcomeSms
      ? admin
          .from("events")
          .select("id, title, welcome_sms_template")
          .eq("id", eventId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  if (!existing) {
    return NextResponse.json({ error: "Participant not found." }, { status: 404 });
  }

  const nextCheckedIn =
    typeof parsed.data.checkedIn === "boolean"
      ? parsed.data.checkedIn
      : !existing.checked_in;

  const { data: updated, error } = await admin
    .from("participants")
    .update({
      checked_in: nextCheckedIn,
      checked_in_at: nextCheckedIn
        ? existing.checked_in_at || new Date().toISOString()
        : null,
    })
    .eq("id", participantId)
    .eq("event_id", eventId)
    .select("*")
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { error: "Failed to update check-in status." },
      { status: 500 }
    );
  }

  let smsResult: { status: string; provider: string } | null = null;

  if (
    nextCheckedIn &&
    parsed.data.sendWelcomeSms &&
    !updated.welcome_sms_sent &&
    event
  ) {
    const provider = resolveSmsProvider();
    const initialStatus = provider === "mock" ? "mocked" : "queued";
    smsResult = { status: initialStatus, provider };

    const body = renderSmsTemplate(event.welcome_sms_template, {
      name: updated.full_name,
      event_name: event.title,
      ticket_code: updated.ticket_code,
    });

    const smsTask = sendAndLogParticipantSms({
      to: updated.phone,
      body,
      eventId: event.id,
      participantId: updated.id,
      messageType: "welcome",
      markWelcomeSentOnSuccess: true,
    });
    after(() => smsTask);
  }

  return NextResponse.json({ participant: updated, smsResult });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; participantId: string }> }
) {
  const { id: eventId, participantId } = await context.params;
  const auth = await requireApiRole(["admin", "staff"]);
  if (!auth.ok) return auth.response;

  if (!isUuid(eventId) || !isUuid(participantId)) {
    return NextResponse.json({ error: "Invalid identifier." }, { status: 400 });
  }

  if (!hasServiceRoleKey()) {
    return NextResponse.json(
      { error: "Server configuration incomplete." },
      { status: 503 }
    );
  }

  const admin = createAdminClient();
  const { error } = await admin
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
