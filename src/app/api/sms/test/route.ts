import { after, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { hasServiceRoleKey } from "@/lib/env";
import { normalizePhone } from "@/lib/phone";
import { rateLimitAction, tooManyRequestsResponse } from "@/lib/rate-limit";
import { sendSms } from "@/lib/sms";
import { recordSmsLogAndStatus } from "@/lib/sms-dispatch";
import { createAdminClient } from "@/lib/supabase/admin";
import { testSmsSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const auth = await requireApiRole(["admin", "staff"]);
  if (!auth.ok) return auth.response;

  const staffLimit = await rateLimitAction({
    key: `test-sms:user:${auth.profile.id}`,
    action: "consume",
    maxAttempts: 15,
    windowSeconds: 600,
    blockSeconds: 300,
  });
  if (!staffLimit.allowed) {
    return tooManyRequestsResponse(
      "Too many test SMS sent in a short window. Please wait a few minutes.",
      staffLimit.retryAfterSeconds
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = testSmsSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid test SMS payload." },
      { status: 400 }
    );
  }

  const phoneNorm = normalizePhone(parsed.data.phone);
  if (!phoneNorm.valid) {
    return NextResponse.json({ error: phoneNorm.error }, { status: 400 });
  }

  let verifiedEventId: string | null = null;
  if (parsed.data.eventId && hasServiceRoleKey()) {
    const admin = createAdminClient();
    const { data: ev } = await admin
      .from("events")
      .select("id")
      .eq("id", parsed.data.eventId)
      .maybeSingle();
    if (!ev) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    verifiedEventId = ev.id;
  }

  const result = await sendSms({
    to: phoneNorm.e164,
    body: parsed.data.message,
    eventId: verifiedEventId,
    messageType: "custom",
  });

  if (verifiedEventId) {
    const targetEventId = verifiedEventId;
    after(() =>
      recordSmsLogAndStatus({
        eventId: targetEventId,
        participantId: null,
        to: phoneNorm.e164,
        messageType: "custom",
        body: parsed.data.message,
        smsResult: result,
      })
    );
  }

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error || "Test SMS failed to dispatch.", result },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, result });
}
