import { after, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiRole } from "@/lib/auth";
import { parseCsv } from "@/lib/csv";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { normalizePhone } from "@/lib/phone";
import { renderSmsTemplate, sendBulkSms } from "@/lib/sms";
import { chunkExecute } from "@/lib/sms-dispatch";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateTicketCode, isUuid } from "@/lib/utils";

const MAX_IMPORT_ROWS = 2500;

const importRequestSchema = z.object({
  csvText: z
    .string()
    .min(3, "CSV content cannot be empty.")
    .max(1_000_000, "CSV file exceeds maximum 1 MB text limit."),
  sendRegistrationSms: z.boolean().optional().default(false),
});

interface RowError {
  rowNumber: number;
  name: string;
  phone: string;
  reason: string;
}

function findColumnIndex(headers: string[], aliases: string[]): number {
  const normalized = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
  for (const alias of aliases) {
    const idx = normalized.indexOf(alias);
    if (idx !== -1) return idx;
  }
  return -1;
}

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

  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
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

  const parsed = importRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid CSV payload." },
      { status: 400 }
    );
  }

  const rows = parseCsv(parsed.data.csvText);
  if (rows.length < 2) {
    return NextResponse.json(
      {
        error:
          "CSV must include a header row (e.g. full_name,phone,email,organization) and at least one attendee row.",
      },
      { status: 400 }
    );
  }

  if (rows.length - 1 > MAX_IMPORT_ROWS) {
    return NextResponse.json(
      {
        error: `CSV exceeds maximum ${MAX_IMPORT_ROWS} attendee rows per import batch.`,
      },
      { status: 400 }
    );
  }

  const headers = rows[0];
  const nameIdx = findColumnIndex(headers, ["fullname", "name", "guestname", "attendeename"]);
  const phoneIdx = findColumnIndex(headers, ["phone", "phonenumber", "mobile", "telephone", "tel"]);
  const emailIdx = findColumnIndex(headers, ["email", "emailaddress"]);
  const orgIdx = findColumnIndex(headers, ["organization", "organisation", "company", "department", "church"]);
  const checkedInIdx = findColumnIndex(headers, ["checkedin", "attended"]);

  if (nameIdx === -1 || phoneIdx === -1) {
    return NextResponse.json(
      {
        error:
          "Missing required columns. Ensure your CSV header includes 'full_name' (or 'name') and 'phone'.",
      },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const [{ data: event, error: eventErr }, { data: existingRows }] =
    await Promise.all([
      admin
        .from("events")
        .select("id, title, registration_sms_template")
        .eq("id", eventId)
        .maybeSingle(),
      admin.from("participants").select("phone").eq("event_id", eventId),
    ]);

  if (eventErr || !event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const existingPhones = new Set((existingRows || []).map((r) => r.phone));
  const seenInCsv = new Set<string>();

  const toInsert: Array<{
    event_id: string;
    full_name: string;
    phone: string;
    email: string | null;
    organization: string | null;
    ticket_code: string;
    registration_source: "admin_import";
    checked_in: boolean;
    checked_in_at: string | null;
    welcome_sms_sent: boolean;
    thank_you_sms_sent: boolean;
  }> = [];

  const skippedDuplicates: RowError[] = [];
  const invalidRows: RowError[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const rowNumber = i + 1;
    const rawName = (row[nameIdx] || "").trim();
    const rawPhone = (row[phoneIdx] || "").trim();
    const rawEmail = emailIdx >= 0 ? (row[emailIdx] || "").trim() : "";
    const rawOrg = orgIdx >= 0 ? (row[orgIdx] || "").trim() : "";
    const rawChecked = checkedInIdx >= 0 ? (row[checkedInIdx] || "").trim().toLowerCase() : "";

    if (rawName.length < 2) {
      invalidRows.push({
        rowNumber,
        name: rawName || "(blank)",
        phone: rawPhone,
        reason: "Full name is missing or shorter than 2 characters.",
      });
      continue;
    }

    const phoneNorm = normalizePhone(rawPhone);
    if (!phoneNorm.valid) {
      invalidRows.push({
        rowNumber,
        name: rawName,
        phone: rawPhone,
        reason: phoneNorm.error,
      });
      continue;
    }

    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      invalidRows.push({
        rowNumber,
        name: rawName,
        phone: phoneNorm.e164,
        reason: `Invalid email address "${rawEmail}".`,
      });
      continue;
    }

    if (existingPhones.has(phoneNorm.e164) || seenInCsv.has(phoneNorm.e164)) {
      skippedDuplicates.push({
        rowNumber,
        name: rawName,
        phone: phoneNorm.e164,
        reason: existingPhones.has(phoneNorm.e164)
          ? "Already registered in this event."
          : "Duplicate phone within uploaded CSV.",
      });
      continue;
    }

    seenInCsv.add(phoneNorm.e164);
    const isCheckedIn = ["true", "yes", "1", "y"].includes(rawChecked);

    toInsert.push({
      event_id: event.id,
      full_name: rawName,
      phone: phoneNorm.e164,
      email: rawEmail || null,
      organization: rawOrg || null,
      ticket_code: generateTicketCode(),
      registration_source: "admin_import",
      checked_in: isCheckedIn,
      checked_in_at: isCheckedIn ? new Date().toISOString() : null,
      welcome_sms_sent: false,
      thank_you_sms_sent: false,
    });
  }

  let insertedParticipants: Array<{
    id: string;
    full_name: string;
    phone: string;
    ticket_code: string;
  }> = [];

  if (toInsert.length > 0) {
    const { data: inserted, error: insertErr } = await admin
      .from("participants")
      .insert(toInsert)
      .select("id, full_name, phone, ticket_code");

    if (insertErr) {
      return NextResponse.json(
        { error: insertErr.message || "Failed to insert imported rows." },
        { status: 500 }
      );
    }

    insertedParticipants = inserted || [];
  }

  let smsSentCount = 0;
  if (parsed.data.sendRegistrationSms && insertedParticipants.length > 0) {
    const rendered = insertedParticipants.map((p) => ({
      participant: p,
      body: renderSmsTemplate(event.registration_sms_template, {
        name: p.full_name,
        event_name: event.title,
        ticket_code: p.ticket_code,
      }),
    }));

    const smsResults = await sendBulkSms(
      rendered.map(({ participant, body }) => ({
        to: participant.phone,
        body,
        eventId: event.id,
        participantId: participant.id,
        messageType: "registration",
      }))
    );

    const logs = rendered.map(({ participant, body }, idx) => {
      const res = smsResults[idx];
      if (res.status === "sent" || res.status === "mocked") {
        smsSentCount += 1;
      }
      return {
        event_id: event.id,
        participant_id: participant.id,
        recipient_phone: participant.phone,
        message_type: "registration" as const,
        message_body: body,
        provider: res.provider,
        status: res.status,
        provider_response: res.response,
      };
    });

    if (logs.length > 0) {
      after(async () => {
        try {
          await chunkExecute(logs, 500, (logChunk) =>
            admin.from("sms_logs").insert(logChunk)
          );
        } catch (err) {
          console.error("[CSV IMPORT SMS LOGGING ERROR]", err);
        }
      });
    }
  }

  return NextResponse.json({
    summary: {
      totalRows: rows.length - 1,
      importedCount: insertedParticipants.length,
      skippedDuplicatesCount: skippedDuplicates.length,
      invalidRowsCount: invalidRows.length,
      smsSentCount,
    },
    skippedDuplicates,
    invalidRows,
  });
}
