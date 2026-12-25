import { after, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { hasServiceRoleKey } from "@/lib/env";
import { normalizePhone } from "@/lib/phone";
import { rateLimitAction, tooManyRequestsResponse } from "@/lib/rate-limit";
import {
  renderSmsTemplate,
  sendBulkSms,
  sendTemplatedBulkSms,
  type SendSmsResult,
} from "@/lib/sms";
import { chunkExecute } from "@/lib/sms-dispatch";
import { createAdminClient } from "@/lib/supabase/admin";
import { broadcastSmsSchema } from "@/lib/validators";

interface BroadcastRecipientRow {
  id: string;
  event_id: string;
  full_name: string;
  phone: string;
  ticket_code: string;
  checked_in: boolean;
  events: { title: string } | Array<{ title: string }> | null;
}

function resolveJoinedEventTitle(
  joined: BroadcastRecipientRow["events"],
  fallback = "EventsMadeEasy"
): string {
  if (!joined) return fallback;
  if (Array.isArray(joined)) return joined[0]?.title || fallback;
  return joined.title || fallback;
}

/**
 * Dispatches an ad-hoc broadcast SMS blast from the Admin Dashboard to either
 * event attendees (all, checked-in, or not checked-in) or a custom phone list.
 */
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

  const parsed = broadcastSmsSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ||
          "Invalid broadcast SMS parameters.",
      },
      { status: 400 }
    );
  }

  const rateLimit = await rateLimitAction({
    key: `broadcast-sms:user:${auth.profile.id}`,
    action: "consume",
    maxAttempts: 12,
    windowSeconds: 600,
    blockSeconds: 300,
  });

  if (!rateLimit.allowed) {
    return tooManyRequestsResponse(
      "Too many broadcast blasts triggered in a short window. Please wait a few minutes.",
      rateLimit.retryAfterSeconds
    );
  }

  const admin = createAdminClient();

  if (parsed.data.targetType === "custom") {
    const validPhones: string[] = [];
    const invalidNumbers: string[] = [];
    const seen = new Set<string>();

    for (const raw of parsed.data.recipients) {
      const normalized = normalizePhone(raw);
      if (!normalized.valid) {
        invalidNumbers.push(raw);
        continue;
      }
      if (seen.has(normalized.e164)) continue;
      seen.add(normalized.e164);
      validPhones.push(normalized.e164);
    }

    if (validPhones.length === 0) {
      return NextResponse.json(
        {
          error:
            "No valid phone numbers found. Enter numbers like 024 123 4567 or +233241234567.",
          invalidNumbers,
        },
        { status: 400 }
      );
    }

    const smsResults = await sendBulkSms(
      validPhones.map((to) => ({
        to,
        body: parsed.data.message,
        messageType: "custom",
      }))
    );

    const logRows = validPhones.map((phone, idx) => ({
      event_id: null,
      participant_id: null,
      recipient_phone: phone,
      message_type: "custom" as const,
      message_body: parsed.data.message,
      provider: smsResults[idx].provider,
      status: smsResults[idx].status,
      provider_response: smsResults[idx].response,
    }));

    const logsTask = chunkExecute(logRows, 500, (chunk) =>
      admin.from("sms_logs").insert(chunk)
    ).catch((err) => {
      console.error("[BROADCAST SMS LOGGING ERROR]", err);
    });
    after(() => logsTask);

    const sentCount = smsResults.filter((r) => r.status === "sent").length;
    const mockedCount = smsResults.filter((r) => r.status === "mocked").length;
    const failedCount = smsResults.filter((r) => r.status === "failed").length;

    return NextResponse.json({
      summary: {
        totalRecipients: validPhones.length,
        sentCount,
        mockedCount,
        failedCount,
        invalidNumbers,
      },
      results: validPhones.map((phone, idx) => ({
        recipient: phone,
        status: smsResults[idx].status,
        provider: smsResults[idx].provider,
        error: smsResults[idx].error || null,
      })),
    });
  }

  // Target type: event attendees
  let singleEventTitle: string | null = null;
  if (parsed.data.eventId !== "all") {
    const { data: eventRow, error: eventErr } = await admin
      .from("events")
      .select("id, title")
      .eq("id", parsed.data.eventId)
      .maybeSingle();

    if (eventErr || !eventRow) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    singleEventTitle = eventRow.title;
  }

  let query = admin
    .from("participants")
    .select("id, event_id, full_name, phone, ticket_code, checked_in, events!inner(title)")
    .order("created_at", { ascending: false });

  if (parsed.data.eventId !== "all") {
    query = query.eq("event_id", parsed.data.eventId);
  }
  if (parsed.data.audience === "checked_in") {
    query = query.eq("checked_in", true);
  } else if (parsed.data.audience === "not_checked_in") {
    query = query.eq("checked_in", false);
  }

  const { data: rawRecipients, error: recErr } = await query;
  if (recErr) {
    return NextResponse.json(
      { error: "Failed to load broadcast recipients." },
      { status: 500 }
    );
  }

  const rows = (rawRecipients || []) as BroadcastRecipientRow[];

  // Deduplicate by phone so multi-event guests receive a single blast
  const seenPhones = new Set<string>();
  const uniqueRecipients = rows.filter((row) => {
    const key = row.phone.trim();
    if (!key || seenPhones.has(key)) return false;
    seenPhones.add(key);
    return true;
  });

  if (uniqueRecipients.length === 0) {
    return NextResponse.json({
      summary: {
        totalRecipients: 0,
        sentCount: 0,
        mockedCount: 0,
        failedCount: 0,
        invalidNumbers: [],
      },
      results: [],
    });
  }

  let smsResults: SendSmsResult[] = [];
  let renderedBodies: string[] = [];

  if (singleEventTitle !== null) {
    const dispatch = await sendTemplatedBulkSms({
      template: parsed.data.message,
      eventTitle: singleEventTitle,
      recipients: uniqueRecipients.map((rec) => ({
        to: rec.phone,
        name: rec.full_name,
        ticketCode: rec.ticket_code,
        eventId: rec.event_id,
        participantId: rec.id,
        messageType: "custom",
      })),
    });
    smsResults = dispatch.results;
    renderedBodies = dispatch.renderedBodies;
  } else {
    renderedBodies = uniqueRecipients.map((rec) =>
      renderSmsTemplate(parsed.data.message, {
        name: rec.full_name,
        event_name: resolveJoinedEventTitle(rec.events),
        ticket_code: rec.ticket_code,
      })
    );
    smsResults = await sendBulkSms(
      uniqueRecipients.map((rec, idx) => ({
        to: rec.phone,
        body: renderedBodies[idx],
        eventId: rec.event_id,
        participantId: rec.id,
        messageType: "custom",
      }))
    );
  }

  const logRows = uniqueRecipients.map((rec, idx) => ({
    event_id: rec.event_id,
    participant_id: rec.id,
    recipient_phone: rec.phone,
    message_type: "custom" as const,
    message_body: renderedBodies[idx],
    provider: smsResults[idx].provider,
    status: smsResults[idx].status,
    provider_response: smsResults[idx].response,
  }));

  const logsTask = chunkExecute(logRows, 500, (chunk) =>
    admin.from("sms_logs").insert(chunk)
  ).catch((err) => {
    console.error("[BROADCAST SMS LOGGING ERROR]", err);
  });
  after(() => logsTask);

  const sentCount = smsResults.filter((r) => r.status === "sent").length;
  const mockedCount = smsResults.filter((r) => r.status === "mocked").length;
  const failedCount = smsResults.filter((r) => r.status === "failed").length;

  return NextResponse.json({
    summary: {
      totalRecipients: uniqueRecipients.length,
      sentCount,
      mockedCount,
      failedCount,
      invalidNumbers: [],
    },
    results: uniqueRecipients.map((rec, idx) => ({
      recipient: `${rec.full_name} (${rec.phone})`,
      status: smsResults[idx].status,
      provider: smsResults[idx].provider,
      error: smsResults[idx].error || null,
    })),
  });
}
