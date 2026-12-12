import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { hasServiceRoleKey } from "@/lib/env";
import { renderSmsTemplate, sendBulkSms } from "@/lib/sms";
import { chunkExecute } from "@/lib/sms-dispatch";
import { createAdminClient } from "@/lib/supabase/admin";
import { thankYouBlastSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const auth = await requireApiRole(["admin", "staff"]);
  if (!auth.ok) return auth.response;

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

  const parsed = thankYouBlastSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid Thank You blast parameters." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: event, error: eventErr } = await admin
    .from("events")
    .select("id, title")
    .eq("id", parsed.data.eventId)
    .maybeSingle();

  if (eventErr || !event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  // Persist the updated template and load eligible recipients in parallel
  let recipientsQuery = admin
    .from("participants")
    .select("id, full_name, phone, ticket_code, checked_in")
    .eq("event_id", event.id)
    .eq("thank_you_sms_sent", false);

  if (parsed.data.audience === "checked_in") {
    recipientsQuery = recipientsQuery.eq("checked_in", true);
  }

  const [, { data: recipients, error: recErr }] = await Promise.all([
    admin
      .from("events")
      .update({ thank_you_sms_template: parsed.data.template })
      .eq("id", event.id),
    recipientsQuery,
  ]);

  if (recErr) {
    return NextResponse.json(
      { error: "Failed to load eligible recipients." },
      { status: 500 }
    );
  }

  if (!recipients || recipients.length === 0) {
    return NextResponse.json({
      summary: {
        totalEligible: 0,
        sentCount: 0,
        mockedCount: 0,
        failedCount: 0,
      },
      results: [],
    });
  }

  const renderedPayloads = recipients.map((recipient) => {
    const messageBody = renderSmsTemplate(parsed.data.template, {
      name: recipient.full_name,
      event_name: event.title,
      ticket_code: recipient.ticket_code,
    });
    return {
      recipient,
      messageBody,
    };
  });

  const smsResults = await sendBulkSms(
    renderedPayloads.map(({ recipient, messageBody }) => ({
      to: recipient.phone,
      body: messageBody,
      eventId: event.id,
      participantId: recipient.id,
      messageType: "thank_you",
    }))
  );

  const results = renderedPayloads.map(({ recipient, messageBody }, idx) => {
    const smsResult = smsResults[idx];
    return {
      participantId: recipient.id,
      fullName: recipient.full_name,
      phone: recipient.phone,
      messageBody,
      provider: smsResult.provider,
      status: smsResult.status,
      response: smsResult.response,
      error: smsResult.error || null,
    };
  });

  // Mark thank_you_sms_sent = true ONLY for sent or mocked (keep failed = false for safe retry)
  const succeededIds = results
    .filter((r) => r.status === "sent" || r.status === "mocked")
    .map((r) => r.participantId);

  const logRows = results.map((r) => ({
    event_id: event.id,
    participant_id: r.participantId,
    recipient_phone: r.phone,
    message_type: "thank_you" as const,
    message_body: r.messageBody,
    provider: r.provider,
    status: r.status,
    provider_response: r.response,
  }));

  await Promise.all([
    chunkExecute(succeededIds, 500, (idChunk) =>
      admin
        .from("participants")
        .update({ thank_you_sms_sent: true })
        .in("id", idChunk)
    ),
    chunkExecute(logRows, 500, (logChunk) =>
      admin.from("sms_logs").insert(logChunk)
    ),
  ]);

  const sentCount = results.filter((r) => r.status === "sent").length;
  const mockedCount = results.filter((r) => r.status === "mocked").length;
  const failedCount = results.filter((r) => r.status === "failed").length;

  return NextResponse.json({
    summary: {
      totalEligible: recipients.length,
      sentCount,
      mockedCount,
      failedCount,
    },
    results: results.map((r) => ({
      participantId: r.participantId,
      fullName: r.fullName,
      phone: r.phone,
      status: r.status,
      provider: r.provider,
      error: r.error,
    })),
  });
}
